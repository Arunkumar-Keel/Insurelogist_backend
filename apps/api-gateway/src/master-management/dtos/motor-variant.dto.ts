import { ApiProperty } from '@nestjs/swagger';

export class CreateVariantDto {
  @ApiProperty({ example: 'IPLV0001', description: 'Internal Variant Unique ID' })
  iplVariantId: string;

  @ApiProperty({ example: 'XZ+ Diesel', description: 'Name of the vehicle variant' })
  name: string;

  @ApiProperty({
    example: 'IPLVC0001',
    description: 'Internal Vehicle Category ID (e.g. IPLVC0001, IPLVC0002)',
  })
  iplVehicleCategoryId: string;

  @ApiProperty({
    example: 'IPLMO0001',
    description: 'Reference to the Model ID this variant belongs to',
  })
  iplModelId: string;

  // @ApiProperty({
  // example: 'tata nexon xm',
  // description: 'normalized mmv',
  // })
  // normalizedMmv?: string;

  @ApiProperty({
    example: 2023,
    description: 'Launch year of the variant',
    required: false,
  })
  launchYear?: number;

  @ApiProperty({ example: true, description: 'Whether the variant is active', required: false })
  active?: boolean;
}

export class UpdateVariantDto {
  @ApiProperty({ example: 'XZ+ Petrol', description: 'Updated name of the vehicle variant', required: false })
  name?: string;

  @ApiProperty({
    example: 'IPLVC0002',
    description: 'Updated vehicle category ID',
    required: false,
  })
  iplVehicleCategoryId?: string;

  @ApiProperty({
    example: 'IPLMO0002',
    description: 'Updated Model ID for this variant',
    required: false,
  })
  iplModelId?: string;

  @ApiProperty({
    example: 2024,
    description: 'Updated launch year',
    required: false,
  })
  launchYear?: number;

  @ApiProperty({ example: false, description: 'Updated active status', required: false })
  active?: boolean;
}
