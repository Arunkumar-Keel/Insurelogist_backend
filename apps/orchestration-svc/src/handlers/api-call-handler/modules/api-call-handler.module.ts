import { forwardRef, Module } from '@nestjs/common';
import { ApiCallHandler } from '../services/api-call-handler.service';
import { FieldMappingService } from '../services/field-mapping.service';
import { DataTransformerServices } from '../services/data-transformer.service';
import { HttpClientService } from '../services/http-client.service';
import { GrpcModule } from '../../../../../../libs/grpc/grpc-module';
import { TransformService } from '../../transform.handler';
import { TransformsModule } from '@app/shared/data-transformers';

@Module({
  imports: [
    GrpcModule,
    TransformsModule
  ],
  providers: [
    ApiCallHandler,
    FieldMappingService,
    DataTransformerServices,  // Placeholder - will be implemented by colleague
    HttpClientService,
    TransformService,
  ],
  exports: [ApiCallHandler, DataTransformerServices]
})
export class ApiCallHandlerModule {}