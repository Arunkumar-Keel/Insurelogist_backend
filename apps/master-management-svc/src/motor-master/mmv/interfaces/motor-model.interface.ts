export interface VehicleModel {
  id: string;
  name: string;
  motorMakeId: string;
  motorCategoryId?: string;
  isDeleted: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;


}
