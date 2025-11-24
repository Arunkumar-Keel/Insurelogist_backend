export class ApiEndPoint{
    id:string;
    apiRegistryId:string;
    environmentId:string;
    endpointUrl:string;
    protocolId:string;
    wsdlUrl?:string;
    graphqlSchemaLocation?:string;
    openapiSpecUrl?:string;
    webhookUrl?:string;
    operationsConfig?: Record<string, any>;
    authTypeId?:string;
    authConfig?:Record<string, any>;
    timeoutMs:number;
    rateLimitConfig?:Record<string, any>;
    retryPolicy?:Record<string, any>;
    isDeleted:boolean;
    isActive:boolean;
    createdBy:string;
    updatedBy:string;
    deletedBy:string;
    deletedAt:Date;
}