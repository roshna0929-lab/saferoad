import React from 'react';
import { Shield, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950/60 mt-auto py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex items-center space-x-2">
          <Shield className="w-4 h-4 text-teal-400" />
          <span className="font-semibold text-slate-200">SAFE ROADS SYSTEM</span>
          <span>—</span>
          <span>AI Road Safety & Flood Risk Intelligence Platform</span>
        </div>
        <div className="flex items-center space-x-6">
          <span className="inline-flex items-center gap-1 text-slate-400">
            PostgreSQL • Prisma ORM • NestJS • React
          </span>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span className="text-slate-300">Live Geo-spatial Engine</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
