import { NestFactory } from '@nestjs/core';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { ApiGatewayModule } from './api-gateway.module';
import { GlobalResponseInterceptor, GlobalExceptionFilter } from '@app/shared';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, RequestMethod, ValidationPipe } from '@nestjs/common';
import { Reflector } from "@nestjs/core";
import { HttpLoggingInterceptor } from '@app/shared/logger';
import { SwaggerDocumentationConfig } from './config/swagger/swagger.config';
import * as express from 'express';
import { join } from 'path';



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
 app.useGlobalInterceptors(app.get(HttpLoggingInterceptor));

  // Validation, response interceptor, exception filter
 
  const reflector = app.get(Reflector);    
  app.useGlobalInterceptors(new GlobalResponseInterceptor(reflector));
  
  app.useGlobalFilters(new GlobalExceptionFilter());

  // const config = new DocumentBuilder()
  //   .setTitle('IPL API Gateway')
  //   .setDescription('REST API → gRPC microservices')
  //   .setVersion('1.3')
  //   .addBearerAuth()
  //   .build();
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));

  app.setGlobalPrefix("api/v1", {
    exclude: [{ path: "/", method: RequestMethod.GET },
          { path: 'uploads/(.*)', method: RequestMethod.ALL },
    ],
  });

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') ?? 3000;  
  
  // const document = SwaggerModule.createDocument(app, config);
  // SwaggerModule.setup('docs', app, document);
  SwaggerDocumentationConfig.setupSwagger(app);

  

  await app.listen(port);
  console.log(`API Gateway running at http://localhost:${port}`);
  console.log(`Swagger url: http://localhost:${port}/docs`);
}
bootstrap();
