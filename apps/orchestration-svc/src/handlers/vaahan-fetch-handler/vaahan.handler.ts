import { Injectable } from '@nestjs/common';
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';

@Injectable()
export class VaahanFetchHandler {
    constructor(
        private readonly repo: RepositoryService,
        private readonly grpcValidator: DynamicGrpcValidationService,

    ) { }

    async handleWorkstep(data) {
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
                {
                    id: true,
                    code: true,
                }
            );

            if (!orchestratorStepType) {
                console.log('RC_VAAHAN_FETCH not configured in orchestratorKeyValueStore');
                return;
            }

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
                {
                    id: true,
                    stepCode: true,
                    stepName: true,
                    stepOrder: true,
                    stepTypeId: true,
                    config: true,
                }
            );

            if (!step) return;

            const existingVehicle = await this.grpcValidator.verify(
                'insurelogist',
                'GetRcVehicle',
                { registrationNo: vehicleNo },
                'rto',
                { returnData: true }
            );


            if (existingVehicle?.id) {
                console.log(`Vehicle ${vehicleNo} already exists. Skipping CreateRto.`);
                return existingVehicle;
            }


            // Call CreateRto if vehicle truly doesn't exist
            const newVehicle = await this.grpcValidator.verify(
                'insurelogist',
                'CreateRto',
                { registrationNo: vehicleNo },
                'rto',
                { returnData: true }
            );

            return newVehicle;


        } catch (error) {
            
            throw error
        }
    }

}
