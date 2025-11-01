import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { Transform } from "class-transformer";
import { Prisma } from "@prisma/client-api-engine";
import { PartialType } from "@nestjs/mapped-types";

export enum DataDirection {
    REQUEST = "request",
    RESPONSE = "response",
    BOTH = "both",
}

export class CreateFieldMappingDto {
    fieldId: string;
    iRegistryId: string;
    apiCategoryId: string;
    mappingConfig?: Prisma.JsonValue;
    externalFieldPath?: string;
    dataDirection: DataDirection;
    transformFnId?: string;
    version: string;
    isActive?: boolean;
}


export class UpdateFieldMappingDto extends PartialType(CreateFieldMappingDto){}
   



export class ListFieldMappingDto extends PaginationDto{
  fieldId?: string;
  iRegistryId?: string;
  apiCategoryId?: string;
  transformFnId?: string;
 

}



