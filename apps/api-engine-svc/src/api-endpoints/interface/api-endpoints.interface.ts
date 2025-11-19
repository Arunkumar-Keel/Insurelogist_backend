export class ApiEndPoint{
    id:string;
    apiRegistryId:string;
    environment:string;
    endpointUrl:string;
    protocol:string;
    wsdlUrl?:string;
    graphqlSchemaLocation?:string;
    openapiSpecUrl?:string;
    webhookUrl?:string;
    operationsConfig?: Record<string, any>;
    authType?:string;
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