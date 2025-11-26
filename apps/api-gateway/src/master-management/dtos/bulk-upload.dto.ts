import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty } from "class-validator";

export class BulkUploadDto {
  @ApiProperty({
    description:
      'Upload Excel/CSV file for: body-styles, body-types, motor-key-value-store, general-country, general-state, general-district, general-city, general-pincode, general-financer-list, general-addon, general-discount, motor-rto, general-key-value-store, general-coverage,general-bank-branch-address,general-bank,general-insurer,motor-make,motor-model,motor-variant,general-key-value-category,motor-key-value-category',
    type: 'string',
    format: 'binary',
  })
  @IsNotEmpty({ message: 'File is required' })
  file: any;
}
