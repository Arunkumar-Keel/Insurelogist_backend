import { ApiProperty } from '@nestjs/swagger';

export class CreateMakeDto {
  @ApiProperty({ example: 'IPLMA0001', description: 'Internal Make Unique ID' })
  iplMakeId: string;

  @ApiProperty({ example: 'TATA', description: 'Name of the vehicle make' })
  name: string;

  @ApiProperty({ example: 'toyota.png', description: 'Logo file name of the make', required: false, })
  logo?: string;

  @ApiProperty({ example: 'IPLVC0001', description: 'Internal Vehicle category id (e.g. IPLVC0001, IPLVC0002)' })
  iplVehicleCategoryId: string;

  @ApiProperty({ example: true, description: 'Whether the make is active', required: false })
  active?: boolean;
}

export class UpdateMakeDto {
  @ApiProperty({ example: 'Honda', description: 'Updated name of the vehicle make', required: false })
  name?: string;

  @ApiProperty({
    example: 'https://example.com/honda.png',
    description: 'Updated logo URL of the make',
    required: false,
  })
  logo?: string;

  @ApiProperty({
    example: 'BIKE',
    description: 'Updated vehicle category',
    required: false,
  })
  iplVehicleCategoryId?: string;

  @ApiProperty({ example: false, description: 'Updated active status', required: false })
  active?: boolean;
}
