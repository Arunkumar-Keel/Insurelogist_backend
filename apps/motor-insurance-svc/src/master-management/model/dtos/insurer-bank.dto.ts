export class CreateInsurerBankDto {
    iplInsurerId: string;
    iplBankId?: string;
    insurerBankId: string;
    name: string;
    active?: boolean;
    deleted?: boolean;
    createdBy?: string;
}

export class UpdateInsurerBankDto {
    iplInsurerId: string;
    iplBankId?: string;
    insurerBankId: string;
    name?: string;
    active?: boolean;
    deleted?: boolean;
    updatedBy?: string;
}
