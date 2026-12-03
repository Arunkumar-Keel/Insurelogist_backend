import { Inject, Injectable } from '@nestjs/common';
import { RawRCDto } from './dto/rc.dto';
import type { Logger } from 'pino';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { ResponseFactory } from '@app/shared';
import { RawRC, RcVehicle } from './interface/rc.interface';
import { ExternalRcApiService } from './external-rc-api.service';
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';
@Injectable()
export class RcService {
  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly externalRcApiService: ExternalRcApiService,
    @Inject('LOGGER') private readonly logger: Logger,

  ) { }



  private mapToGrpc(vehicle: any) {
    return {
      id: vehicle.id ?? '',
      registrationNo: vehicle.registrationNo ?? '',
      ownerName: vehicle.ownerName ?? '',
      fatherName: vehicle.fatherName ?? '',
      permanentAddress: vehicle.permanentAddress ?? '',
      presentAddress: vehicle.presentAddress ?? '',
      registrationLocation: vehicle.registrationLocation ?? '',
      rtoCodeExternal: vehicle.rtoCodeExternal ?? '',
      stateCode: vehicle.stateCode ?? '',
      stateName: vehicle.stateName ?? '',
      mMakeName: vehicle.mMakeName ?? '',
      mModelName: vehicle.mModelName ?? '',
      mVariantName: vehicle.mVariantName ?? '',
      makeNameVahan: vehicle.makeNameVahan ?? '',
      modelNameVahan: vehicle.modelNameVahan ?? '',
      bodyTypeDescription: vehicle.bodyTypeDescription ?? '',
      fuelDescription: vehicle.fuelDescription ?? '',
      vehicleType: vehicle.vehicleType ?? '',
      vehicleCategory: vehicle.vehicleCategory ?? '',
      vehicleClassDescription: vehicle.vehicleClassDescription ?? '',
      vehicleColor: vehicle.vehicleColor ?? '',
      manufactureMonth: vehicle.manufactureMonth ?? 0,
      manufactureYear: vehicle.manufactureYear ?? 0,
      cubicCapacity: vehicle.cubicCapacity ?? 0,
      grossWeight: vehicle.grossWeight ?? 0,
      unladenWeight: vehicle.unladenWeight ?? 0,
      wheelbase: vehicle.wheelbase ?? 0,
      seatingCapacity: vehicle.seatingCapacity ?? 0,
      sleeperCapacity: vehicle.sleeperCapacity ?? 0,
      standCapacity: vehicle.standCapacity ?? 0,
      numberOfCylinders: vehicle.numberOfCylinders ?? 0,
      engineNumber: vehicle.engineNumber ?? '',
      chassisNumber: vehicle.chassisNumber ?? '',
      insuranceCompany: vehicle.insuranceCompany ?? '',
      insurancePolicyNumber: vehicle.insurancePolicyNumber ?? '',
      pucNo: vehicle.pucNo ?? '',
      pucExpiryDate: this.formatDate(vehicle.pucExpiryDate),
      rcStatus: vehicle.rcStatus ?? '',
      vehicleAgeText: vehicle.vehicleAgeText ?? '',
      financerName: vehicle.financerName ?? '',
      error: '',
      registrationDate: vehicle.registrationDate
        ? vehicle.registrationDate.toISOString().split('T')[0]
        : '',
      mMakeId: vehicle.mMakeId ?? '',
      mModelId: vehicle.mModelId ?? '',
      mVariantId: vehicle.mVariantId ?? '',
      mRtoId: vehicle.mRtoId ?? '',
      fuelTypeId: vehicle.fuelTypeId ?? ''
    };
  }
  private formatDate(date: Date | string | null | undefined): string {
    if (!date) return '';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '';
    return d.toISOString().split('T')[0];
  }
  private async enrichRcVehicle(vehicle: any) {
    const [make, model, variant, rto, insurer, financerList, fuelTypeResult] = await Promise.allSettled([
      vehicle.mMakeId
        ? this.grpcValidator.verify('masters', 'GetMake', { id: vehicle.mMakeId }, 'motor make', { returnData: true })
        : Promise.resolve(null),
      vehicle.mModelId
        ? this.grpcValidator.verify('masters', 'GetModel', { id: vehicle.mModelId }, 'motor model', { returnData: true })
        : Promise.resolve(null),
      vehicle.mVariantId
        ? this.grpcValidator.verify('masters', 'GetVariant', { id: vehicle.mVariantId }, 'motor variant', { returnData: true })
        : Promise.resolve(null),
      vehicle.mRtoId
        ? this.grpcValidator.verify('masters', 'GetRTO', { id: vehicle.mRtoId }, 'motor rto', { returnData: true })
        : Promise.resolve(null),
      vehicle.gPrevInsuranceId
        ? this.grpcValidator.verify('masters', 'GetInsurer', { id: vehicle.gPrevInsuranceId }, 'general insurer', { returnData: true })
        : Promise.resolve(null),
      vehicle.gFincancerId
        ? this.grpcValidator.verify(
          'masters', 'ListGeneralFinancerListMaster',
          { filters: { isActive: true }, dropdown: true },
          'general financer list', { returnData: true }
        )
        : Promise.resolve(null),
      vehicle.fuelTypeId
        ? this.grpcValidator.verify(
          'masters', 'GetKeyValueStore',
          { id: vehicle.fuelTypeId },
          'fuel type', { returnData: true }
        ).catch(() => null)
        : Promise.resolve(null),
    ]);

    const resolve = (result: PromiseSettledResult<any>, id: string, nameField = 'name') => {
      if (result.status === 'fulfilled' && result.value) {
        return { id, name: result.value[nameField] ?? null };
      }
      return null;
    };

    // financer needs special handling — response is a list, not a single record
    let financer: { id: string; name: string | null } | null = null;
    if (vehicle.gFincancerId && financerList.status === 'fulfilled') {
      const match = financerList.value?.items?.find((f: any) => f.id === vehicle.gFincancerId);
      financer = match ? { id: match.id, name: match.name ?? null } : { id: vehicle.gFincancerId, name: null };
    }

    // fuel resolution with fallback to vehicle.fuelDescription
    let fuel: { id: string; name: string | null } | null = null;
    if (fuelTypeResult.status === 'fulfilled' && fuelTypeResult.value) {
      fuel = {
        id: vehicle.fuelTypeId,
        name: fuelTypeResult.value.keyName ?? fuelTypeResult.value.name ?? vehicle.fuelDescription ?? null,
      };
    } else if (vehicle.fuelTypeId || vehicle.fuelDescription) {
      fuel = {
        id: vehicle.fuelTypeId ?? '',
        name: vehicle.fuelDescription ?? null,
      };
    }

    return {
      ...vehicle,
      fuelTypeId: vehicle.fuelTypeId ?? null,
      registrationDate: this.formatDate(vehicle.registrationDate),
      insuranceExpiryDate: this.formatDate(vehicle.insuranceExpiryDate),
      rcExpiryDate: this.formatDate(vehicle.rcExpiryDate),
      rcFitUpto: this.formatDate(vehicle.rcFitUpto),
      pucExpiryDate: this.formatDate(vehicle.pucExpiryDate),
      createdAt: this.formatDate(vehicle.createdAt),
      updatedAt: this.formatDate(vehicle.updatedAt),
      deletedAt: this.formatDate(vehicle.deletedAt),
      make: resolve(make, vehicle.mMakeId),
      model: resolve(model, vehicle.mModelId),
      variant: resolve(variant, vehicle.mVariantId),
      rto: resolve(rto, vehicle.mRtoId),
      insurer: resolve(insurer, vehicle.gPrevInsuranceId, 'companyName'),
      financer,
      fuel,
    };
  }
  private normalizeInsuranceName(name: string): string {
    let cleaned = (name || '').toLowerCase();
    cleaned = cleaned.replace(/&/g, ' and ');
    cleaned = cleaned.replace(/\bfin\b/g, 'finance');
    cleaned = cleaned.replace(/\bfinancial\b/g, 'finance');
    cleaned = cleaned.replace(/\bser\b/g, 'services');
    cleaned = cleaned.replace(/\b(ltd|limited|pvt|private|inc|corp|corporation|co|company|general|insurance|llp|the)\b/g, '');
    cleaned = cleaned.replace(/[^a-z0-9 ]/g, '');
    cleaned = cleaned.replace(/\s+/g, ' ').trim();
    return cleaned;
  }

  private scoreInsuranceMatch(vahanName: string, masterName: string): number {
    const vahanTokens = new Set(this.normalizeInsuranceName(vahanName).split(' ').filter(Boolean));
    const masterTokens = new Set(this.normalizeInsuranceName(masterName).split(' ').filter(Boolean));

    if (vahanTokens.size === 0 || masterTokens.size === 0) return 0;

    let matches = 0;
    for (const token of vahanTokens) {
      if (masterTokens.has(token)) matches++;
    }

    // Jaccard-style: intersection / union
    const union = new Set([...vahanTokens, ...masterTokens]).size;
    return matches / union;
  }


  private async resolveInsurerId(insuranceCompanyName?: string): Promise<string | undefined> {
    if (!insuranceCompanyName?.trim()) return undefined;

    try {
      // Fetch all insurers via gRPC list call
      const response = await this.grpcValidator.verify(
        'masters',
        'ListInsurers',
        {
          page: 1,
          limit: 500,  // fetch all at once, insurers list is small
          filters: { isActive: 'true', isDeleted: 'false' }
        },
        'general insurer list',
        { returnData: true }
      );

      const allInsurers: any[] = response?.items ?? [];
      if (!allInsurers.length) return undefined;

      const normalizedInput = this.normalizeInsuranceName(insuranceCompanyName);
      let bestMatch: { id: string; score: number } | null = null;

      for (const insurer of allInsurers) {
        const normalizedMaster = this.normalizeInsuranceName(insurer.companyName);

        // Exact normalized match — return immediately
        if (normalizedMaster === normalizedInput) {
          return insurer.id;
        }

        // Score-based fuzzy match
        const score = this.scoreInsuranceMatch(insuranceCompanyName, insurer.companyName);
        if (score > 0.5 && (!bestMatch || score > bestMatch.score)) {
          bestMatch = { id: insurer.id, score };
        }
      }

      if (bestMatch) {
        this.logger.info({
          action: 'INSURANCE_FUZZY_MATCH',
          vahanName: insuranceCompanyName,
          score: bestMatch.score,
          matchedId: bestMatch.id,
        });
        return bestMatch.id;
      }

      this.logger.warn({
        action: 'INSURANCE_MATCH_NOT_FOUND',
        vahanName: insuranceCompanyName,
      });
      return undefined;

    } catch (error) {
      this.logger.warn({
        action: 'RESOLVE_INSURER_FAILED',
        insuranceCompanyName,
        error: error.message,
      });
      return undefined;
    }
  }

  private async resolveFinancerId(financerName?: string): Promise<string | undefined> {
    if (!financerName?.trim()) return undefined;
    try {
      const response = await this.grpcValidator.verify(
        'masters',
        'ListGeneralFinancerListMaster',
        {
          filters: { isActive: true },
          dropdown: true,
        },
        'general financer list',
        { returnData: true }
      );

      const allFinancers: any[] = response?.items ?? [];
      if (!allFinancers.length) return undefined;
      console.log(allFinancers, "allFinancers")

      const normalizedInput = this.normalizeInsuranceName(financerName);
      console.log(normalizedInput, "normalizedInputnormalizedInput")

      let bestMatch: { id: string; score: number } | null = null;

      for (const financer of allFinancers) {
        const normalizedMaster = this.normalizeInsuranceName(financer.name);

        if (normalizedMaster === normalizedInput) {
          return financer.id;
        }

        const score = this.scoreInsuranceMatch(financerName, financer.name);
        if (score > 0.5 && (!bestMatch || score > bestMatch.score)) {
          bestMatch = { id: financer.id, score };
        }
      }

      if (bestMatch) {
        this.logger.info({
          action: 'FINANCER_FUZZY_MATCH',
          vahanName: financerName,
          score: bestMatch.score,
          matchedId: bestMatch.id,
        });
        return bestMatch.id;
      }

      this.logger.warn({
        action: 'FINANCER_MATCH_NOT_FOUND',
        vahanName: financerName,
      });
      return undefined;

    } catch (error) {
      this.logger.warn({
        action: 'RESOLVE_FINANCER_FAILED',
        financerName,
        error: error.message,
      });
      return undefined;
    }
  }


  private extractModelAndVariant(modelRaw?: string): {
    model?: string;
    variant?: string;
  } {
    if (!modelRaw) return {};

    const cleaned = modelRaw.trim().toLowerCase();

    // Split by space
    const parts = cleaned.split(/\s+/);

    if (parts.length === 1) {
      return {
        model: this.capitalize(parts[0]),
      };
    }

    // First word = model
    const model = this.capitalize(parts[0]);

    // Rest = variant
    const variant = parts
      .slice(1)
      .map(p => this.capitalize(p))
      .join(' ');

    return { model, variant };
  }

  private capitalize(word: string): string {
    return word.charAt(0).toUpperCase() + word.slice(1);
  }

  private cleanMakeName(make?: string): string | undefined {
    if (!make) return undefined;

    let cleaned = make.toLowerCase();

    cleaned = cleaned.replace(
      /\b(ltd|limited|pvt|private|inc|corp|corporation|motors|motor|auto|cars|india|co|company|llp)\b/g,
      ''
    );

    cleaned = cleaned.replace(/[&]/g, ' ');
    cleaned = cleaned.replace(/\s+/g, ' ').trim();

    if (!cleaned) return undefined;

    return cleaned
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }


  private normalizeForSearch(s: string): string {
    return (s || "")
      .toLowerCase()
      .replace(/\+/g, " plus ")
      .replace(/[^a-z0-9 ]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  private async fetchVariantById(mVariantId?: string) {
    if (!mVariantId) return null;

    try {
      const variantResponse = await this.grpcValidator.verify(
        'masters',
        'GetVariant',
        { id: mVariantId },
        'motor variant',
        { returnData: true }
      );
      // The variant data returned from gRPC
      return variantResponse ?? null;
    } catch (err) {
      this.logger.warn({
        action: 'FETCH_VARIANT_FAILED',
        mVariantId,
        error: err.message,
      });
      return null;
    }
  }

  private async resolveAlias(vehicleQuery?: string, makerDescription?: string): Promise<{
    mVariantId?: string;
    mMakeId?: string;
    mModelId?: string;
    ambiguous?: boolean;
  } | null> {
    if (!vehicleQuery) return null;

    const normalizedQuery = this.normalizeForSearch(vehicleQuery);
    if (!normalizedQuery) return null;

    //  GLOBAL alias lookup
    const alias = await this.repo.findFirst<any>(
      'MmvVariantAlias',
      {
        aliasText: normalizedQuery,
        isActive: true,
        isDeleted: false,
      }
    );

    if (alias?.mVariantId) {
      const activeVariant = await this.fetchVariantById(alias.mVariantId);
      if (activeVariant) {
        return {
          mVariantId: alias.mVariantId,
          mMakeId: activeVariant.motorModel?.make?.id,
          mModelId: activeVariant.motorModel?.id,
          ambiguous: false,
        };
      }
      this.logger.warn({
        action: 'ALIAS_VARIANT_STALE_REPARSING',
        aliasText: normalizedQuery,
        staleVariantId: alias.mVariantId,
      });
    }

    const mmvResponse = await this.grpcValidator.verify(
      'masters',
      'ParseVehicle',
      { query: normalizedQuery, top_k: 10, topK: 10 },
      'ParseVehicle',
      { returnData: true }
    );
    const candidates: any[] = mmvResponse?.mmvs ?? [];
    if (candidates.length === 0) return null;

    const normalizedMakerDesc = this.normalizeForSearch(makerDescription || '');
    const makeMatched = normalizedMakerDesc
      ? candidates.filter((c) => {
          const makeNorm = this.normalizeForSearch(c?.make || '');
          return makeNorm && normalizedMakerDesc.includes(makeNorm);
        })
      : [];
    const pool = makeMatched.length > 0 ? makeMatched : candidates;

    const best = pool[0];
    const topScore = Number(best?.confidence) || 0;
    if (!best?.variantId) return null;

    // Detect ambiguity: multiple distinct variant names tied at top score (within epsilon) or very low confidence
    const topTied = pool.filter((c) => (Number(c?.confidence) || 0) >= topScore - 0.001);
    const distinctVariantNames = new Set(
      topTied.map((c) => this.normalizeForSearch(c?.variant || '')).filter(Boolean)
    );
    const isLowConfidence = topScore < 0.3;
    const isAmbiguous = distinctVariantNames.size > 1 || isLowConfidence;

    if (isAmbiguous) {
      const distinctMakeIds = new Set(topTied.map((c) => c?.makeId).filter(Boolean));
      const distinctModelIds = new Set(topTied.map((c) => c?.modelId).filter(Boolean));
      this.logger.warn({
        action: 'VARIANT_AMBIGUOUS_LEFT_NULL',
        vehicleQuery,
        topScore,
        tiedVariants: Array.from(distinctVariantNames),
      });
      return {
        mMakeId: distinctMakeIds.size === 1 ? best.makeId : undefined,
        mModelId: distinctModelIds.size === 1 ? best.modelId : undefined,
        mVariantId: undefined,
        ambiguous: true,
      };
    }

    if (alias) {
      await this.repo.update('MmvVariantAlias', { id: alias.id }, {
        mVariantId: best.variantId,
        confidence: topScore,
      });
    } else {
      await this.repo.create('MmvVariantAlias', {
        aliasText: normalizedQuery,
        mVariantId: best.variantId,
        confidence: topScore,
        source: 'AZLOGICS',
        isActive: true,
        isDeleted: false,
      });
    }

    return {
      mVariantId: best.variantId,
      mMakeId: best.makeId,
      mModelId: best.modelId,
      ambiguous: false,
    };
  }

  private async resolveRtoIdByCode(rtoCode?: string): Promise<string | undefined> {
    if (!rtoCode) return undefined;

    try {
      const rto = await this.grpcValidator.verify(
        'masters',
        'GetRTOByCode',
        { code: rtoCode },
        'motor rto',
        { returnData: true }
      );

      return rto?.id;
    } catch (error) {
      this.logger.warn({
        action: 'RTO_LOOKUP_FAILED',
        rtoCode,
        error: error.message,
      });
      return undefined;
    }
  }

  private async getMasterFuelTypes(): Promise<Array<{ id: string; keyName: string }>> {
    try {
      const response = await this.grpcValidator.verify(
        'masters',
        'ListKeyValueStorePaginated',
        {
          code: 'FU_TY_003',
          limit: 100,
          isActive: true,
        },
        'fuel types list',
        { returnData: true }
      );
      const items = response?.items ?? [];
      return items.map((it: any) => ({
        id: it.id,
        keyName: it.keyName,
      }));
    } catch (err) {
      this.logger.warn({
        action: 'FETCH_MASTER_FUEL_TYPES_FAILED',
        error: err.message,
      });
      return [];
    }
  }

  private async resolveFuelTypeId(rawFuel?: string): Promise<string | undefined> {
    if (!rawFuel?.trim()) return undefined;
    const masterFuels = await this.getMasterFuelTypes();
    if (!masterFuels.length) return undefined;

    const upper = rawFuel.trim().toUpperCase();

    // 1. Direct normalized name match
    const directMatch = masterFuels.find(
      (f) => f.keyName?.trim().toUpperCase() === upper
    );
    if (directMatch) return directMatch.id;

    // 2. Special aliases/compounds from Vahan:
    // e.g. ELECTRIC(BOV), BATTERY -> Battery / Electric
    if (upper.includes('ELECTRIC') || upper.includes('BATTERY') || upper.includes('BOV')) {
      const electricMatch = masterFuels.find((f) => {
        const k = f.keyName?.toUpperCase() || '';
        return k.includes('BATTERY') || k.includes('ELECTRIC');
      });
      if (electricMatch) return electricMatch.id;
    }

    // Prioritize Inbuilt CNG for OEM vehicles
    if (upper.includes('CNG')) {
      const cngInbuilt = masterFuels.find((f) => {
        const k = f.keyName?.toUpperCase() || '';
        return k.includes('INBUILT') && k.includes('CNG');
      });
      if (cngInbuilt) return cngInbuilt.id;

      const cngMatch = masterFuels.find((f) => {
        const k = f.keyName?.toUpperCase() || '';
        return k.includes('CNG');
      });
      if (cngMatch) return cngMatch.id;
    }

    // Prioritize Inbuilt LPG for OEM vehicles
    if (upper.includes('LPG')) {
      const lpgInbuilt = masterFuels.find((f) => {
        const k = f.keyName?.toUpperCase() || '';
        return k.includes('INBUILT') && k.includes('LPG');
      });
      if (lpgInbuilt) return lpgInbuilt.id;

      const lpgMatch = masterFuels.find((f) => {
        const k = f.keyName?.toUpperCase() || '';
        return k.includes('LPG');
      });
      if (lpgMatch) return lpgMatch.id;
    }

    // 3. Substring matching (e.g. PETROL(E20) contains PETROL, DIESEL, HYBRID)
    const sorted = [...masterFuels].sort(
      (a, b) => (b.keyName?.length || 0) - (a.keyName?.length || 0)
    );
    for (const f of sorted) {
      const k = f.keyName?.trim().toUpperCase();
      if (!k || k === 'ANY OTHER') continue;
      const baseName = k.split('(')[0].trim();
      if (baseName && (upper.includes(baseName) || baseName.includes(upper))) {
        return f.id;
      }
    }

    // 4. Fallback to 'Any other' if available
    const other = masterFuels.find((f) =>
      f.keyName?.trim().toUpperCase().includes('OTHER')
    );
    return other?.id;
  }

  async createRto(payload: { meta?: any } & RawRCDto) {

    const { meta, ...dto } = payload;
    if (dto.registrationNo) {
      dto.registrationNo = dto.registrationNo.trim().toUpperCase();
    }
    try {

      const existingRc = await this.repo.findFirst<RawRC>(
        'rawRc',
        { registrationNo: dto.registrationNo, isDeleted: false }
      );

      // if (existingRc) {
      //   return ResponseFactory.conflict('RC already exists');
      // }

      let existingVehicle = await this.repo.findFirst<RcVehicle>(
        'RcVehicle',
        { registrationNo: dto.registrationNo, isDeleted: false }
      );

      if (existingVehicle) {
        if (!existingVehicle.fuelTypeId && existingVehicle.fuelDescription) {
          const resolvedFuelId = await this.resolveFuelTypeId(existingVehicle.fuelDescription);
          if (resolvedFuelId) {
            const updatePayload: Partial<RcVehicle> = { fuelTypeId: resolvedFuelId };
            if (existingVehicle.mVariantId) {
              const currentVariant = await this.fetchVariantById(existingVehicle.mVariantId);
              if (currentVariant && currentVariant.fuelTypeId && currentVariant.fuelTypeId !== resolvedFuelId) {
                const modelId = currentVariant.motorModelId || currentVariant.motorModel?.id;
                if (modelId) {
                  try {
                    const siblingRes: any = await this.grpcValidator.verify(
                      'masters',
                      'ListVariants',
                      { motorModelId: modelId, fuelTypeId: resolvedFuelId, limit: 100 },
                      'sibling variant lookup on existing vehicle',
                      { returnData: true }
                    );
                    const items: any[] = siblingRes?.items || [];
                    const matched = items.find(
                      (it: any) => currentVariant.name && it.name?.trim().toLowerCase() === currentVariant.name.trim().toLowerCase()
                    ) || items[0];
                    if (matched?.id) {
                      updatePayload.mVariantId = matched.id;
                      if (matched.motorModel?.make?.id) updatePayload.mMakeId = matched.motorModel.make.id;
                      if (matched.motorModel?.id) updatePayload.mModelId = matched.motorModel.id;
                    }
                  } catch (e) { }
                }
              }
            }
            try {
              existingVehicle = await this.repo.update<RcVehicle, Partial<RcVehicle>>('RcVehicle', { id: existingVehicle.id }, updatePayload);
            } catch (updateErr) {
              this.logger.warn({ action: 'BACKFILL_FUEL_TYPE_FAILED', error: updateErr.message });
            }
          }
        }
        this.logger.info({
          action: 'RC_ALREADY_EXISTS_RETURNING',
          registrationNo: dto.registrationNo,
          vehicleId: existingVehicle.id,
        });
        const enriched = await this.enrichRcVehicle(existingVehicle);
        return { vehicle: enriched };
      }
      const rcResponse = await this.externalRcApiService.fetchRc(dto.registrationNo);
      const rcData = rcResponse?.data ?? {};
      // const rcData =
      // {
      //   "client_id": "rc_HmzcKKTqmUuLshDbVRHn",
      //   "rc_number": "TN02BA5197",
      //   "fit_up_to": "2029-10-23",
      //   "registration_date": "2014-10-24",
      //   "owner_name": "SRINIVASAN R",
      //   "father_name": "",
      //   "present_address": "O NO 5 N NO 8, THIRUVADUDURAI ADHINAM STREET, ARUMBAKKAM CHENNAI, , Tamil Nadu, 600106",
      //   "permanent_address": "O NO 5 N NO 8, THIRUVADUDURAI ADHINAM STREET, ARUMBAKKAM CHENNAI, , Tamil Nadu, 600106",
      //   "mobile_number": "",
      //   "vehicle_category": "2WN",
      //   "vehicle_chasi_number": "MD2A57BZ2EWC19120",
      //   "vehicle_engine_number": "PAZWEC03998",
      //   "maker_description": "BAJAJ AUTO LTD",
      //   "maker_model": "DISCOVER 125",
      //   "body_type": "SOLO WITH PILLION",
      //   "fuel_type": "PETROL",
      //   "color": "RED",
      //   "norms_type": "Not Available",
      //   "financer": "HDFC BANK LTD",
      //   "financed": true,
      //   "insurance_company": "Acko General Insurance Limited",
      //   "insurance_policy_number": "ABTA00454639505/00",
      //   "insurance_upto": "2022-12-14",
      //   "manufacturing_date": "7/2014",
      //   "manufacturing_date_formatted": "2014-07",
      //   "registered_at": "RTO CHENNAI (NORTH WEST), Tamil Nadu",
      //   "latest_by": "2026-02-11",
      //   "less_info": true,
      //   "tax_upto": "2029-10-23",
      //   "tax_paid_upto": "2029-10-23",
      //   "cubic_capacity": "124.00",
      //   "vehicle_gross_weight": "119",
      //   "no_cylinders": "1",
      //   "seat_capacity": "2",
      //   "sleeper_capacity": "0",
      //   "standing_capacity": "0",
      //   "wheelbase": "1305",
      //   "unladen_weight": "119",
      //   "vehicle_category_description": "M-Cycle/Scooter(2WN)",
      //   "pucc_number": "",
      //   "pucc_upto": null,
      //   "permit_number": "",
      //   "permit_issue_date": null,
      //   "permit_valid_from": null,
      //   "permit_valid_upto": null,
      //   "permit_type": "",
      //   "national_permit_number": "",
      //   "national_permit_upto": null,
      //   "national_permit_issued_by": null,
      //   "non_use_status": null,
      //   "non_use_from": null,
      //   "non_use_to": null,
      //   "blacklist_status": "",
      //   "noc_details": "",
      //   "owner_number": "1",
      //   "rc_status": "ACTIVE",
      //   "masked_name": false,
      //   "challan_details": null,
      //   "variant": null,
      //   "rto_code": "",
      //   "response_metadata": {
      //       "masked_chassis": false,
      //       "masked_engine": false,
      //       "masked_owner_name": false
      //   }
      // }
      const rtoCode =
        rcData.rto_code && rcData.rto_code.trim() !== ""
          ? rcData.rto_code
          : dto.registrationNo?.substring(0, 4);
      let mRtoId = await this.resolveRtoIdByCode(rtoCode);
      let gPrevInsuranceId = await this.resolveInsurerId(rcData.insurance_company);
      let gFincancerId = await this.resolveFinancerId(rcData.financer);
      const fuelTypeId = await this.resolveFuelTypeId(rcData.fuel_type);
      const resolvedMmv = await this.resolveAlias(rcData.maker_model, rcData.maker_description);
      let variantInfo = resolvedMmv?.mVariantId
        ? await this.fetchVariantById(resolvedMmv.mVariantId)
        : null;

      // Verify fuel type: if alias variant's fuel type does not match RC fuel type, locate sibling variant under the same model
      if (variantInfo && fuelTypeId && variantInfo.fuelTypeId && variantInfo.fuelTypeId !== fuelTypeId) {
        const modelId = variantInfo.motorModelId || variantInfo.motorModel?.id;
        if (modelId) {
          try {
            const siblingRes: any = await this.grpcValidator.verify(
              'masters',
              'ListVariants',
              {
                motorModelId: modelId,
                fuelTypeId: fuelTypeId,
                limit: 100,
              },
              'sibling variant lookup by fuel',
              { returnData: true }
            );
            const items: any[] = siblingRes?.items || [];
            if (items.length > 0) {
              const targetName = variantInfo.name?.trim().toLowerCase();
              const matchedSibling = items.find(
                (it: any) => it.name && it.name.trim().toLowerCase() === targetName
              ) || items[0];

              if (matchedSibling?.id) {
                const refreshed = await this.fetchVariantById(matchedSibling.id);
                if (refreshed) {
                  this.logger.info({
                    action: 'VARIANT_SWITCHED_FOR_FUEL_MATCH',
                    fromVariantId: variantInfo.id,
                    fromFuelTypeId: variantInfo.fuelTypeId,
                    toVariantId: refreshed.id,
                    toFuelTypeId: refreshed.fuelTypeId,
                  });
                  variantInfo = refreshed;
                }
              }
            }
          } catch (siblingErr) {
            this.logger.warn({
              action: 'SIBLING_VARIANT_LOOKUP_FAILED',
              modelId,
              fuelTypeId,
              error: siblingErr.message,
            });
          }
        }
      }

      if (!resolvedMmv) {
        this.logger.warn({ msg: 'Vehicle alias not found', vehicle: rcData.maker_model });
      }

      let newRc: any = existingRc;
      if (!newRc) {
        try {
          newRc = await this.repo.create<RawRC, Partial<RawRC>>('rawRc', {
            registrationNo: dto.registrationNo,
            raw: rcData,
            isActive: dto.isActive ?? true,
            createdBy: meta?.createdBy,
          });
        } catch (rcErr: any) {
          if (rcErr?.code === 'P2002') {
            newRc = await this.repo.findFirst<RawRC>('rawRc', {
              registrationNo: dto.registrationNo,
              isDeleted: false,
            });
            if (!newRc) throw rcErr;
          } else {
            throw rcErr;
          }
        }
      } else {
        try {
          newRc = await this.repo.update<RawRC, Partial<RawRC>>(
            'rawRc',
            { id: existingRc!.id },
            {
              raw: rcData,
              isActive: true,
              isDeleted: false,
            }
          );
        } catch (updateErr) {
          this.logger.warn({ action: 'UPDATE_EXISTING_RAW_RC_FAILED', error: updateErr.message });
        }
      }




      // const vehicleQuery = rcData.vehicle_make_model?.trim();
      // const normalizedQuery = this.normalizeForSearch(vehicleQuery);
      const cleanMake = this.cleanMakeName(rcData.maker_description);
      const { model: cleanModel, variant: cleanVariant } =
        this.extractModelAndVariant(rcData.maker_model);
      const vehicleData: Partial<RcVehicle> = {
        registrationNo: dto.registrationNo,
        rawRc: {
          connect: { id: newRc?.id }
        } as any,

        // Owner & address
        ownerName: rcData.owner_name,
        fatherName: rcData.father_name || undefined,
        permanentAddress: rcData.permanent_address,
        presentAddress: rcData.present_address,

        // Registration & RTO
        registrationDate: rcData.registration_date ? new Date(rcData.registration_date) : undefined,
        registrationLocation: rcData.registered_at,
        rtoCode: rtoCode,
        mRtoId: mRtoId,
        stateName: rcData.registered_at?.split(',').pop()?.trim(),
        stateCode: undefined,

        // Make / Model - REMOVED mMakeName, mModelName, mVariantName
        makeNameVahan: rcData.maker_description,
        modelNameVahan: rcData.maker_model,
        mMakeId: variantInfo?.motorModel?.make?.id ?? resolvedMmv?.mMakeId,
        mModelId: variantInfo?.motorModel?.id ?? resolvedMmv?.mModelId,
        mVariantId: variantInfo?.id,
        fuelTypeId: fuelTypeId ?? variantInfo?.fuelTypeId,
        bodyTypeDescription: rcData.body_type,
        fuelDescription: rcData.fuel_type,
        vehicleCategory: rcData.vehicle_category,
        vehicleClassDescription: rcData.vehicle_category_description,
        vehicleColor: rcData.color,

        // Specs
        manufactureMonth: rcData.manufacturing_date ? parseInt(rcData.manufacturing_date.split('/')[0]) : undefined,
        manufactureYear: rcData.manufacturing_date ? parseInt(rcData.manufacturing_date.split('/')[1]) : undefined,
        cubicCapacity: rcData.cubic_capacity ? parseInt(rcData.cubic_capacity) : undefined,
        grossWeight: rcData.vehicle_gross_weight ? parseInt(rcData.vehicle_gross_weight) : undefined,
        unladenWeight: rcData.unladen_weight ? parseInt(rcData.unladen_weight) : undefined,
        wheelbase: rcData.wheelbase ? parseInt(rcData.wheelbase) : undefined,
        seatingCapacity: rcData.seat_capacity ? parseInt(rcData.seat_capacity) : undefined,
        sleeperCapacity: rcData.sleeper_capacity ? parseInt(rcData.sleeper_capacity) : undefined,
        standCapacity: rcData.standing_capacity ? parseInt(rcData.standing_capacity) : undefined,
        numberOfCylinders: rcData.no_cylinders ? parseInt(rcData.no_cylinders) : undefined,

        engineNumber: rcData.vehicle_engine_number,
        chassisNumber: rcData.vehicle_chasi_number,

        insuranceCompany: rcData.insurance_company,
        insurancePolicyNumber: rcData.insurance_policy_number,
        insuranceExpiryDate: rcData.insurance_upto ? new Date(rcData.insurance_upto) : undefined,
        gPrevInsuranceId,
        rcFitUpto: rcData.fit_up_to ? new Date(rcData.fit_up_to) : undefined,
        rcExpiryDate: rcData.tax_upto ? new Date(rcData.tax_upto) : undefined,

        pucNo: rcData.pucc_number,
        pucExpiryDate: rcData.pucc_upto ? new Date(rcData.pucc_upto) : undefined,

        rcStatus: rcData.rc_status,
        normsDescription: rcData.norms_type,
        financerName: rcData.financer,
        gFincancerId,

        extra: {
          clientId: rcData.client_id,
          ownerNumber: rcData.owner_number,
          financed: rcData.financed,
          mobileNumber: rcData.mobile_number,
          latestUpdatedAt: rcData.latest_by,
          lessInfo: rcData.less_info,
          taxPaidUpto: rcData.tax_paid_upto,
          permitDetails: {
            permitNumber: rcData.permit_number,
            permitIssueDate: rcData.permit_issue_date,
            permitValidFrom: rcData.permit_valid_from,
            permitValidUpto: rcData.permit_valid_upto,
            permitType: rcData.permit_type,
          },
          nationalPermitDetails: {
            number: rcData.national_permit_number,
            upto: rcData.national_permit_upto,
            issuedBy: rcData.national_permit_issued_by,
          },
          nonUseDetails: {
            status: rcData.non_use_status,
            from: rcData.non_use_from,
            to: rcData.non_use_to,
          },
          blacklistStatus: rcData.blacklist_status,
          nocDetails: rcData.noc_details,
          variant: rcData.variant,
          challanDetails: rcData.challan_details,
          responseMetadata: rcData.response_metadata,
        },

        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      };



      let createdVehicle: any;
      try {
        createdVehicle = await this.repo.create<RcVehicle, Partial<RcVehicle>>('RcVehicle', vehicleData);
      } catch (vehErr: any) {
        if (vehErr?.code === 'P2002') {
          createdVehicle = await this.repo.findFirst<RcVehicle>('RcVehicle', {
            registrationNo: dto.registrationNo,
            isDeleted: false,
          });
          if (!createdVehicle) throw vehErr;
        } else {
          throw vehErr;
        }
      }
      const enriched = await this.enrichRcVehicle(createdVehicle);
      this.logger.info({
        action: 'CREATE_RTO_SUCCESS',
        registrationNo: dto.registrationNo,
        vehicleId: createdVehicle.id,
        mmv: {
          normalized: {
            make: cleanMake,
            model: cleanModel,
            variant: rcData.variant ?? cleanVariant,
          },
          vahan: {
            make: rcData.maker_description,
            model: rcData.maker_model,
          },
        },

      });
      await this.auditHelper
        .log({
          entityTypeId: 'rawRc',
          entityId: newRc?.id,
          actionDesc: 'CREATE',
          sourceService: 'insurelogist-svc',
          severity: 'INFO',
          deltaData: newRc,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          })
        );
      return { vehicle: enriched };


    } catch (error: any) {
      // If concurrent request already inserted the vehicle in the meantime
      if (error?.code === 'P2002') {
        const raceVehicle = await this.repo.findFirst<RcVehicle>('RcVehicle', {
          registrationNo: dto.registrationNo,
          isDeleted: false,
        });
        if (raceVehicle) {
          this.logger.info({
            action: 'RC_CONCURRENT_RACE_RESOLVED',
            registrationNo: dto.registrationNo,
            vehicleId: raceVehicle.id,
          });
          const enriched = await this.enrichRcVehicle(raceVehicle);
          return { vehicle: enriched };
        }
      }

      this.logger.error({
        action: 'CREATE_RTO_ERROR',
        // registrationNo: dto?.registrationNo,
        status: error?.response?.status,
        data: error?.response?.data,
        message: error?.message,
        stack: error?.stack,
      });
      await this.auditHelper
        .log({
          entityTypeId: 'rawRc',
          actionDesc: 'CREATE',
          sourceService: 'insurelogist-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({
            action: 'AUDIT_LOG_FAILED',
            error: err.message,
          })
        );

      if (error?.response?.status === 401) {
        return ResponseFactory.unauthorized('RC API authentication failed');
      }

      throw error;
    }
  }

  async getByRegistrationNo(registrationNo: string) {
    try {
      const result = await this.repo.findFirst<any>(
        'RcVehicle',
        { registrationNo }
      );

      if (!result) return null;
      return this.mapToGrpc(result);
    } catch (error) {
      throw error;
    }
  }


}


