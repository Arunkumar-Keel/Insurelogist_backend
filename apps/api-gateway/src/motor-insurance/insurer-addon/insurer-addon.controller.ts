import { Body, Controller, Get, Param, Post, Put, Query,} from '@nestjs/common';
import { InsurerAddonService } from './insurer-addon.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateInsurerAddonsDto, DeleteInsurerAddonDto, ListInsurerAddonsDto, UpdateInsurerAddonsDto } from './dto/insurer-addon.dto';
import { InsurerAddonsValue } from './interface/insurer-addon.interface';
import { ListAddonsDto } from '../../master-management/dtos/addons.dto';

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

   // Update General Addons
    @Put("insurer/addons/:id")
    @ApiOperation({ summary: "Update a Addons by ID" })
    @ApiResponse({
      status: 200,
      description: "Addons updated successfully",
      type: BaseResponse<InsurerAddonsValue>,
    })
    async UpdateInsurerAddon(
      @Param("id") id: string,
      @Body() dto: UpdateInsurerAddonsDto
    ): Promise<BaseResponse<InsurerAddonsValue>> {
      const updated = await this.insurerAddonService.updateInsurerAddons({ ...dto, id });
      return ResponseFactory.success(updated, "Insurer Addons  updated successfully");
    }
  
  // Get Addons by ID
   @Get("insurer/addons/:id")
   @ApiOperation({ summary: "Get a Insurer Addons by ID" })
   @ApiResponse({
     status: 200,
     description: "Insurer Addons retrieved successfully",
     type: BaseResponse<InsurerAddonsValue>,
   })
   async GetGeneralAddons(
     @Param("id") id: string
   ): Promise<BaseResponse<InsurerAddonsValue>> {
     const addon = await this.insurerAddonService.GetInsurerAddons(id);
     return ResponseFactory.success(addon, "Insurer Addons  Master successfully");
   }
  
    @Get("insurer/addons")
     @ApiOperation({ summary: "Insurer Addons with pagination" })
     @ApiResponse({
       status: 200,
       description: "Insurer Addons retrieved successfully",
       type: BaseResponse<{ items: InsurerAddonsValue[]; total: number }>,
     })
   
     async listInsurerAddons(
      @Query() query: ListInsurerAddonsDto): Promise<BaseResponse<any>> {
     const { page,
       limit,
       sortBy ,
       sortOrder ,
       dropdown = false,
       ...filters } = query;
        const result = await this.insurerAddonService.listInsurerAddons({
       page: Number(page),
       limit: Number(limit),
       filters,
       sortBy,
       sortOrder,
       dropdown,
     });
   
       const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / limit) } = result;
   
          return ResponseFactory.success(
            { items, total, page: currentPage, limit, totalPages },
            "General Addons retrieved successfully"
          );
        }

         @Post("insurer/addons-delete")
          @ApiOperation({ summary: "Delete a Addons  by ID" })
          @ApiResponse({
            status: 200,
            description: "Deleted successfully",
            type: BaseResponse<null>,
          })
          async deleteGeneralAddons(
             @Body() dto: DeleteInsurerAddonDto
          ): Promise<BaseResponse<null>> {
            await this.insurerAddonService.deleteInsurerAddons(dto);
            return ResponseFactory.success(null, "Deleted successfully");
          }
}
