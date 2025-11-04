import { Module } from '@nestjs/common';
import { InsurerKeyValueCategoryService } from './insurer-key-value-categ.service';
import { InsurerKeyValueCategoryController } from './insurer-key-value-categ.controller';
import { PrismaService } from '../../prisma/prisma.service';
import { GrpcModule } from '../../../../../libs/grpc/grpc-module';


@Module({
        imports: [GrpcModule],
  controllers: [ InsurerKeyValueCategoryController],
  providers: [InsurerKeyValueCategoryService, PrismaService]
})
export class MotorInsurerKeyValueCatModule {}
