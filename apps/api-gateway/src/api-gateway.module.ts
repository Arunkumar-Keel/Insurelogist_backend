import { Module } from '@nestjs/common';
import { MasterManagementModule } from './master-management/master-management.module';
import { ConfigModule } from '@nestjs/config';
import { envValidationSchema } from '@app/shared'; 

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        `apps/api-gateway/.env`,              
        `.env.${process.env.NODE_ENV || 'development'}`,
      ],
      validationSchema: envValidationSchema,
    }),
    MasterManagementModule,
  ],  
})
export class ApiGatewayModule {}
