import { Injectable, Logger } from '@nestjs/common';
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';

export interface HealthPdfContextParams {
  templateData: Record<string, any>;
  combinedContext?: Record<string, any>;
  currentCtx?: Record<string, any>;
  workFlowInPut?: Record<string, any>;
  quoteWfInstance?: any;
  requestedInsurerId?: string;
}

@Injectable()
export class HealthPdfService {
  private readonly logger = new Logger(HealthPdfService.name);

  constructor(private readonly grpc: DynamicGrpcValidationService) {}

  /**
   * Extract or flatten quote response data for health quotes
   */
  extractHealthQuote(obj: any, requestedInsurerId?: string): any {
    if (!obj || typeof obj !== 'object') return null;

    if (obj.quoteResponse && typeof obj.quoteResponse === 'object') {
      const qr = obj.quoteResponse;
      if (
        requestedInsurerId &&
        qr.insurerId &&
        qr.insurerId !== requestedInsurerId &&
        qr.gInsurerId !== requestedInsurerId
      ) {
        return null;
      }
      const premBreakdown = typeof qr.premiumBreakdown === 'object' ? qr.premiumBreakdown : {};
      const prem = typeof qr.premium === 'object' ? qr.premium : {};
      const rawDiscount = premBreakdown.discount ?? qr.discount ?? obj.discount;
      const numDiscount = Number(rawDiscount);
      const validDiscount = !isNaN(numDiscount) && numDiscount > 0 ? numDiscount : null;
      return {
        ...obj,
        ...qr,
        ...premBreakdown,
        ...prem,
        insurerName: qr.insurerName || obj.insurerName || 'Galaxy Health Insurance',
        planName: qr.planName || obj.planName || 'Galaxy Health Insurance Policy',
        quoteId: qr.quoteId || obj.quoteId || obj.applicationNumber || '',
        applicationNumber: qr.quoteId || obj.applicationNumber || obj.quoteId || '',
        sumInsured: qr.sumInsured || obj.sumInsured || obj.confirmedSumInsured || '',
        totalPremium: premBreakdown.totalPremium ?? qr.totalPremium ?? obj.totalPremium ?? prem.totalPremium ?? '',
        basePremium: premBreakdown.basePremium ?? qr.basePremium ?? obj.basePremium ?? prem.basePremium ?? '',
        discount: validDiscount,
        tax: premBreakdown.tax ?? qr.tax ?? obj.tax ?? prem.tax ?? prem.gst ?? '',
        gst: premBreakdown.tax ?? qr.tax ?? obj.tax ?? prem.tax ?? prem.gst ?? '',
        members: qr.members || obj.members || obj.quoteMembers || [],
      };
    }

    for (const key of Object.keys(obj)) {
      const result = this.extractHealthQuote(obj[key], requestedInsurerId);
      if (result) return result;
    }
    return null;
  }

  /**
   * Process and normalize all health-specific template data:
   * 1. Quotes flattening
   * 2. Plan type dynamic resolution via masters key value store
   * 3. Member relationships dynamic resolution via masters key value store
   */
  async prepareTemplateData(params: HealthPdfContextParams): Promise<Record<string, any>> {
    let { templateData, combinedContext, currentCtx, workFlowInPut, quoteWfInstance } = params;
    if (!templateData) return templateData;

    // 1. Flatten quoteResponse if present directly on templateData
    if (templateData.quoteResponse) {
      const qr = templateData.quoteResponse;
      const premBreakdown = typeof qr.premiumBreakdown === 'object' ? qr.premiumBreakdown : {};
      const prem = typeof qr.premium === 'object' ? qr.premium : {};
      const rawDiscount = premBreakdown.discount ?? qr.discount ?? templateData.discount;
      const numDiscount = Number(rawDiscount);
      const validDiscount = !isNaN(numDiscount) && numDiscount > 0 ? numDiscount : null;
      templateData = {
        ...templateData,
        ...qr,
        ...premBreakdown,
        ...prem,
        insurerName: qr.insurerName || templateData.insurerName || 'Galaxy Health Insurance',
        planName: qr.planName || templateData.planName || 'Galaxy Health Insurance Policy',
        quoteId: qr.quoteId || templateData.quoteId || templateData.applicationNumber || '',
        sumInsured: qr.sumInsured || templateData.sumInsured || templateData.confirmedSumInsured || '',
        totalPremium: premBreakdown.totalPremium ?? qr.totalPremium ?? templateData.totalPremium ?? prem.totalPremium ?? '',
        basePremium: premBreakdown.basePremium ?? qr.basePremium ?? templateData.basePremium ?? prem.basePremium ?? '',
        discount: validDiscount,
        tax: premBreakdown.tax ?? qr.tax ?? templateData.tax ?? prem.tax ?? prem.gst ?? '',
        members: qr.members || templateData.members || templateData.quoteMembers || [],
      };
    }

    // 2. Resolve Health Plan Type dynamically via master management key value store
    templateData.planType =
      templateData.planType ||
      templateData.basicDetails?.planType ||
      combinedContext?.basicDetails?.planType ||
      '';

    if (
      templateData.planType &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(templateData.planType)
    ) {
      try {
        const res: any = await this.grpc.verify(
          'masters',
          'GetGeneralKeyValueStore',
          { id: templateData.planType },
          'keyName',
          { returnData: true },
        );
        if (res?.keyName) {
          templateData.planType = res.keyName;
        }
      } catch (err) {
        this.logger.warn(`Failed to resolve planType via masters key-value store: ${err?.message}`);
      }
    }

    if (String(templateData.planType).toUpperCase() === 'FLOATER') {
      templateData.planType = 'Family Floater';
    }

    // 3. Resolve Member Relationships dynamically via master management key value store
    if (Array.isArray(templateData.members) && templateData.members.length > 0) {
      templateData.members = await this.resolveMemberRelationships({
        members: templateData.members,
        combinedContext,
        currentCtx,
        workFlowInPut,
        quoteWfInstance,
      });
    }

    return templateData;
  }

