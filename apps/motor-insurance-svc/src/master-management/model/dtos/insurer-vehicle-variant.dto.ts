export class CreateInsurerVariantDto {
  gInsurerId: string;
  mVariantId: string;
  code: string;
  name: string;
  iModelId: string;
  iFuelTypeId: string;
  iBodyTypeId?: string;
  iBodyStyleId?: string;
  engineCapacity?: number;
  seatCapacity?: number;
  carryingCapacity?: number;
  wheels?: number;
  launchYear?: number;
  isActive?: boolean;
}

export class UpdateInsurerVariantDto {
    gInsurerId?: string;
  mVariantId?: string;
  code?: string;
  name?: string;
  iModelId?: string;
  iFuelTypeId?: string;
  iBodyTypeId?: string;
  iBodyStyleId?: string;
  engineCapacity?: number;
  seatCapacity?: number;
  carryingCapacity?: number;
  wheels?: number;
  launchYear?: number;
  isActive?: boolean;
}