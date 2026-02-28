import { getPolicyDates } from "../common/policy-date.util";
import { PolicyDates } from "../types/motor.types";

 export function resolveMotorContractDetails(
    vehicleTypeCode: string | null,
    coverCode: string | null,
    businessKeyName: string | null,
    contextData: Record<string, any>,
  ): {
    contractType: string | undefined;
    riskType: string | undefined;
    cpaYear: number | undefined;
    policyDates: PolicyDates | undefined;
  } {
    const tpExpiry = contextData?.tpExpiryDate;
    const odExpiry = contextData?.odExpiryDate;
    const isNew = businessKeyName === "New Business";

    // Two-wheeler
    if (vehicleTypeCode === "T") {
      if (coverCode === "CO") {
        if (isNew) return { contractType: "P15", riskType: "F15", cpaYear: 5, policyDates: getPolicyDates(5, tpExpiry) };
        return { contractType: "PTW", riskType: "FTW", cpaYear: 5, policyDates: getPolicyDates(1, tpExpiry) };
      }
      if (coverCode === "LO") return { contractType: "PTW", riskType: "FTW", cpaYear: 5, policyDates: getPolicyDates(1, tpExpiry) };
      if (coverCode === "OD") return { contractType: "PWO", riskType: "TWO", cpaYear: 5, policyDates: getPolicyDates(1, odExpiry) };
    }

    // Private car
    if (vehicleTypeCode === "O") {
      if (coverCode === "CO") {
        if (isNew) return { contractType: "P13", riskType: "F13", cpaYear: 3, policyDates: getPolicyDates(3, tpExpiry) };
        return { contractType: "PPV", riskType: "FPV", cpaYear: 1, policyDates: getPolicyDates(1, tpExpiry) };
      }
      if (coverCode === "LO") return { contractType: "PPV", riskType: "FPV", cpaYear: 1, policyDates: getPolicyDates(1, tpExpiry) };
      if (coverCode === "OD") return { contractType: "PVO", riskType: "FVO", cpaYear: 1, policyDates: getPolicyDates(1, odExpiry) };
    }

    return { contractType: undefined, riskType: undefined, cpaYear: undefined, policyDates: undefined };
  }