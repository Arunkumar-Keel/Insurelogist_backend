import { Injectable, Logger, Optional } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { EmailService } from "@app/shared/email/email.service";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";

interface NormalizedPedItem {
  disease: string;
  duration: string;
  icdRange: string;
  icdCode: string;
}

interface NormalizedReasonItem {
  code: string | null;
  ruleName: string | null;
  message: string;
  type: "DECLINED" | "REFERRED" | "UNDERWRITING_RULE";
  params: any[];
  count: number;
}

interface NormalizedNotificationPayload {
  insurerCode: string;
  insurerName: string;
  productName: string;
  productCode: string;
  planName: string;
  proposalNumber: string;
  quotationNo: string;
  quoteId: string;
  proposalTransactionId: string;
  workflowInstanceId: string;
  proposalStatus: string;
  uwDecision: string;
  uwOutcome: string;
  uwRemarks: string;
  summaryMessage: string;
  reasons: NormalizedReasonItem[];
  proposer: {
    name: string;
    email: string;
    mobile: string;
    dob: string;
    pan: string;
    city: string;
    state: string;
    pincode: string;
  };
  policyPeriod: {
    startDate: string;
    endDate: string;
    tenure: string;
  };
  premium: {
    sumInsured: string;
    tenure: string;
    basePremium: string;
    discount: string;
    tax: string;
    totalPremium: string;
  };
  membersSummary: Array<{
    name: string;
    relationship: string;
    dob: string;
    gender: string;
    vitals: string;
    pedList: NormalizedPedItem[];
    flaggedQuestions: Array<{ question: string; answer: string; details?: string }>;
  }>;
  rawUnderwritingResult: any;
  rawPolicyObjectSummary: any;
}

const UUID_REGEX = /^[0-9a-z]+(?:-[0-9a-z]+){3,}$/i;

const MEMBER_FLAG_LABELS: Array<{ key: string; label: string }> = [
  { key: "healthDeclareCheck", label: "Pre-Existing Disease Declared" },
  { key: "pedYesNo", label: "Pre-Existing Disease Declared" },
  { key: "existingIllness", label: "Existing Illness" },
  { key: "diabetes", label: "Diabetes" },
  { key: "memberHistoryOfCholesterol", label: "History of Cholesterol" },
  { key: "isPregnant", label: "Pregnancy" },
  { key: "smokerStatus", label: "Smoking (Cigarettes / Bidi / Cigar)" },
  { key: "tobaccoStatus", label: "Chewable Tobacco / Gutkha" },
  { key: "alcoholStatus", label: "Alcohol Consumption" },
  { key: "pep", label: "Politically Exposed Person (PEP)" },
  { key: "hasConcurPolicy", label: "Concurrent Health Policy" },
  { key: "concurrentClaimIifAny", label: "Prior / Concurrent Policy Claim" },
];

@Injectable()
export class NotificationHandler {
  private readonly logger = new Logger(NotificationHandler.name);

  constructor(
    private readonly emailService: EmailService,
    private readonly configService: ConfigService,
    @Optional() private readonly grpcValidator?: DynamicGrpcValidationService,
  ) {}

  async execute(
    workflowStepInstance: any,
    workflowStep: any,
    workFlowInput: Record<string, any>,
  ): Promise<{
    success: boolean;
    outputData: Record<string, any>;
    error?: { code: string; message: string } | null;
  }> {
    const startTime = Date.now();
    const config = this.parseConfig(workflowStep?.config);
    const channel = String(config.channel || "EMAIL").toUpperCase();

    if (channel !== "EMAIL") {
      return {
        success: true,
        outputData: {
          notificationStatus: "SKIPPED_UNSUPPORTED_CHANNEL",
          channel,
          durationMs: Date.now() - startTime,
        },
        error: null,
      };
    }

    const to = this.resolveRecipientList(
      config.to,
      workFlowInput?.internalNotifyTo,
      this.configService.get<string>("NSTP_INTERNAL_EMAIL"),
      this.configService.get<string>("INTERNAL_UNDERWRITING_EMAIL"),
    );
    const cc = this.resolveRecipientList(
      config.cc,
      workFlowInput?.internalNotifyCc,
      this.configService.get<string>("NSTP_INTERNAL_CC"),
    );

    const details = await this.extractNotificationPayload(
      workflowStepInstance,
      workFlowInput,
      config,
    );

    if (!to) {
      this.logger.warn(
        `Skipping NSTP internal email notification for step ${workflowStep?.stepCode}: no recipient configured (set NSTP_INTERNAL_EMAIL or step config.to)`,
        {
          workflowInstanceId: details.workflowInstanceId,
          proposalNumber: details.proposalNumber,
          uwDecision: details.uwDecision,
        },
      );

      return {
        success: true,
        outputData: {
          notificationStatus: "SKIPPED_NO_RECIPIENT",
          uwDecision: details.uwDecision,
          proposalNumber: details.proposalNumber,
          durationMs: Date.now() - startTime,
        },
        error: null,
      };
    }

    const subject = this.buildSubject(details, config);
    const html = this.buildHtmlBody(details);
    const text = this.buildTextBody(details);

    try {
      await this.emailService.sendMail(to, subject, text, html, cc || undefined);

      this.logger.log(
        `Sent NSTP internal notification email to ${to} for proposal ${details.proposalNumber || details.quoteId}`,
        {
          workflowInstanceId: details.workflowInstanceId,
          uwDecision: details.uwDecision,
          durationMs: Date.now() - startTime,
        },
      );

      return {
        success: true,
        outputData: {
          notificationStatus: "SENT",
          notifiedTo: to,
          ...(cc ? { notifiedCc: cc } : {}),
          subject,
          proposalNumber: details.proposalNumber,
          uwDecision: details.uwDecision,
          durationMs: Date.now() - startTime,
        },
        error: null,
      };
    } catch (err: any) {
      const errorDetail = this.formatErrorMessage(err);
      this.logger.error(
        `Failed to send NSTP internal email notification: ${errorDetail}`,
        {
          workflowInstanceId: details.workflowInstanceId,
          proposalNumber: details.proposalNumber,
          to,
          statusCode: err?.response?.status,
          responseData: err?.response?.data,
        },
      );

      if (config.strict === true) {
        return {
          success: false,
          outputData: {
            notificationStatus: "FAILED",
            errorMessage: errorDetail,
            durationMs: Date.now() - startTime,
          },
          error: {
            code: "NOTIFICATION_SEND_FAILED",
            message: errorDetail,
          },
        };
      }

      return {
        success: true,
        outputData: {
          notificationStatus: "FAILED",
          notifiedTo: to,
          errorMessage: errorDetail,
          proposalNumber: details.proposalNumber,
          uwDecision: details.uwDecision,
          durationMs: Date.now() - startTime,
        },
        error: null,
      };
    }
  }

