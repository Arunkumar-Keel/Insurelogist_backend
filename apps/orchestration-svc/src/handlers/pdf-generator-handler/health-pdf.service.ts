import { Injectable, Logger } from '@nestjs/common';
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';

export interface HealthPdfContextParams {
  templateData: Record<string, any>;
  combinedContext?: Record<string, any>;
  currentCtx?: Record<string, any>;
  workFlowInPut?: Record<string, any>;
  quoteWfInstance?: any;
  targetInsurer?: any;
}

@Injectable()
export class HealthPdfService {
  private readonly logger = new Logger(HealthPdfService.name);

  constructor(private readonly grpc: DynamicGrpcValidationService) {}

  /**
   * Dynamically match a quote response against requested insurer target
   */
  isQuoteMatch(qr: any, target?: any): boolean {
    if (!qr || typeof qr !== 'object') return false;
    if (!target) return true;

    const insId = String(qr.insurerId || '').trim().toLowerCase();
    const gInsId = String(qr.gInsurerId || '').trim().toLowerCase();
    const insName = String(qr.insurerName || '').trim().toLowerCase();
    const pName = String(qr.planName || '').trim().toLowerCase();
    const qrQuoteId = String(qr.quoteId || qr.applicationNumber || '').trim().toLowerCase();
    const qrInstanceKey = String(qr.instanceKey || '').trim().toLowerCase();
    const qrVariantId = String(qr.variantId || '').trim().toLowerCase();

    if (typeof target === 'string') {
      const t = target.trim().toLowerCase();
      if (!t) return true;
      return (
        insId === t ||
        gInsId === t ||
        insName === t ||
        qrQuoteId === t ||
        qrInstanceKey === t ||
        qrVariantId === t ||
        (t.length > 2 && (insName.includes(t) || t.includes(insName) || pName.includes(t) || t.includes(pName)))
      );
    }

    if (typeof target === 'object') {
      const targetGInsId = String(target.gInsurerId || '').trim().toLowerCase();
      const targetInsCode = String(target.insurerCode || '').trim().toLowerCase();
      const targetInsId = String(target.insurerId || '').trim().toLowerCase();
      const targetInsName = String(target.insurerName || '').trim().toLowerCase();
      const targetPlanName = String(target.planName || '').trim().toLowerCase();
      const targetQuoteId = String(target.quoteId || '').trim().toLowerCase();
      const targetInstanceKey = String(target.instanceKey || '').trim().toLowerCase();
      const targetVariantId = String(target.variantId || '').trim().toLowerCase();

      // 1. Exact quoteId or instanceKey match takes highest precedence
      if (targetQuoteId && (qrQuoteId === targetQuoteId || qrInstanceKey === targetQuoteId)) return true;
      if (targetInstanceKey && (qrInstanceKey === targetInstanceKey || qrQuoteId === targetInstanceKey)) return true;

      // 2. Variant match
      if (targetVariantId && qrVariantId && qrVariantId === targetVariantId) return true;

      // 3. Insurer identification match
      if (targetGInsId && gInsId && gInsId === targetGInsId) return true;
      if (targetInsCode && (insId === targetInsCode || gInsId === targetInsCode)) return true;
      if (targetInsId && (insId === targetInsId || gInsId === targetInsId)) return true;
      if (targetInsName && insName && (insName.includes(targetInsName) || targetInsName.includes(insName))) return true;

      // 4. Plan name match
      if (targetPlanName && pName && (pName.includes(targetPlanName) || targetPlanName.includes(pName))) return true;
    }

    return false;
  }

