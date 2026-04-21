import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsString } from 'class-validator';

export class WebhookAuthDto {
  @ApiProperty({ 
    description: 'Ciphered Email',
    example: 'MihkSzUpeT00OmRBMz8jPStieTk1dj1HMzxxQysoJ0QyKXxGKmFoRQ=='
  })
  @IsNotEmpty()
  @IsString()
  email: string;

  @ApiProperty({ 
    description: 'Ciphered Password',
    example: 'fTwiYyJ0eX0ldWNHKjtBRTI7dXUpdEVIej01Yyg7eXknc314'
  })
  @IsNotEmpty()
  @IsString()
  pwd: string;
}
