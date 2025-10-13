import { Body, Controller, Post,} from '@nestjs/common';
import { InsurerAddonService } from './insurer-addon.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateInsurerAddonsDto } from './dto/insurer-addon.dto';
import { InsurerAddonsValue } from './interface/insurer-addon.interface';

@Controller('reference')
export class InsurerAddonController {
  constructor(private readonly insurerAddonService: InsurerAddonService) {}
 // Create General Addons
  @Post("insurer/addons")
  @ApiOperation({ summary: "Create a  Addons" })
  @ApiResponse({
    status: 201,
    description: "Insurer Addons created successfully",
    type: BaseResponse<InsurerAddonsValue>,
  })
  async CreateInsurerAddon(
    @Body() dto: CreateInsurerAddonsDto
  ): Promise<BaseResponse<InsurerAddonsValue>> {
    const addons = await this.insurerAddonService.CreateInsurerAddon(dto);
    return ResponseFactory.created(addons, "Insurer Addons created successfully");
  }

 
  
}
