import { Controller, Get, Post, Body, Param, Delete, Put } from '@nestjs/common';
import { MotorKeyValueStoreService } from './motor-key-value-store.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateKeyValueStoreDto ,UpdateKeyValueStoreDto,SearchCategoryDto,ListKeyValueStoreDto} from './dto/motor-key-value-store.dto';
import { KeyValueStore } from './interface/key-value-store.interface';

@Controller('motor-key-value-store')
export class MotorKeyValueStoreController {
  constructor(private readonly motorKeyValueStoreService: MotorKeyValueStoreService) {}

  // Create KeyValueStore
   @Post("motor/key-value-store")
   @ApiOperation({ summary: "Create a new keyValue Store" })
   @ApiResponse({
     status: 201,
     description: "Key Value Store created successfully",
     type: BaseResponse<KeyValueStore>,
   })
   async createKeyValueStore(
     @Body() dto: CreateKeyValueStoreDto
   ): Promise<BaseResponse<KeyValueStore>> {
     const keyValue = await this.motorKeyValueStoreService.createKeyValueStore(dto);
     return ResponseFactory.created(keyValue, "KeyValueStore created successfully");
   }
 
   // List all KeyValueStore (without pagination)
   @Get("motor/key-value-store-list-all")
   @ApiOperation({ summary: "List all key Value Store" })
   @ApiResponse({
     status: 200,
     description: "Key Value Store retrieved successfully",
     type: BaseResponse<KeyValueStore[]>,
   })
   async listKeyValueStore(): Promise<BaseResponse<KeyValueStore[]>> {
     const list = await this.motorKeyValueStoreService.listKeyValueStore();
     return ResponseFactory.success(list, "Key Value Store retrieved successfully");
   }
 
   // Get KeyValueStore by ID
   @Get("motor/key-value-store/:id")
   @ApiOperation({ summary: "Get a Key Value Store by ID" })
   @ApiResponse({
     status: 200,
     description: "Key Value Store retrieved successfully",
     type: BaseResponse<KeyValueStore>,
   })
   async getKeyValueStore(
     @Param("id") id: string
   ): Promise<BaseResponse<KeyValueStore>> {
     const keyValue = await this.motorKeyValueStoreService.getKeyValueStore(id);
     return ResponseFactory.success(keyValue, "Key Value Store retrieved successfully");
   }
 
   // List KeyValueStore with pagination
   @Post("motor/key-value-store-list")
   @ApiOperation({ summary: "List Key Values Store with pagination" })
   @ApiResponse({
     status: 200,
     description: "Key Values Store retrieved successfully",
     type: BaseResponse<{ items: KeyValueStore[]; total: number }>,
   })
 
   async listKeyValueStoreAll(
     @Body() dto: ListKeyValueStoreDto
   ): Promise<BaseResponse<{ items: KeyValueStore[]; total: number }>> {
     const { page, limit, categoryId, keyName } = dto;
     const result = await this.motorKeyValueStoreService.listKeyValueStoreAll(page, limit, categoryId, keyName);
     return ResponseFactory.success(result, "Key Values Store retrieved successfully");
   }
 
   // Update KeyValueStore
   @Put("motor/key-value-store/:id")
   @ApiOperation({ summary: "Update a Key Value Store by ID" })
   @ApiResponse({
     status: 200,
     description: "Key Value Store updated successfully",
     type: BaseResponse<KeyValueStore>,
   })
   async updateKeyValueStore(
     @Param("id") id: string,
     @Body() dto: UpdateKeyValueStoreDto
   ): Promise<BaseResponse<KeyValueStore>> {
     const updated = await this.motorKeyValueStoreService.updateKeyValueStore({ ...dto, id });
     return ResponseFactory.success(updated, "Key Value Store updated successfully");
   }
 
   // Delete KeyValueStore
   @Delete("motor/key-value-store/:id")
   @ApiOperation({ summary: "Delete a Key Value Store by ID" })
   @ApiResponse({
     status: 200,
     description: "Key Value Store deleted successfully",
     type: BaseResponse<null>,
   })
   async deleteKeyValueStore(
     @Param("id") id: string
   ): Promise<BaseResponse<null>> {
     await this.motorKeyValueStoreService.deleteKeyValueStore(id);
     return ResponseFactory.success(null, "Key Value Store deleted successfully");
   }
   // KeyValueStore Search
   @Post("motor/key-value-store-search")
   @ApiOperation({ summary: "Create a keyValue Search" })
   @ApiResponse({
     status: 201,
     description: "Key Value Search retrieved successfully",
     type: BaseResponse<KeyValueStore>,
   })
   async keyValueStoreSearch(
     @Body() searchDto: SearchCategoryDto,
   ): Promise<BaseResponse<{ items: SearchCategoryDto[]; total: number }>> {
 
     const result = await this.motorKeyValueStoreService.keyValueStoreSearch(searchDto);
     return ResponseFactory.success(result, 'Search results retrieved successfully');
   }
 
 
 
  
 
 
  
   
  
  
}
