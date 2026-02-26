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

    console.log('existingVehicleResponse:', existingVehicleResponse);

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

      console.log('createVehicleResponse:', createVehicleResponse);

      vehicleData =
        createVehicleResponse?.data || createVehicleResponse || null;
    }

    if (!vehicleData) return;

    const updatedContextData = {
      ...contextData,
      rtoData: {
        ...(contextData.rtoData || {}),
        ...vehicleData,
      },
    };

    console.log('Updated Context:', updatedContextData);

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
            return vehicle;
        } catch (error) {
            throw error;
        }
    }

}
