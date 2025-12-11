import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { ConfigModule, ConfigService } from "@nestjs/config";

import { BasicTransformService } from "./basic.transform.service";
import { DateTransformService } from "./date-transform.service";
import { ObjectTransformService } from "./object-transform.service";
import { ArrayTransformService } from "./array-transform.service";
import { ApiTransformService } from "./api-transform.service";
import { ValidationTransformService } from "./validation-transform.service";
import { SanitizationService } from "./sanitization.service";
import { CryptoTransformService } from "./crypto-transform.service";
import { InsuranceTransformService } from "./insurance-transform.service";
import { DataTransformerService } from "./data-tranformer.service";

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>("JWT_SECRET") || "your-secret-key",
        signOptions: {
          expiresIn: configService.get<string>("JWT_EXPIRES_IN") || "1h",
        },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    DataTransformerService,
    BasicTransformService,
    DateTransformService,
    ObjectTransformService,
    ArrayTransformService,
    ApiTransformService,
    ValidationTransformService,
    SanitizationService,
    CryptoTransformService,
    InsuranceTransformService
  ],
  exports: [
    DataTransformerService,
    BasicTransformService,
    DateTransformService,
    ObjectTransformService,
    ArrayTransformService,
    ApiTransformService,
    ValidationTransformService,
    SanitizationService,
    CryptoTransformService,
    InsuranceTransformService
  ],
})
export class TransformerModule {}
