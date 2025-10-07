export class CreateInsurerVehBodyTypeDto {
    iplInsurerId: string;
    iplBodyTypeId?: string;
    insurerBodyTypeId: string;
    name: string;
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
}

export class UpdateInsurerVehBodyTypeDto {
    iplInsurerId: string;
    iplBodyTypeId?: string;
    insurerBodyTypeId: string;
    name?: string;
    active?: boolean;
    deleted?: boolean;
    updatedBy?: string;
}
