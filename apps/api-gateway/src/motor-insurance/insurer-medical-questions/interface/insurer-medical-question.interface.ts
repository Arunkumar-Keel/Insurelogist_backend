export interface InsurerMedicalQuestionMap {
  id: string;
  gProductId: string;
  gSubProductId?: string | null;
  iPlanVariantId?: string | null;
  iQuestionId: string;
  sortOrder: number;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface InsurerMedicalQuestion {
  id: string;
  gInsurerId: string;
  gQuestionId: string;
  insurerQuestionCode: string;
  insurerQuestionText?: string | null;
  isMandatory: boolean;
  config?: Record<string, any> | string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  mappings?: InsurerMedicalQuestionMap[];
}

