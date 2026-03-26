import { Injectable } from "@nestjs/common";
import { isSafeError, safeCall } from "../common/safe-call.util";
import { MotorEnrichmentContext } from "../types/motor.types";
import { resolveMotorContractDetails } from "./motor-contract.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

@Injectable()
export class MotorEnrichmentService {
  constructor(
    private readonly grpc: DynamicGrpcValidationService,
  ) { }

  /* ================= GRPC METHODS ================= */

  private getInsurerDetails = (id: string) =>
    this.grpc.verify("masters", "GetInsurer", { id }, "insurer master", { returnData: true });

  private getPreviousInsurer = (id: string) =>
    this.grpc.verify("masters", "GetInsurer", { id }, "previous insurer master", { returnData: true });

  private getInsurerVariant = (variantId: string, gInsurerId: string) =>
    this.grpc.verify("motor_insurer", "GetInsurerVariantByInsurer", { variantId, gInsurerId }, "insurer variant", { returnData: true });

  private getInsurerBodyType = (id: string, gInsurerId: string) =>
    this.grpc.verify("motor_insurer", "GetInsurerBodyType", { id, gInsurerId }, "insurer body type", { returnData: true });

  private getInsurerKeyValueStore = (baseKvsId: string, gInsurerId: string) =>
    this.grpc.verify("motor_insurer", "GetInsurerKeyValueByPolicy", { baseKvsId, gInsurerId }, "insurer kvs", { returnData: true });

  private getMake = (id: string) =>
    this.grpc.verify("masters", "GetMake", { id }, "make", { returnData: true });

  private getModel = (id: string) =>
    this.grpc.verify("masters", "GetModel", { id }, "model", { returnData: true });

  private getVariantMaster = (id: string) =>
    this.grpc.verify("masters", "GetVariant", { id }, "variant", { returnData: true });

  private getRto = (id: string) =>
    this.grpc.verify("masters", "GetRTO", { id }, "RTO", { returnData: true })

  /* ================= MAIN ENRICHMENT ================= */

