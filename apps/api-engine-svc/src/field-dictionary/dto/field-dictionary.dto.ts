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
