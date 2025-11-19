import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProtocol, AuthType, Environment } from "@app/shared/enums/api-engine-svc.enums";
import { Transform } from "class-transformer";
import { IsOptional } from "class-validator";

export class CreateApiEndPointDto {
  apiRegistryId: string;
  environment: Environment;
  endpointUrl: string;
  protocol: ApiProtocol;
  wsdlUrl?: string;
  graphqlSchemaLocation?: string;
  openapiSpecUrl?: string;
  webhookUrl?: string;
   @IsOptional()
      @Transform(({ value }) => {
          if (!value) return {};
          if (typeof value === "string") {
              try {
                  return JSON.parse(value);
              } catch {
                  return {};
              }
          }
          if (typeof value === "object") {
              return value;
          }
          return {};
      })
  operationsConfig?: Record<string, any>;
  authType?: AuthType;
    @IsOptional()
      @Transform(({ value }) => {
          if (!value) return {};
          if (typeof value === "string") {
              try {
                  return JSON.parse(value);
              } catch {
                  return {};
              }
          }
          if (typeof value === "object") {
              return value;
          }
          return {};
      })
  authConfig?: Record<string, any>;
  timeoutMs: number;
    @IsOptional()
      @Transform(({ value }) => {
          if (!value) return {};
          if (typeof value === "string") {
              try {
                  return JSON.parse(value);
              } catch {
                  return {};
              }
          }
          if (typeof value === "object") {
              return value;
          }
          return {};
      })
  rateLimitConfig?: Record<string, any>;
    @IsOptional()
      @Transform(({ value }) => {
          if (!value) return {};
          if (typeof value === "string") {
              try {
                  return JSON.parse(value);
              } catch {
                  return {};
              }
          }
          if (typeof value === "object") {
              return value;
          }
          return {};
      })
  retryPolicy?: Record<string, any>;
  isActive: boolean;
}

export class UpdateApiEndPointDto extends(CreateApiEndPointDto) {}

export class ListApiEndPointDto extends PaginationDto{
      apiRegistryId: string;

}
