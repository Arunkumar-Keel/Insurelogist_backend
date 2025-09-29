export class CreateInsurerFinancerDto {
    iplInsurerId: string;
    iplFinancerId?: string;
    insurerFinancerId: string;
    name: string;
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
}

export class UpdateInsurerFinancerDto {
    iplInsurerId: string;
    iplFinancerId?: string;
    insurerFinancerId: string;
    name?: string;
    active?: boolean;
    deleted?: boolean;
    updatedBy?: string;
}
