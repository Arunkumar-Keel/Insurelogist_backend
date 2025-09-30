import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';
import { rootEnvValidationSchema } from './validation-schema/env.validation';

// let serviceSchema = serviceValidationSchema;
// if (process.env.SERVICE === 'api-gateway') {
//   serviceSchema = serviceValidationSchema.concat(apiGatewayValidationSchema);
// }

let rootEnvFile = '';
if (process.env.NODE_ENV === 'development' && process.env.LOCAL === 'true') {
  rootEnvFile = `.env.development.local`;  
} else if (process.env.NODE_ENV === 'development') {
  rootEnvFile = `.env.development`;
} else if (process.env.NODE_ENV === 'prod') {
  rootEnvFile = `.env.prod`;
}

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        join(process.cwd(), `apps/${process.env.SERVICE}/.env`),
        ...(rootEnvFile ? [join(process.cwd(), rootEnvFile)] : []),
      ],
      validationSchema: rootEnvValidationSchema,
    }),
  ],
  exports: [ConfigModule],
})

export class AppConfigModule {}