  private formatErrorMessage(err: any): string {
    const base = err?.message || "Email send failed";
    const data = err?.response?.data;
    if (!data) return base;
    if (typeof data === "string" && data.trim() !== "") {
      return `${base}: ${data.trim()}`;
    }
    if (typeof data === "object") {
      const detail =
        data?.error_description ||
        data?.error?.message ||
        data?.error?.code ||
        data?.message ||
        (typeof data?.error === "string" ? data.error : "");
      if (detail) {
        return `${base}: ${detail}`;
      }
    }
    return base;
  }

  private parseConfig(rawConfig: any): Record<string, any> {
    if (!rawConfig) return {};
    if (typeof rawConfig === "string") {
      try {
        return JSON.parse(rawConfig);
      } catch {
        return {};
      }
    }
    return typeof rawConfig === "object" ? rawConfig : {};
  }

  private resolveRecipientList(...candidates: Array<string | undefined | null>): string {
    for (const candidate of candidates) {
      if (typeof candidate === "string" && candidate.trim() !== "") {
        return candidate.trim();
      }
    }
    return "";
  }

  private async extractNotificationPayload(
    workflowStepInstance: any,
    input: Record<string, any>,
    config: Record<string, any>,
  ): Promise<NormalizedNotificationPayload> {
    const proposalRes = input?.proposalResponse || {};
    const uwSummary =
      proposalRes?.underwriting ||
      input?.underwriting ||
      input?.underwritingResponse ||
      {};
    const rawInsurerCandidate =
      proposalRes?.insurerResponse ||
      input?.insurerResponse ||
      input?.rawResponse ||
      null;
    const rawInsurer =
      rawInsurerCandidate && typeof rawInsurerCandidate === "object"
        ? rawInsurerCandidate
        : {};

    const proposerObj = input?.proposer || {};
    const basic = input?.basicDetails || proposerObj || {};
    const addr = basic?.address || input?.address || {};
    const breakdown = proposalRes?.premiumBreakdown || {};
    const policyObj = rawInsurer?.PolicyObject || {};
    const gInsurerId = this.str(input?.gInsurerId || input?.insurerId);
    const gSubProductId = this.str(input?.gSubProductId);

    const kvsCache = new Map<string, Promise<string | null>>();
    const medQuestionCache = new Map<string, Promise<{ code: string; text: string } | null>>();
    const medOptionCache = new Map<string, Promise<{ code: string; label: string } | null>>();

    const resolveKvsLabel = (id?: any): Promise<string | null> => {
      const raw = this.str(id);
      if (!raw) return Promise.resolve(null);
      if (!UUID_REGEX.test(raw)) return Promise.resolve(raw);
      if (!this.grpcValidator) return Promise.resolve(null);
      if (!kvsCache.has(raw)) {
        kvsCache.set(
          raw,
          this.grpcValidator
            .verify("masters", "GetGeneralKeyValueStore", { id: raw }, "generalKeyValueStore", { returnData: true })
            .then((res: any) => res?.keyName || res?.name || res?.code || res?.generalKeyValueStore?.keyName || null)
            .catch(() => null),
        );
      }
      return kvsCache.get(raw)!;
    };

    const resolveMedQuestion = (questionId?: any): Promise<{ code: string; text: string } | null> => {
      const raw = this.str(questionId);
      if (!raw || !UUID_REGEX.test(raw) || !this.grpcValidator) return Promise.resolve(null);
      if (!medQuestionCache.has(raw)) {
        const lookupById = (payload: Record<string, any>) =>
          this.grpcValidator!
            .verify("motor_insurer", "GetInsurerMedicalQuestionByGeneralId", payload, "GetInsurerMedicalQuestionByGeneralId", {
              returnData: true,
            })
            .catch(() => null);

        medQuestionCache.set(
          raw,
          (async () => {
            const byInsurerQ = await lookupById({ ...(gInsurerId ? { gInsurerId } : {}), iQuestionId: raw });
            const res = byInsurerQ?.insurerQuestionCode
              ? byInsurerQ
              : await lookupById({ ...(gInsurerId ? { gInsurerId } : {}), gQuestionId: raw });
            if (!res?.insurerQuestionCode && !res?.insurerQuestionText) return null;
            return {
              code: this.str(res.insurerQuestionCode || res.code),
              text: this.str(res.insurerQuestionText),
            };
          })(),
        );
      }
      return medQuestionCache.get(raw)!;
    };

    const resolveMedOption = (optionId?: any): Promise<{ code: string; label: string } | null> => {
      const raw = this.str(optionId);
      if (!raw || !UUID_REGEX.test(raw) || !this.grpcValidator) return Promise.resolve(null);
      if (!medOptionCache.has(raw)) {
        medOptionCache.set(
          raw,
          this.grpcValidator
            .verify(
              "motor_insurer",
              "GetInsurerMedicalOptionByGeneralId",
              { ...(gInsurerId ? { gInsurerId } : {}), gOptionId: raw },
              "GetInsurerMedicalOptionByGeneralId",
              { returnData: true },
            )
            .then((res: any) =>
              res?.insurerOptionCode || res?.insurerOptionLabel
                ? {
                    code: this.str(res.insurerOptionCode || res.code),
                    label: this.str(res.insurerOptionLabel),
                  }
                : null,
            )
            .catch(() => null),
        );
      }
      return medOptionCache.get(raw)!;
    };

    const resolveInsurerMeta = async (): Promise<{ companyName: string; companyCode: string } | null> => {
      if (!gInsurerId || !UUID_REGEX.test(gInsurerId) || !this.grpcValidator) return null;
      try {
        const res = await this.grpcValidator.verify("masters", "GetInsurer", { id: gInsurerId }, "insurer", {
          returnData: true,
        });
        if (!res) return null;
        return {
          companyName: this.str(res.companyName || res.name),
          companyCode: this.str(res.companyCode || res.code),
        };
      } catch {
        return null;
      }
    };

    const [insurerMeta, subProductLabel] = await Promise.all([
      resolveInsurerMeta(),
      resolveKvsLabel(gSubProductId),
    ]);

    const fullName =
      [
        proposerObj?.firstName || basic?.firstName || input?.firstName,
        proposerObj?.middleName || basic?.middleName,
        proposerObj?.lastName || basic?.lastName || input?.lastName,
      ]
        .filter((v) => typeof v === "string" && v.trim() !== "")
        .join(" ")
        .trim() ||
      this.str(proposerObj?.fullName || basic?.fullName || basic?.customerName || input?.customerName) ||
      "N/A";

    const rawReasonsList =
      (Array.isArray(uwSummary?.reasons) && uwSummary.reasons) ||
      (Array.isArray(proposalRes?.underwritingReasons) && proposalRes.underwritingReasons) ||
      (Array.isArray(input?.underwritingReasons) && input?.underwritingReasons) ||
      (Array.isArray(rawInsurer?.UnderwritingResult?.MessageList) && rawInsurer.UnderwritingResult.MessageList) ||
      [];

    const normalizedReasons = this.normalizeAndDeduplicateReasons(rawReasonsList);
    const derivedOutcome = this.deriveOutcomeLabel(
      this.str(uwSummary?.outcome || input?.uwOutcome),
      this.str(uwSummary?.status),
      normalizedReasons,
    );

    const rawMembers = Array.isArray(input?.members) ? input.members : [];
    const membersSummary = await Promise.all(
      rawMembers.map(async (m: any, idx: number) => {
        const md = m?.memberDetails || m || {};
        const mName =
          [md?.firstName || m?.firstName, md?.lastName || m?.lastName]
            .filter((v) => typeof v === "string" && v.trim() !== "")
            .join(" ")
            .trim() ||
          this.str(md?.fullName || m?.fullName || m?.name) ||
          `Member ${idx + 1}`;

        const rawRel = md?.relationship || m?.relationship || m?.relation;
        const rawGender = md?.gender || m?.gender;
        const [resolvedRel, resolvedGender] = await Promise.all([
          resolveKvsLabel(rawRel),
          resolveKvsLabel(rawGender),
        ]);

        const rawPedList = Array.isArray(m?.pedList) ? m.pedList : [];
        const pedList: NormalizedPedItem[] = await Promise.all(
          rawPedList.map(async (p: any) => {
            const qId = p?.iQuestionId || p?.gQuestionId || p?.disease;
            const rangeId = p?.icdRangeOptionId || p?.icdRange || p?.ICDRange;
            const codeId = p?.icdCodeOptionId || p?.icdCode || p?.IcdCode;

            const [qMeta, rangeMeta, codeMeta] = await Promise.all([
              resolveMedQuestion(qId),
              resolveMedOption(rangeId),
              resolveMedOption(codeId),
            ]);

            const diseaseLabel = qMeta
              ? qMeta.text && qMeta.code
                ? `${qMeta.text} (${qMeta.code})`
                : qMeta.text || qMeta.code
              : this.str(p?.disease || p?.Disease || p?.insurerQuestionCode || p?.gQuestionId || p?.iQuestionId) || "N/A";

            const rangeLabel = rangeMeta
              ? rangeMeta.label || rangeMeta.code
              : this.str(p?.icdRange || p?.ICDRange || p?.icdRangeOptionId) || "N/A";

            const codeLabel = codeMeta
              ? codeMeta.label || codeMeta.code
              : this.str(p?.icdCode || p?.IcdCode || p?.icdCodeOptionId) || "N/A";

            return {
              disease: diseaseLabel,
              duration: this.str(p?.durationOfAilment || p?.DurationofAilment || p?.duration) || "N/A",
              icdRange: rangeLabel,
              icdCode: codeLabel,
            };
          }),
        );

        const flaggedQuestions: Array<{ question: string; answer: string; details?: string }> = [];

        if (Array.isArray(m?.medicalQuestions)) {
          for (const q of m.medicalQuestions) {
            if (this.isAffirmativeAnswer(q?.answer)) {
              flaggedQuestions.push({
                question: this.str(q?.questionText || q?.questionCode || q?.questionId || "Medical Question"),
                answer: this.str(q?.answer),
                details: this.str(q?.details || q?.remarks || ""),
              });
            }
          }
        }

        const resolvedFlags = await Promise.all(
          MEMBER_FLAG_LABELS.map(async ({ key, label }) => {
            const rawVal = md?.[key] ?? m?.[key];
            if (rawVal === undefined || rawVal === null || rawVal === "") return null;
            const optMeta = await resolveMedOption(rawVal);
            const isYes = optMeta
              ? this.isAffirmativeAnswer(optMeta.label) || this.isAffirmativeAnswer(optMeta.code)
              : this.isAffirmativeAnswer(rawVal);
            if (!isYes) return null;
            return {
              question: label,
              answer: optMeta?.label || "Yes",
            };
          }),
        );

        for (const item of resolvedFlags) {
          if (item) flaggedQuestions.push(item);
        }

        const heightCm = md?.heightCm ?? m?.heightCm;
        const weightKg = md?.weightKg ?? m?.weightKg;
        const vitalsParts: string[] = [];
        if (heightCm) vitalsParts.push(`${heightCm} cm`);
        if (weightKg) vitalsParts.push(`${weightKg} kg`);

        return {
          name: mName,
          relationship: resolvedRel || this.str(rawRel) || "N/A",
          dob: this.str(md?.dateOfBirth || md?.dob || m?.dateOfBirth || m?.dob) || "N/A",
          gender: resolvedGender || this.str(rawGender) || "N/A",
          vitals: vitalsParts.join(" · "),
          pedList,
          flaggedQuestions,
        };
      }),
    );

    const insurerCode =
      this.str(config?.insurerCode || insurerMeta?.companyCode || input?.insurerCode) || "INSURER";
    const insurerName =
      this.str(insurerMeta?.companyName || input?.insurerName) || insurerCode;
    const resolvedSubProductName =
      subProductLabel && !UUID_REGEX.test(subProductLabel) ? subProductLabel : "";
    const productName =
      this.str(resolvedSubProductName || basic?.planName || proposalRes?.planName) || "";
    const productCode =
      this.str(proposalRes?.productCode || input?.productCode || policyObj?.ProductCode || basic?.plan) || "N/A";
    const planName = this.str(basic?.plan || proposalRes?.planName);
    const derivedReasonsSummary = normalizedReasons.map((r) => r.message).filter(Boolean).join("; ");

    const rawUnderwriting =
      rawInsurer?.UnderwritingResult ||
      (Object.keys(rawInsurer).length > 0 ? rawInsurer : null);

    const hasPolicySummary = Object.keys(policyObj).length > 0;

    return {
      insurerCode,
      insurerName,
      productName,
      productCode,
      planName,
      proposalNumber: this.str(
        proposalRes?.proposalNumber ||
          proposalRes?.proposalNo ||
          input?.proposalNumber ||
          input?.proposalNo ||
          policyObj?.BusinessObjectId ||
          "N/A",
      ),
      quotationNo: this.str(
        proposalRes?.QuotationNo ||
          proposalRes?.quotationNo ||
          input?.QuotationNo ||
          input?.quotationNo ||
          policyObj?.QuotationNo ||
          "N/A",
      ),
      quoteId: this.str(proposalRes?.quoteId || input?.quoteId || "N/A"),
      proposalTransactionId: this.str(input?.proposalTransactionId || input?.transactionId || "N/A"),
      workflowInstanceId: this.str(
        workflowStepInstance?.workflowInstanceId || input?.workflowInstanceId || "N/A",
      ),
      proposalStatus: this.str(
        proposalRes?.proposalStatus || proposalRes?.status || input?.proposalStatus || input?.status || "N/A",
      ),
      uwDecision: this.str(
        uwSummary?.decision || proposalRes?.uwDecision || input?.uwDecision || "N/A",
      ),
      uwOutcome: derivedOutcome,
      uwRemarks: this.str(
        uwSummary?.remarks || proposalRes?.uwRemarks || input?.uwRemarks || "",
      ),
      summaryMessage: this.str(
        uwSummary?.summaryMessage ||
          uwSummary?.remarks ||
          proposalRes?.uwRemarks ||
          proposalRes?.errorMessage ||
          proposalRes?.statusMessage ||
          proposalRes?.message ||
          input?.uwRemarks ||
          input?.errorMessage ||
          input?.message ||
          rawInsurer?.message ||
          derivedReasonsSummary ||
          "Underwriting / manual review notification",
      ),
      reasons: normalizedReasons,
      proposer: {
        name: fullName,
        email: this.str(proposerObj?.email || basic?.email || input?.email || "N/A"),
        mobile: this.str(
          proposerObj?.mobileNumber ||
            proposerObj?.mobileNo ||
            proposerObj?.contactNumber ||
            basic?.mobileNumber ||
            basic?.mobileNo ||
            basic?.mobile ||
            input?.mobileNo ||
            "N/A",
        ),
        dob: this.str(
          proposerObj?.dateOfBirth ||
            proposerObj?.dob ||
            basic?.dateOfBirth ||
            basic?.dob ||
            input?.dateOfBirth ||
            input?.dob ||
            "N/A",
        ),
        pan: this.str(proposerObj?.proposerPan || basic?.proposerPan || input?.proposerPan),
        city: this.str(addr?.cityName || addr?.city || basic?.city || "N/A"),
        state: this.str(addr?.stateName || addr?.state || basic?.state || "N/A"),
        pincode: this.str(addr?.pincode || basic?.pincode || basic?.proposerPinCode || "N/A"),
      },
      policyPeriod: {
        startDate: this.str(proposalRes?.policyStartDate || policyObj?.EffectiveDate || basic?.policyStartDate || "N/A"),
        endDate: this.str(proposalRes?.policyEndDate || policyObj?.ExpiryDate || "N/A"),
        tenure: this.str(proposalRes?.policyTenure || input?.confirmedPolicyTenure || "N/A"),
      },
      premium: {
        sumInsured: this.str(proposalRes?.sumInsured ?? input?.confirmedSumInsured ?? "N/A"),
        tenure: this.str(proposalRes?.policyTenure || input?.confirmedPolicyTenure || "N/A"),
        basePremium: this.str(breakdown?.basePremium ?? input?.basePremium ?? policyObj?.GrossPremium ?? "N/A"),
        discount: this.str(breakdown?.discount ?? input?.discount ?? "N/A"),
        tax: this.str(breakdown?.tax ?? input?.tax ?? policyObj?.TGST ?? "N/A"),
        totalPremium: this.str(breakdown?.totalPremium ?? proposalRes?.premium ?? input?.totalPremium ?? policyObj?.DuePremium ?? "N/A"),
      },
      membersSummary,
      rawUnderwritingResult: rawUnderwriting,
      rawPolicyObjectSummary: hasPolicySummary
        ? {
            BusinessObjectId: policyObj.BusinessObjectId,
            QuotationNo: policyObj.QuotationNo,
            ProductCode: policyObj.ProductCode,
            IsPremiumCalcSuccess: policyObj.IsPremiumCalcSuccess,
            DuePremium: policyObj.DuePremium,
            EffectiveDate: policyObj.EffectiveDate,
            ExpiryDate: policyObj.ExpiryDate,
          }
        : null,
    };
  }

