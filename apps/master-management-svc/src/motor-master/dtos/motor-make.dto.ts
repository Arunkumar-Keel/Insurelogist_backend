export class CreateMakeDto {
  iplMakeId: string;
  name: string;
  logo?: string;
  iplVehicleCategoryId: string;
  status?: boolean;
}

export class UpdateMakeDto {
  name?: string;
  logo?: string;
  iplVehicleCategoryId?: string;
  status?: boolean;
}
