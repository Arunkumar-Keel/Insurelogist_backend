export class CreateInsurerVehBodyStyleDto {
    iplInsurerId: string;
    iplBodyStyleId?: string;
    insurerBodyStyleId: string;
    name: string;
    insurerBodyTypeId: string;
    bodyTypeId: string;
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
}
export class UpdateInsurerVehBodyStyleDto {
    iplInsurerId: string;
    iplBodyStyleId?: string;
    insurerBodyStyleId: string;
    name?: string;
    insurerBodyTypeId: string;
    bodyTypeId: string;
    active?: boolean;
    deleted?: boolean;
    updatedBy?: string;
}