  private classifyReasonType(
    ruleName?: string | null,
    message?: string | null,
    explicitType?: string | null,
  ): "DECLINED" | "REFERRED" | "UNDERWRITING_RULE" {
    if (explicitType === "DECLINED" || explicitType === "REFERRED") {
      return explicitType;
    }
    const combined = `${ruleName || ""} ${message || ""}`;
    if (/(declin|reject)/i.test(combined)) {
      return "DECLINED";
    }
    if (/(refer|uwref|underwriter)/i.test(combined)) {
      return "REFERRED";
    }
    return "UNDERWRITING_RULE";
  }

  private normalizeAndDeduplicateReasons(rawList: any[]): NormalizedReasonItem[] {
    if (!Array.isArray(rawList) || rawList.length === 0) return [];
    const grouped = new Map<string, NormalizedReasonItem>();

    for (const item of rawList) {
      if (!item || typeof item !== "object") continue;
      const code = this.str(item.code ?? item.Code) || null;
      const ruleName = this.str(item.ruleName ?? item.RuleName) || null;
      const message = this.str(item.message ?? item.Message) || ruleName || code || "Underwriting rule triggered";
      const params: any[] = Array.isArray(item.params)
        ? item.params
        : Array.isArray(item.Params)
          ? item.Params
          : [];
      const type = this.classifyReasonType(ruleName, message, item.type);
      const dedupeKey = `${code || ""}|${ruleName || ""}|${message}`;

      const existing = grouped.get(dedupeKey);
      if (existing) {
        existing.count += item.count ?? 1;
        for (const p of params) {
          if (!existing.params.includes(p)) {
            existing.params.push(p);
          }
        }
      } else {
        grouped.set(dedupeKey, {
          code,
          ruleName,
          message,
          type,
          params: [...params],
          count: item.count ?? 1,
        });
      }
    }

    return Array.from(grouped.values());
  }

