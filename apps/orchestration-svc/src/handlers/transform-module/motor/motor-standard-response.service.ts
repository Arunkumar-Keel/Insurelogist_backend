import { MotorEnrichmentContext, StandardQuoteResponse } from "../types/motor.types";
import { ResolvedData } from "../types/transform.types";

// export function buildStandardQuoteResponse(
//     mappedOutput: Record<string, any>,
//     resolvedData: ResolvedData,
//     contextData: Record<string, any>,
//     motor: MotorEnrichmentContext,
// ): StandardQuoteResponse {
//     const { insurerMaster, previousInsurerMaster, makeMaster, modelMaster,
//         variantMaster, variant, coverCode, businessKeyName, contractType,
//         riskType, cpaYear } = motor;
//     const vaahanData = contextData?.vaahanData || {};

//     const quoteNumber =
//         mappedOutput?.ProposalNumber ??
//         mappedOutput?.quoteNumber ??
//         contextData?.GetQuoteResult?.Root?.Client?.QuotationNo ??
//         contextData?.insurancePolicyNumber ??
//         null;

//     /* --- Premium helpers --- */
//     const toNum = (val: any): number => { const n = Number(val); return isNaN(n) ? 0 : n; };
//     const pick = (...vals: any[]) =>
//         vals.find((v) => v !== undefined && v !== null && v !== "") ?? null;
//     // const odPremium = pick(mappedOutput?.NetODPremium, mappedOutput?.odPremium, resolvedData?.odPremium) ?? 0;
//     // const tpPremium = pick(mappedOutput?.NetTPPremium, mappedOutput?.tpPremium, resolvedData?.tpPremium) ?? 0;
//     // const basicODPremium = pick(mappedOutput?.basicOdPremium, mappedOutput?.basicODPremium, resolvedData?.basicODPremium) ?? 0;
//     // const basicTPPremium = pick(mappedOutput?.basicTpPremium, mappedOutput?.basicTPPremium, resolvedData?.basicTPPremium) ?? 0;
//     const odPremium = pick(mappedOutput?.NetODPremium, mappedOutput?.odPremium, resolvedData?.odPremium) ?? 0;
//     const tpPremium = pick(mappedOutput?.NetTPPremium, mappedOutput?.tpPremium, resolvedData?.tpPremium) ?? 0;

//     // ✅ basicOD falls back to odPremium if no separate mapping exists
//     const basicODPremium = pick(
//         mappedOutput?.basicOdPremium,
//         mappedOutput?.basicODPremium,
//         resolvedData?.basicODPremium,
//     ) ?? odPremium;

//     const basicTPPremium = pick(
//         mappedOutput?.basicTpPremium,
//         mappedOutput?.basicTPPremium,
//         resolvedData?.basicTPPremium,
//     ) ?? tpPremium;
//     const grossODPremium = pick(mappedOutput?.grossODPremium, resolvedData?.grossODPremium) ?? odPremium;
//     const grossTPPremium = pick(mappedOutput?.grossTPPremium, resolvedData?.grossTPPremium) ?? tpPremium;
//     const addonPremium = pick(mappedOutput?.addonPremium, resolvedData?.addonPremium) ?? 0;
//     const discountAmount = pick(mappedOutput?.discountAmount, resolvedData?.discountAmount) ?? 0;
//     const sgst = toNum(pick(mappedOutput?.SGST, mappedOutput?.sgst, resolvedData?.sgst));
//     const cgst = toNum(pick(mappedOutput?.CGST, mappedOutput?.cgst, resolvedData?.cgst));
//     const igst = toNum(pick(mappedOutput?.igst, resolvedData?.igst));
//     const totalTax = pick(mappedOutput?.totalTax, resolvedData?.totalTax) ?? sgst + cgst + igst;
//     const totalPremium =
//         pick(mappedOutput?.totalPremium, resolvedData?.totalPremium) ??
//         grossODPremium + grossTPPremium + addonPremium + totalTax - discountAmount;

//     const idv = pick(mappedOutput?.idv, resolvedData?.idv, contextData?.idv, variant?.variant?.idv) ?? 0;
//     const ncbAmount = pick(mappedOutput?.ncbAmount, resolvedData?.ncbAmount) ?? 0;
//     const ncbPercent = pick(mappedOutput?.ncbPercent, resolvedData?.ncbPercent, contextData?.ncbPercent);

