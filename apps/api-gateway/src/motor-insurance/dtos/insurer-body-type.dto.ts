import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateInsVehBodyTypeDto {
    @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the insurer' })
    @IsString()
    iplInsurerId: string;

    @ApiProperty({ example: "BT00001", description: 'Unique ID of the body type' })
    @IsString()
    iplBodyTypeId: string;

    @ApiProperty({ example: "BT00001", description: 'Unique ID of the insurer body type' })
    @IsString()
    insurerBodyTypeId: string;

    @ApiProperty({ example: 'ABC', description: 'Name of the body type' })
    @IsString()
    name: string;

    @ApiProperty({ example: true, description: 'Whether the body type is active', default: true })
    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @ApiProperty({ example: false, description: 'Whether the body type is deleted', default: false })
    @IsOptional()
    @IsBoolean()
    deleted?: boolean;

    @ApiProperty({ example: 'USER001', description: 'Created by user', required: false })
    @IsString()
    createdBy: string;
}

export class UpdateInsVehBodyTypeDto {

    @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the insurer' })
    @IsString()
    iplInsurerId: string;

    @ApiProperty({ example: "BT00001", description: 'Unique ID of the body type' })
    @IsString()
    iplBodyTypeId: string;

    @ApiProperty({ example: "BT00001", description: 'Unique ID of the insurer body type' })
    @IsString()
    insurerBodyTypeId: string;

    @ApiProperty({ example: 'SUV Updated', description: 'Updated name of the body type', required: false })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({ example: 'user123', description: 'Updated by user', required: false })
    @IsOptional()
    @IsString()
    updatedBy?: string;

    @ApiProperty({ example: true, description: 'Whether active or not', required: false })
    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @ApiProperty({ example: false, description: 'Mark as deleted', required: false })
    @IsOptional()
    @IsBoolean()
    deleted?: boolean;
}
