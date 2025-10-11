import { Controller, Get, Post, Body, Param, Delete, Put, Query } from '@nestjs/common';
import { MotorKeyValueStoreService } from './motor-key-value-store.service';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import { BaseResponse, ResponseFactory } from '@app/shared';
import { CreateKeyValueStoreDto ,UpdateKeyValueStoreDto,SearchCategoryDto,ListKeyValueStoreDto, DeleteMotorKeyValueStoreDto} from './dto/motor-key-value-store.dto';
import { KeyValueStore } from './interface/key-value-store.interface';

@Controller("reference")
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
  @Get("motor/key-value-store")
@ApiOperation({ summary: "List Key Values Store with pagination" })
@ApiResponse({
  status: 200,
  description: "Key Values Store retrieved successfully",
  type: BaseResponse<{ items: KeyValueStore[]; total: number }>,
})
async listKeyValueStorePaginated(
  @Query() query: ListKeyValueStoreDto,
){
  const {
      page,
      limit,
      sortBy,
      sortOrder,
      dropdown = false,
      ...filters
    } = query;
  if (page === undefined || limit === undefined) {
    return ResponseFactory.error('Page and limit are required');
  }

    const result = await this.motorKeyValueStoreService.listKeyValueStorePaginated({
   
  page: Number(page),
      limit: Number(limit),
      filters,
      sortBy,
      sortOrder,
      dropdown,
    });
    const { items = [], total = 0, currentPage = page, totalPages = Math.ceil(total / limit) } = result;


  return ResponseFactory.success({ items, total, page: currentPage, limit, totalPages },

     "Motor Key Value Store retrieved successfully");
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
   @Post("motor/key-value-store-delete")
   @ApiOperation({ summary: "Delete a Key Value Store by ID" })
   @ApiResponse({
     status: 200,
     description: "Key Value Store deleted successfully",
     type: BaseResponse<null>,
   })
   async deleteKeyValueStore(
    @Body() dto: DeleteMotorKeyValueStoreDto
   ): Promise<BaseResponse<null>> {
     await this.motorKeyValueStoreService.deleteKeyValueStore(dto);
     return ResponseFactory.success(null, "Deleted successfully");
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
