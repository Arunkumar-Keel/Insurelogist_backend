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

  private mapRawRc(rc: RawRC) {
    return {
      id: rc.id,
      registrationNo: rc.registrationNo,
      source: rc.source,
      raw: rc.raw,
      isActive: rc.isActive,
      createdAt: rc.createdAt,
    };
  }

  private normalizeForSearch(s: string): string {
    return (s || "")
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }
  
private async resolveAlias(vehicleQuery?: string) {
  if (!vehicleQuery) return null;

  const normalizedQuery = this.normalizeForSearch(vehicleQuery);
  if (!normalizedQuery) return null;

  const alias = await this.repo.findFirst<any>(
    'MmvVariantAlias',
    {
      aliasText: normalizedQuery,
      isActive: true,
      isDeleted: false,
    }
  );

  if (alias) {
    return alias; // ✅ reuse for ALL vehicle numbers
  }

  // 2️⃣ Create ONLY if alias does not exist
  const mmvResponse = await this.grpcValidator.verify(
    'masters',
    'ParseVehicle',
    { query: vehicleQuery, top_k: 1 },
    'ParseVehicle',
    { returnData: true }
  );

  const best = mmvResponse?.mmvs?.[0];
  const confidence = Number(best?.confidence) || 0;

  if (!best || confidence < 0.3) return null;

  return this.repo.create('MmvVariantAlias', {
    aliasText: normalizedQuery,
    mVariantId: best.variantId,
    confidence,
    source: 'AZLOGICS',
    isActive: true,
    isDeleted: false,
  });
}

  async createRto(payload: { meta?: any } & RawRCDto) {
    try {
      const { meta, ...dto } = payload;

      const existingRc = await this.repo.findFirst<RawRC>(
        'rawRc',
        { registrationNo: dto.registrationNo }
      );

      if (existingRc) {
        return ResponseFactory.conflict('RC already exists');
      }

      const existingVehicle = await this.repo.findFirst<RcVehicle>(
        'RcVehicle',
        { registrationNo: dto.registrationNo }
      );

      if (existingVehicle) {
        return ResponseFactory.conflict('Vehicle already exists');
      }

      // const rcResponse = await this.externalRcApiService.fetchRc(dto.registrationNo);
      // const rcData = rcResponse?.data ?? {};
      const rcData = { "rc_blacklist_status": null, "body_type_description": "SEDAN", "rc_chassis_number": "MAKDF559EP4401042", "father_name": "PRABAKARAN", "financer": "BANK OF BARODA", "insurance": { "company": "IFFCO Tokio General Insurance Co. Ltd.", "expiry_date": "06-Jun-2026", "policy_number": "83185473" }, "national_permit_expiry_date": "", "national_permit_issued_by": "", "national_permit_number": "", "norms_description": "BHARAT STAGE VI", "vehicle_owner_number": "1", "user_permanent_address": "Chennai, 600097", "rc_engine_number": "L12B47818095", "rc_expiry_date": "08-Jun-2038", "rc_fit_upto": "", "rc_noc_details": "BHARAT STAGE VI", "rc_permit_expiry_date": "", "rc_permit_issued_date": "", "rc_permit_number": "", "rc_permit_start_date": "", "rc_permit_type": "", "rc_pucc_expiry_date": "08-Jun-2024", "rc_pucc_no": "Newv4", "rc_registration_date": "09-Jun-2023", "rc_registration_location": "SHOLINGANALLUR RTO, Tamil Nadu", "rc_registration_number": "TN14AE1109", "rc_state_code": "TN", "rc_status": "ACTIVE", "rc_status_as_on": "", "rc_tax_upto": "", "rc_source": "", "user_name": "RAVISHANKAR P", "user_present_address": "Chennai, 600097 Tamil Nadu ", "vehicle_category": "LMV", "vehicle_class_description": "Motor Car(LMV)(LMV)", "vehicle_color": "LUNAR SILVER METALLI", "vehicle_cubic_capacity": "1199", "vehicle_fuel_description": "PETROL", "vehicle_gross_weight": "1309", "vehicle_make_model": "AMAZE RDE VX MT (I-VTEC)", "vehicle_maker_description": "HONDA CARS INDIA LTD", "vehicle_manufactured_date": "5/2023", "vehicle_number_of_cylinders": "4", "vehicle_seating_capacity": "5", "vehicle_sleeper_capacity": "0", "vehicle_stand_capacity": "0", "vehicle_unladen_weight": "934", "vehicle_wheelbase": "2470", "vehicle_type": "", "rc_commercial_status": "", "rc_rto_code": "TN-14", "vehicle_financed": "", "month_year_remaining_for_insurance_exp": "", "insurance_expired": "06-Jun-2026", "vehicle_fitness_expired": "", "vehicle_age": "2 years 7 months", "city": "", "state": "Tamil Nadu", "vehicle_category_description": "LMV", "invoice_info": { "purchase_date": "", "purchase_amount": "", "dealer_name": "", "dealer_address": "" } }
      const alias = await this.resolveAlias(
      rcData.vehicle_make_model
    );
      const newRc = await this.repo.create<RawRC, Partial<RawRC>>('rawRc', {
        registrationNo: dto.registrationNo,
        raw: rcData,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });

      let mMakeName: string | undefined;
      let mModelName: string | undefined;
      let mVariantName: string | undefined;
      let mVariantId: string | undefined;
      let confidence = 0;

      const vehicleQuery = rcData.vehicle_make_model?.trim();
      const normalizedQuery = this.normalizeForSearch(vehicleQuery);

     
      // if (normalizedQuery) {
      //   const alias = await this.repo.findFirst<any>(
      //     'MmvVariantAlias',
      //     {
      //       aliasText: normalizedQuery,
      //       isActive: true,
      //       isDeleted: false,
      //     }
      //   );

      //   if (alias) {
      //     mVariantId = alias.mVariantId;
      //     mMakeName = alias.makeName;
      //     mModelName = alias.modelName;
      //     mVariantName = alias.variantName;
      //     confidence = Number(alias.confidence) || 1;

      //     this.logger.info({
      //       action: 'MMV_ALIAS_HIT',
      //       query: vehicleQuery,
      //       normalizedQuery,
      //       confidence,
      //     });
      //   }
      // }
    

      // ---------- 2️⃣ GRPC FUZZY (ONLY IF NO ALIAS) ----------
      // if (vehicleQuery && !mVariantName) {
      //   try {
      //     const mmvResponse = await this.grpcValidator.verify(
      //       'masters',
      //       'ParseVehicle',
      //       { query: vehicleQuery, top_k: 1 },
      //       'ParseVehicle',
      //       { returnData: true }
      //     );

      //     if (mmvResponse?.mmvs?.length) {
      //       const best = mmvResponse.mmvs[0];
      //       confidence = Number(best.confidence) || 0;

      //       if (confidence >= 0.3) {
      //         mVariantId = best.variantId;
      //         mMakeName = best.make;
      //         mModelName = best.model;
      //         mVariantName = best.variant;
      //         await this.repo.create('MmvVariantAlias', {
      //           aliasText: normalizedQuery,
      //           mVariantId,
      //           confidence,
      //           source: 'AZLOGICS',
      //           isActive: true,
      //           isDeleted: false,
      //         });

      //         this.logger.info({
      //           action: 'MMV_ALIAS_CREATED',
      //           query: vehicleQuery,
      //           confidence,
      //         });
      //       } else {
      //         this.logger.warn({
      //           action: 'MMV_LOW_CONFIDENCE',
      //           query: vehicleQuery,
      //           confidence,
      //         });
      //       }
      //     }
      //   } catch (err) {
      //     this.logger.warn({
      //       action: 'MMV_PARSE_ERROR',
      //       query: vehicleQuery,
      //       error: err.message,
      //     });
      //   }
      // }
      const vehicleData: Partial<RcVehicle> = {
        registrationNo: dto.registrationNo,
        rawRcId: newRc.id,

        // Owner & address
        ownerName: rcData.user_name,
        fatherName: rcData.father_name,
        permanentAddress: rcData.user_permanent_address,
        presentAddress: rcData.user_present_address,

        // Registration & RTO
        registrationDate: rcData.rc_registration_date ? new Date(rcData.rc_registration_date) : undefined,
        registrationLocation: rcData.rc_registration_location,
        rtoCodeExternal: rcData.rc_rto_code,
        stateCode: rcData.rc_state_code,
        stateName: rcData.state,

        // Normalized internal MMV codes (parsed from our master data)
        mMakeName: mMakeName,
        mModelName: mModelName,
        mVariantName: mVariantName,

        // Vahan labels (original from RC data)
        makeNameVahan: rcData.vehicle_maker_description,
        modelNameVahan: rcData.vehicle_make_model,
        bodyTypeDescription: rcData.body_type_description,
        fuelDescription: rcData.vehicle_fuel_description,
        vehicleType: rcData.vehicle_type,
        vehicleCategory: rcData.vehicle_category,
        vehicleClassDescription: rcData.vehicle_class_description,
        vehicleColor: rcData.vehicle_color,

        // Specs
        manufactureMonth: rcData.vehicle_manufactured_date ? parseInt(rcData.vehicle_manufactured_date.split('/')[0]) : undefined,
        manufactureYear: rcData.vehicle_manufactured_date ? parseInt(rcData.vehicle_manufactured_date.split('/')[1]) : undefined,
        cubicCapacity: rcData.vehicle_cubic_capacity ? parseInt(rcData.vehicle_cubic_capacity) : undefined,
        grossWeight: rcData.vehicle_gross_weight ? parseInt(rcData.vehicle_gross_weight) : undefined,
        unladenWeight: rcData.vehicle_unladen_weight ? parseInt(rcData.vehicle_unladen_weight) : undefined,
        wheelbase: rcData.vehicle_wheelbase ? parseInt(rcData.vehicle_wheelbase) : undefined,
        seatingCapacity: rcData.vehicle_seating_capacity ? parseInt(rcData.vehicle_seating_capacity) : undefined,
        sleeperCapacity: rcData.vehicle_sleeper_capacity ? parseInt(rcData.vehicle_sleeper_capacity) : undefined,
        standCapacity: rcData.vehicle_stand_capacity ? parseInt(rcData.vehicle_stand_capacity) : undefined,
        numberOfCylinders: rcData.vehicle_number_of_cylinders ? parseInt(rcData.vehicle_number_of_cylinders) : undefined,

        // Engine / chassis
        engineNumber: rcData.rc_engine_number,
        chassisNumber: rcData.rc_chassis_number,

        // Insurance (from RC)
        insuranceCompany: rcData.insurance?.company,
        insurancePolicyNumber: rcData.insurance?.policy_number,
        insuranceExpiryDate: rcData.insurance?.expiry_date ? new Date(rcData.insurance.expiry_date) : undefined,

        // Fitness / PUCC
        rcExpiryDate: rcData.rc_expiry_date ? new Date(rcData.rc_expiry_date) : undefined,
        rcFitUpto: rcData.rc_fit_upto ? new Date(rcData.rc_fit_upto) : undefined,
        pucNo: rcData.rc_pucc_no,
        pucExpiryDate: rcData.rc_pucc_expiry_date ? new Date(rcData.rc_pucc_expiry_date) : undefined,

        // Status / misc
        rcStatus: rcData.rc_status,
        // blacklistStatus: rcData.rc_blacklist_status,
        normsDescription: rcData.norms_description,
        financerName: rcData.financer,
        vehicleAgeText: rcData.vehicle_age,

        // Extra data
        extra: rcData.invoice_info || {},

        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      };

      const createdVehicle = await this.repo.create<RcVehicle, Partial<RcVehicle>>('RcVehicle', vehicleData);

      this.logger.info({
        action: 'CREATE_RTO_SUCCESS',
        registrationNo: dto.registrationNo,
        vehicleId: createdVehicle.id,
        mmv: {
          normalized: {
            make: mMakeName,
            model: mModelName,
            variant: mVariantName,
          },
          vahan: {
            make: rcData.vehicle_maker_description,
            model: rcData.vehicle_make_model,
          },
        },
      });

      return this.mapRawRc(newRc);

    } catch (error) {
      this.logger.error({
        action: 'CREATE_RTO_ERROR',
        // registrationNo: dto?.registrationNo,
        status: error?.response?.status,
        data: error?.response?.data,
        message: error?.message,
        stack: error?.stack,
      });

      if (error?.response?.status === 401) {
        return ResponseFactory.unauthorized('RC API authentication failed');
      }

      throw error;
    }
  }


}


