export class CreateModelDto {
  iplModelId: string;
  name: string;
  iplVehicleCategory: string;
  iplMakeId: string;
}

export class UpdateModelDto {
  name?: string;
  iplVehicleCategory?: string;
  iplMakeId?: string;
  status?: boolean;
}
