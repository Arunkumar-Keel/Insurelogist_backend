import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { StateService } from './state.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateGeneralStateDto, ListGeneralStateDto, SearchGeneralStateDto, UpdateGeneralStateDto } from './dto/state.dto';
import { StateValue } from './interface/general-state.interface';

@Controller("reference")
export class StateController {
  constructor(private readonly stateService: StateService) { }


  @Post("motor/general-state-create")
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
  @Get("motor/state-list-all")
  @ApiOperation({ summary: "List all state" })
  @ApiResponse({
    status: 200,
    description: "state List Retrieved Successfully",
    type: BaseResponse<StateValue[]>,
  })
  async listStateAll(): Promise<BaseResponse<StateValue[]>> {
    const list = await this.stateService.listStateAll();
    return ResponseFactory.success(list, "State list retrieved successfully");
  }

  @Get("motor/state/:id")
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
  @Post("motor/state-list")
  @ApiOperation({ summary: "State List  with filters, pagination and sort" })
  @ApiResponse({
    status: 200,
    description: "State List retrieved successfully",
    type: BaseResponse<{ items: StateValue[]; total: number }>,
  })

  async listState(
    @Body() dto: ListGeneralStateDto
  ): Promise<BaseResponse<{ items: StateValue[]; total: number }>> {
    const stateList = await this.stateService.listState(dto);

    const result = {
      items: stateList,
      total: stateList.length,
    };

    return ResponseFactory.success(result, "State list retrieved successfully");
  }

  // Update State
  @Put("motor/state-update/:id")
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
    const updated = await this.stateService.updateState({ ...dto, id });
    return ResponseFactory.success(updated, "State updated successfully");
  }

  // Delete State
  @Delete("motor/delete-state/:id")
  @ApiOperation({ summary: "Delete a State by ID" })
  @ApiResponse({
    status: 200,
    description: "State deleted successfully",
    type: BaseResponse<null>,
  })
  async deleteState(
    @Param("id") id: string
  ): Promise<BaseResponse<null>> {
    await this.stateService.deleteState(id);
    return ResponseFactory.success(null, "State deleted successfully");
  }

  @Post("motor/state-search")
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
