export interface InsurerQuestionGeneralMap {
  id: string;
  iQuestionId: string;
  gQuestionId: string;
  isPrimary: boolean;
  sortOrder: number;
  transformRule?: Record<string, any> | string | null;
  isActive: boolean;
}

export interface InsurerMedicalQuestionLink {
  id: string;
  parentId: string;
  childId: string;
  sortOrder: number;
  isMandatory: boolean;
  condition?: Record<string, any> | string | null;
  isActive: boolean;
}

export interface InsurerOptionMap {
  id: string;
  iQuestionId: string;
  gOptionId?: string | null;
  insurerOptionCode: string;
  insurerOptionLabel?: string | null;
  sortOrder: number;
  isDefault: boolean;
  isActive: boolean;
}

export interface InsurerMedicalQuestionMap {
  id: string;
  gProductId: string;
  gSubProductId?: string | null;
  iPlanVariantId?: string | null;
  iQuestionId: string;
  scopeKey?: string;
  sortOrder: number;
  isMandatory?: boolean | null;
  applicabilityRule?: Record<string, any> | string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface InsurerMedicalQuestion {
  id: string;
  gInsurerId: string;
  gQuestionId?: string;
  insurerQuestionCode: string;
  insurerQuestionText?: string | null;
  isMandatory: boolean;
  isRepeatable?: boolean;
  validation?: Record<string, any> | string | null;
  config?: Record<string, any> | string | null;
  version?: string;
  effectiveFrom?: Date | string | null;
  effectiveTo?: Date | string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  generalMaps?: InsurerQuestionGeneralMap[];
  childLinks?: InsurerMedicalQuestionLink[];
  parentLinks?: InsurerMedicalQuestionLink[];
  optionMaps?: InsurerOptionMap[];
  mappings?: InsurerMedicalQuestionMap[];
}

