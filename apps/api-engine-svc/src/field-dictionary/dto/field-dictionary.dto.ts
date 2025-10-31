import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { PartialType } from "@nestjs/mapped-types";
import { Prisma } from "@prisma/client-api-engine";

export class FieldDictionaryDto {
  
    name: string;
    label: string;
    dataTypeId?: string;
    constraints?: Prisma.JsonValue;
    widgetTypeId?: string;
    widgetOptions?: Prisma.JsonValue;
    fieldCategoryId?: string;
    isRequired?: boolean;
    gProductId?: string;
    description?: string;
    isActive?: boolean;
}

export class UpdateFieldDictionaryDto extends PartialType(FieldDictionaryDto) { }


export class ListFieldDictionaryDto extends PaginationDto{
  fieldCategoryId?: string;
  gProductId?: string;
  widgetTypeId?: string;
  dataTypeId?: string;
 

}