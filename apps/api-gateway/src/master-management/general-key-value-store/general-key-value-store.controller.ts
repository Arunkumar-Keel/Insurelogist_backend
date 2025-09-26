import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { GeneralKeyValueStoreService } from './general-key-value-store.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import {CreateGeneralKeyValueStoreDto, ListGeneralKeyValueStoreDto, SearchGeneralKeyValueStoreDto, UpdateGeneralKeyValueStoreDto } from './dto/general-key-value-store.dto';
import { GeneralKeyValueStore } from './interface/general-key-value-store';

@Controller('general-key-value-store')
export class GeneralKeyValueStoreController {
  constructor(private readonly generalKeyValueStoreService: GeneralKeyValueStoreService) {}

 
    // Create General KeyValueStore
   @Post("motor/general-key-value-store")
   @ApiOperation({ summary: "Create a new keyValue Store" })
   @ApiResponse({
     status: 201,
     description: "General Key Value Store created successfully",
     type: BaseResponse<GeneralKeyValueStore>,
   })
   async createGeneralKeyValueStore(
     @Body() dto: CreateGeneralKeyValueStoreDto
   ): Promise<BaseResponse<GeneralKeyValueStore>> {
     const keyValue = await this.generalKeyValueStoreService.createGeneralKeyValueStore(dto);
     return ResponseFactory.created(keyValue, "KeyValueStore created successfully");
   }
 
   // List all General KeyValueStore (without pagination)
   @Get("motor/general-key-value-store-list-all")
   @ApiOperation({ summary: "List all General key Value Store" })
   @ApiResponse({
     status: 200,
     description: "General Key Value Store retrieved successfully",
     type: BaseResponse<GeneralKeyValueStore[]>,
   })
   async listGeneralKeyValueStore(): Promise<BaseResponse<GeneralKeyValueStore[]>> {
     const list = await this.generalKeyValueStoreService.listGeneralKeyValueStore();
     return ResponseFactory.success(list, "General Key Value Store retrieved successfully");
   }
 
   // Get KeyValueStore by ID
   @Get("motor/general-key-value-store/:id")
   @ApiOperation({ summary: "Get a General Key Value Store by ID" })
   @ApiResponse({
     status: 200,
     description: "General Key Value Store retrieved successfully",
     type: BaseResponse<GeneralKeyValueStore>,
   })
   async getGeneralKeyValueStore(
     @Param("id") id: string
   ): Promise<BaseResponse<GeneralKeyValueStore>> {
     const keyValue = await this.generalKeyValueStoreService.getGeneralKeyValueStore(id);
     return ResponseFactory.success(keyValue, "General Key Value Store retrieved successfully");
   }
 
   // List General KeyValueStore with pagination
   @Post("motor/general-key-value-store-list")
   @ApiOperation({ summary: "List General Key Values Store with pagination" })
   @ApiResponse({
     status: 200,
     description: "General Key Values Store retrieved successfully",
     type: BaseResponse<{ items: GeneralKeyValueStore[]; total: number }>,
   })
 
   async listGeneralKeyValueStoreAll(
     @Body() dto: ListGeneralKeyValueStoreDto
   ): Promise<BaseResponse<{ items: GeneralKeyValueStore[]; total: number }>> {
     const { page, limit, categoryId, keyName } = dto;
     const result = await this.generalKeyValueStoreService.listGeneralKeyValueStoreAll(page, limit, categoryId, keyName);
     return ResponseFactory.success(result, "General Key Values Store retrieved successfully");
   }
 
   // Update General KeyValueStore
   @Put("motor/general-key-value-store/:id")
   @ApiOperation({ summary: "Update a General Key Value Store by ID" })
   @ApiResponse({
     status: 200,
     description: "General Key Value Store updated successfully",
     type: BaseResponse<GeneralKeyValueStore>,
   })
   async updateGeneralKeyValueStore(
     @Param("id") id: string,
     @Body() dto: UpdateGeneralKeyValueStoreDto
   ): Promise<BaseResponse<GeneralKeyValueStore>> {
     const updated = await this.generalKeyValueStoreService.updateGeneralKeyValueStore({ ...dto, id });
     return ResponseFactory.success(updated, "General Key Value Store updated successfully");
   }
 
   // Delete General  KeyValueStore
   @Delete("motor/general-key-value-store/:id")
   @ApiOperation({ summary: "Delete a General  Key Value Store by ID" })
   @ApiResponse({
     status: 200,
     description: "General Key Value Store deleted successfully",
     type: BaseResponse<null>,
   })
   async deleteGeneralKeyValueStore(
     @Param("id") id: string
   ): Promise<BaseResponse<null>> {
     await this.generalKeyValueStoreService.deleteGeneralKeyStoreCategory(id);
     return ResponseFactory.success(null, "General Key Value Store deleted successfully");
   }
   // KeyValueStore Search
   @Post("motor/general-key-value-store-search")
   @ApiOperation({ summary: "Create a General keyValue Search" })
   @ApiResponse({
     status: 201,
     description: "General Key Value Store Search retrieved successfully",
     type: BaseResponse<GeneralKeyValueStore>,
   })
   async GeneralkeyValueStoreSearch(
     @Body() searchDto: SearchGeneralKeyValueStoreDto,
   ): Promise<BaseResponse<{ items: SearchGeneralKeyValueStoreDto[]; total: number }>> {
 
     const result = await this.generalKeyValueStoreService.GeneralkeyValueStoreSearch(searchDto);
     return ResponseFactory.success(result, 'General Key Value Store Search results retrieved successfully');
   }
 
}
