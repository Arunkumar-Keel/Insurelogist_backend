
import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { Prisma ,SchemaType,CompatibilityMode} from "@prisma/client-api-engine";



export class CreateSchemaDto {
  name: string;
  lobId: string;
  apiCategoryId?: string;
  schemaType: SchemaType;
  version: string;
  jsonSchema: Prisma.JsonValue;
  compatibilityMode?: CompatibilityMode = CompatibilityMode.backward;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive?: boolean ;

}

export class UpdateSchemaDto {
  id:string;
  name: string;
  lobId: string;
  apiCategoryId?: string;
  schemaType: SchemaType;
  version: string;
  jsonSchema: Prisma.JsonValue;
  compatibilityMode?: CompatibilityMode = CompatibilityMode.backward;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive?: boolean ;

}

export class ListSchemaDto extends PaginationDto {
    apiCategoryId?: string;

}