  /**
   * Format quoteResponse fields cleanly into templateData object
   */
  formatHealthQuote(obj: any, qr: any): any {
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
      quoteResponse: qr,
      insurerName: qr.insurerName || obj.insurerName || '',
      planName: qr.planName || obj.planName || '',
      variantId: qr.variantId || obj.variantId || '',
      variantName: qr.variantName || obj.variantName || '',
      quoteId: qr.quoteId || obj.quoteId || obj.applicationNumber || '',
      applicationNumber: qr.quoteId || obj.applicationNumber || obj.quoteId || '',
      sumInsured: qr.sumInsured || obj.sumInsured || obj.confirmedSumInsured || '',
      policyTenure: qr.policyTenure || obj.policyTenure || obj.confirmedPolicyTenure || '1 Year',
      policyStartDate: qr.policyStartDate || obj.policyStartDate || obj.confirmedPolicyStartDate || '',
      policyEndDate: qr.policyEndDate || obj.policyEndDate || obj.confirmedPolicyEndDate || '',
      policyExpiryDate: qr.policyExpiryDate || obj.policyExpiryDate || qr.policyEndDate || obj.policyEndDate || '',
      totalPremium: premBreakdown.totalPremium ?? qr.totalPremium ?? obj.totalPremium ?? prem.totalPremium ?? qr.premium ?? '',
      basePremium: premBreakdown.basePremium ?? qr.basePremium ?? obj.basePremium ?? prem.basePremium ?? '',
      discount: validDiscount,
      tax: premBreakdown.tax ?? qr.tax ?? obj.tax ?? prem.tax ?? prem.gst ?? '',
      gst: premBreakdown.tax ?? qr.tax ?? obj.tax ?? prem.tax ?? prem.gst ?? '',
      members: qr.members || obj.members || obj.quoteMembers || [],
      covers: qr.coverageDetails?.covers || qr.covers || obj.covers || [],
    };
  }

  /**
   * Extract or flatten quote response data for health quotes
   */
  extractHealthQuote(obj: any, target?: any): any {
    if (!obj || typeof obj !== 'object') return null;

    if (obj.quoteResponse && typeof obj.quoteResponse === 'object') {
      const qr = obj.quoteResponse;
      if (this.isQuoteMatch(qr, target)) {
        return this.formatHealthQuote(obj, qr);
      }
    }

    for (const key of Object.keys(obj)) {
      if (obj[key] && typeof obj[key] === 'object') {
        const result = this.extractHealthQuote(obj[key], target);
        if (result) return result;
      }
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
    let { templateData, combinedContext, currentCtx, workFlowInPut, quoteWfInstance, targetInsurer } = params;
    if (!templateData) return templateData;

    // If templateData has a quote that does NOT match targetInsurer, or if no quote yet, extract matching quote!
    const needsMatch =
      !templateData.totalPremium ||
      (targetInsurer && !this.isQuoteMatch(templateData, targetInsurer));

    if (needsMatch) {
      const hasTargetCriteria = targetInsurer && Boolean(
        targetInsurer.gInsurerId ||
        targetInsurer.insurerCode ||
        targetInsurer.insurerId ||
        targetInsurer.insurerName ||
        targetInsurer.quoteId ||
        targetInsurer.instanceKey ||
        targetInsurer.planName ||
        targetInsurer.variantId
      );

      const extracted =
        this.extractHealthQuote(combinedContext, targetInsurer) ||
        this.extractHealthQuote(templateData, targetInsurer) ||
        (!hasTargetCriteria ? (this.extractHealthQuote(combinedContext) || this.extractHealthQuote(templateData)) : null);

      if (extracted) {
        templateData = {
          ...templateData,
          ...extracted,
          quoteResponse: extracted.quoteResponse || extracted,
        };
      }
    }

    // 1. Flatten quoteResponse if present directly on templateData and matches targetInsurer
    if (templateData.quoteResponse && (!targetInsurer || this.isQuoteMatch(templateData.quoteResponse, targetInsurer))) {
      const qr = templateData.quoteResponse;
      const formatted = this.formatHealthQuote(templateData, qr);
      templateData = { ...templateData, ...formatted };
    }

    // Ensure policy dates and tenure are populated
    templateData.policyTenure =
      templateData.policyTenure ||
      templateData.confirmedPolicyTenure ||
      combinedContext?.policyTenure ||
      combinedContext?.basicDetails?.policyTenure ||
      '1 Year';
    templateData.policyStartDate =
      templateData.policyStartDate ||
      templateData.confirmedPolicyStartDate ||
      combinedContext?.policyStartDate ||
      combinedContext?.basicDetails?.policyStartDate ||
      '';
    templateData.policyExpiryDate =
      templateData.policyExpiryDate ||
      templateData.policyEndDate ||
      templateData.confirmedPolicyExpiryDate ||
      combinedContext?.policyExpiryDate ||
      combinedContext?.basicDetails?.policyExpiryDate ||
      '';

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

    // 4. Resolve Variant Name dynamically if variantId is present
    const variantId =
      templateData.variantId ||
      templateData.quoteResponse?.variantId ||
      combinedContext?.variantId ||
      '';

    if (variantId && !templateData.variantName) {
      try {
        const insurerId =
          templateData.gInsurerId ||
          templateData.insurerId ||
          combinedContext?.gInsurerId;
        const gSubProductId =
          templateData.gSubProductId ||
          templateData.productCode ||
          combinedContext?.gSubProductId;

        const variantsRes: any = await this.grpc.execute(
          'motor_insurer',
          'ListInsurerSubProductVariants',
          {
            gInsurerId: insurerId,
            ...(gSubProductId ? { gSubProductId } : {}),
            id: variantId,
            limit: 100,
          },
        );
        const variants = variantsRes?.items || [];
        let matched = variants.find((v: any) => v.id === variantId);
        if (!matched && gSubProductId) {
          const allRes: any = await this.grpc.execute(
            'motor_insurer',
            'ListInsurerSubProductVariants',
            { gInsurerId: insurerId, id: variantId, limit: 100 },
          );
          matched = (allRes?.items || []).find((v: any) => v.id === variantId);
        }
        if (matched?.variantName) {
          templateData.variantName = matched.variantName;
        }
      } catch (err: any) {
        this.logger.warn(`Failed to resolve variantName in health PDF: ${err?.message}`);
      }
    }

    // 5. Extract and resolve selected add-ons from workflow context
    const quoteContextData =
      quoteWfInstance?.contextData
        ? typeof quoteWfInstance.contextData === 'string'
          ? JSON.parse(quoteWfInstance.contextData)
          : quoteWfInstance.contextData
        : null;

    const addonSources = [
      workFlowInPut,
      currentCtx,
      combinedContext,
      quoteContextData,
      templateData,
    ];

    const selectedAddons = await this.extractAndResolveSelectedAddons(addonSources);
    // User requirement: In the health quote PDF, display ONLY the selected add-ons, NOT the base coverages
    templateData.addons = selectedAddons;
    templateData.covers = selectedAddons;
    templateData.coverages = selectedAddons;

    return templateData;
  }

  /**
   * Dynamically extract and resolve selected add-ons from workflow context sources
   */
  async extractAndResolveSelectedAddons(sources: any[]): Promise<any[]> {
    const rawAddons: any[] = [];
    const seen = new Set<string>();

    const collectFromObject = (obj: any, depth = 0) => {
      if (!obj || depth > 8) return;

      if (typeof obj === 'string') {
        const trimmed = obj.trim();
        if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
          try {
            obj = JSON.parse(trimmed);
          } catch {
            return;
          }
        } else {
          return;
        }
      }

      if (typeof obj !== 'object') return;

      // 1. Collect from members or quoteMembers array
      const memberList = Array.isArray(obj.members)
        ? obj.members
        : Array.isArray(obj.quoteMembers)
        ? obj.quoteMembers
        : null;

      if (memberList) {
        for (const m of memberList) {
          if (!m || typeof m !== 'object') continue;
          const memberCovers = Array.isArray(m.covers)
            ? m.covers
            : Array.isArray(m.addons)
            ? m.addons
            : Array.isArray(m.selectedAddons)
            ? m.selectedAddons
            : Array.isArray(m.memberDetails?.covers)
            ? m.memberDetails.covers
            : Array.isArray(m.memberDetails?.addons)
            ? m.memberDetails.addons
            : [];

          for (const c of memberCovers) {
            if (!c || typeof c !== 'object') continue;
            const name = String(c.name || c.coverName || c.addonName || c.title || '').trim();
            const id = String(c.addonId || c.id || c.coverCode || c.addonCode || '').trim();
            const key = (name || id).toLowerCase();
            if (key && !seen.has(key)) {
              seen.add(key);
              rawAddons.push({
                ...c,
                name: name || c.coverName || c.addonName,
                coverName: name || c.coverName || c.addonName,
                addonId: id || c.addonId,
                coverCode: id || c.coverCode,
                selectedValue: c.selectedValue ?? c.value ?? c.option ?? c.selectedOption,
              });
            }
          }
        }
      }

      // 2. Collect from top-level addons or selectedAddons arrays
      for (const field of ['addons', 'selectedAddons', 'optedAddons', 'chosenAddons', 'insurerAddons']) {
        if (Array.isArray(obj[field])) {
          for (const c of obj[field]) {
            if (!c || typeof c !== 'object') continue;
            const name = String(c.name || c.coverName || c.addonName || c.title || '').trim();
            const id = String(c.addonId || c.id || c.coverCode || c.addonCode || '').trim();
            const key = (name || id).toLowerCase();
            if (key && !seen.has(key)) {
              seen.add(key);
              rawAddons.push({
                ...c,
                name: name || c.coverName || c.addonName,
                coverName: name || c.coverName || c.addonName,
                addonId: id || c.addonId,
                coverCode: id || c.coverCode,
                selectedValue: c.selectedValue ?? c.value ?? c.option ?? c.selectedOption,
              });
            }
          }
        }
      }

      // Recurse into all nested objects/arrays (skip base coverage lists)
      for (const key of Object.keys(obj)) {
        if (key === 'coverageDetails' || key === 'discounts') continue;
        const val = obj[key];
        if (val && (typeof val === 'object' || (typeof val === 'string' && val.length > 2 && (val.trim().startsWith('{') || val.trim().startsWith('['))))) {
          collectFromObject(val, depth + 1);
        }
      }
    };

    for (const src of sources) {
      collectFromObject(src);
    }

    if (rawAddons.length === 0) {
      return [];
    }

    return Promise.all(
      rawAddons.map(async (addon) => {
        const name = addon.name || addon.coverName || '';
        let optVal = addon.selectedValue ?? addon.value ?? addon.option ?? '';

        // If optVal is a master UUID or key-value ID / slug, resolve its keyName dynamically
        const isIdOrSlug =
          optVal &&
          typeof optVal === 'string' &&
          optVal.length >= 8 &&
          /^[a-z0-9_-]+$/i.test(optVal);

        if (isIdOrSlug && this.grpc) {
          let resolved = false;
          try {
            // First check HealthKeyValueStore
            const hRes: any = await this.grpc.verify(
              'masters',
              'GetKeyHealthValueStore',
              { id: optVal },
              'keyName',
              { returnData: true },
            );
            if (hRes?.keyName) {
              optVal = hRes.keyName;
              resolved = true;
            }
          } catch {
            // try general next
          }

          if (!resolved) {
            try {
              // Check GeneralKeyValueStore
              const gRes: any = await this.grpc.verify(
                'masters',
                'GetGeneralKeyValueStore',
                { id: optVal },
                'keyName',
                { returnData: true },
              );
              if (gRes?.keyName) {
                optVal = gRes.keyName;
              }
            } catch {
              // fallback to original optVal
            }
          }
        }

        const displayVal = optVal ? String(optVal) : 'Opted';

        return {
          ...addon,
          name,
          coverName: name,
          coverCode: addon.addonId || addon.coverCode || '',
          addonId: addon.addonId || '',
          selectedValue: displayVal,
          coverAttribute: [{ value: displayVal }],
          isAddon: true,
        };
      }),
    );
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

        const matchedContextMember =
          contextMembers[idx] ||
          contextMembers.find(
            (cm: any) =>
              cm &&
              ((cm.dateOfBirth && (cm.dateOfBirth === m.dateOfBirth || cm.dateOfBirth === m.dob)) ||
               (cm.gender && cm.gender === m.gender)),
          );

        // If raw relation is not a master UUID or slug (e.g. insurer code '24', '13'), retrieve master ID from context member
        const isRelUuidOrSlug = (val: string) =>
          typeof val === 'string' && val.length >= 8 && /^[a-z0-9_-]+$/i.test(val);

        if (!isRelUuidOrSlug(targetRel) && matchedContextMember) {
          const ctxRel =
            matchedContextMember?.relationship ||
            matchedContextMember?.memberDetails?.relationship ||
            matchedContextMember?.relation;
          if (ctxRel) {
            targetRel = String(ctxRel).trim();
          }
        }

        // Single gRPC call to master management GetGeneralKeyValueStore / GetKeyHealthValueStore to get the actual keyName
        let resolvedName = '';
        if (isRelUuidOrSlug(targetRel) && this.grpc) {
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
          } catch {
            try {
              const hRes: any = await this.grpc.verify(
                'masters',
                'GetKeyHealthValueStore',
                { id: targetRel },
                'keyName',
                { returnData: true },
              );
              if (hRes?.keyName) {
                resolvedName = hRes.keyName;
              }
            } catch {
              // fallback
            }
          }
        } else if (targetRel && isNaN(Number(targetRel))) {
          resolvedName = targetRel.charAt(0).toUpperCase() + targetRel.slice(1).toLowerCase();
        }

        // Resolve gender if it's a UUID, slug, or single char
        let resolvedGender =
          m.gender ||
          matchedContextMember?.gender ||
          matchedContextMember?.memberDetails?.gender ||
          '';
        const isGenderUuidOrSlug =
          typeof resolvedGender === 'string' &&
          resolvedGender.length >= 8 &&
          /^[a-z0-9_-]+$/i.test(resolvedGender);

        if (isGenderUuidOrSlug && this.grpc) {
          try {
            const gRes: any = await this.grpc.verify(
              'masters',
              'GetGeneralKeyValueStore',
              { id: resolvedGender },
              'keyName',
              { returnData: true },
            );
            if (gRes?.keyName) {
              resolvedGender = gRes.keyName;
            }
          } catch {
            try {
              const hRes: any = await this.grpc.verify(
                'masters',
                'GetKeyHealthValueStore',
                { id: resolvedGender },
                'keyName',
                { returnData: true },
              );
              if (hRes?.keyName) {
                resolvedGender = hRes.keyName;
              }
            } catch {
              // fallback
            }
          }
        } else if (String(resolvedGender).toUpperCase() === 'M') {
          resolvedGender = 'Male';
        } else if (String(resolvedGender).toUpperCase() === 'F') {
          resolvedGender = 'Female';
        }

        const matchedCovers =
          m.covers ||
          matchedContextMember?.covers ||
          matchedContextMember?.addons;

        return {
          ...m,
          ...(resolvedName ? { relationship: resolvedName, relation: resolvedName } : {}),
          gender: resolvedGender || m.gender,
          dateOfBirth: '',
          dob: '',
          ...(matchedCovers ? { covers: matchedCovers } : {}),
        };
      }),
    );
  }

  /**
   * Sanitize health quote PDF template:
   * 1. Remove Date of Birth column from members table
   * 2. Rename 'Coverages & Add-ons' section to 'Add-ons'
   * 3. Rename 'Cover Name' table column to 'Add-on Name'
   */
  sanitizeHealthTemplate(templateHtml: string): string {
    if (!templateHtml || typeof templateHtml !== 'string') return templateHtml;
    let sanitized = templateHtml;
    // Remove <th>Date of Birth</th>
    sanitized = sanitized.replace(/<th\b[^>]*>\s*Date of Birth\s*<\/th>/gi, '');
    // Remove <td> with dateOfBirth / dob
    sanitized = sanitized.replace(/<td\b[^>]*>\s*\{\{#if\s+(?:this\.)?(?:dateOfBirth|dob)\}\}[\s\S]*?\{\{\/if\}\}\s*<\/td>/gi, '');
    // Update 'Coverages & Add-ons' header to 'Add-ons'
    sanitized = sanitized.replace(/Coverages &amp; Add-ons/gi, 'Add-ons');
    sanitized = sanitized.replace(/Coverages & Add-ons/gi, 'Add-ons');
    // Update 'Cover Name' table header to 'Add-on Name'
    sanitized = sanitized.replace(/<th\b[^>]*>\s*Cover Name\s*<\/th>/gi, '<th>Add-on Name</th>');
    return sanitized;
  }
}

