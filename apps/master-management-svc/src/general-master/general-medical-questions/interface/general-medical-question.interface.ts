export interface GeneralQuestionOption {
  id: string;
  questionId: string;
  code: string;
  label: string;
  sortOrder: number;
  isActive: boolean;
  isDeleted: boolean;
}

export interface GeneralMedicalQuestionMap {
  id: string;
  parentId: string;
  childId: string;
  sortOrder: number;
  isMandatory: boolean;
  condition?: Record<string, any> | string | null;
  isActive: boolean;
  isDeleted: boolean;
  child?: GeneralMedicalQuestion;
  parent?: GeneralMedicalQuestion;
}

export interface GeneralMedicalQuestion {
  id: string;
  code: string;
  parentId?: string | null;
  title: string;
  description?: string | null;
  category: string;
  scope: string;
  questionType: string;
  dataType: string;
  isRepeatable: boolean;
  validation?: Record<string, any> | string | null;
  applicabilityRule?: Record<string, any> | string | null;
  config?: Record<string, any> | string | null;
  version: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  deletedAt?: Date | string | null;
  options?: GeneralQuestionOption[];
  childMaps?: GeneralMedicalQuestionMap[];
  parentMaps?: GeneralMedicalQuestionMap[];
  children?: GeneralMedicalQuestion[];
  parent?: GeneralMedicalQuestion | null;
}

