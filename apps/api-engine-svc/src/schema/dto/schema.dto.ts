
import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";



export class CreateSchemaDto {
  name: string;
  gProductId:string;
  gSubProductId?:string;
  apiCategoryId?: string;
  schemaTypeId: string;
  version: string;
  jsonSchema: Record<string, any>;
  compatibilityModeId?: string;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive?: boolean ;

}

export class UpdateSchemaDto extends PartialType (CreateSchemaDto){}

export class ListSchemaDto extends PaginationDto {
    apiCategoryId?: string;
    compatibilityModeId?:string;
    schemaTypeId?:string;
    gProductId?:string;

}