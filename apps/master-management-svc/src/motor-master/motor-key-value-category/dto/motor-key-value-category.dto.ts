import { PartialType } from "@nestjs/swagger";

export class CreateKeyValueCategoryDto {
  categoryName: string;
  iplIdFormat:string;
  description: string;
  parentId:string;
  active: boolean;
}
export class UpdateKeyValueCategoryDto extends PartialType(CreateKeyValueCategoryDto) {}
