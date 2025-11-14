import { ApiProtocol, GraphqlOperationType, HttpMethod } from "@app/shared/enums/api-engine-svc.enums";

export class ApiOperationValue{
    id:string;
    apiRegistryId:string;
    apiEndpointId:string;
    operationCode:string;
    apiCategoryId:string;
    protocol:ApiProtocol;
    httpMethod:HttpMethod;
    graphqlOperationType:GraphqlOperationType
    soapAction?:string;
    pathTemplate?:string;
    requestSchemaId?:string;
    responseSchemaId?:string;
    notificationSchemaId?:string;
    headersConfig?:Record<string, any>;
    payloadExample?:Record<string, any>;
    version:string;
    isActive:boolean;
    isDeleted:boolean;
    createdBy?:string;
    updatedBy?:string;
    deletedBy?:string;
    createdAt:Date
    updatedAt:Date
    deletedAt:Date
}