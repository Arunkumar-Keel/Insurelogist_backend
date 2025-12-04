import {  Module } from '@nestjs/common';
import { AppConfigModule } from '@app/config';
import { TransformModule } from '../src/handlers/transform.module';

@Module({
  imports: [
    AppConfigModule,TransformModule],
})
export class OrchestrationModule { }
