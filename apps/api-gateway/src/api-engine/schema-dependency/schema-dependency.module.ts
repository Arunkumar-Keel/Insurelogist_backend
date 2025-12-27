import { Module } from '@nestjs/common';
import { SchemaDependencyService } from './schema-dependency.service';
import { SchemaDependencyController } from './schema-dependency.controller';
import { GrpcModule } from '@app/shared';

@Module({
  imports: [GrpcModule],
  controllers: [SchemaDependencyController],
  providers: [SchemaDependencyService],
})
export class SchemaDependencyModule {}
