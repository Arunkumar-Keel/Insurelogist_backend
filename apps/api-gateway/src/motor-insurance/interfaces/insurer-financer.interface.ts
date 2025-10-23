export interface InsurerFinancer {
  id: string;
  gInsurerId: string;
  gFinancerId: string;
  code: string;
  name: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}
