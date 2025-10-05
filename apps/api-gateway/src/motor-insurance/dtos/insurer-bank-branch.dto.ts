import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

// ---------------------------- CREATE ----------------------------

export class CreateInsurerBankBranchDto {
    @ApiProperty({ example: 'ipl-insurer-123', description: 'Unique IPL Insurer ID' })
    @IsString()
    iplInsurerId: string;

    @ApiProperty({ example: 'ipl-Bank-001', description: 'Unique IPL Financer ID', required: false })
    @IsOptional()
    @IsString()
    iplBankBranchId?: string;

    @ApiProperty({ example: 'insurer-Bank-001', description: 'Unique Insurer Bank ID' })
    @IsString()
    insurerBranchId: string;

    @ApiProperty({ example: "ipl-bank-001", description: "unique Insurer Bank ID" })
    @IsString()
    insurerBankId: string;

    @ApiProperty({ example: "ipl-bank-001", description: "unique Insurer primary ID" })
    @IsString()
    bankId: string;

    @ApiProperty({ example: 'HDFC Bank', description: 'Name of the Bank' })
    @IsString()
    name: string;

    @ApiProperty({ example: '734333', description: 'Name of the Bank' })
    @IsString()
    code: string;

    @ApiProperty({ example: true, description: 'Whether active', default: true })
    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @ApiProperty({ example: false, description: 'Whether deleted', default: false })
    @IsOptional()
    @IsBoolean()
    deleted?: boolean;

    @ApiProperty({ example: 'USER001', description: 'Created by user', required: false })
    @IsOptional()
    @IsString()
    createdBy?: string;
}

// ---------------------------- UPDATE ----------------------------

export class UpdateInsurerBankBranchDto {

    @ApiProperty({ example: 'ipl-insurer-123', description: 'Unique IPL Insurer ID' })
    @IsString()
    iplInsurerId: string;

    @ApiProperty({ example: 'ipl-BID-001', description: 'Unique IPL Bank ID', required: false })
    @IsOptional()
    @IsString()
    iplBankBranchId?: string;

    @ApiProperty({ example: 'ipl-branch--001', description: 'Unique ' })
    @IsString()
    insurerBranchId: string;

    @ApiProperty({ example: 'insurer-financer-001', description: 'Unique Insurer Bank ID' })
    @IsString()
    insurerBankId: string;

    @ApiProperty({ example: "ipl-bank-001", description: "unique Insurer primary ID" })
    @IsString()
    bankId: string;

    @ApiProperty({ example: 'HDFC Bank', description: 'Update name of the Bank' })
    @IsString()
    name?: string;

    @ApiProperty({ example: '734333', description: 'Name of the Bank' })
    @IsString()
    code: string;


    @ApiProperty({ example: true, description: 'Whether active', required: false })
    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @ApiProperty({ example: false, description: 'Whether deleted', required: false })
    @IsOptional()
    @IsBoolean()
    deleted?: boolean;

    @ApiProperty({ example: 'USER002', description: 'Updated by user', required: false })
    @IsOptional()
    @IsString()
    updatedBy?: string;
}
