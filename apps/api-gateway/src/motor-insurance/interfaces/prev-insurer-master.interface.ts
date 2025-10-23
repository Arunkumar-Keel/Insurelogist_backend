export interface InsurerPreviousInsurer {
  id: string;
  gInsurerId: string;
  gPrevInsId: string;
  code: string;
  prevInsurerName: string;
  businessType: string;
  isActive: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
}
