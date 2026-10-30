export class RawRC {
  id: string;
  registrationNo: string;
  source?: string;
  raw: object;
  isActive?: boolean;
  isDeleted?: boolean;
  createdAt?: Date;
  createdBy?: string;
  updatedAt?: Date;
  updatedBy?: string;
  deletedAt?: Date;
  deletedBy?: string;
}


export interface RcVehicle {
  id: string;
  registrationNo: string;
  rawRcId?: string;

  // Owner & address
  ownerName?: string;
  fatherName?: string;
  permanentAddress?: string;
  presentAddress?: string;

  // Registration & RTO
  registrationDate?: Date;
  registrationLocation?: string;
  rtoCode?: string;
  stateCode?: string;
  stateName?: string;
  mRtoId?:string;
  // Normalized internal MMV codes
  mMakeName?: string;
  mModelName?: string;
  mVariantName?: string;

  // Vahan labels
  makeNameVahan?: string;
  modelNameVahan?: string;
  bodyTypeDescription?: string;
  fuelDescription?: string;
  vehicleType?: string;
  vehicleCategory?: string;
  vehicleClassDescription?: string;
  vehicleColor?: string;

  // Specs
  manufactureMonth?: number;
  manufactureYear?: number;
  cubicCapacity?: number;
  grossWeight?: number;
  unladenWeight?: number;
  wheelbase?: number;
  seatingCapacity?: number;
  sleeperCapacity?: number;
  standCapacity?: number;
  numberOfCylinders?: number;

  // Engine / chassis
  engineNumber?: string;
  chassisNumber?: string;

  gInsuranceComName?: string;

  // Insurance (from RC)
  insuranceCompany?: string;
  insurancePolicyNumber?: string;
  insuranceExpiryDate?: Date;
  gPrevInsuranceId ?: string;
  // Fitness / PUCC
  rcExpiryDate?: Date;
  rcFitUpto?: Date;
  pucNo?: string;
  pucExpiryDate?: Date;

  // Status / misc
  rcStatus?: string;
  blacklistStatus?: string;
  vehicleAgeText?: string;
  normsDescription?: string;

  gFincancerName?: string;
  financerName?: string;

  extra?: any; // JSON column

  isActive: boolean;
  isDeleted: boolean;
  createdBy?: string;
  updatedBy?: string;
  deletedBy?: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
  mMakeId?: string;
  mModelId?: string;
  mVariantId?: string;
  fuelTypeId?: string;
  rawRc?: RawRC; // relation to raw RC data
  gFincancerId?:string;
  fuel?: { id: string; name: string | null };
  fuelType?: { id: string; name: string | null };
}