  private deriveOutcomeLabel(
    explicitOutcome: string,
    rawStatus: string,
    reasons: NormalizedReasonItem[],
  ): string {
    if (explicitOutcome) return explicitOutcome;
    const hasDeclined = reasons.some((r) => r.type === "DECLINED");
    const hasReferred = reasons.some((r) => r.type === "REFERRED");
    if (hasDeclined && hasReferred) return "DECLINED & REFERRED";
    if (hasDeclined) return "DECLINED";
    if (hasReferred) return "REFERRED";
    return rawStatus || "N/A";
  }

  private isAffirmativeAnswer(answer: any): boolean {
    if (answer === true || answer === 1) return true;
    const normalized = String(answer ?? "").trim().toLowerCase();
    return ["y", "yes", "true", "1"].includes(normalized);
  }

  private str(val: any): string {
    if (val === null || val === undefined) return "";
    return String(val).trim();
  }

  private formatInr(val: string): string {
    if (!val || val === "N/A") return "N/A";
    const num = Number(val);
    if (!Number.isFinite(num)) return val;
    const hasFraction = Math.abs(num % 1) > 0.001;
    return `₹${num.toLocaleString("en-IN", {
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: 2,
    })}`;
  }

  private buildSubject(
    details: NormalizedNotificationPayload,
    config: Record<string, any>,
  ): string {
    const prefix = this.str(config?.subjectPrefix) || "[NSTP Underwriting Alert]";
    const ref = details.quotationNo !== "N/A" ? details.quotationNo : details.proposalNumber;
    return `${prefix} ${details.insurerCode} ${details.uwDecision} (${details.uwOutcome}) - Proposal ${ref} | ${details.proposer.name}`;
  }

