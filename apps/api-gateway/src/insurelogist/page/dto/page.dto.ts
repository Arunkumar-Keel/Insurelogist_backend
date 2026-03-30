import { PaginationDto } from '@app/shared/dtos/pagination.dto';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsBoolean, IsNotEmpty, IsOptional, Matches } from 'class-validator';

export class CreatePageDto {

    @ApiProperty({
        example: 'User Management',
        description: 'Name of the page'
    })
    @IsString()
    @IsNotEmpty({ message: 'pageName is required' })
    pageName: string;

    @ApiProperty({
        example: 'USER_MANAGEMENT',
        description: 'Unique code for the page'
    })
    @IsString()
    @IsNotEmpty({ message: 'pageCode is required' })
    @Matches(/^[A-Z0-9_]+$/, {
        message: 'pageCode must contain only uppercase letters (A-Z), numbers (0-9), and underscores (_)',
    })
    pageCode: string;

    @ApiProperty({
        example: 'Page used for managing system users',
        description: 'Description of the page',
        required: false
    })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({
        example: true,
        description: 'Whether the page is active or not',
        required: false
    })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

}


export class UpdatePageDto {

    @ApiProperty({
        example: 'User Management',
        description: 'Updated name of the page',
        required: false
    })
    @IsString()
    @IsOptional()
    pageName?: string;

    @ApiProperty({
        example: 'USER_MANAGEMENT',
        description: 'Updated page code',
        required: false
    })
    @IsString()
    @Matches(/^[A-Z0-9_]+$/, {
        message: 'pageCode must contain only uppercase letters (A-Z), numbers (0-9), and underscores (_)',
    })
    @IsOptional()
    pageCode?: string;

    @ApiProperty({
        example: 'Page used for managing users',
        description: 'Updated description of the page',
        required: false
    })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({
        example: true,
        description: 'Whether the page is active or not',
        required: false
    })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

}

export class ListPageFilterDto extends PaginationDto {

  @ApiProperty({
    description: 'Filter by page name',
    required: false
  })
  @IsString()
  @IsOptional()
  pageName?: string;

  @ApiProperty({
    description: 'Filter by page code',
    required: false
  })
  @IsString()
  @IsOptional()
  pageCode?: string;

  

}
