export class CreateModelDto {
  iplModelId: string;
  name: string;
  iplVehicleCategoryId: string;
  motorMakeId: string;
  iplMakeId: string;
}

export class UpdateModelDto {
  name?: string;
  iplVehicleCategoryId?: string;
  iplMakeId?: string;
  active?: boolean;
}
