import { PartialType } from "@nestjs/swagger";
import { IsBoolean, IsString, IsNotEmpty } from "class-validator";

export class CreateGeneralKeyValueCategoryDto {
  @IsString()
  @IsNotEmpty({ message: 'category Name is required' })
  categoryName: string;
  @IsString()
  @IsNotEmpty()
  iplIdFormat:string;
  @IsString()
  @IsNotEmpty({ message: 'description is required' })
  description: string;
  @IsBoolean()
  active: boolean;
}
export class UpdateGeneralKeyValueCategoryDto extends PartialType(CreateGeneralKeyValueCategoryDto) {}
