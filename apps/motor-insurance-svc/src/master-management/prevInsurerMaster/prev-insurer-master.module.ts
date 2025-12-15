import { Module } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InsurerPreviousInsurerService } from './prev-insurer-master.service';
import { InsurerPreviousInsurerController } from './prev-insurer-master.controller';
import { GrpcModule } from '@app/shared/grpc/grpc-module';

@Module({
    imports:[GrpcModule],
  controllers: [ InsurerPreviousInsurerController],
  providers: [InsurerPreviousInsurerService, PrismaService]
})
export class PreviousInsurerModule {}
