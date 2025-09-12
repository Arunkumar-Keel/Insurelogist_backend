export class CreateMakeDto {
  iplMakeId: string;
  name: string;
  logo?: string;
  iplVehicleCategoryId: string;
  active?: boolean;
}

export class UpdateMakeDto {
  name?: string;
  logo?: string;
  iplVehicleCategoryId?: string;
  active?: boolean;
}
