import { Controller, Logger, UsePipes, ValidationPipe } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { FormBlueprintService } from './form-blue-print-service';
import { CreateFormBlueprintDto, UpdateFormBlueprintDto } from '../dtos/form-blue-print';
import { status } from '@grpc/grpc-js';
import { safeJsonParse } from '@app/shared/helpers/json-helper';

@Controller('form-blueprint')
export class FormBlueprintController {
  private readonly logger = new Logger(FormBlueprintController.name);

  constructor(private readonly formBlueprintService: FormBlueprintService) {}

  @GrpcMethod('ApiEngineService', 'CreateFormBlueprint')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async createFormBlueprint(data: any) {
    console.log('dataaaaaa in ctrl', data);
    
    try {
      const dto = this.parseJsonFields(data);
      console.log('parsed data:', dto );
      
      const create = await this.formBlueprintService.createFormBlueprint(dto);      
      console.log('response recieved', create);
      
      return {
        form_blueprint: this.stringifyJsonFields(create)
      };
    } catch (error) {
      this.logger.error('Error in createFormBlueprint controller', error);
      
      if (error instanceof RpcException) {
        throw error;
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'An unexpected error occurred',
      });
    }
  }

  @GrpcMethod('ApiEngineService', 'GetFormBlueprint')
  async getFormBlueprint(data: { id: string }) {
    try {
      if (!data?.id) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: 'Form Blueprint ID is required',
        });
      }      
      const getById = await this.formBlueprintService.getFormBlueprint(data.id);
      
      return { form_blueprint: this.stringifyJsonFields(getById )};
    } catch (error) {
      this.logger.error(`Error in getFormBlueprint controller: ${data?.id}`, error);
      
      if (error instanceof RpcException) {
        throw error;
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'An unexpected error occurred',
      });
    }
  }

  @GrpcMethod('ApiEngineService', 'UpdateFormBlueprint')
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async updateFormBlueprint(data: { id: string } & UpdateFormBlueprintDto) {
    try {
      if (!data?.id) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: 'Form Blueprint ID is required',
        });
      }

      this.logger.log(`Updating form blueprint: ${data.id}`);
      
      const dto = this.parseJsonFields(data);
      const update = await this.formBlueprintService.updateFormBlueprint(dto);
      
      this.logger.log(`Form blueprint updated successfully: ${data.id}`);
      
      return { form_blueprint: this.stringifyJsonFields(update) };
    } catch (error) {
      this.logger.error(`Error in updateFormBlueprint controller: ${data?.id}`, error);
      
      if (error instanceof RpcException) {
        throw error;
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'An unexpected error occurred',
      });
    }
  }

  @GrpcMethod('ApiEngineService', 'ListFormBlueprints')
  async listFormBlueprints(data: { 
    pagination?: { 
      page?: number; 
      limit?: number; 
      filters?: Record<string, string> 
    } 
  }) {
    try {
      const pagination = data?.pagination || {};
      const page = Math.max(1, pagination.page || 1);
      const limit = Math.min(100, Math.max(1, pagination.limit || 10));
      const filterMap = pagination.filters || {};

      this.logger.log(`Listing form blueprints - Page: ${page}, Limit: ${limit}`);

      const servicePayload = {
        page,
        limit,
        searchTerm: filterMap.searchTerm,
        sortBy: filterMap.sortBy || 'createdAt',
        sortOrder: (filterMap.sortOrder as 'asc' | 'desc') || 'desc',
        isActive: filterMap.isActive !== undefined ? filterMap.isActive === 'true' : undefined,
        gProductId: filterMap.gProductId,
        apiCategoryId: filterMap.apiCategoryId,
        dropdown: filterMap.dropdown ? filterMap.dropdown === 'true' : false,
      };
      
      const result = await this.formBlueprintService.listFormBlueprints(servicePayload);
      const serializedItems = result.items.map(item => this.stringifyJsonFields(item));

      return {
        items: serializedItems,
        total: result.totalItems,
        page: result.currentPage,
        limit: result.limit,
      };
    } catch (error) {
      this.logger.error('Error in listFormBlueprints controller', error);
      
      if (error instanceof RpcException) {
        throw error;
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'An unexpected error occurred',
      });
    }
  }

  @GrpcMethod('ApiEngineService', 'DeleteFormBlueprint')
  async deleteFormBlueprint(data: { ids: string[]; deletedBy?: string }) {
    try {
      if (!data?.ids || data.ids.length === 0) {
        throw new RpcException({
          code: status.INVALID_ARGUMENT,
          message: 'At least one ID is required for deletion',
        });
      }

      this.logger.log(`Deleting form blueprints: ${data.ids.join(', ')}`);
      
      const result = await this.formBlueprintService.deleteFormBlueprints(
        data.ids, 
        data.deletedBy
      );

      return {
        success: result.deletedIds.length > 0,
        deleted_count: result.deletedIds.length,
        failed_ids: [],
      };
    } catch (error) {      
      if (error instanceof RpcException) {
        throw error;
      }

      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || 'An unexpected error occurred',
      });
    }
  }

  /**
   * Helper to parse JSON strings to objects (for incoming gRPC data)
   */
  private parseJsonFields(data: any): any {
    return {
      ...data,
      jsonSchema: data.jsonSchema ? safeJsonParse(data.jsonSchema) : null
    };
  }

    private stringifyJsonFields(data: any): any {
    if (!data) {
      return data;
    }

    return {
      ...data,
      jsonSchema: data.jsonSchema 
        ? JSON.stringify(data.jsonSchema) 
        : null
    };
  }

}