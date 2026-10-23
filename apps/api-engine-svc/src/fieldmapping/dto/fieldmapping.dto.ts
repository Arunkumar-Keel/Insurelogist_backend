import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";

export class CreateFieldMappingDto {
    fieldId?: string;
    iRegistryId: string;
    apiCategoryId: string;
    mappingConfig: Record<string, any>;
    externalFieldPath?: string;
    dataDirectionId: string ;
    transformFnId?: string;
    version: string;
    isActive?: boolean;
    isExternalOnlyField?:boolean;
    gSubProductId?: string;
    iPlanVariantId?: string;
}


export class UpdateFieldMappingDto extends PartialType(CreateFieldMappingDto){}
   



export class ListFieldMappingDto extends PaginationDto{
  fieldId?: string;
  iRegistryId?: string;
  apiCategoryId?: string;
  transformFnId?: string;
 dataDirectionId?:string;

}



