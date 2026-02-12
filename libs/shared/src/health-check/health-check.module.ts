import { DynamicModule, Module, Provider } from "@nestjs/common";
import {
  GrpcHealthService,
  GrpcHealthOptions,
  GRPC_HEALTH_OPTIONS,
} from "./health-check.service";

@Module({})
export class GrpcHealthModule {  
  static register(options: GrpcHealthOptions): DynamicModule {
    return {
      module: GrpcHealthModule,
      providers: [
        {
          provide: GRPC_HEALTH_OPTIONS,
          useValue: options,
        },
        GrpcHealthService,
      ],
      exports: [GrpcHealthService],
    };
  }
  
  static registerAsync(options: {
    useFactory: (...args: any[]) => GrpcHealthOptions;
    inject?: any[];
  }): DynamicModule {
    const asyncProvider: Provider = {
      provide: GRPC_HEALTH_OPTIONS,
      useFactory: options.useFactory,
      inject: options.inject || [],
    };

    return {
      module: GrpcHealthModule,
      providers: [asyncProvider, GrpcHealthService],
      exports: [GrpcHealthService],
    };
  }
}
