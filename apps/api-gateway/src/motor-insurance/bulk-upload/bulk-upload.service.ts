import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import { Observable, firstValueFrom } from 'rxjs';
import { CreateInsurerKeyValueCategoryDto, UpdateInsurerKeyValueCategoryDto } from '../dtos/insurer-key-value-category.dto';


interface bulkUploadInsurerMaster {
    BulkUploadInsurerMaster(data: { entity: string; filename: string; file: Buffer }): Observable<{
        success: boolean;
        message: string;
        insertedCount: number;
    }>;
}

@Injectable()
export class InsurerBulkUploadService implements OnModuleInit {
    private grpcService: bulkUploadInsurerMaster;

    constructor(@Inject('MOTOR_INSURANCE') private readonly client: ClientGrpc) { }
    onModuleInit() {
        this.grpcService = this.client.getService<bulkUploadInsurerMaster>('MotorInsuranceService');
    }

    async bulkUpload(entity: string, file: Express.Multer.File) {
        const request = {
            entity,
            filename: file.originalname,
            file: Buffer.from(file.buffer)
        };

        return await firstValueFrom(this.grpcService.BulkUploadInsurerMaster(request));
    }
}
