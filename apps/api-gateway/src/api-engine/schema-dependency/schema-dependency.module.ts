import { Module } from '@nestjs/common';
import { SchemaDependencyService } from './schema-dependency.service';
import { SchemaDependencyController } from './schema-dependency.controller';
import { GrpcModule } from '@app/shared';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [GrpcModule,HttpModule],
  controllers: [SchemaDependencyController],
  providers: [SchemaDependencyService],
})
export class SchemaDependencyModule {}
