import { BindingTargetType, Environment } from "@app/shared/enums/api-engine-svc.enums";

export class SchemaBinding {

    schemaId:string;
    bindingContext:string;
    bindingTargetId:BindingTargetType;
    bindingTargetType:string;
    environment:Environment;
    versionPinned?:string;
    apiEngineKeyValueStoreId?:string;
    isActive:boolean;
    isDeleted:boolean;
}