  /**
   * Dynamically resolve member relationships using master management key value store
   */
  async resolveMemberRelationships(options: {
    members: any[];
    combinedContext?: Record<string, any>;
    currentCtx?: Record<string, any>;
    workFlowInPut?: Record<string, any>;
    quoteWfInstance?: any;
  }): Promise<any[]> {
    const { members, combinedContext, currentCtx, workFlowInPut, quoteWfInstance } = options;

    const findMembersInObject = (obj: any): any[] => {
      if (!obj || typeof obj !== 'object') return [];
      if (Array.isArray(obj.members) && obj.members.length > 0) {
        const hasMasterRel = obj.members.some((item: any) => {
          const r = item?.relationship || item?.memberDetails?.relationship || item?.relation;
          return r && (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(r) || isNaN(Number(r)));
        });
        if (hasMasterRel) return obj.members;
      }
      if (Array.isArray(obj.quoteMembers) && obj.quoteMembers.length > 0) return obj.quoteMembers;
      for (const key of ['workFlowInPut', 'input', 'basicDetails', 'formInput', 'formData']) {
        if (obj[key] && typeof obj[key] === 'object') {
          const res = findMembersInObject(obj[key]);
          if (res.length > 0) return res;
        }
      }
      return [];
    };

    const quoteContextData =
      quoteWfInstance?.contextData
        ? typeof quoteWfInstance.contextData === 'string'
          ? JSON.parse(quoteWfInstance.contextData)
          : quoteWfInstance.contextData
        : null;

    const contextMembers =
      (quoteContextData && findMembersInObject(quoteContextData).length > 0
        ? findMembersInObject(quoteContextData)
        : null) ||
      (findMembersInObject(combinedContext).length > 0 ? findMembersInObject(combinedContext) : null) ||
      (findMembersInObject(currentCtx).length > 0 ? findMembersInObject(currentCtx) : null) ||
      (findMembersInObject(workFlowInPut).length > 0 ? findMembersInObject(workFlowInPut) : null) ||
      [];

    return Promise.all(
      members.map(async (m: any, idx: number) => {
        if (!m || typeof m !== 'object') return m;
        const rawRel = m.relationship || m.relation || m.relationshipWithProposer || '';
        let targetRel = String(rawRel).trim();

        // If raw relation is not a master UUID (e.g. insurer code '24', '13'), retrieve master ID from context member
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetRel) && contextMembers.length > 0) {
          const matchedContextMember =
            contextMembers[idx] ||
            contextMembers.find(
              (cm: any) =>
                cm &&
                ((cm.dateOfBirth && (cm.dateOfBirth === m.dateOfBirth || cm.dateOfBirth === m.dob)) ||
                 (cm.gender && cm.gender === m.gender)),
            );
          const ctxRel =
            matchedContextMember?.relationship ||
            matchedContextMember?.memberDetails?.relationship ||
            matchedContextMember?.relation;
          if (ctxRel) {
            targetRel = String(ctxRel).trim();
          }
        }

        // Single gRPC call to master management GetGeneralKeyValueStore to get the actual keyName
        let resolvedName = '';
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetRel) && this.grpc) {
          try {
            const res: any = await this.grpc.verify(
              'masters',
              'GetGeneralKeyValueStore',
              { id: targetRel },
              'keyName',
              { returnData: true },
            );
            if (res?.keyName) {
              resolvedName = res.keyName;
            }
          } catch (err) {
            this.logger.warn(`Failed to resolve member relation ${targetRel} via masters key-value store: ${err?.message}`);
          }
        } else if (targetRel && isNaN(Number(targetRel))) {
          resolvedName = targetRel.charAt(0).toUpperCase() + targetRel.slice(1).toLowerCase();
        }

        if (resolvedName) {
          return {
            ...m,
            relationship: resolvedName,
            relation: resolvedName,
          };
        }

        return m;
      }),
    );
  }
}

