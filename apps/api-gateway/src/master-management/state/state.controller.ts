import { Controller, Get, Post, Body, Param, Put, Query } from '@nestjs/common';
import { StateService } from './state.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralStateDto, DeleteStateDto, ListGeneralStateDto, SearchGeneralStateDto, UpdateGeneralStateDto } from './dto/state.dto';
import { StateValue } from './interface/general-state.interface';

@Controller("reference")
export class StateController {
  constructor(private readonly stateService: StateService) { }


  @Post("general/state")
  @ApiOperation({ summary: "Create a new State" })
  @ApiResponse({
    status: 201,
    description: "State created successfully",
    type: BaseResponse<CreateGeneralStateDto>,
  })
  async createGeneralState(
    @Body() dto: CreateGeneralStateDto
  ): Promise<BaseResponse<StateValue>> {
    const country = await this.stateService.createGeneralState(dto);
    return ResponseFactory.created(country, "State created successfully");
  }


  @Get("general/state/:id")
  @ApiOperation({ summary: "Get a  State by ID" })
  @ApiResponse({
    status: 200,
    description: "Get State retrieved successfully",
    type: BaseResponse<StateValue>,
  })
  async getState(
    @Param("id") id: string
  ): Promise<BaseResponse<StateValue>> {
    const keyValue = await this.stateService.getState(id);
    return ResponseFactory.success(keyValue, "State retrieved successfully");
  }

  // List State with pagination
 

  @Get("general/state")
@ApiOperation({ summary: "List States with filters, pagination, and sorting" })
@ApiResponse({
  status: 200,
  description: "State list retrieved successfully",
  type: BaseResponse<{ items: any[]; total: number; page: number; limit: number; totalPages: number }>,
})
async listState(@Query() query: ListGeneralStateDto): Promise<BaseResponse<any>> {
  const { page , limit , searchTerm, sortBy = "createdAt", sortOrder = "desc", dropdown = false, active, countryId } = query;

  // Build filters object
  const filters: Record<string, any> = {};
  if (active !== undefined) filters.active = active;
  if (countryId) filters.countryId = countryId;

  // Call the service
  const { items, total, currentPage, totalPages, limit: usedLimit } = await this.stateService.listState(
    {
      page: Number(page),
      limit: Number(limit),
      searchTerm,
      ...filters,
    },
    sortBy,
    sortOrder,
    dropdown
  );

  // Return response
  return ResponseFactory.success(
    {
      items,
      total,
      page: currentPage,
      limit: usedLimit ?? Number(limit),
      totalPages,
    },
    "State list retrieved successfully"
  );
}




  // Update State
  @Put("general/state/:id")
  @ApiOperation({ summary: "Update a State by ID" })
  @ApiResponse({
    status: 200,
    description: "State updated successfully",
    type: BaseResponse<StateValue>,
  })
  async updateState(
    @Param("id") id: string,
    @Body() dto: UpdateGeneralStateDto
  ): Promise<BaseResponse<StateValue>> {
    const updated = await this.stateService.updateState(id, dto);
    return ResponseFactory.success(updated, "State updated successfully");
  }

  // Delete State
  @Post("general/state-delete")
  @ApiOperation({ summary: "Delete a State by ID" })
  @ApiResponse({
    status: 200,
    description: "State deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteState(
     @Body() dto: DeleteStateDto
  ): Promise<BaseResponse<null>> {
    await this.stateService.deleteState(dto);
    return ResponseFactory.success(null, "State deleted successfully");
  }

  @Post("general/state-search")
  @ApiOperation({ summary: "Create a state Search" })
  @ApiResponse({
    status: 201,
    description: "state retrieved successfully",
    type: BaseResponse<StateValue>,
  })
  async stateSearch(
    @Body() searchDto: SearchGeneralStateDto,
  ): Promise<BaseResponse<{ items: SearchGeneralStateDto[]; total: number }>> {

    const result = await this.stateService.stateSearch(searchDto);
    return ResponseFactory.success(result, 'Search results retrieved successfully');
  }
}
