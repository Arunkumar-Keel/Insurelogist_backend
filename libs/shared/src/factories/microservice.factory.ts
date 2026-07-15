import { NestFactory } from "@nestjs/core";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import { ConfigService } from "@nestjs/config";
import { join } from "path";
import { cwd } from "process";
import { PrismaExceptionFilter } from "@app/shared/helpers/prisma-error.helper";
import { GRPC_SERVER_KEEPALIVE_OPTIONS, GRPC_SERVER_OPTIONS } from "@app/shared";
import { getGrpcRegistration } from "@app/shared/grpc/client/grpc-registrations";
import { ReflectionService } from "@grpc/reflection";

export interface MicroserviceConfig {
  module: any;
  serviceName: string;
  packageName: string;
  protoFileName: string;
  defaultPort: string;
  portEnvVar: string;
}

export async function createGrpcMicroservice(config: MicroserviceConfig) {
  const appContext = await NestFactory.createApplicationContext(config.module, {
    logger: ["error", "warn", "log", "debug", "verbose"],
  });
  const configService = appContext.get(ConfigService);

  const port =
    configService.get<string>(config.portEnvVar) || config.defaultPort;

  await appContext.close();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    config.module,
    {
      logger: ["error", "warn", "log", "debug", "verbose"],
      transport: Transport.GRPC,
      options: {
        package: config.packageName,
        protoPath: join(cwd(), `proto/${config.protoFileName}`),
        url: `0.0.0.0:${port}`,
        onLoadPackageDefinition: (pkg, server) => {
          new ReflectionService(pkg).addToServer(server);
        },
        loader: {
          keepCase: true,
          arrays: true,
          objects: true,
          defaults: true,
          longs: String,
        },
        channelOptions: GRPC_SERVER_OPTIONS,
        keepalive: GRPC_SERVER_KEEPALIVE_OPTIONS,
      },
    }
  );

  app.useGlobalFilters(new PrismaExceptionFilter());
  app.enableShutdownHooks();

  await app.listen();

  console.log(`${config.serviceName} running on gRPC port ${port}`);

  return { app, port, configService };
}

export async function createGrpcMicroserviceByName(
  serviceName: string,
  module: any,
) {
  const reg = getGrpcRegistration(serviceName);
  if (!reg) {
    throw new Error(`No gRPC registration found for ${serviceName}`);
  }

  return createGrpcMicroservice({
    module,
    serviceName: reg.name,
    packageName: reg.packageName,
    protoFileName: reg.protoFileName,
    defaultPort: reg.defaultPort,
    portEnvVar: reg.portEnvVar,
  });
}
