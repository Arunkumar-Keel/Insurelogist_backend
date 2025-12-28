
export class ApiOperationValue{
    id:string;
    apiRegistryId:string;
    apiEndpointId:string;
    operationCode:string;
    apiCategoryId:string;
    protocolId:string;
    httpMethodId:string;
    graphqlOperationTypeId:string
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
export class ApiOperationRelation extends ApiOperationValue{
     apiRegistry?: {
        id: string;
        isDeleted: boolean;
    };
    endpoint?: {
        id: string;
        isDeleted: boolean;
    };
      requestSchema?: {
        id: string;
        isDeleted: boolean;
    };
          responseSchema?: {
        id: string;
        isDeleted: boolean;
    };
          notificationSchema?: {
        id: string;
        isDeleted: boolean;
    };
    protocol?: {
        id: string;
        isDeleted: boolean;
    };
    apiCategory?: {
        id: string;
        isDeleted: boolean;
    };
    httpMethod?: {
        id: string;
        isDeleted: boolean;
    };
     graphqlOperationType?: {
        id: string;
        isDeleted: boolean;
    };
}