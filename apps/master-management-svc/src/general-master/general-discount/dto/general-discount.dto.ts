import { PartialType } from "@nestjs/swagger/dist";

export class CreateGeneralDiscountDto {
  name: string;
  description?: string;
  maxLimit?: number;
  autoApply: boolean;
  mandatory: boolean;
  isActive: boolean;
  productId: string;
  // policyTypeId: string;

  policyTypeIds: string[];

  iplPolicyTypeId: string;
  motorCategoryId: string;
  isPreviousPolicy?: boolean;

  config?: Record<string, any>;
}

export class UpdateGeneralDiscountDto extends PartialType(
  CreateGeneralDiscountDto,
) {}

export class ListDiscountDto {
  page: number = 1;
  limit: number = 10;
  name?: string;
  description?: string;
  isActive?: boolean;
  mandatory?: boolean;
  autoApply?: boolean;

  fieldType?: string;
  selectOptions?: any[] | null;
}
