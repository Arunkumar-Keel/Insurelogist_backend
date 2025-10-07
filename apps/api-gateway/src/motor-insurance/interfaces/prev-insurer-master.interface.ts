export interface InsurerPreviousInsurer {
  id: string;
  iplInsurerId: string;
  iplPrevInsId: string;
  prevInsurerName: string;
  prevInsId: string;
  iplBusinessTypeId: string;
  active: boolean;
  deleted: boolean;
  createdBy?: string;
  updatedBy?: string;
}