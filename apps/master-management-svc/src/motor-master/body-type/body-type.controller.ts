import { Controller} from '@nestjs/common';
import { BodyTypeService } from './body-type.service';
import { GrpcMethod } from '@nestjs/microservices';
import { CreateBodyTypeDto, UpdateBodyTypeDto,ListBodyTypeDto } from './dto/body-type.dto';

@Controller('body-type')
export class BodyTypeController {
  constructor(private readonly bodyTypeService: BodyTypeService) {}
  @GrpcMethod('MasterManagementService', 'CreateBodyType')
  async createBodyType(data: CreateBodyTypeDto & { meta?: any }) {
    return this.bodyTypeService.createBodyType(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyType')
  async getBodyType(data: { id: string ;meta?: any}) {
    const bodyType = await this.bodyTypeService.getBodyType(data.id,data.meta);
    return bodyType;
  }


  @GrpcMethod('MasterManagementService', 'UpdateBodyType')
  async updateBodyType(data: { id: string; meta?: any } & UpdateBodyTypeDto) {
     const { id,meta, ...dto } = data;
    const result = this.bodyTypeService.updateBodyType(id,dto,meta);
    return result;
  }

  @GrpcMethod('MasterManagementService', 'ListBodyTypes')
  async listBodyType(payload: ListBodyTypeDto): Promise<{
   items: any[];
  total: number;
  page: number;
  limit: number;
}> {
  const {
    page,
    limit,
    isActive,
    createdBy,
    updatedBy,
    sortBy,
    sortOrder,
    searchTerm,
    dropdown,
  } = payload;

   const result = await this.bodyTypeService.listBodyType({
  page: page ?? 0,      
  limit: limit ?? 0,    
  filters: { isActive, createdBy, updatedBy },
  sortBy,
  sortOrder,
  searchTerm,
  dropdown,
});

   return {
    items: result.items,
    total: result.total,
    page: result.currentPage,
    limit: result.limit,
  };
}
  @GrpcMethod('MasterManagementService', 'DeleteBodyType')
  async deleteBodyType(data: { ids: string[],meta?: any }) {
    await this.bodyTypeService.deleteBodyType(data.ids,data.meta);
    return {};
  }


 
}