  async buildMotorEnrichment(
    contextData: Record<string, any>,
    gInsurerId: string,
  ): Promise<MotorEnrichmentContext> {

    /* ---- Insurer Master ---- */
    const insurerRes = await safeCall(
      () => this.getInsurerDetails(gInsurerId),
      "INSURER_MASTER",
      gInsurerId,
    );
    const insurerMaster = !isSafeError(insurerRes) ? insurerRes : null;
    /* ---- Previous Insurer ---- */
    let previousInsurerMaster: any = null;

    // const isRollover =
    //   contextData?.rollOver === "Y" ||
    //   contextData?.RollOver === "Y" ||
    //   contextData?.PreviousInsDtls?.RollOver === "Y";

    // if (isRollover && contextData?.prevInsurerId) {
    //   const res = await safeCall(
    //     () => this.getPreviousInsurer(contextData.prevInsurerId),
    //     "PREV_INSURER",
    //     contextData.prevInsurerId,
    //   );
    //   if (!isSafeError(res)) previousInsurerMaster = res;
    // }
    console.log(contextData?.ncbId,"contextData?.ncbId")
   const NCB_PROGRESSION: Record<number, number> = {
  0: 20,
  20: 25,
  25: 35,
  35: 45,
  45: 50,
  50: 50,
};

let ncbPercent: string ;

if (contextData?.ncbId) {
  const ncbRes = await safeCall(
    () => this.getInsurerKeyValueStore(contextData.ncbId, gInsurerId),
    "INSURER_NCB",
    contextData.ncbId,
  );
  if (!isSafeError(ncbRes)) {
   const rawCode = (ncbRes as any)?.code ?? "0";
const lastYearNCB = Number(rawCode.toString().replace("%", "").trim());
ncbPercent = `${NCB_PROGRESSION[lastYearNCB] ?? 0}%`;
console.log(`[NCB] lastYearNCB=${lastYearNCB} → ncbPercent=${ncbPercent}`);
  }
}
    /* ---- Variant ---- */
    const variantId =
      contextData?.variantId ??
      contextData?.vaahanData?.mVariantId;

    let variant: any = null;

    if (variantId && gInsurerId) {
      variant = await this.getInsurerVariant(variantId, gInsurerId);
    }

    /* ---- Body Type ---- */
    let bodytypecode: string | null = null;
    if (variant?.iBodyTypeId) {
      const res = await safeCall(
        () =>
          this.getInsurerBodyType(
            variant.iBodyTypeId,
            gInsurerId,
          ),
        "INSURER_BODY_TYPE",
        variant.iBodyTypeId,
      );
      if (!isSafeError(res)) {
        bodytypecode = (res as any)?.code ?? null;
      }
    }

    /* ---- Cover / Business / Vehicle ---- */
    const businessRes = contextData?.businessTypeId
      ? await safeCall(
        () =>
          this.getInsurerKeyValueStore(
            contextData.businessTypeId,
            gInsurerId,
          ),
        "INSURER_BUSINESS",
        contextData.businessTypeId,
      )
      : null;

    const businessKeyName =
      businessRes && !isSafeError(businessRes)
        ? (businessRes as any)?.keyName ?? null
        : null;

    let coverCode: string | null = null;
    let policyTypeKeyName: string | null = null;
    if (contextData?.policyTypeId) {
      const coverRes = await safeCall(
        () =>
          this.getInsurerKeyValueStore(
            contextData.policyTypeId,
            gInsurerId,
          ),
        "INSURER_COVER",
        contextData.policyTypeId,
      );

      if (!isSafeError(coverRes)) {
        coverCode = (coverRes as any)?.code ?? null;
        policyTypeKeyName = (coverRes as any)?.keyName ?? null;

      }
    }

    const isNewBusiness = businessKeyName === "New Business";

    if (!coverCode && isNewBusiness) {
      coverCode = "CO";
    }
    const vehicleRes = contextData?.subProductId
      ? await safeCall(
        () =>
          this.getInsurerKeyValueStore(
            contextData.subProductId,
            gInsurerId,
          ),
        "INSURER_VEHICLE_TYPE",
        contextData.subProductId,
      )
      : null;

    let vehicleTypeCode =
      vehicleRes && !isSafeError(vehicleRes)
        ? (vehicleRes as any)?.code ?? null
        : null;

    let vehicleclass =
      vehicleRes && !isSafeError(vehicleRes)
        ? (vehicleRes as any)?.keyName ?? null
        : null;

    if (vehicleTypeCode === "O") vehicleclass = "CA";
    if (vehicleTypeCode === "T") vehicleclass = "C4";
    /* ---- Contract Details ---- */
    const { contractType, riskType, cpaYear, policyDates } =
      resolveMotorContractDetails(
        vehicleTypeCode,
        coverCode,
        businessKeyName,
        contextData,
      );
    /* ---- Make / Model / Variant Master ---- */
    const makeId =
      contextData?.makeId ??
      contextData?.vaahanData?.mMakeId;
    const modelId =
      contextData?.modelId ??
      contextData?.vaahanData?.mModelId;

    const rtoId =
      contextData?.rtoId ??
      contextData?.vaahanData?.mRtoId;
    let makeMaster: any = null;
    let modelMaster: any = null;
    let variantMaster: any = null;
    let rtoMaster: any = null;

    await Promise.all([
      makeId
        ? safeCall(() => this.getMake(makeId), "MAKE_MASTER", makeId)
          .then(r => { if (!isSafeError(r)) makeMaster = r; })
        : Promise.resolve(),

      modelId
        ? safeCall(() => this.getModel(modelId), "MODEL_MASTER", modelId)
          .then(r => { if (!isSafeError(r)) modelMaster = r; })
        : Promise.resolve(),

      variantId
        ? safeCall(() => this.getVariantMaster(variantId), "VARIANT_MASTER", variantId)
          .then(r => { if (!isSafeError(r)) variantMaster = r; })
        : Promise.resolve(),

      rtoId
        ? safeCall(() => this.getRto(rtoId), "Rto_MASTER", rtoId)
          .then(r => { if (!isSafeError(r)) rtoMaster = r; })
        : Promise.resolve(),
    ]);
    return {
      contextData,
      gInsurerId,
      insurerMaster,
      previousInsurerMaster,
      variant,
      makeMaster,
      modelMaster,
      variantMaster,
      rtoMaster,
      rtoId,
      coverCode,
      businessKeyName,
      vehicleTypeCode,
      vehicleclass,
      bodytypecode,
      // contractType,
      riskType,
      cpaYear,
      policyDates,
      policyTypeKeyName,
    };
  }
}