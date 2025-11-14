import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { ApiProtocol, GraphqlOperationType, HttpMethod } from "@app/shared/enums/api-engine-svc.enums";

export class CreateApiOperationDto {

   
    apiRegistryId: string;
    apiEndpointId: string;
    operationCode: string;
    apiCategoryId: string;
    protocol: string;
    httpMethod: string;
    graphqlOperationType: string;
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


}