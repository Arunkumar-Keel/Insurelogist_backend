export class CreateInsurerBankBranchDto {
    iplInsurerId: string;
    iplBankBranchId?: string;
    insurerBranchId: string;
    insurerBankId : string;
    bankId : string;
    name: string;
    code: string;
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
}
export class UpdateInsurerBankBranchDto {
    iplInsurerId: string;
    iplBankBranchId?: string;
    insurerBranchId: string;
    insurerBankId : string;
    bankId : string;
    name?: string;
    code: string;
    active?: boolean;
    deleted?: boolean;
    updatedBy?: string;
}
