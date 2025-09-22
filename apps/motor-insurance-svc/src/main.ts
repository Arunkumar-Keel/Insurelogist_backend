import { NestFactory } from '@nestjs/core';
import { MotorInsuranceSvcModule } from './motor-insurance-svc.module';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { join } from 'path';
import { cwd } from 'process';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(MotorInsuranceSvcModule, {
    transport: Transport.GRPC,
    options: {
      package: 'motor_ins',
      protoPath: join(cwd(), 'proto/motor-ins.proto'),
      url: '0.0.0.0:50053',
    },
  });

  await app.listen();
  console.log('Motor insurance mgmt Service running on port 50053 ');
}
bootstrap();

