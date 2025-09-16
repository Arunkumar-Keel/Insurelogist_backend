export class CreateVariantDto {
  iplVariantId: string;
  name: string;
  iplVehicleCategoryId: string;
  iplModelId: string;
  launchYear?: number;  
  normalizedMmv: string;
}

export class UpdateVariantDto {
  name?: string;
  iplVehicleCategoryId?: string;
  iplModelId?: string;
  launchYear?: number;
  active?: boolean;  
}
