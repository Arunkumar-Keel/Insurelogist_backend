import { NestFactory } from '@nestjs/core';
import { MotorInsuranceSvcModule } from './motor-insurance-svc.module';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';
import { ConfigService } from '@nestjs/config';
import { PrismaExceptionFilter } from '@app/shared/helpers/prisma-error.helper';
// import { PrismaExceptionFilter } from '@app/shared/helpers/prisma-error.helper';

async function bootstrap() {
  const appContext = await NestFactory.createApplicationContext(MotorInsuranceSvcModule);
  const configService = appContext.get(ConfigService);

  const port = configService.get<string>('GRPC_MOTOR_INSURANCE_PORT') || '50053';
  
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(MotorInsuranceSvcModule, {
    transport: Transport.GRPC,
    options: {
      package: 'motor_ins',
      protoPath: join(cwd(), 'proto/motor-ins.proto'),
      url: `0.0.0.0:${port}`,
    },
  });

    app.useGlobalFilters(new PrismaExceptionFilter());
  

  await app.listen();
  console.log(`Motor insurance mgmt Service running on port ${port}`);
}
bootstrap();

