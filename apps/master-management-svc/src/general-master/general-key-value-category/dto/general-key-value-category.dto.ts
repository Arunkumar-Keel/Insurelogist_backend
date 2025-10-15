import { PartialType } from "@nestjs/swagger";

export class CreateGeneralKeyValueCategoryDto {
 
  categoryName: string;
  iplIdFormat:string;
  description: string;
  parentId:string;
  active: boolean;
}
export class UpdateGeneralKeyValueCategoryDto extends PartialType(CreateGeneralKeyValueCategoryDto) {}
