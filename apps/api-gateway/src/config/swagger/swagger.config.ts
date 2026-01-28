import { INestApplication } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { MasterManagementModule } from "../../master-management/master-management.module";
import { MotorInsuranceModule } from "../../motor-insurance/motor-insurance.module";
import { ApiEngineModule } from "../../api-engine/api-engine.module";
import { InsurelogistModule } from "../../insurelogist/insurelogist.module";
import { OrchestrationModule } from "../../orchestration/orchestration.module";
import { ConfigService } from "@nestjs/config";

export interface SwaggerConfig {
  title: string;
  description: string;
  version: string;
  path: string;
  module: any;
}

export class SwaggerDocumentationConfig {
  private static readonly BASE_PATH = "docs";
  // static readonly SERVERS = [
  //   { url: "http://localhost:3000", description: "Local Development" },
  //   { url: "https://ipldevbk.athithishala.com/", description: "Development" },
  //   { url: "https://iplbk.keelistest.in/", description: "Testing" },
  // ];
  private static readonly SERVICE_CONFIGS: SwaggerConfig[] = [
    {
      title: "Master Management Service",
      description: "Base master data management APIs",
      version: "1.8",
      path: "master-management",
      module: MasterManagementModule,
    },
    {
      title: "Motor Insurance Service",
      description: "Motor insurance APIs",
      version: "1.8",
      path: "motor-insurance",
      module: MotorInsuranceModule,
    },
    {
      title: "Api Engine Service",
      description: "Api Engine APIs",
      version: "1.1",
      path: "api-engine",
      module: ApiEngineModule,
    },
    {
      title: "Insurelogist Service",
      description: "Insurelogist APIs",
      version: "1.1",
      path: "insurelogist",
      module: InsurelogistModule,
    },
    {
      title: "orchestration Service",
      description: "Orchestration APIs",
      version: "1.1",
      path: "orchestration",
      module: OrchestrationModule,
    },
  ];

  static applyServers(builder: any, configService: ConfigService): void {
    builder
      .addServer(configService.get('SWAGGER_LOCAL_URL'), 'Local Development')
      .addServer(configService.get('SWAGGER_DEV_URL'), 'Development')
      .addServer(configService.get('SWAGGER_TEST_URL'), 'Testing');
  }

  static setupSwagger(
    app: INestApplication,
    configService: ConfigService,
  ): void {
    this.createMainDocumentation(app, configService);

    this.SERVICE_CONFIGS.forEach((config) => {
      this.createServiceDocumentation(app, config, configService);
    });
  }

  private static createMainDocumentation(
    app: INestApplication,
    configService: ConfigService,
  ): void {
    const builder = new DocumentBuilder()
      .setTitle("IPL API Gateway")
      .setDescription("REST API → gRPC microservices")
      .setVersion("1.6")
      .addBearerAuth(
        {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
        "access-token",
      );

    this.applyServers(builder, configService);

    const config = builder.build();

    const mainDocument = SwaggerModule.createDocument(app, config);

    SwaggerModule.setup(this.BASE_PATH, app, mainDocument, {
      explorer: true,
      swaggerOptions: {
        urls: this.getSwaggerUrls(),
        persistAuthorization: true,
        docExpansion: "none",
        // filter: true,
        displayRequestDuration: true,
        tagsSorter: "alpha",
        operationsSorter: "alpha",
      },
      customSiteTitle: "IPL API Gateway",
      // customCss: this.getCustomCss(),
      jsonDocumentUrl: `/${this.BASE_PATH}/swagger.json`,
      yamlDocumentUrl: `/${this.BASE_PATH}/swagger.yaml`,
    });
  }

  private static createServiceDocumentation(
    app: INestApplication,
    serviceConfig: SwaggerConfig,
    configService: ConfigService,
  ): void {
    const builder = new DocumentBuilder()
      .setTitle(serviceConfig.title)
      .setDescription(serviceConfig.description)
      .setVersion(serviceConfig.version)
      .addBearerAuth(
        {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
        "access-token",
      );

    this.applyServers(builder, configService);
    const config = builder.build();

    const serviceDocument = SwaggerModule.createDocument(app, config, {
      include: [serviceConfig.module],
      deepScanRoutes: true,
    });

    const servicePath = `${this.BASE_PATH}/${serviceConfig.path}`;
    SwaggerModule.setup(servicePath, app, serviceDocument, {
      explorer: true,
      swaggerOptions: {
        urls: this.getSwaggerUrls(),
        persistAuthorization: true,
        docExpansion: "list",
        // filter: true,
        displayRequestDuration: true,
        tagsSorter: "alpha",
        operationsSorter: "alpha",
      },
      jsonDocumentUrl: `/${servicePath}/swagger.json`,
      yamlDocumentUrl: `/${servicePath}/swagger.yaml`,
      customSiteTitle: `${serviceConfig.title} - API Documentation`,
    });
  }

  private static getSwaggerUrls() {
    return [
      {
        name: "All Services (Main)",
        url: `/${this.BASE_PATH}/swagger.json`,
      },
      ...this.SERVICE_CONFIGS.map((config) => ({
        name: `${config.title}`,
        url: `/${this.BASE_PATH}/${config.path}/swagger.json`,
      })),
    ];
  }

  private static getCustomCss(): string {
    return `
      .swagger-ui .topbar { 
        background-color: #2c3e50; 
      }
      .swagger-ui .topbar .download-url-wrapper { 
        display: none; 
      }
      .swagger-ui .info { 
        margin: 20px 0; 
      }
      .swagger-ui .info .title { 
        color: #2c3e50; 
      }
      .swagger-ui .scheme-container {
        background: #f7f7f7;
        padding: 15px;
        border-radius: 4px;
      }
    `;
  }

  //for cicd
  static async exportSwaggerSpecs(app: INestApplication): Promise<void> {
    const fs = await import("fs");
    const path = await import("path");

    const docsDir = path.join(process.cwd(), "swagger-output");
    if (!fs.existsSync(docsDir)) {
      fs.mkdirSync(docsDir, { recursive: true });
    }

    for (const serviceConfig of this.SERVICE_CONFIGS) {
      const config = new DocumentBuilder()
        .setTitle(serviceConfig.title)
        .setDescription(serviceConfig.description)
        .setVersion(serviceConfig.version)
        .build();

      const document = SwaggerModule.createDocument(app, config, {
        include: [serviceConfig.module],
      });

      const fileName = `${serviceConfig.path}.swagger.json`;
      const filePath = path.join(docsDir, fileName);

      fs.writeFileSync(filePath, JSON.stringify(document, null, 2));
      console.log(`Exported: ${fileName}`);
    }
  }
}
