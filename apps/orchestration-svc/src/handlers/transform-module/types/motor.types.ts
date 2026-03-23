export interface MotorEnrichmentContext {
  contextData: Record<string, any>;
  gInsurerId: string;
  insurerMaster: any;
  previousInsurerMaster: any;
  variant: any;
  makeMaster: any;
  modelMaster: any;
  variantMaster: any;
  rtoMaster: any;
  rtoId: string | null;
  coverCode: string | null;
  businessKeyName: string | null;
  vehicleTypeCode: string | null;
  vehicleclass: string | null;
  bodytypecode: string | null;
  // contractType: string | undefined;
  riskType: string | undefined;
  cpaYear: number | undefined;
  policyDates: PolicyDates | undefined;
  policyTypeKeyName: string | null;
}

export interface PolicyDates {
  PolicyStartDate: string;
  PolicyEndDate: string;
}

export interface CoverageItem {
  coverCode: string;
  coverName: string;
  coverType: "ADDON" | "ADDITIONAL" | "OPTIONAL" | "DISCOUNT";
  premium: number | null;
  isApplicable: boolean;
  sumInsured?: number | null;
}

export interface StandardQuoteResponse {
  insurerName: string | null;
  logo: string | null;
  quoteNumber: string | null;
  
  riskDetails: Record<string, any>;
  policyDetails: Record<string, any>;
  premium: Record<string, any>;
  coverages: CoverageItem[];
}