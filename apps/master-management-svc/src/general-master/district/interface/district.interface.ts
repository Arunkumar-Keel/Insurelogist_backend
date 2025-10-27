export interface GeneralDistrict {
  id: string;
  stateId: string;
  name: string;
  displayName: string;
  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}