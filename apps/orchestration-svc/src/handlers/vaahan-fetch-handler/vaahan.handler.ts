import { Injectable } from '@nestjs/common';
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';

@Injectable()
export class VaahanFetchHandler {
  constructor(
    private readonly repo: RepositoryService,
    private readonly grpcValidator: DynamicGrpcValidationService,

  ) { }

  async handleWorkstep(data: any) {
    try {
      const instanceId = data.workflowInstanceId;

      const instance = await this.repo.findActiveById<any>(
        'workflowInstance',
        instanceId
      );

      if (!instance) return;

      const { workflowDictionaryId, contextData = {} } = instance;
      if (!workflowDictionaryId) return;

      const vehicleNo =
        contextData.registrationNo || contextData.vehicleNo;

      if (!vehicleNo) return;

      const orchestratorStepType = await this.repo.findFirst<any>(
        'orchestKeyValueStore',
        {
          code: 'RC_VAAHAN_FETCH',
          isDeleted: false,
          isActive: true,
        },
        { id: true }
      );

      if (!orchestratorStepType) return;

      const step = await this.repo.findFirst<any>(
        'workflowStep',
        {
          workflowDictionaryId,
          stepTypeId: orchestratorStepType.id,
          isDeleted: false,
          config: {
            path: ['condition'],
            equals: "businessType == 'Roll Over'",
          },
        },
        { id: true }
      );

      if (!step) return;

      const existingVehicleResponse = await this.grpcValidator.verify(
        'insurelogist',
        'GetRcVehicle',
        { registrationNo: vehicleNo },
        'rto',
        { returnData: true }
      );


      // Extract correct structure
      let vehicleData =
        existingVehicleResponse?.data || existingVehicleResponse || null;

      if (!vehicleData?.id) {
        const createVehicleResponse = await this.grpcValidator.verify(
          'insurelogist',
          'CreateRto',
          { registrationNo: vehicleNo },
          'rto',
          { returnData: true }
        );


        vehicleData =
          createVehicleResponse?.data || createVehicleResponse || null;
      }

      if (!vehicleData) return;

      const updatedContextData = {
        ...contextData,
        vaahanData: {
          ...(contextData.rtoData || {}),
          ...vehicleData,
        },
      };


      await this.repo.update(
        'workflowInstance',
        { id: instanceId },
        { contextData: updatedContextData }
      );

      return vehicleData;

    } catch (error) {
      throw error;
    }
  }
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
      rcStatus: vehicle.rcStatus ?? '',
      vehicleAgeText: vehicle.vehicleAgeText ?? '',
      financerName: vehicle.financerName ?? '',
      error: '',
      registrationDate: vehicle.registrationDate
        ? new Date(vehicle.registrationDate).toISOString().split('T')[0]
        : '',
      mMakeId: vehicle.mMakeId ?? '',
      mModelId: vehicle.mModelId ?? '',
      mVariantId: vehicle.mVariantId ?? '',
      mRtoId: vehicle.mRtoId ?? ''
    };
  }
  private async enrichRcVehicle(vehicle: any) {

    let make;
    let model;
    let variant;
    let rto;

    try {
      const makeRes = await this.grpcValidator.verify(
        "masters",
        "GetMake",
        { id: vehicle.mMakeId },
        "motor make",
        { returnData: true }
      );

      make = makeRes
        ? { id: vehicle.mMakeId, name: makeRes.name }
        : null;

    } catch (error) {

    }

    try {
      const modelRes = await this.grpcValidator.verify(
        "masters",
        "GetModel",
        { id: vehicle.mModelId },
        "motor model",
        { returnData: true }
      );

      model = modelRes
        ? { id: vehicle.mModelId, name: modelRes.name }
        : null;

    } catch (error) {

    }

    try {
      const variantRes = await this.grpcValidator.verify(
        "masters",
        "GetVariant",
        { id: vehicle.mVariantId },
        "motor variant",
        { returnData: true }
      );

      variant = variantRes
        ? { id: vehicle.mVariantId, name: variantRes.name }
        : null;

    } catch (error) {

    }

    try {
      const rtoRes = await this.grpcValidator.verify(
        "masters",
        "GetRTO",
        { id: vehicle.mRtoId },
        "motor rto",
        { returnData: true }
      );

      rto = rtoRes
        ? { id: vehicle.mRtoId, name: rtoRes.name }
        : null;

    } catch (error) {
     console.log(error,"error")
    }

    return {
      ...vehicle,
      make,
      model,
      variant,
      rto
    };
  }
  async getByVehicleNo(vehicleno: string, meta?: any) {
    try {
      const vehicle = await this.grpcValidator.verify(
        'insurelogist',
        'GetRcVehicle',
        { registrationNo: vehicleno },
        'rto',
        { returnData: true },
      );

      if (!vehicle) {
        return null;
      }
      const enriched = await this.enrichRcVehicle(vehicle);
     return enriched;
    } catch (error) {
      throw error;
    }
  }

}
