import { ApiProperty } from '@nestjs/swagger';

export class CreateModelDto {
  @ApiProperty({ example: 'IPLMO0001', description: 'Internal Model Unique ID' })
  iplModelId: string;

  @ApiProperty({ example: 'Harrier', description: 'Name of the vehicle model' })
  name: string;

  @ApiProperty({
    example: 'IPLVC0001',
    description: 'Internal Vehicle Category ID (e.g. IPLVC0001, IPLVC0002)',
  })
  iplVehicleCategoryId: string;

  @ApiProperty({
    example: 'IPLMA0001',
    description: 'Reference to the Make ID this model belongs to',
  })
  iplMakeId: string;

  @ApiProperty({ example: true, description: 'Whether the model is active', required: false })
  active?: boolean;
}

export class UpdateModelDto {
  @ApiProperty({ example: 'Safari', description: 'Updated name of the vehicle model', required: false })
  name?: string;

  @ApiProperty({
    example: 'IPLVC0002',
    description: 'Updated vehicle category ID',
    required: false,
  })
  iplVehicleCategoryId?: string;

  @ApiProperty({
    example: 'IPLMA0002',
    description: 'Updated Make ID for this model',
    required: false,
  })
  iplMakeId?: string;

  @ApiProperty({ example: false, description: 'Updated active status', required: false })
  active?: boolean;
}
