import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class ParseVehicleRequestDto {
  @ApiProperty({ example: 'Tata Nexon XM', description: 'Full vehicle string (Make + Model + Variant)' })
  @IsString()
  query: string;

  @ApiPropertyOptional({ example: 1, description: 'Number of top candidates to return' })
  @IsOptional()
  @IsInt()
  @Min(1)
  top_k?: number = 1;
}

export class CandidateDto {
  @ApiProperty()
  make: string;

  @ApiProperty()
  model: string;

  @ApiProperty()
  variant: string;

  @ApiProperty({ description: 'Similarity score 0..1' })
  confidence: number;
}

export class ParseVehicleResponseDto {
  @ApiProperty({ type: [CandidateDto] })
  candidates: CandidateDto[];
}
