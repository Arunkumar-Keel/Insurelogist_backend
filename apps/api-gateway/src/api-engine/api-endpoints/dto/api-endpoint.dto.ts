import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProtocol, AuthType, Environment } from '@app/shared/enums/api-engine-svc.enums';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsBoolean, IsObject, IsEnum } from 'class-validator';

export class CreateApiEndPointDto {
 
  @ApiProperty({ description: 'ID of the associated API registry', example: 'api_987654' })
  @IsString()
  apiRegistryId: string;

  @ApiProperty({ description: 'Environment (DEV, QA, PROD)', example:'dev' })
  @IsEnum(Environment)
  environment: Environment;

  @ApiProperty({ description: 'URL of the endpoint', example: 'https://api.dev.example.com/v1/users' })
  @IsString()
  endpointUrl: string;

  @ApiProperty({ description: 'Protocol type', example: 'rest' })
  @IsEnum(ApiProtocol)
  protocol: ApiProtocol;

  @ApiPropertyOptional({ description: 'WSDL URL if SOAP protocol', example: 'https://api.dev.example.com/service?wsdl' })
  @IsOptional()
  @IsString()
  wsdlUrl?: string;

  @ApiPropertyOptional({ description: 'GraphQL schema location', example: 'https://api.dev.example.com/graphql/schema' })
  @IsOptional()
  @IsString()
  graphqlSchemaLocation?: string;

  @ApiPropertyOptional({ description: 'OpenAPI spec URL', example: 'https://api.dev.example.com/openapi.json' })
  @IsOptional()
  @IsString()
  openapiSpecUrl?: string;

  @ApiPropertyOptional({ description: 'Webhook URL', example: 'https://hooks.example.com/webhook' })
  @IsOptional()
  @IsString()
  webhookUrl?: string;

  @ApiPropertyOptional({
    description: 'Operations configuration',
    example: {
      getUsers: { method: 'GET', path: '/users' },
      createUser: { method: 'POST', path: '/users' }
    }
  })
  @IsOptional()
  @IsObject()
  operationsConfig?: string;

  @ApiPropertyOptional({ description: 'Authentication type', example: 'basic' })
  @IsOptional()
  @IsEnum(AuthType)
  authType?: AuthType;

  @ApiPropertyOptional({
    description: 'Authentication configuration details',
    example: {
      clientId: 'abc123',
      clientSecret: 'secretXYZ',
      tokenUrl: 'https://auth.example.com/oauth/token'
    }
  })
  @IsOptional()
  @IsObject()
  authConfig?: string;

  @ApiProperty({ description: 'Timeout in milliseconds', example: 5000 })
  @IsOptional()
  @IsNumber()
  timeoutMs: number;

  @ApiPropertyOptional({
    description: 'Rate limit configuration',
    example: { maxRequests: 1000, perMilliseconds: 60000 }
  })
  @IsOptional()
  @IsObject()
  rateLimitConfig?: string;

  @ApiPropertyOptional({
    description: 'Retry policy configuration',
    example: { maxRetries: 3, backoffStrategy: 'exponential' }
  })
  @IsOptional()
  @IsObject()
  retryPolicy?: string;

  

  @ApiProperty({ description: 'Active status of the endpoint', example: true })
 @IsOptional()
  @IsBoolean()
  isActive: boolean;
}


export class UpdateApiEndPointDto {

  @ApiPropertyOptional({ description: 'ID of the associated API registry', example: 'api_987654' })
  @IsOptional()
  @IsString()
  apiRegistryId?: string;

  @ApiPropertyOptional({ description: 'Environment (DEV, QA, PROD)', example: 'dev' })
  @IsOptional()
  @IsEnum(Environment)
  environment?: Environment;

  @ApiPropertyOptional({ description: 'URL of the endpoint', example: 'https://api.dev.example.com/v1/users' })
  @IsOptional()
  @IsString()
  endpointUrl?: string;

  @ApiPropertyOptional({ description: 'Protocol type', example: 'rest' })
  @IsOptional()
  @IsEnum(ApiProtocol)
  protocol?: ApiProtocol;

  @ApiPropertyOptional({ description: 'WSDL URL if SOAP protocol', example: 'https://api.dev.example.com/service?wsdl' })
  @IsOptional()
  @IsString()
  wsdlUrl?: string;

  @ApiPropertyOptional({ description: 'GraphQL schema location', example: 'https://api.dev.example.com/graphql/schema' })
  @IsOptional()
  @IsString()
  graphqlSchemaLocation?: string;

  @ApiPropertyOptional({ description: 'OpenAPI spec URL', example: 'https://api.dev.example.com/openapi.json' })
  @IsOptional()
  @IsString()
  openapiSpecUrl?: string;

  @ApiPropertyOptional({ description: 'Webhook URL', example: 'https://hooks.example.com/webhook' })
  @IsOptional()
  @IsString()
  webhookUrl?: string;

  @ApiPropertyOptional({
    description: 'Operations configuration',
    example: {
      getUsers: { method: 'GET', path: '/users' },
      createUser: { method: 'POST', path: '/users' }
    }
  })
  @IsOptional()
  @IsObject()
  operationsConfig?: string;

  @ApiPropertyOptional({ description: 'Authentication type', example: 'basic' })
  @IsOptional()
  @IsEnum(AuthType)
  authType?: AuthType;

  @ApiPropertyOptional({
    description: 'Authentication configuration details',
    example: {
      clientId: 'abc123',
      clientSecret: 'secretXYZ',
      tokenUrl: 'https://auth.example.com/oauth/token'
    }
  })
  @IsOptional()
  @IsObject()
  authConfig?:string;

  @ApiPropertyOptional({ description: 'Timeout in milliseconds', example: 5000 })
  @IsOptional()
  @IsNumber()
  timeoutMs?: number;

  @ApiPropertyOptional({
    description: 'Rate limit configuration',
    example: { maxRequests: 1000, perMilliseconds: 60000 }
  })
  @IsOptional()
  @IsObject()
  rateLimitConfig?: string;

  @ApiPropertyOptional({
    description: 'Retry policy configuration',
    example: { maxRetries: 3, backoffStrategy: 'exponential' }
  })
  @IsOptional()
  @IsObject()
  retryPolicy?: string;


  @ApiPropertyOptional({ description: 'Active status of the endpoint', example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListApiEndPointDto extends PaginationDto {
 @ApiPropertyOptional({ description: 'ID of the associated API registry'})
  @IsOptional()
  @IsString()
  apiRegistryId?: string;
}
