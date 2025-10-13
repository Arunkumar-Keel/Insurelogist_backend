import { PartialType } from "@nestjs/swagger";

export class CreateGeneralKeyValueCategoryDto {
 
  categoryName: string;
  iplIdFormat:string;
  description: string;
  active: boolean;
}
export class UpdateGeneralKeyValueCategoryDto extends PartialType(CreateGeneralKeyValueCategoryDto) {}