  private buildHtmlBody(details: NormalizedNotificationPayload): string {
    const esc = (v: any) =>
      String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const badgeStyle = (type: NormalizedReasonItem["type"]) => {
      if (type === "DECLINED") {
        return "display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.3px;background:#fee2e2;color:#991b1b;border:1px solid #fecaca;";
      }
      if (type === "REFERRED") {
        return "display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.3px;background:#fef3c7;color:#92400e;border:1px solid #fde68a;";
      }
      return "display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.3px;background:#e2e8f0;color:#334155;border:1px solid #cbd5e1;";
    };

    const reasonsRows = details.reasons.length
      ? details.reasons
          .map((r, idx) => {
            const rowBg = idx % 2 === 1 ? "#f8fafc" : "#ffffff";
            const paramsText = r.params.length
              ? r.params.map((p) => (typeof p === "number" ? `Member ${p}` : String(p))).join(", ")
              : "-";
            const countBadge =
              r.count > 1
                ? `<span style="display:inline-block;margin-left:6px;padding:1px 6px;border-radius:4px;font-size:11px;font-weight:600;background:#e2e8f0;color:#475569;">x${r.count}</span>`
                : "";
            return `
            <tr style="background:${rowBg};">
              <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-family:Consolas,monospace;font-size:12px;color:#0f172a;white-space:nowrap;">${esc(r.code || "-")}${countBadge}</td>
              <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#334155;white-space:nowrap;">${esc(r.ruleName || "-")}</td>
              <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;white-space:nowrap;"><span style="${badgeStyle(r.type)}">${esc(r.type)}</span></td>
              <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#1e293b;">${esc(r.message || "-")}</td>
              <td style="padding:10px 12px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#475569;white-space:nowrap;">${esc(paramsText)}</td>
            </tr>`;
          })
          .join("")
      : `<tr><td colspan="5" style="padding:14px 12px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;">No granular reasons returned by insurer (${esc(details.summaryMessage)})</td></tr>`;

    const membersHtml = details.membersSummary.length
      ? details.membersSummary
          .map((m, idx) => {
            const pedHtml = m.pedList.length
              ? `<table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin-top:6px;border:1px solid #e2e8f0;border-radius:6px;">
                  <thead>
                    <tr style="background:#f8fafc;">
                      <th align="left" style="padding:7px 10px;border-bottom:1px solid #e2e8f0;font-size:11px;text-transform:uppercase;color:#64748b;">Declared Condition / Disease</th>
                      <th align="left" style="padding:7px 10px;border-bottom:1px solid #e2e8f0;font-size:11px;text-transform:uppercase;color:#64748b;">Duration</th>
                      <th align="left" style="padding:7px 10px;border-bottom:1px solid #e2e8f0;font-size:11px;text-transform:uppercase;color:#64748b;">ICD Range</th>
                      <th align="left" style="padding:7px 10px;border-bottom:1px solid #e2e8f0;font-size:11px;text-transform:uppercase;color:#64748b;">ICD Code</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${m.pedList
                      .map(
                        (p) => `
                      <tr>
                        <td style="padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;font-weight:600;color:#0f172a;">${esc(p.disease)}</td>
                        <td style="padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#334155;">${esc(p.duration)}</td>
                        <td style="padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#334155;">${esc(p.icdRange)}</td>
                        <td style="padding:8px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#334155;">${esc(p.icdCode)}</td>
                      </tr>`,
                      )
                      .join("")}
                  </tbody>
                </table>`
              : `<span style="font-size:12px;color:#64748b;">None declared</span>`;

            const flagsHtml = m.flaggedQuestions.length
              ? m.flaggedQuestions
                  .map(
                    (q) =>
                      `<span style="display:inline-block;margin:4px 6px 2px 0;padding:4px 10px;border-radius:999px;font-size:12px;background:#fef2f2;color:#991b1b;border:1px solid #fecaca;"><strong>${esc(q.question)}:</strong> ${esc(q.answer)}${q.details ? ` (${esc(q.details)})` : ""}</span>`,
                  )
                  .join("")
              : `<span style="font-size:12px;color:#64748b;">No affirmative habit / medical declarations</span>`;

            return `
            <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin-bottom:14px;border:1px solid #cbd5e1;border-radius:8px;overflow:hidden;background:#ffffff;">
              <tr>
                <td style="padding:10px 14px;background:#f8fafc;border-bottom:1px solid #e2e8f0;">
                  <table cellpadding="0" cellspacing="0" border="0" width="100%">
                    <tr>
                      <td style="font-size:14px;font-weight:700;color:#0f172a;">Member ${idx + 1}: ${esc(m.name)}</td>
                      <td align="right" style="font-size:12px;color:#475569;">
                        <span style="display:inline-block;padding:2px 8px;border-radius:4px;background:#e0f2fe;color:#0369a1;font-weight:600;">${esc(m.relationship)}</span>
                        &nbsp;
                        <span style="display:inline-block;padding:2px 8px;border-radius:4px;background:#f1f5f9;color:#334155;">${esc(m.gender)}</span>
                        &nbsp;
                        <span style="display:inline-block;padding:2px 8px;border-radius:4px;background:#f1f5f9;color:#334155;">DOB: ${esc(m.dob)}</span>${m.vitals ? `&nbsp;<span style="display:inline-block;padding:2px 8px;border-radius:4px;background:#f1f5f9;color:#334155;">${esc(m.vitals)}</span>` : ""}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td style="padding:12px 14px;">
                  <div style="font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.3px;margin-bottom:4px;">Habit &amp; Medical Flags</div>
                  <div style="margin-bottom:10px;">${flagsHtml}</div>
                  <div style="font-size:12px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:0.3px;">Declared Pre-Existing Diseases (PED)</div>
                  ${pedHtml}
                </td>
              </tr>
            </table>`;
          })
          .join("")
      : `<p style="font-size:13px;color:#64748b;">No insured member details present in workflow input.</p>`;

    const productDisplay = details.productName
      ? details.planName && details.planName !== details.productName
        ? `${details.productName} (${details.planName})`
        : details.productName
      : details.productCode;

    const locationParts = [details.proposer.city, details.proposer.state].filter((v) => v && v !== "N/A");
    const locationText =
      (locationParts.length ? locationParts.join(", ") : "N/A") +
      (details.proposer.pincode && details.proposer.pincode !== "N/A" ? ` - ${details.proposer.pincode}` : "");

    const policyPeriodText =
      details.policyPeriod.startDate !== "N/A" && details.policyPeriod.endDate !== "N/A"
        ? `${details.policyPeriod.startDate} to ${details.policyPeriod.endDate.split("T")[0]} (${details.policyPeriod.tenure})`
        : details.policyPeriod.tenure;

    const rawSectionHtml =
      details.rawUnderwritingResult || details.rawPolicyObjectSummary
        ? `
          <tr>
            <td style="padding:0 28px 24px 28px;">
              <div style="font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-bottom:10px;">Insurer Technical Snapshot</div>
              <pre style="margin:0;background:#0f172a;color:#e2e8f0;border-radius:6px;padding:14px;overflow:auto;font-family:Consolas,monospace;font-size:11.5px;line-height:1.45;">${esc(
                JSON.stringify(
                  {
                    ...(details.rawUnderwritingResult ? { underwritingResult: details.rawUnderwritingResult } : {}),
                    ...(details.rawPolicyObjectSummary ? { policyObjectSummary: details.rawPolicyObjectSummary } : {}),
                  },
                  null,
                  2,
                ),
              )}</pre>
            </td>
          </tr>`
        : "";

    return `
    <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f1f5f9;font-family:'Segoe UI',Roboto,Arial,sans-serif;color:#1e293b;padding:24px 12px;">
      <tr>
        <td align="center">
          <table cellpadding="0" cellspacing="0" border="0" width="760" style="max-width:760px;width:100%;background:#ffffff;border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;">

            <!-- Top Accent Bar & Header Banner -->
            <tr>
              <td style="height:5px;background:#dc2626;font-size:0;line-height:0;">&nbsp;</td>
            </tr>
            <tr>
              <td style="background:#0f172a;padding:22px 28px;color:#ffffff;">
                <table cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td>
                      <div style="font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#94a3b8;">Insurologist · Underwriting Operations</div>
                      <div style="font-size:21px;font-weight:700;margin-top:4px;color:#ffffff;">Underwriting Unsuccessful / NSTP Alert</div>
                      <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">${esc(details.insurerName)} &middot; ${esc(productDisplay)}</div>
                    </td>
                    <td align="right" valign="top">
                      <span style="display:inline-block;padding:6px 14px;border-radius:999px;background:#dc2626;color:#ffffff;font-size:12px;font-weight:700;letter-spacing:0.5px;">${esc(details.uwDecision)} &middot; ${esc(details.uwOutcome)}</span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- KPI Strip -->
            <tr>
              <td style="padding:18px 28px 6px 28px;">
                <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:separate;border-spacing:8px 0;">
                  <tr>
                    <td width="25%" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;">
                      <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:600;">Quotation No</div>
                      <div style="font-size:13px;font-weight:700;color:#0f172a;margin-top:3px;word-break:break-all;">${esc(details.quotationNo)}</div>
                    </td>
                    <td width="25%" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;">
                      <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:600;">Proposal / Quote ID</div>
                      <div style="font-size:14px;font-weight:700;color:#0f172a;margin-top:3px;">${esc(details.proposalNumber)}</div>
                    </td>
                    <td width="25%" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;">
                      <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:600;">Sum Insured</div>
                      <div style="font-size:14px;font-weight:700;color:#0f172a;margin-top:3px;">${esc(this.formatInr(details.premium.sumInsured))}</div>
                    </td>
                    <td width="25%" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;">
                      <div style="font-size:11px;color:#64748b;text-transform:uppercase;font-weight:600;">Total Premium</div>
                      <div style="font-size:14px;font-weight:700;color:#0f172a;margin-top:3px;">${esc(this.formatInr(details.premium.totalPremium))}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Decision Callout -->
            <tr>
              <td style="padding:12px 28px 18px 28px;">
                <table cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#fef2f2;border:1px solid #fecaca;border-left:4px solid #dc2626;border-radius:6px;">
                  <tr>
                    <td style="padding:12px 16px;">
                      <div style="font-size:12px;font-weight:700;color:#991b1b;text-transform:uppercase;letter-spacing:0.4px;">Status: ${esc(details.proposalStatus)} &nbsp;&bull;&nbsp; UW Decision: ${esc(details.uwDecision)} &nbsp;&bull;&nbsp; Outcome: ${esc(details.uwOutcome)}</div>
                      <div style="font-size:13.5px;color:#7f1d1d;margin-top:5px;line-height:1.45;">${esc(details.summaryMessage)}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Proposal & Premium Details (2 Columns) -->
            <tr>
              <td style="padding:0 28px 20px 28px;">
                <table cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td width="49%" valign="top">
                      <div style="font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;">Proposal &amp; Policy Reference</div>
                      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;border:1px solid #e2e8f0;">
                        <tr><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b;width:42%;">Insurer</td><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:600;color:#0f172a;">${esc(details.insurerName)}</td></tr>
                        <tr><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b;">Product / Plan</td><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:600;color:#0f172a;">${esc(productDisplay)}</td></tr>
                        <tr><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b;">Quote / Proposal ID</td><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;color:#0f172a;">${esc(details.proposalNumber)}</td></tr>
                        <tr><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b;">Quotation No</td><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;color:#0f172a;">${esc(details.quotationNo)}</td></tr>
                        <tr><td style="padding:7px 10px;font-size:12px;color:#64748b;">Policy Period</td><td style="padding:7px 10px;font-size:12.5px;color:#0f172a;">${esc(policyPeriodText)}</td></tr>
                      </table>
                    </td>
                    <td width="2%">&nbsp;</td>
                    <td width="49%" valign="top">
                      <div style="font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-bottom:8px;">Premium &amp; Proposer Summary</div>
                      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;border:1px solid #e2e8f0;">
                        <tr><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b;width:42%;">Base Premium</td><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;color:#0f172a;">${esc(this.formatInr(details.premium.basePremium))}</td></tr>
                        <tr><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b;">Discount / Tax</td><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;color:#0f172a;">${details.premium.discount !== "N/A" ? `-${esc(this.formatInr(details.premium.discount))}` : "N/A"} &nbsp;|&nbsp; Tax: ${esc(this.formatInr(details.premium.tax))}</td></tr>
                        <tr><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b;">Total Premium</td><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:700;color:#0f172a;">${esc(this.formatInr(details.premium.totalPremium))}</td></tr>
                        <tr><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#64748b;">Proposer</td><td style="padding:7px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;font-weight:600;color:#0f172a;">${esc(details.proposer.name)} (DOB: ${esc(details.proposer.dob)})</td></tr>
                        <tr><td style="padding:7px 10px;font-size:12px;color:#64748b;">Contact / City</td><td style="padding:7px 10px;font-size:12px;color:#0f172a;">${esc(details.proposer.mobile)} &bull; ${esc(details.proposer.email)}<br/><span style="color:#475569;">${esc(locationText)}${details.proposer.pan ? ` &bull; PAN: ${esc(details.proposer.pan)}` : ""}</span></td></tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Underwriting Reasons -->
            <tr>
              <td style="padding:0 28px 22px 28px;">
                <div style="font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-bottom:10px;">Underwriting Rules &amp; Reasons (${details.reasons.length})</div>
                <table cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;border:1px solid #cbd5e1;border-radius:6px;overflow:hidden;">
                  <thead>
                    <tr style="background:#f8fafc;">
                      <th align="left" style="padding:9px 12px;border-bottom:1px solid #cbd5e1;font-size:11px;text-transform:uppercase;color:#475569;">Code</th>
                      <th align="left" style="padding:9px 12px;border-bottom:1px solid #cbd5e1;font-size:11px;text-transform:uppercase;color:#475569;">Rule</th>
                      <th align="left" style="padding:9px 12px;border-bottom:1px solid #cbd5e1;font-size:11px;text-transform:uppercase;color:#475569;">Type</th>
                      <th align="left" style="padding:9px 12px;border-bottom:1px solid #cbd5e1;font-size:11px;text-transform:uppercase;color:#475569;">Reason Message</th>
                      <th align="left" style="padding:9px 12px;border-bottom:1px solid #cbd5e1;font-size:11px;text-transform:uppercase;color:#475569;">Applies To</th>
                    </tr>
                  </thead>
                  <tbody>${reasonsRows}</tbody>
                </table>
              </td>
            </tr>

            <!-- Insured Members -->
            <tr>
              <td style="padding:0 28px 20px 28px;">
                <div style="font-size:13px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.5px;border-bottom:2px solid #e2e8f0;padding-bottom:6px;margin-bottom:10px;">Insured Members &amp; Medical Declarations (${details.membersSummary.length})</div>
                ${membersHtml}
              </td>
            </tr>

            ${rawSectionHtml}

            <!-- Footer -->
            <tr>
              <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 28px;font-size:11.5px;color:#64748b;">
                <table cellpadding="0" cellspacing="0" border="0" width="100%">
                  <tr>
                    <td>Workflow ID: <span style="font-family:Consolas,monospace;color:#334155;">${esc(details.workflowInstanceId)}</span></td>
                    <td align="right">Tx ID: <span style="font-family:Consolas,monospace;color:#334155;">${esc(details.proposalTransactionId)}</span></td>
                  </tr>
                </table>
              </td>
            </tr>

          </table>
        </td>
      </tr>
    </table>`;
  }

