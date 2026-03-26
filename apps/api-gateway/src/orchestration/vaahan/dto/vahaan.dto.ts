import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsBoolean, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateVaahanDto {
    @ApiProperty({ example: 'InsuranceType', description: 'Name of the category' })
    @IsString()
    @IsNotEmpty({ message: 'categoryName is required' })
    workflowInstanceId: string;
    @ApiProperty({ example: 'IT', description: 'code of the category' })
    @IsString()

    workflowDictionaryId: string;


    @ApiProperty({ example: true, description: 'Whether the category is active or not', required: false })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

}