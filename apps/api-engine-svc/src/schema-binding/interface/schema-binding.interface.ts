
export class SchemaBinding {
    id:string;
    schemaId:string;
    bindingContextId:string;
    bindingTargetId:string;
    bindingTargetTypeId:string;
    environmentId:string;
    versionPinned?:string;
    apiEngineKeyValueStoreId?:string;
    isActive:boolean;
    isDeleted:boolean;
    createdBy:string;
    updatedBy:string;
    deletedAt?:Date;
    updatedAt?:Date;
}