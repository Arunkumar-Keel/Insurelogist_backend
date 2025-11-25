import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { BindingTargetType, Environment } from "@app/shared/enums/api-engine-svc.enums";
import { PartialType } from "@nestjs/mapped-types";

export class CreateSchemaBindingDto {

    schemaId:string;
    bindingContextId:string;
    bindingTargetId:BindingTargetType;
    bindingTargetTypeId:string;
    environmentId:Environment;
    versionPinned?:string;
    apiEngineKeyValueStoreId?:string;
    isActive:boolean;
    isDeleted:boolean;
}
export class UpdateSchemaBindingDto extends PartialType(CreateSchemaBindingDto){}

export class ListSchemaBindingDto extends PaginationDto{
 schemaId?:string;
apiEngineKeyValueStoreId?:string;
bindingContextId?:string;
bindingTargetId?:string;
environmentId?:string;
bindingTargetTypeId?:string;
}