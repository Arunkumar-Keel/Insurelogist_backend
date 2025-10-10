import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ApiGatewayModule } from './api-gateway.module';
import { GlobalResponseInterceptor, GlobalExceptionFilter } from '@app/shared';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, ValidationPipe } from '@nestjs/common';


async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule);

  app.enableCors({
    origin: '*', 
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
  });
  
   app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
      // enableImplicitConversion: true, 
    },
       exceptionFactory: (errors) => {
      const detailedErrors = errors.map(err => ({
        property: err.property,
        constraints: err.constraints,
         children: err.children,
      }));
      return new BadRequestException({ message: 'Validation failed', errors: detailedErrors });
    },
    }),
  );
  app.useGlobalInterceptors(new GlobalResponseInterceptor());
  
  app.useGlobalFilters(new GlobalExceptionFilter());

  const config = new DocumentBuilder()
    .setTitle('IPL API Gateway')
    .setDescription('REST API → gRPC microservices')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  app.setGlobalPrefix('api/v1');

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') ?? 3000;  
  
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('docs', app, document);
  

  await app.listen(port);
  console.log(`API Gateway running at http://localhost:${port}`);
  console.log(`Swagger url: http://localhost:${port}/docs`);
}
bootstrap();
