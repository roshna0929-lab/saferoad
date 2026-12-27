import { Module } from '@nestjs/common';
import { RoutesNavService } from './routes-nav.service';
import { RoutesNavController } from './routes-nav.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [RoutesNavController],
  providers: [RoutesNavService],
  exports: [RoutesNavService],
})
export class RoutesNavModule {}
