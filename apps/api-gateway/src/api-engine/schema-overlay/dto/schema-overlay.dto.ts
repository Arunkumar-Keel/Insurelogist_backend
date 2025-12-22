import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsObject, IsBoolean, IsDateString, IsNumber } from 'class-validator';

export class CreateSchemaOverlayDto {
    @ApiProperty({ description: 'Base Schema ID linked to this overlay',example:'sch001' })
    @IsString()
    baseSchemaId: string;

    @ApiProperty({ description: 'Insurer Registry ID linked to this overlay',example:'ins-001'})
    @IsString()
    iRegistryId: string;

    @ApiProperty({ description: 'Overlay Name', example: 'Policy Overlay v1' })
    @IsString()
    overlayName: string;
    @ApiProperty({ description: 'Overlay type', example: 'add' })
    @IsString()
    overlayTypeId: string;

    @ApiProperty({
        description: 'Overlay schema data (JSON structure)',
        example: { fields: ['policyNumber', 'insuredName'] },
    })
    @IsObject()
    overlaySchema: string;

    @ApiProperty({
        description: 'API version for the overlay',
        example: 'v1',
    })
    @IsString()
    apiVersion: string;



    @ApiProperty({
        description: 'Effective start date of overlay',
        example: '2025-01-01T00:00:00.000Z',
    })
    @IsString()
    @IsDateString()
    effectiveFrom: string;

    @ApiProperty({
        description: 'Effective end date of overlay',
        example: '2025-12-31T23:59:59.999Z',
        required: false,
    })
    @IsOptional()
    @IsString()
     @IsDateString()
    effectiveTo?: string;
  @ApiProperty({
    description: 'Base Schema ID linked to this overlay',
    example: 1,
  })
  @IsNumber()
  @IsOptional() 
  priority: number;

    @ApiProperty({
        description: 'Flag indicating if overlay is active',
        example: true,
        required: false,
    })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;


}

export class UpdateSchemaOverlayDto {
    @ApiProperty({ description: 'Base Schema ID linked to this overlay' })
    @IsOptional()
    @IsString()
    baseSchemaId: string;

    @ApiProperty({ description: 'Insurer Registry ID linked to this overlay' })
    @IsOptional()
    @IsString()
    iRegistryId: string;

    @ApiProperty({ description: 'Overlay Name', example: 'Policy Overlay v1' })
    @IsOptional()
    @IsString()
    overlayName: string;
    @ApiProperty({ description: 'Overlay type', example: 'add' })
    @IsOptional()
    @IsString()
    overlayTypeId: string;

    @ApiProperty({
        description: 'Overlay schema data (JSON structure)',
        example: { fields: ['policyNumber', 'insuredName'] },
    })
    @IsOptional()

    @IsObject()
    overlaySchema: string;

    @ApiProperty({
        description: 'API version for the overlay',
        example: 'v1',
    })
    @IsOptional()

    @IsString()
    apiVersion: string;



    @ApiProperty({
        description: 'Effective start date of overlay',
        example: '2025-01-01T00:00:00.000Z',
    })
    @IsOptional()

    @IsString()
    effectiveFrom: string;

    @ApiProperty({
        description: 'Effective end date of overlay',
        example: '2025-12-31T23:59:59.999Z',
        required: false,
    })
    @IsOptional()
    @IsString()
    effectiveTo?: string;

    @ApiProperty({
        description: 'Flag indicating if overlay is active',
        example: true,
        required: false,
    })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;


}

export class ListSchemaoverlay extends PaginationDto{
@ApiProperty({ description: 'Base Schema ID linked to this overlay' ,required:false})
    @IsOptional()
    @IsString()
    baseSchemaId: string;

    @ApiProperty({ description: 'Insurer Registry ID linked to this overlay',required:false})
    @IsOptional()
    @IsString()
    iRegistryId: string;
      @ApiProperty({ description: 'Overlay Type ID linked to this overlay',required:false})
    @IsOptional()
    @IsString()
    overlayTypeId?:string;
}