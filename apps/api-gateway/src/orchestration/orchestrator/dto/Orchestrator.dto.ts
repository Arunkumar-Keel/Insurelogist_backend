import {
  IsString,
  IsNotEmpty,
  IsObject,
} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateWorkflowDto {
  @ApiProperty({ description: "Insurer ID" })
  @IsString()
  @IsNotEmpty()
  insurerId: string;

  @ApiProperty({ description: "Product ID" })
  @IsString()
  @IsNotEmpty()
  productType: string;

  @ApiProperty({
    description: "Workflow code identifier from WorkflowDictionary",
    example: "POLICY_CREATION",
  })
  @IsString()
  @IsNotEmpty()
  workflowCode: string;

  @ApiProperty({ description: "work Flow Data" ,
       example: {
      customerName: "John Doe",
      vehicleNumber: "MH01AB1234",
      premium: 10000
    }
  })
  @IsObject()
  @IsNotEmpty({ message: "data must not be empty" })
  data: Record<string, any>;
}
