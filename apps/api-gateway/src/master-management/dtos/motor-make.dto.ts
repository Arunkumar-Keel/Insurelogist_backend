export class CreateMakeDto {
  iplMakeId: string;
  name: string;
  logo?: string;
  iplVehicleCategory: string;
  status?: boolean;
}

export class UpdateMakeDto {
  name?: string;
  logo?: string;
  iplVehicleCategory?: string;
  status?: boolean;
}
