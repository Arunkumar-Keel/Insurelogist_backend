import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class CreateInsVehBodyStyleDto {
    @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the insurer' })
    @IsString()
    iplInsurerId: string;

    @ApiProperty({ example: "BT00001", description: 'Unique ID of the body style' })
    @IsString()
    iplBodyStyleId: string;

    @ApiProperty({ example: "BT00001", description: 'Unique ID of the insurer body style' })
    @IsString()
    insurerBodyStyleId: string;

    @ApiProperty({ example: 'ABC', description: 'Name of the body style' })
    @IsString()
    name: string;

    @ApiProperty({ example: 'BT00001', description: 'Unique ID of the insurer body style' })
    @IsString()
    insurerBodyTypeId: string;
      
    @ApiProperty({example: "a0969fd5-f1b2-4dac-8632-88e77516b121", description : 'Unique primary id from body type'})
    @IsString()
    bodyTypeId : string;

    @ApiProperty({ example: true, description: 'Whether the body style is active', default: true })
    @IsOptional()
    @IsBoolean()
    active?: boolean;

    @ApiProperty({ example: false, description: 'Whether the body style is deleted', default: false })
    @IsOptional()
    @IsBoolean()
    deleted?: boolean;

    @ApiProperty({ example: 'USER001', description: 'Created by user', required: false })
    @IsString()
    createdBy: string;
}

export class UpdateInsVehBodySytleDto {

    @ApiProperty({ example: 'uuid-1234', description: 'Unique ID of the insurer' })
    @IsString()
    iplInsurerId: string;

    @ApiProperty({ example: "BT00001", description: 'Unique ID of the body style' })
    @IsString()
    iplBodyStyleId: string;

    @ApiProperty({ example: "BT00001", description: 'Unique ID of the insurer body type' })
    @IsString()
    insurerBodyStyleId: string;

    @ApiProperty({ example: 'SUV Updated', description: 'Updated name of the body style', required: false })
    @IsOptional()
    @IsString()
    name?: string;

       @ApiProperty({ example: 'BT00001', description: 'Unique ID of the insurer body style' })
    @IsString()
    insurerBodyTypeId: string;
      
    @ApiProperty({example: "a0969fd5-f1b2-4dac-8632-88e77516b121", description : 'Unique primary id from body type'})
    @IsString()
    bodyTypeId : string;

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
