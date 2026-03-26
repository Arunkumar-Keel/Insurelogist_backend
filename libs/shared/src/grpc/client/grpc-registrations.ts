import { ConfigModule, ConfigService } from "@nestjs/config";
import { ClientsProviderAsyncOptions, Transport } from "@nestjs/microservices";
import { join } from "path";
import { GRPC_CLIENT_OPTIONS } from "@app/shared";

export interface GrpcRegistrationConfig {
  name: string;
  hostEnvVar: string;
  portEnvVar: string;
  packageName: string;
  protoFileName: string;
  defaultHost: string;
  defaultPort: string;
}

export const GRPC_REGISTRATIONS: GrpcRegistrationConfig[] = [
  {
    name: "MASTER_MANAGEMENT", // must match injection token used within services
    hostEnvVar: "GRPC_MASTER_MANAGEMENT_HOST",
    portEnvVar: "GRPC_MASTER_MANAGEMENT_PORT",
    packageName: "masters",
    protoFileName: "master.proto",
    defaultHost: "master-management-svc", // should match docker service name
    defaultPort: "50052",
  },
  {
    name: "MOTOR_INSURANCE",
    hostEnvVar: "GRPC_MOTOR_INSURANCE_HOST",
    portEnvVar: "GRPC_MOTOR_INSURANCE_PORT",
    packageName: "motor_ins",
    protoFileName: "motor-ins.proto",
    defaultHost: "motor-insurance-svc",
    defaultPort: "50053",
  },
  {
    name: "API_ENGINE",
    hostEnvVar: "GRPC_MOTOR_API_ENGINE_HOST",
    portEnvVar: "GRPC_MOTOR_API_ENGINE_PORT",
    packageName: "api_engine",
    protoFileName: "api-engine.proto",
    defaultHost: "api-engine-svc",
    defaultPort: "50054",
  },
  {
    name: "ORCHESTRATION_SVC",
    hostEnvVar: "GRPC_ORCHESTRATION_SVC_HOST",
    portEnvVar: "GRPC_ORCHESTRATION_SVC_PORT",
    packageName: "orchestration_svc",
    protoFileName: "orchestration.proto",
    defaultHost: "orchestration-svc",
    defaultPort: "50057",
  },
  {
    name: "INSURELOGIST",
    hostEnvVar: "GRPC_INSURELOGIST_HOST",
    portEnvVar: "GRPC_INSURELOGIST_PORT",
    packageName: "insurelogist",
    protoFileName: "insurelogist.proto",
    defaultHost: "insurelogist-svc",
    defaultPort: "50058",
  },
];

export function createGrpcRegistrations(): ClientsProviderAsyncOptions[] {
  return GRPC_REGISTRATIONS.map(
    (config): ClientsProviderAsyncOptions => ({
      name: config.name,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const host =
          configService.get<string>(config.hostEnvVar) || config.defaultHost;
        const port =
          configService.get<string>(config.portEnvVar) || config.defaultPort;
        const url = `dns:///${host}:${port}`;

        return {
          transport: Transport.GRPC,
          options: {
            package: config.packageName,
            protoPath: join(process.cwd(), `proto/${config.protoFileName}`),
            url,
            channelOptions: GRPC_CLIENT_OPTIONS,
          },
        };
      },
    }),
  );
}

export function getGrpcRegistration(
  serviceName: string,
): GrpcRegistrationConfig | undefined {
  return GRPC_REGISTRATIONS.find((config) => config.name === serviceName);
}

export function getAllGrpcServiceNames(): string[] {
  return GRPC_REGISTRATIONS.map((config) => config.name);
}

export function validateGrpcEnvironmentVariables(
  configService: ConfigService,
): void {
  const missingVars: string[] = [];

  GRPC_REGISTRATIONS.forEach((config) => {
    const host = configService.get<string>(config.hostEnvVar);
    const port = configService.get<string>(config.portEnvVar);

    if (!host) {
      missingVars.push(config.hostEnvVar);
    }
    if (!port) {
      missingVars.push(config.portEnvVar);
    }
  });

  if (missingVars.length > 0) {
    throw new Error(
      `Missing gRPC environment variables: ${missingVars.join(", ")}`,
    );
  }
}
