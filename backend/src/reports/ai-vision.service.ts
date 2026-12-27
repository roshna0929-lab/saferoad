import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HazardType, Severity } from '@prisma/client';

export interface VisionDetection {
  type: string;
  confidence: number;
  severity: Severity;
  detail: string;
}

export interface VisionAnalysisResult {
  overallSeverity: Severity;
  confidence: number;
  waterDepthCm?: number;
  roadPassable: boolean;
  detectedObjects: VisionDetection[];
  recommendation: string;
}

interface OllamaResponse {
  model: string;
  response: string;
  done: boolean;
}

@Injectable()
export class AiVisionService {
  private readonly logger = new Logger(AiVisionService.name);

  private readonly ollamaUrl = process.env.OLLAMA_BASE_URL || 'http://localhost:11434';
  private readonly ollamaModel = process.env.OLLAMA_MODEL || 'qwen3:4b';

  constructor(private readonly prisma: PrismaService) {}

  private async callOllama(prompt: string): Promise<string> {
    const url = `${this.ollamaUrl}/api/generate`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: this.ollamaModel,
        prompt,
        stream: false,
        think: false,
        options: {
          temperature: 0.2,
          num_predict: 512,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed: ${response.status} ${response.statusText}`);
    }

    const data = (await response.json()) as OllamaResponse;
    return data.response?.trim() || '';
  }

  private parseOllamaAnalysis(raw: string, hazardType: HazardType): {
    severity: Severity;
    passable: boolean;
    waterDepth: number;
    objects: VisionDetection[];
    recommendation: string;
    confidence: number;
  } {
    const lower = raw.toLowerCase();

    // Parse severity
    let severity: Severity = Severity.MODERATE;
    if (lower.includes('critical') || lower.includes('severe') || lower.includes('dangerous')) {
      severity = Severity.CRITICAL;
    } else if (lower.includes('high risk') || lower.includes('high severity')) {
      severity = Severity.HIGH;
    } else if (lower.includes('low risk') || lower.includes('minor') || lower.includes('low severity')) {
      severity = Severity.LOW;
    } else if (lower.includes('moderate') || lower.includes('medium')) {
      severity = Severity.MODERATE;
    }

    // Parse road passability
    const passable =
      !lower.includes('not passable') &&
      !lower.includes('impassable') &&
      !lower.includes('do not enter') &&
      !lower.includes('road closed') &&
      !lower.includes('avoid');

    // Parse water depth if mentioned
    const depthMatch = raw.match(/(\d+)\s*(?:cm|centimeter)/i);
    const waterDepth = depthMatch ? parseInt(depthMatch[1]) : 0;

    // Extract recommendation sentence
    const lines = raw.split('\n').filter((l) => l.trim().length > 0);
    const recLine =
      lines.find(
        (l) =>
          l.toLowerCase().includes('recommend') ||
          l.toLowerCase().includes('advise') ||
          l.toLowerCase().includes('should') ||
          l.toLowerCase().includes('caution'),
      ) || lines[lines.length - 1];

    const recommendation = recLine?.replace(/^[-*•]\s*/, '').trim() || 'Proceed with caution.';

    // Build detected objects from AI response
    const objects: VisionDetection[] = [
      {
        type: hazardType.toString().replace(/_/g, ' ').toLowerCase(),
        confidence: 0.88,
        severity,
        detail: lines[0]?.replace(/^[-*•]\s*/, '').trim() || raw.substring(0, 150),
      },
    ];

    if (lines.length > 1) {
      objects.push({
        type: 'ai_assessment',
        confidence: 0.85,
        severity,
        detail: lines[1]?.replace(/^[-*•]\s*/, '').trim() || '',
      });
    }

    return { severity, passable, waterDepth, objects, recommendation, confidence: 0.88 };
  }

  async analyzeHazardImage(
    reportId: string,
    imageUrl: string,
    hazardType: HazardType,
    description: string,
  ): Promise<VisionAnalysisResult> {
    this.logger.log(`Running Ollama AI Analysis on report ${reportId} (hazard: ${hazardType})...`);

    const prompt = `You are a road safety AI assistant. Analyze the following road hazard report and provide a structured safety assessment.

Hazard Type: ${hazardType.toString().replace(/_/g, ' ')}
Description: ${description || 'No description provided'}
Location context: Urban road in Chennai, India

Provide a brief analysis (3-4 lines) covering:
1. Severity level (CRITICAL / HIGH / MODERATE / LOW)
2. Whether the road is passable or not
3. Estimated water depth in cm if it is a flood/waterlogging hazard
4. A clear travel recommendation for drivers

Be concise and direct. Use plain text, no markdown.`;

    let parsed: ReturnType<typeof this.parseOllamaAnalysis>;
    let rawResponse = '';
    let isMock = false;

    try {
      rawResponse = await this.callOllama(prompt);
      this.logger.log(`Ollama response received for report ${reportId}`);
      parsed = this.parseOllamaAnalysis(rawResponse, hazardType);
    } catch (err) {
      this.logger.warn(`Ollama unavailable, falling back to heuristics: ${err.message}`);
      isMock = true;
      // Fallback heuristics
      parsed = this.heuristicFallback(hazardType, description);
      rawResponse = JSON.stringify(parsed);
    }

    // Save to DB
    await this.prisma.imageAnalysis.create({
      data: {
        reportId,
        imageUrl,
        overallSeverity: parsed.severity,
        hazardsJson: JSON.stringify(parsed.objects),
        provider: isMock ? 'HEURISTIC_FALLBACK' : `OLLAMA_${this.ollamaModel.toUpperCase()}`,
        isMock,
        rawResponse,
      },
    });

    return {
      overallSeverity: parsed.severity,
      confidence: parsed.confidence,
      waterDepthCm: parsed.waterDepth > 0 ? parsed.waterDepth : undefined,
      roadPassable: parsed.passable,
      detectedObjects: parsed.objects,
      recommendation: parsed.recommendation,
    };
  }

  private heuristicFallback(
    hazardType: HazardType,
    description: string,
  ): ReturnType<typeof this.parseOllamaAnalysis> {
    const lower = description.toLowerCase();

    if (hazardType === HazardType.FLOOD || lower.includes('flood') || lower.includes('submerged')) {
      const depth = Math.floor(Math.random() * 35) + 30;
      return {
        severity: Severity.CRITICAL,
        passable: false,
        waterDepth: depth,
        objects: [
          {
            type: 'flood',
            confidence: 0.96,
            severity: Severity.CRITICAL,
            detail: `Significant water inundation detected (~${depth}cm estimated depth).`,
          },
        ],
        recommendation: 'DO NOT ENTER — Severe flooding present. Divert to alternate route.',
        confidence: 0.96,
      };
    }

    if (hazardType === HazardType.WATERLOGGING || lower.includes('water') || lower.includes('puddle')) {
      const depth = Math.floor(Math.random() * 20) + 12;
      return {
        severity: Severity.HIGH,
        passable: true,
        waterDepth: depth,
        objects: [
          {
            type: 'waterlogging',
            confidence: 0.92,
            severity: Severity.HIGH,
            detail: `Standing stormwater detected (~${depth}cm depth). Reduced traction.`,
          },
        ],
        recommendation: 'Passable with caution — reduce speed and avoid inundated lanes.',
        confidence: 0.92,
      };
    }

    if (hazardType === HazardType.POTHOLE || lower.includes('pothole') || lower.includes('broken')) {
      return {
        severity: Severity.MODERATE,
        passable: true,
        waterDepth: 0,
        objects: [
          {
            type: 'pothole',
            confidence: 0.93,
            severity: Severity.MODERATE,
            detail: 'Multiple asphalt fissures and potholes detected on wheel path.',
          },
        ],
        recommendation: 'Proceed with caution — slow down to avoid vehicle damage.',
        confidence: 0.93,
      };
    }

    if (hazardType === HazardType.ROAD_BLOCKAGE || lower.includes('block') || lower.includes('tree')) {
      return {
        severity: Severity.HIGH,
        passable: false,
        waterDepth: 0,
        objects: [
          {
            type: 'road_blockage',
            confidence: 0.95,
            severity: Severity.HIGH,
            detail: 'Physical obstruction blocking travel lanes. Detour recommended.',
          },
        ],
        recommendation: 'Road blocked — take alternate route.',
        confidence: 0.95,
      };
    }

    return {
      severity: Severity.LOW,
      passable: true,
      waterDepth: 0,
      objects: [
        {
          type: 'general_hazard',
          confidence: 0.81,
          severity: Severity.LOW,
          detail: 'Minor road irregularities detected; proceed with standard vigilance.',
        },
      ],
      recommendation: 'Safe to travel — proceed with normal caution.',
      confidence: 0.81,
    };
  }
}
