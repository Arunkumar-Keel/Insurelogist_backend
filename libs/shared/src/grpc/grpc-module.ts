import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { ConfigService, ConfigModule } from '@nestjs/config';
import { DynamicGrpcValidationService } from './dynamic-grpc-validation.service';

const channelOptions = {
  "grpc.keepalive_time_ms": 15000,
  "grpc.keepalive_timeout_ms": 5000,
  "grpc.keepalive_permit_without_calls": 1,
  "grpc.max_connection_idle_ms": 600000,
  "grpc.max_send_message_length": -1,
  "grpc.max_receive_message_length": -1,
};
@Module({
  imports: [
    ConfigModule,
    ClientsModule.registerAsync([
      {
        name: "MASTER_MANAGEMENT_PACKAGE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: "masters",
            protoPath: join(process.cwd(), "proto/master.proto"),
            url: `${configService.get<string>("GRPC_MASTER_MANAGEMENT_HOST")}:${configService.get<string>("GRPC_MASTER_MANAGEMENT_PORT")}`,
            channelOptions,
          },
        }),
      },
      {
        name: "API_ENGINE_PACKAGE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: "api_engine",
            protoPath: join(process.cwd(), "proto/api-engine.proto"),
            url: `${configService.get<string>("GRPC_MOTOR_API_ENGINE_HOST")}:${configService.get<string>("GRPC_MOTOR_API_ENGINE_PORT")}`,
            channelOptions,
          },
        }),
      },
      {
        name: "MOTOR_INSURER_PACKAGE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: "motor_ins",
            protoPath: join(process.cwd(), "proto/motor-ins.proto"),
            url: `${configService.get<string>("GRPC_MOTOR_INSURANCE_HOST")}:${configService.get<string>("GRPC_MOTOR_INSURANCE_PORT")}`,
            channelOptions
          },
        }),
      },
    ]),
  ],

  providers: [DynamicGrpcValidationService],
  exports: [DynamicGrpcValidationService, ClientsModule],
})
export class GrpcModule {}
