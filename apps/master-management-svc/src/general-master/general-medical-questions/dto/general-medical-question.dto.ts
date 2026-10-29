import { IsString, IsOptional, IsBoolean, IsObject } from 'class-validator';

export class CreateGeneralMedicalQuestionDto {
  @IsOptional()
  @IsString()
  parentId?: string;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  questionType: string;

  @IsString()
  dataType: string;

  @IsOptional()
  @IsObject()
  config?: any;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateGeneralMedicalQuestionDto extends CreateGeneralMedicalQuestionDto {
  @IsString()
  id: string;
}

export class ListGeneralMedicalQuestionsDto {
  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;

  @IsOptional()
  @IsString()
  searchTerm?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsString()
  parentId?: string;

  @IsOptional()
  rootOnly?: boolean; // When true, returns only parent questions (parentId === null)
}
