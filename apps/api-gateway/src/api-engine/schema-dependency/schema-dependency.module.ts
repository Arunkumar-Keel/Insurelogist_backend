import { forwardRef, Module } from '@nestjs/common';
import { SchemaDependencyService } from './schema-dependency.service';
import { SchemaDependencyController } from './schema-dependency.controller';
import { ApiEngineModule } from '../api-engine.module';

@Module({
  imports: [
            forwardRef(() => ApiEngineModule), 
          ],
  controllers: [SchemaDependencyController],
  providers: [SchemaDependencyService],
})
export class SchemaDependencyModule {}
