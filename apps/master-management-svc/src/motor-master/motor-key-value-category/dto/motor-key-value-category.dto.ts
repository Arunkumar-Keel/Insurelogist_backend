import { PartialType } from "@nestjs/swagger";
import { IsBoolean, IsString, IsNotEmpty } from "class-validator";

export class CreateKeyValueCategoryDto {
  categoryName: string;
  iplIdFormat:string;
  description: string;
  parentId:string;
  active: boolean;
}
export class UpdateKeyValueCategoryDto extends PartialType(CreateKeyValueCategoryDto) {}
