export class CreateVariantDto {
  iplVariantId: string;
  name: string;
  iplVehicleCategory: string;
  iplModelId: string;
  launchYear?: number;
}

export class UpdateVariantDto {
  name?: string;
  iplVehicleCategory?: string;
  iplModelId?: string;
  launchYear?: number;
  status?: boolean;
}
