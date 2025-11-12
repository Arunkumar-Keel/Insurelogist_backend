
export class SchemaBinding {
    id:string;
    schemaId:string;
    bindingContext:string;
    bindingTargetId:string;
    bindingTargetType:string;
    environment:string;
    versionPinned?:string;
    apiEngineKeyValueStoreId?:string;
    isActive:boolean;
    isDeleted:boolean;
    createdBy:string;
    updatedBy:string;
    deletedAt?:Date;
    updatedAt?:Date;
}