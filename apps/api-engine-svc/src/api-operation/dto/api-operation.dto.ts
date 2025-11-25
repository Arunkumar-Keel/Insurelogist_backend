import { PaginationDto } from "@app/shared/dtos/pagination.dto";

export class CreateApiOperationDto {
    apiRegistryId: string;
    apiEndpointId: string;
    operationCode: string;
    apiCategoryId: string;
    protocolId: string;
    httpMethodId: string;
    graphqlOperationTypeId: string;
    soapAction?: string;
    pathTemplate?: string;
    requestSchemaId?: string;
    responseSchemaId?:string;
    notificationSchemaId?: string;
    headersConfig?: Record<string, any>;
    payloadExample?: Record<string, any>;
    version: string;
    isActive: boolean;


}

export class UpdateApiOperationDto extends (CreateApiOperationDto) {}


export class ListApiOperationDto extends PaginationDto {
    apiRegistryId?: string;
    apiEndpointId?: string;
    operationCode?: string;
    apiCategoryId?: string;
    requestSchemaId?: string;
    notificationSchemaId?: string;
    version?: string;
    protocolId: string;
    httpMethodId: string;
    graphqlOperationTypeId: string;

}