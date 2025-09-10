import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ApiGatewayModule } from './api-gateway.module';
import { GlobalResponseInterceptor, GlobalExceptionFilter } from '@app/shared';


async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule);

  app.useGlobalInterceptors(new GlobalResponseInterceptor());
  
  app.useGlobalFilters(new GlobalExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('IPL API Gateway')
    .setDescription('REST API → gRPC microservices')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  app.setGlobalPrefix('api/v1');
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
  

  await app.listen(3000);
  console.log('API Gateway running at http://localhost:3000');
  console.log('Swagger url: http://localhost:3000/docs');
}
bootstrap();
