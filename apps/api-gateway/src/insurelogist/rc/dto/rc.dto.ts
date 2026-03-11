import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsObject, IsOptional, IsString } from 'class-validator';

export class RawRcDto {
    @ApiProperty({ example: 'TN09AB1234', description: 'Registration number' })
    @IsString()
    @IsNotEmpty({ message: 'registrationNo is required' })
    registrationNo: string;

  

    @ApiProperty({
        example: true,
        description: 'Whether the rc is active or not',
        required: false,
    })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;
}
