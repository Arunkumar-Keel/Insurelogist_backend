import { BindingTargetType, Environment } from "@app/shared/enums/api-engine-svc.enums";
import { PartialType } from "@nestjs/mapped-types";

export class CreateSchemaBindingDto {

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
export class UpdateSchemaBindingDto extends PartialType(CreateSchemaBindingDto){}
