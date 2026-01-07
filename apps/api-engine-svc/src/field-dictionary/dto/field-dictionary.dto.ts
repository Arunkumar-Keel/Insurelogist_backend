import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";

export class FieldDictionaryDto {
    id:string;
    name: string;
    label: string;
    dataTypeId?: string;
    constraints?: Record<string, any>;
    widgetTypeId?: string;
    widgetOptions?: Record<string, any>;
    fieldCategoryId?: string;
    isRequired?: boolean;
    gProductId: string;
    gSubProductId?:string;
    description?: string;
    isActive?: boolean;
    dataSourceType?:string;
    dataSourceConfig?:Record<string, any>;
}

export class UpdateFieldDictionaryDto extends PartialType(FieldDictionaryDto) { }


export class ListFieldDictionaryDto extends PaginationDto{
  fieldCategoryId?: string;
  gProductId?: string;
  widgetTypeId?: string;
  dataTypeId?: string;
 

}