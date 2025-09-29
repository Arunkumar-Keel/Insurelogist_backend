export class CreatePreviousInsurerMasterDto {
  iplInsurerId: string;
  iplPrevInsId?: string;
  prevInsurerName: string;
  prevInsId: string;
  iplBusinessTypeId: string;
  active?: boolean;
  deleted?: boolean;
  createdBy?: string;
}

export class UpdatePreviousInsurerMasterDto {
  iplPrevInsId?: string;
  prevInsurerName?: string;
  prevInsId?: string;
  iplBusinessTypeId?: string;
  active?: boolean;
  deleted?: boolean;
  updatedBy?: string;
}
