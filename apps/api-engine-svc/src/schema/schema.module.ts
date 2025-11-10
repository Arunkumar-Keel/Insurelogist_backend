import { Module } from '@nestjs/common';
import { SchemaService } from './schema.service';
import { SchemaController } from './schema.controller';
import { PrismaService } from '../prisma-service/prisma.service';
import { GrpcModule } from '../../../../libs/grpc/grpc-module';

@Module({
    imports : [GrpcModule],
  controllers: [SchemaController],
  providers: [SchemaService,PrismaService],
})
export class SchemaModule {}
