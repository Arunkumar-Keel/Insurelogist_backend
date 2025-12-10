import { Controller } from "@nestjs/common";
import { InsurerPincodeService } from "./insurer-pincode.service";
import { GrpcMethod } from "@nestjs/microservices";
import {
  CreateInsurerPincodeDto,
  UpdateInsurerPincodeDto,
} from "./dto/insurer-pincode.dto";

@Controller("insurer-pincode")
export class InsurerPincodeController {
  constructor(private readonly insurerPincodeService: InsurerPincodeService) {}

  @GrpcMethod("MotorInsuranceService", "CreateInsurerPincode")
  async createInsurerPincode(data: CreateInsurerPincodeDto & { meta?: any }) {
    const { meta, ...dto } = data;
    const create = await this.insurerPincodeService.createInsurerPincode(
      dto,
      meta
    );
    return { pincode: create };
  }

  @GrpcMethod("MotorInsuranceService", "GetInsurerPincode")
  async getPincode(payload: { id: string; meta?: any }) {
    const { id, meta } = payload;
    const getById = await this.insurerPincodeService.getPincode(id, meta);
    return { pincode: getById };
  }

  @GrpcMethod("MotorInsuranceService", "ListInsurerPincodes")
  async listPincode(payload: {
    page: number;
    limit: number;
    gInsurerId?: string;
    iCityId?: string;
    code?: string;
    isActive?: boolean;
    isDeleted?: boolean;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page = 1,
      limit = 10,
      gInsurerId,
      iCityId,
      code,
      isActive,
      isDeleted,
      sortBy = "createdAt",
      sortOrder = "desc",
      searchTerm,
      dropdown = false,
    } = payload;

    const result = await this.insurerPincodeService.listPincode(
      page,
      limit,
      { gInsurerId, iCityId, code, isActive, isDeleted },
      sortBy,
      sortOrder,
      searchTerm,
      dropdown
    );

    const { items = [], total = 0 } = result;
    return {
      items,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      limit,
    };
  }

  @GrpcMethod("MotorInsuranceService", "UpdateInsurerPincode")
  async updatePincode(
    data: { id: string; meta?: any } & UpdateInsurerPincodeDto
  ) {
    const { id, meta, ...dto } = data;
    const update = await this.insurerPincodeService.updatePincode(
      id,
      dto,
      meta
    );
    return { pincode: update };
  }

  @GrpcMethod("MotorInsuranceService", "DeleteInsurerPincode")
  async deletePincode(data: { ids: string[]; meta?: any }) {
    await this.insurerPincodeService.deletePincode(data.ids, data.meta);
    return {};
  }
}
