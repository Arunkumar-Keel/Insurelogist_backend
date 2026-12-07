
process.on("unhandledRejection", (reason) => {
  console.error("[API_ENGINE] UNHANDLED REJECTION", reason);
});

process.on("uncaughtException", (error) => {
  console.error("[API_ENGINE] UNCAUGHT EXCEPTION", error);
});

import { NestFactory } from "@nestjs/core";
import { ApiGatewayModule } from "./api-gateway.module";
import { GlobalResponseInterceptor, GlobalExceptionFilter } from "@app/shared";
import { ConfigService } from "@nestjs/config";
import {
  BadRequestException,
  RequestMethod,
  ValidationPipe,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { HttpLoggingInterceptor } from "@app/shared/logger";
import { SwaggerDocumentationConfig } from "./config/swagger/swagger.config";
import * as express from "express";
import { join } from "path";

async function bootstrap() {
  const app = await NestFactory.create(ApiGatewayModule, {
    logger: ["error", "warn"],
    rawBody: true,
  });
  // Ensure URL-encoded bodies (BillDesk callbacks) are parsed correctly
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));
  const configService = app.get(ConfigService);

const rawOrigins = configService.get<string>("ALLOWED_ORIGINS");
  const origins =
    rawOrigins && rawOrigins.trim().length > 0
      ? rawOrigins.split(",").map((o) => o.trim())
      : ["http://localhost:3000","http://localhost:3001","http://localhost:3002"];

  // app.enableCors({
  //   origin: origins,
  //   credentials: true,
  //   maxAge: 3600,
  // });
app.enableCors({
  origin: true,
  credentials: true,
});

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        // enableImplicitConversion: true,
      },
      exceptionFactory: (errors) => {
        const detailedErrors = errors.map((err) => ({
          property: err.property,
          constraints: err.constraints,
          children: err.children,
        }));
        return new BadRequestException({
          message: "Validation failed",
          errors: detailedErrors,
        });
      },
    }),
  );

  app.useGlobalInterceptors(app.get(HttpLoggingInterceptor));

  const reflector = app.get(Reflector);
  app.useGlobalInterceptors(new GlobalResponseInterceptor(reflector));

  app.useGlobalFilters(new GlobalExceptionFilter());

  app.use("/uploads", express.static(join(process.cwd(), "uploads")));

  app.setGlobalPrefix("api/v1", {
    exclude: [
      { path: "/", method: RequestMethod.GET },
      { path: "uploads/*path", method: RequestMethod.ALL }
    ],
  });

  const port = configService.get<number>("PORT") ?? 3000;

  SwaggerDocumentationConfig.setupSwagger(app, configService);

  app.enableShutdownHooks();

  const server = await app.listen(port);
  if (server && typeof server.setTimeout === 'function') {
    server.setTimeout(1800000); // 15 minutes for large bulk uploads
  }
  console.log(`API Gateway running at http://localhost:${port}`);
  console.log(`Swagger url: http://localhost:${port}/docs`);
}
bootstrap();