//     /* --- Names from masters --- */
//     const makeName = makeMaster?.name ?? makeMaster?.make?.name ?? null;
//     const modelName = modelMaster?.name ?? modelMaster?.model?.name ?? null;
//     const variantName = variantMaster?.name ?? variantMaster?.variant?.name ?? variant?.variant?.variantName ?? null;

//     return {
//         insurerName: mappedOutput?.insurerName ?? insurerMaster?.name ?? null,
//         logo: insurerMaster?.logo ?? null,
//         quoteNumber,
//         riskDetails: {
//             registrationNo: resolvedData.registrationNo,
//             make: { id: resolvedData.makeId, name: makeName },
//             model: { id: resolvedData.modelId, name: modelName },
//             variant: { id: resolvedData.variantId, name: variantName },
//             fuelType: resolvedData.fuelType,
//             cubicCapacity: resolvedData.CubicCapacity,
//             seatingCapacity: resolvedData.SeatingCapacity,
//             carryingCapacity: resolvedData.CarryingCapacity,
//             bodyType: resolvedData.bodyType,
//             manufactureYear: resolvedData.manufactureYear,
//             registrationDate: resolvedData.registrationDate,
//             engineNumber: resolvedData.engineNumber,
//             chassisNumber: resolvedData.chassisNumber,
//             vehicleClass: resolvedData.vehicleclass ?? null,
//             vehicleTypeCode: resolvedData.vehicleType ?? null,
//             previousPolicNumber: resolvedData.previousPolicyNumber,
//             previousInsurerName: previousInsurerMaster?.name ?? null,
//         },
//         policyDetails: {
//             businessType: businessKeyName ?? null,
//             policyType: coverCode ?? null,
//             contractType: contractType ?? null,
//             riskType: riskType ?? null,
//             policyStartDate: resolvedData.PolicyStartDate ?? null,
//             policyEndDate: resolvedData.PolicyEndDate ?? null,
//             previousPolicyStartDate: resolvedData.PreviousPolStartDt ?? null,
//             previousPolicyEndDate: resolvedData.PreviousPolExpDt ?? null,
//             lowerIdv: idv,
//             higherIdv: idv,
//             recommendedIdv: idv,
//             selectedIdv: idv,
//             ncbPercent,
//             ncbAmount,
//             cpaYear: cpaYear ?? null,
//             cpaRequired: resolvedData.CPAReq,
//             validPUC: resolvedData.ValidPUC,
//         },
//         premium: {
//             netODPremium: odPremium,
//             netTPPremium: tpPremium,
//             basicODPremium,
//             basicTPPremium,
//             grossODPremium,
//             grossTPPremium,
//             addonPremium,
//             discountAmount,
//             sgst,
//             cgst,
//             igst,
//             totalTax,
//             totalPremium,
//         },
//         coverages: [],
//     };
// }

