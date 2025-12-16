import { PaginationDto } from "@app/shared/dtos/pagination.dto";

export class ListTransformFnDictionaryDto extends PaginationDto {
  category?: string;
  code?: string;
   
}