// insurelogist

import { RepositoryService } from "@app/shared/repositories/prisma.respository";

export class VaanganFetchHandler {
    constructor(
        private readonly repo: RepositoryService,

    ) { }

    async handleWorkstep(data) {
        let instanceId = data.workflowInstanceId;
        const instance = await this.repo.findActiveById<any>(
            'workflowInstance',
            instanceId
        );
        const context = instance?.context_data || {};

        const vehicleNo =
            context.registrationNo ||
            context.vehicleNo ||
            null;
    }
}
