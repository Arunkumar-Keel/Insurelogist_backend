import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProtocol, GraphqlOperationType, HttpMethod } from "@app/shared/enums/api-engine-svc.enums";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsBoolean, IsEnum, IsObject, IsOptional, IsString } from "class-validator";

export class CreateApiOperationDto {

    @ApiProperty({
        description: 'ID of the API registry this operation belongs to',
        example: 'reg_9876543210'
    })
    @IsString()
    apiRegistryId: string;

    @ApiProperty({
        description: 'ID of the API endpoint this operation belongs to',
        example: 'ep_1122334455'
    })
    @IsString()
    apiEndpointId: string;

    @ApiProperty({
        description: 'Unique operation code',
        example: 'CREATE_USER'
    })
    @IsString()
    operationCode: string;

    @ApiProperty({
        description: 'ID of the API category',
        example: 'cat_001'
    })
    @IsString()
    apiCategoryId: string;

    @ApiProperty({
        description: 'Protocol used by the API operation',
        example: "rest"
    })
    @IsEnum(ApiProtocol)
    @IsString()
    protocol: ApiProtocol;

    @ApiProperty({
        description: 'HTTP method for this operation',
        example: "GET"
    })
    @IsEnum(HttpMethod)
    @IsString()
    httpMethod: HttpMethod;

    @ApiProperty({
        description: 'GraphQL operation type',
        example: "query"
    })
    @IsEnum(GraphqlOperationType)
    @IsString()
    graphqlOperationType: GraphqlOperationType;

    @ApiPropertyOptional({
        description: 'SOAP action if protocol is SOAP',
        example: 'urn:createUser'
    })
    @IsString()
    soapAction?: string;

    @ApiPropertyOptional({
        description: 'Path template for the operation',
        example: '/users/create'
    })
    @IsString()
    pathTemplate?: string;

    @ApiPropertyOptional({
        description: 'Request schema ID',
        example: 'schema_001'
    })
    @IsString()
    requestSchemaId?: string;
    @ApiPropertyOptional({
        description: 'Response schema ID',
        example: 'schema_001'
    })
   @IsString()
    responseSchemaId?: string;

    @ApiPropertyOptional({
        description: 'Notification schema ID',
        example: 'notif_001'
    })
    @IsString()
    notificationSchemaId?: string;

    @ApiPropertyOptional({
        description: 'Headers configuration',
        example: { Authorization: 'Bearer <token>', 'Content-Type': 'application/json' }
    })
    @IsObject()
    headersConfig?: string;

    @ApiPropertyOptional({
        description: 'Example payload for this operation',
        example: { name: 'John Doe', email: 'john@example.com', password: 'secret' }
    })
    @IsObject()
    payloadExample?: string;

    @ApiProperty({
        description: 'Version of the operation',
        example: '1.0.0'
    })
    @IsString()
    version: string;

    @ApiProperty({
        description: 'Indicates if the operation is active',
        example: true
    })
    @IsBoolean()
    @IsOptional()
    isActive: boolean;


}

export class UpdateApiOperationDto {
    @ApiPropertyOptional({
        description: 'ID of the API registry this operation belongs to',
        example: 'reg_9876543210',
    })
    @IsOptional()
    @IsString()
    apiRegistryId?: string;

    @ApiPropertyOptional({
        description: 'ID of the API endpoint this operation belongs to',
        example: 'ep_1122334455',
    })
    @IsOptional()
    @IsString()
    apiEndpointId?: string;

    @ApiPropertyOptional({
        description: 'Unique operation code',
        example: 'CREATE_USER',
    })
    @IsOptional()
    @IsString()
    operationCode?: string;

    @ApiPropertyOptional({
        description: 'ID of the API category',
        example: 'cat_001',
    })
    @IsOptional()
    @IsString()
    apiCategoryId?: string;

    @ApiPropertyOptional({
        description: 'Protocol used by the API operation',
        example: 'rest',
    })
    @IsOptional()
    @IsEnum(ApiProtocol)
    protocol?: ApiProtocol;

    @ApiPropertyOptional({
        description: 'HTTP method for this operation',
        example: 'GET',
    })
    @IsOptional()
    @IsEnum(HttpMethod)
    httpMethod?: HttpMethod;

    @ApiPropertyOptional({
        description: 'GraphQL operation type',
        example: 'query',
    })
    @IsOptional()
    @IsEnum(GraphqlOperationType)
    graphqlOperationType?: GraphqlOperationType;

    @ApiPropertyOptional({
        type: String,
        description: 'SOAP action if protocol is SOAP',
        example: 'urn:createUser',
    })
    @IsOptional()
    @IsString()
    soapAction?: string;

    @ApiPropertyOptional({
        type: String,
        description: 'Path template for the operation',
        example: '/users/create',
    })
    @IsOptional()
    @IsString()
    pathTemplate?: string;

    @ApiPropertyOptional({
        type: String,
        description: 'Request schema ID',
        example: 'schema_001',
    })
    @IsOptional()
    @IsString()
    requestSchemaId?: string;
    @ApiPropertyOptional({
        description: 'Response schema ID',
        example: 'schema_001'
    })
    @IsOptional()
    @IsString()
    responseSchemaId?: string;

    @ApiPropertyOptional({
        type: String,
        description: 'Notification schema ID',
        example: 'notif_001',
    })
    @IsOptional()
    @IsString()
    notificationSchemaId?: string;

    @ApiPropertyOptional({
        type: Object,
        description: 'Headers configuration',
        example: { Authorization: 'Bearer <token>', 'Content-Type': 'application/json' },
    })
    @IsOptional()
    @IsObject()
    headersConfig?: string;

    @ApiPropertyOptional({
        type: Object,
        description: 'Example payload for this operation',
        example: { name: 'John Doe', email: 'john@example.com', password: 'secret' },
    })
    @IsOptional()
    @IsObject()
    payloadExample?: string;

    @ApiPropertyOptional({
        type: String,
        description: 'Version of the operation',
        example: '1.0.0',
    })
    @IsOptional()
    @IsString()
    version?: string;

    @ApiPropertyOptional({
        type: Boolean,
        description: 'Indicates if the operation is active',
        example: true,
    })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;
}


export class ListApiOperationDto extends PaginationDto {
    @ApiPropertyOptional({
        description: 'ID of the API registry this operation belongs to',
    })
    @IsOptional()
    @IsString()
    apiRegistryId?: string;

    @ApiPropertyOptional({
        description: 'ID of the API endpoint this operation belongs to',
    })
    @IsOptional()
    @IsString()
    apiEndpointId?: string;

    @ApiPropertyOptional({
        description: 'Unique operation code',
        example: 'CREATE_USER',
    })
    @IsOptional()
    operationCode?: string;

    @ApiPropertyOptional({
        description: 'ID of the API category',
    })
    @IsOptional()
    @IsString()
    apiCategoryId?: string;



    @ApiPropertyOptional({
        description: 'Request schema ID',
    })
    @IsOptional()
    @IsString()
    requestSchemaId?: string;

    @ApiPropertyOptional({
        description: 'Notification schema ID',
    })
    @IsOptional()
    @IsString()
    notificationSchemaId?: string;



    @ApiPropertyOptional({
        type: String,
        description: 'Version of the operation',
        example: '1.0.0',
    })
    @IsOptional()
    @IsString()
    version?: string;


}