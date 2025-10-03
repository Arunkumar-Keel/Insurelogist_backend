export interface InsBankBranchInterface {
    iplInsurerId: string;
    iplBankBranchId: string;
    insurerBranchId: string;
    insurerBankId : string;
    bankId : string;
    name: string;
    code: string;
    active?: boolean;
    deleted?: boolean;
    createdBy: string;
    updatedBy?: string;
}
