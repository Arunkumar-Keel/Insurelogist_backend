
import { PaginationDto } from "@app/shared/dtos/pagination.dto";
import { CompatibilityMode} from "@prisma/client-api-engine";



export class CreateSchemaDto {
  name: string;
  gProductId:string;
  apiCategoryId?: string;
  schemaTypeId: string;
  version: string;
  jsonSchema: Record<string, any>; ;
  compatibilityMode?: string;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive?: boolean ;

}

export class UpdateSchemaDto {
  id:string;
  name: string;
  gProductId:string;
  apiCategoryId?: string;
  schemaTypeId: string;
  version: string;
  jsonSchema: Record<string, any>;
  compatibilityMode?: CompatibilityMode = CompatibilityMode.backward;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive?: boolean ;

}

export class ListSchemaDto extends PaginationDto {
    apiCategoryId?: string;

}