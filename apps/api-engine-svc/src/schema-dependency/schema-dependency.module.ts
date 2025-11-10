import { Module } from '@nestjs/common';
import { SchemaDependencyService } from './schema-dependency.service';
import { SchemaDependencyController } from './schema-dependency.controller';
import { PrismaService } from '../prisma-service/prisma.service';

@Module({
  controllers: [SchemaDependencyController],
  providers: [SchemaDependencyService,PrismaService],
})
export class SchemaDependencyModule {}