  private buildTextBody(details: NormalizedNotificationPayload): string {
    const reasonsText = details.reasons.length
      ? details.reasons
          .map(
            (r, idx) =>
              `  ${idx + 1}. [${r.code || "N/A"} | ${r.ruleName || "N/A"} | ${r.type}${r.count > 1 ? ` x${r.count}` : ""}] ${r.message} (Params: ${(r.params || []).join(", ") || "N/A"})`,
          )
          .join("\n")
      : `  - ${details.summaryMessage}`;

    const membersText = details.membersSummary.length
      ? details.membersSummary
          .map((m, idx) => {
            const peds = m.pedList.length
              ? m.pedList
                  .map((p) => `${p.disease} (${p.duration}, ICD Range: ${p.icdRange}, ICD Code: ${p.icdCode})`)
                  .join("; ")
              : "None";
            const flags = m.flaggedQuestions.length
              ? m.flaggedQuestions.map((q) => `${q.question}: ${q.answer}`).join(", ")
              : "None";
            return `  ${idx + 1}. ${m.name} (${m.relationship} | ${m.gender}, DOB: ${m.dob}) | Flags: ${flags} | PEDs: ${peds}`;
          })
          .join("\n")
      : "  None";

    return [
      "UNDERWRITING UNSUCCESSFUL / NSTP PROPOSAL ALERT",
      "================================================",
      `Insurer / Product : ${details.insurerName} (${details.insurerCode}) / ${details.productName || details.productCode}`,
      `Proposal Number   : ${details.proposalNumber}`,
      `Quotation No      : ${details.quotationNo}`,
      `Quote ID          : ${details.quoteId}`,
      `Transaction ID    : ${details.proposalTransactionId}`,
      `Workflow Instance : ${details.workflowInstanceId}`,
      `Status            : ${details.proposalStatus}`,
      `UW Decision       : ${details.uwDecision} (${details.uwOutcome})`,
      `Summary           : ${details.summaryMessage}`,
      `Premium           : Base=${details.premium.basePremium}, Discount=${details.premium.discount}, Tax=${details.premium.tax}, Total=${details.premium.totalPremium} (SI=${details.premium.sumInsured}, Tenure=${details.premium.tenure})`,
      "",
      "Underwriting Reasons:",
      reasonsText,
      "",
      `Proposer: ${details.proposer.name} (DOB: ${details.proposer.dob}) | ${details.proposer.mobile} | ${details.proposer.email} | ${details.proposer.city}, ${details.proposer.state} ${details.proposer.pincode}`,
      "",
      "Insured Members:",
      membersText,
    ].join("\n");
  }
}
