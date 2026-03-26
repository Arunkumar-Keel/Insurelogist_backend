import { MotorEnrichmentContext } from "../types/motor.types";
import { ResolvedData } from "../types/transform.types";
import moment from "moment";

export function buildMotorResolvedData(
  contextData: Record<string, any>,
  motor: MotorEnrichmentContext,
): ResolvedData {
  const { variant, coverCode, businessKeyName, vehicleTypeCode, vehicleclass,
    bodytypecode, riskType, cpaYear, policyDates,policyTypeKeyName  } = motor;
  const vaahanData = contextData?.vaahanData || {};
  const v = variant;
  const isNew = businessKeyName === "New Business";
  // const isRollover =
  //   businessKeyName === "Roll Over" ||
  //   businessKeyName === "Rollover" ||
  //   businessKeyName === "Renewal";
  // Derive rollover policy dates from expiry (rollover overrides calculated dates)
  let derivedPolicyStart: string | undefined;
  let derivedPolicyEnd: string | undefined;
  let previousPolStartDt: string | undefined;
  let previousPolExpDt: string | undefined;

  // if (isRollover) {
  //   const expiryStr = contextData?.tpExpiryDate || contextData?.odExpiryDate;
  //   if (expiryStr) {
  //     const mExp = moment(expiryStr, ["DD/MM/YYYY", "YYYY-MM-DD"]);
  //     previousPolExpDt = mExp.format("DD/MM/YYYY");
  //     previousPolStartDt = mExp.clone().subtract(1, "year").add(1, "day").format("DD/MM/YYYY");
  //     const pStart = mExp.clone().add(1, "day");
  //     derivedPolicyStart = pStart.format("DD/MM/YYYY");
  //     derivedPolicyEnd = pStart.clone().add(1, "year").subtract(1, "day").format("DD/MM/YYYY");
  //   }
  // }
  const PolicyStartDate = derivedPolicyStart ?? policyDates?.PolicyStartDate ?? contextData?.policyStartDate;
  const PolicyEndDate = derivedPolicyEnd ?? policyDates?.PolicyEndDate ?? contextData?.policyEndDate;

  return {
    // Vehicle identity — always from contextData/vaahan
    registrationNo: vaahanData?.registrationNo ?? contextData?.registrationNo ?? null,
    registrationDate: vaahanData?.registrationDate ?? contextData?.registrationDate ?? null,
    engineNumber: vaahanData?.engineNumber ?? contextData?.engineNumber ?? null,
    chassisNumber: vaahanData?.chassisNumber ?? contextData?.chassisNumber ?? null,
    makeId: contextData?.makeId ?? vaahanData?.mMakeId ?? null,
    modelId: contextData?.modelId ?? vaahanData?.mModelId ?? null,
    variantId: contextData?.variantId ?? vaahanData?.mVariantId ?? null,
    rtoId: contextData?.rtoId ?? vaahanData?.mRtoId ?? null,
    businessKeyName,
    // Variant-derived fields
    manufactureYear: v?.launchYear ?? contextData?.manufactureYear ?? null,
    fuelType: v?.iFuelTypeCode ?? contextData?.fuelType ?? null,
    CubicCapacity: v?.engineCapacity ?? 0,
    SeatingCapacity: v?.seatCapacity ?? 0,
    CarryingCapacity: v?.carryingCapacity ?? 0,
    bodyType: bodytypecode ?? null,

    // Policy context — from contextData
    IDV: contextData?.IDV ?? 0,
    ncbPercent: contextData?.ncbPercent ?? null,
    policyTypeId: contextData?.policyTypeId ?? null,
    businessTypeId: contextData?.businessTypeId ?? null,

    // Resolved motor codes
    cover: coverCode,
    vehicleclass,
    vehicleType: vehicleTypeCode,
    // contractTypeResolved: contractType,
    riskTypeResolved: riskType,
    cpaYear,
    CPAReq: cpaYear && cpaYear > 0 ? "Y" : "N",
    ValidPUC: isNew ? "N" : "Y",
    // RollOver: isRollover ? "Y" : "N",
     NewVehicle: isNew ? "Y" : "N",
    no_previous_insurer_chk: isNew ? true : false,
    no_prev_ins: isNew ? "Yes" : "No",
    sel_policy_type: policyTypeKeyName ?? (isNew ? "Long Term" : "Comprehensive"),
    PolicyStartDate,
    PolicyEndDate,
    PreviousPolStartDt: previousPolStartDt ?? null,
    PreviousPolExpDt: previousPolExpDt ?? null,
    previousPolicyNumber: contextData?.previousPolicyNumber ?? null,
  };
}