export function buildStandardQuoteResponse(
  mappedOutput: Record<string, any>,
  resolvedData: ResolvedData,
  contextData: Record<string, any>,
  motor: MotorEnrichmentContext,
): StandardQuoteResponse {
  const { insurerMaster, previousInsurerMaster, makeMaster, modelMaster,
    variantMaster, variant, policyTypeKeyName, businessKeyName,
    riskType, cpaYear } = motor;
  const toNum = (val: any): number => { const n = Number(val); return isNaN(n) ? 0 : n; };

  // Safe nested accessor — never throws
  const d = mappedOutput?.Data ?? {};

  // quoteNumber
  const quoteNumber =
    mappedOutput?.QuotationNo ||
    mappedOutput?.ProposalNumber ||
    d?.quote_id ||
    null;

  // NCB — flat mapped keys first, then nested Data fallback
  const ncbPercent = mappedOutput?.NCBPercent ?? d?.NCB_percentage ?? null;
  const ncbAmount = toNum(mappedOutput?.ncbamount ?? d?.No_Claim_Bonus ?? 0);

  // Premium — flat mapped keys first (FG), then nested Data fallback (Chola until mappings fixed)
  const odPremium = toNum(mappedOutput?.NetODPremium ?? d?.Own_Damage_Premium_after_Discount ?? 0);
  const tpPremium = toNum(mappedOutput?.NetTPPremium ?? d?.Basic_Third_Party_Premium ?? 0);
  const basicODPremium = toNum(mappedOutput?.basicODPremium ?? d?.Basic_Own_Damage_CNG_Elec_Non_Elec ?? odPremium);
  const basicTPPremium = toNum(mappedOutput?.basicTPPremium ?? tpPremium);
  const grossODPremium = toNum(mappedOutput?.GrossODPremium ?? d?.Own_Damage ?? odPremium);
  const grossTPPremium = toNum(mappedOutput?.GrossTPPremium ?? tpPremium);
  const addonPremium = toNum(mappedOutput?.AddonPremium ?? 0);
  const discountAmount = toNum(mappedOutput?.DiscountAmount ?? 0);
  const sgst = toNum(mappedOutput?.SGST ?? 0);
  const cgst = toNum(mappedOutput?.CGST ?? 0);
  const igst = toNum(mappedOutput?.IGST ?? d?.GST ?? 0);
  const totalTax = toNum(mappedOutput?.totalTax ?? (sgst + cgst + igst));
  // const totalPremium   = toNum(mappedOutput?.TotalPremium      ?? d?.Total_Premium ?? 0);
  const totalPremium = (() => {
    const mapped = toNum(mappedOutput?.TotalPremium ?? d?.Total_Premium ?? 0);
    if (mapped > 0) return mapped;
    // FG fallback — compute from gross premiums + tax
    const computed = grossODPremium + grossTPPremium + sgst + cgst + igst + addonPremium;
    return computed > 0 ? computed : 0;
  })();
  console.log(mappedOutput, "idvvv")
  // IDV
  const rawIdv =
    (mappedOutput?.IDVofthevehicle || 0) > 0
      ? mappedOutput.IDVofthevehicle
      : mappedOutput?.GetQuoteResult?.Root?.Policy?.VehicleIDV ?? contextData?.IDV ?? 0;
  const recommendedIdv = toNum(rawIdv);
  const lowerIdv = recommendedIdv > 0 ? Math.round(recommendedIdv * 0.85) : 0;
  const higherIdv = recommendedIdv > 0 ? Math.round(recommendedIdv * 1.15) : 0;
  const selectedIdv = toNum(contextData?.IDV ?? recommendedIdv);

  // Names
  const makeName = makeMaster?.name ?? makeMaster?.make?.name ?? null;
  const modelName = modelMaster?.name ?? modelMaster?.model?.name ?? null;
  const variantName = variantMaster?.name ?? variantMaster?.variant?.name ?? variant?.variant?.variantName ?? null;

  return {
    insurerName: mappedOutput?.insurerName ?? insurerMaster?.name ?? null,
    logo: mappedOutput?.insurerLogo ?? insurerMaster?.logo ?? null,
    quoteNumber,
    riskDetails: {
      registrationNo: resolvedData.registrationNo,
      make: { id: resolvedData.makeId, name: makeName },
      model: { id: resolvedData.modelId, name: modelName },
      variant: { id: resolvedData.variantId, name: variantName },
      fuelType: variantMaster?.fuelType,
      cubicCapacity: resolvedData.CubicCapacity,
      seatingCapacity: resolvedData.SeatingCapacity,
      carryingCapacity: resolvedData.CarryingCapacity,
      bodyType: resolvedData.bodyType,
      manufactureYear: resolvedData.manufactureYear,
      registrationDate: resolvedData.registrationDate,
      engineNumber: resolvedData.engineNumber,
      chassisNumber: resolvedData.chassisNumber,
      previousPolicNumber: resolvedData.previousPolicyNumber,
      previousInsurerName: previousInsurerMaster?.name ?? null,
    },
    policyDetails: {
      businessType: businessKeyName ?? null,
      policyType: policyTypeKeyName ?? null,
      riskType: riskType ?? null,
      policyStartDate: resolvedData.PolicyStartDate ?? null,
      policyEndDate: resolvedData.PolicyEndDate ?? null,
      previousPolicyStartDate: resolvedData.PreviousPolStartDt ?? null,
      previousPolicyEndDate: resolvedData.PreviousPolExpDt ?? null,
      lowerIdv,
      higherIdv,
      recommendedIdv,
      selectedIdv,
      ncbPercent,
      ncbAmount,
      cpaYear: cpaYear ?? null,
    },
    premium: {
      netODPremium: odPremium,
      netTPPremium: tpPremium,
      basicODPremium,
      basicTPPremium,
      grossODPremium,
      grossTPPremium,
      addonPremium,
      discountAmount,
      sgst,
      cgst,
      igst,
      totalTax,
      totalPremium,
    },
    coverages: [],
  };
}