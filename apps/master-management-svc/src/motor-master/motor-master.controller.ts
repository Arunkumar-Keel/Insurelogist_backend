import { Controller } from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { MotorMasterService } from './motor-master.service';
import { CreateBodyStyleDto, UpdateBodyStyleDto } from './dtos/motor-body-style.dto';
import { CreateBodyTypeDto, UpdateBodyTypeDto } from './dtos/motor-body-type.dto';
import { CreateInsurerDto, UpdateInsurerDto } from './dtos/insurer-master.dto';
import { CreateGeneralBankDto } from './dtos/general-bank.dto';
import { CreateBranchWithAddressDto, UpdateBranchWithAddressDto } from './dtos/branch-address-map.dto';
@Controller()
export class MotorMasterController {
  constructor(private readonly vehicleService: MotorMasterService,
    // private readonly bulkUploadService: BulkUploadService,

  ) { }

  // ---------------- BODY STYLE ----------------
  @GrpcMethod('MasterManagementService', 'CreateBodyStyle')
  async createBodyStyle(data: CreateBodyStyleDto) {
    return this.vehicleService.createBodyStyle(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyStyle')
  async getBodyStyle(data: { iplBodyStyleId: string }) {
    return this.vehicleService.getBodyStyle(data.iplBodyStyleId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBodyStyle')
  async updateBodyStyle(data: { iplBodyStyleId: string } & UpdateBodyStyleDto) {
    return this.vehicleService.updateBodyStyle(data);
  }

  @GrpcMethod('MasterManagementService', 'ListBodyStyles')
  async listBodyStyle(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.vehicleService.listBodyStyle(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteBodyStyle')
  async deleteBodyStyle(data: { iplBodyStyleId: string }) {
    await this.vehicleService.deleteBodyStyle(data.iplBodyStyleId);
    return {};
  }

  // ---------------- BODY TYPE ----------------
  @GrpcMethod('MasterManagementService', 'CreateBodyType')
  async createBodyType(data: CreateBodyTypeDto) {
    return this.vehicleService.createBodyType(data);
  }

  @GrpcMethod('MasterManagementService', 'GetBodyType')
  async getBodyType(data: { iplBodyTypeId: string }) {
    return this.vehicleService.getBodyType(data.iplBodyTypeId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBodyType')
  async updateBodyType(data: { iplBodyTypeId: string } & UpdateBodyTypeDto) {
    return this.vehicleService.updateBodyType(data);
  }

  @GrpcMethod('MasterManagementService', 'ListBodyType')
  async listBodyType(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.vehicleService.listBodyStyle(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteBodyType')
  async deleteBodyType(data: { iplBodyTypeId: string }) {
    await this.vehicleService.deleteBodyType(data.iplBodyTypeId);
    return {};
  }



  // ---------------- Insurer Master ----------------
  @GrpcMethod('MasterManagementService', 'CreateInsurer')
  async createInsurerMaster(data: CreateInsurerDto) {
    return this.vehicleService.createInsurerMaster
      (data);
  }

  @GrpcMethod('MasterManagementService', 'GetInsurer')
  async getInsurerMaster(data: { iplInsurerId: string }) {
    return this.vehicleService.getBodyType(data.iplInsurerId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateInsurer')
  async updateInsurerMaster(data: { iplInsurerId: string } & UpdateInsurerDto) {
    return this.vehicleService.updateInsurerMaster(data);
  }

  @GrpcMethod('MasterManagementService', 'ListInsurers')
  async listInsurerMaster(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;

    const { items, totalItems } = await this.vehicleService.listInsurerMaster(page, limit);

    const totalPages = Math.ceil(totalItems / limit);

    return {
      items,
      totalItems,
      totalPages,
      currentPage: page,
    };
  }
  @GrpcMethod('MasterManagementService', 'DeleteInsurer')
  async deleteInsurerMaster(data: { iplInsurerId: string }) {
    await this.vehicleService.deleteInsurerMaster(data.iplInsurerId);
    return {};
  }


//  @GrpcMethod('MasterManagementService', 'BulkUpload')
// async bulkUpload(data: { entity: string; filename: string; file: Buffer }) {
//   try {
//     const { entity, filename, file } = data;

//     console.log(`Uploading ${filename} for entity ${entity}, size: ${file.length} bytes`);

//     const result = await this.bulkUploadService.handleUpload(entity, file, filename);

//     return {
//       success: true,
//       message: `${result.count} records inserted for ${entity}`,
//       insertedCount: result.count,
//     };
//   } catch (err) {
//     console.error('BulkUpload gRPC error:', err);
//     throw new RpcException({ message: err.message || 'Bulk upload failed' });
//   }
// }

 
 
 


   // ---------------- General Bank ----------------
  @GrpcMethod('MasterManagementService', 'CreateGeneralBank')
  async CreateGeneralBank(data: CreateGeneralBankDto) {
    return this.vehicleService.createGeneralBank(data);
  }

  @GrpcMethod('MasterManagementService', 'GetGeneralBank')
  async getGeneralBank(data: { iplBankId: string }) {
    return this.vehicleService.getGeneralBank(data.iplBankId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateGeneralBank')
  async updateGeneralBank(data: { iplBankId: string } & UpdateBodyTypeDto) {
    return this.vehicleService.updateBank(data);
  }

@GrpcMethod('MasterManagementService', 'ListGeneralBank')
async listGeneralBank(data: { page: number; limit: number }) {
  const page = data.page || 1;
  const limit = data.limit || 10;

  const { items, totalItems } = await this.vehicleService.listGeneralBank(page, limit);

  const totalPages = Math.ceil(totalItems / limit);

  return {
    items,
    totalItems,
    totalPages,
    currentPage: page,
  };
}
  @GrpcMethod('MasterManagementService', 'DeleteGeneralBank')
  async deleteGeneralBank(data: { iplBankId: string }) {
    await this.vehicleService.deleteGeneralBank(data.iplBankId);
    return {};
  }
 
 


 


  //------------------ Branch + Address ----------------------------------------

@GrpcMethod('MasterManagementService', 'CreateBranch')
async createBranch(dto: any) {
    console.log('gRPC payload:', JSON.stringify(dto));

  const payload = {
    branch: { ...dto.branch },
    address: { ...dto.address },
  };

  const { branch, address } = await this.vehicleService.createBranchWithAddress(payload);

  return {
    branch: {
      branch: { ...branch },
      address: { ...address },
    },
  };
}



  @GrpcMethod('MasterManagementService', 'GetBranch')
  async getBranch(data: { iplBankBranchId: string }) {
    return this.vehicleService.getBranch(data.iplBankBranchId);
  }

  @GrpcMethod('MasterManagementService', 'UpdateBranch')
  async updateBranch(data: { iplBankBranchId: string } & UpdateBranchWithAddressDto) {
    return this.vehicleService.updateBranch(data);
  }

  @GrpcMethod('MasterManagementService', 'ListBranches')
  async listBranch(data: { page: number; limit: number }) {
    const page = data.page || 1;
    const limit = data.limit || 10;
    const { items, totalItems } = await this.vehicleService.listBranch(page, limit);
    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page };
  }

  @GrpcMethod('MasterManagementService', 'DeleteBranch')
  async deleteBranch(data: { iplBankBranchId: string }) {
    await this.vehicleService.deleteBranch(data.iplBankBranchId);
    return {};
  }
  


  

  
  
}


