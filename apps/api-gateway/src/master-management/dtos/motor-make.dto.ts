import { ApiProperty } from '@nestjs/swagger';

export class CreateMakeDto {
  @ApiProperty({ example: 'IPLMA0001', description: 'Internal Make Unique ID' })
  iplMakeId: string;

  @ApiProperty({ example: 'TATA', description: 'Name of the vehicle make' })
  name: string;

     @ApiProperty({
    type: 'string',
    format: 'binary', 
    description: 'Logo file',
    required: false,
  })
  logo?: any; 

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

  @ApiProperty({ example: false, description: 'Updated active status', required: false })
  active?: boolean;
}
