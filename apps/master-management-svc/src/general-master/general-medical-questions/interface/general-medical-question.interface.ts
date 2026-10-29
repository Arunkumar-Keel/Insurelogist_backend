export interface GeneralMedicalQuestion {
  id: string;
  parentId?: string | null;
  title: string;
  description?: string | null;
  questionType: string;
  dataType: string;
  config?: Record<string, any> | string | null;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  deletedBy?: string | null;
  createdAt?: Date | string;
  updatedAt?: Date | string;
  deletedAt?: Date | string | null;
  children?: GeneralMedicalQuestion[];
  parent?: GeneralMedicalQuestion | null;
}

