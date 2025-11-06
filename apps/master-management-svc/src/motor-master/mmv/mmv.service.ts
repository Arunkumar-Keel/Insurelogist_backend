import { ConflictException, Injectable, NotFoundException,Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateMakeDto, UpdateMakeDto } from "./dtos/motor-make.dto";
import { CreateModelDto, UpdateModelDto } from "./dtos/motor-model.dto";
import { CreateVariantDto, UpdateVariantDto } from "./dtos/motor-variant.dto";
import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { RpcException } from "@nestjs/microservices";
import { status } from "@grpc/grpc-js/build/src";
import { ResponseFactory } from "@app/shared";
import { ResponseMessages } from "@app/shared/utils/response-messages";
import { MotorMake, MotorModel } from "./interfaces/motor-make.interface";
import { VehicleVariant } from "./interfaces/motor-variant.interface";
import { FileUploadService } from "@app/shared/uploads/file-upload/file-upload.service";

@Injectable()
export class MmvService {
    private readonly logger = new Logger(MmvService.name);

  private readonly repo: RepositoryService;

  constructor(private readonly prisma: PrismaService,
    private readonly fileUploadService: FileUploadService,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async createMake(dto: CreateMakeDto) {
    try {
      const existingMake = await this.repo.findFirst("motorMake", { name: dto.name, isDeleted: false, });
      if (existingMake) {
      ResponseFactory.conflict("Make Name already Exist")
      }

      const make = await this.repo.create("motorMake", {
        name: dto.name,
        logo: dto.logo,
        isActive: dto.isActive ?? true,
      });

      return make;
    } catch (error) {
      console.log(error, 'Make');
        throw error;
    }
  }

  async getMake(id: string) {
    const make = await this.repo.findFirst<MotorMake>('motorMake', { id, isDeleted: false });

    if (!make) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: ResponseMessages.MAKE.NOT_FOUND,
      });
    }

    return make
  }




async updateMake(dto: { id: string } & UpdateMakeDto) {
    const existingMake = await this.repo.findFirst<MotorMake>('motorMake', {
      id: dto.id,
      isDeleted: false,
    });

    if (!existingMake) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: ResponseMessages.MAKE.NOT_FOUND,
      });
    }

    // Check if name is being changed and if new name already exists
    if (dto.name && dto.name !== existingMake.name) {
      const duplicateMake = await this.repo.findFirst<MotorMake>('motorMake', {
        name: dto.name,
        isDeleted: false,
      });

      if (duplicateMake && duplicateMake.id !== dto.id) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: `Make with name '${dto.name}' already exists`,
        });
      }
    }

    const updatedMake = await this.repo.update<MotorMake, UpdateMakeDto>(
      'motorMake',
      { id: dto.id },
      {
        name: dto.name ?? existingMake.name,
        logo: dto.logo ?? existingMake.logo,
        isActive: dto.isActive ?? existingMake.isActive,
        updatedAt: new Date(),
      }
    );

    this.logger.log(`Make updated in database: ${dto.id}`);
    return updatedMake;
  }




  async listMakes(payload: {
    page?: number;
    limit?: number;
    filters?: Record<string, any>;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    searchTerm?: string;
    dropdown?: boolean;
  }) {
    const {
      page = 1,
      limit = 10,
      filters = {},
      sortBy = 'createdAt',
      sortOrder = 'desc',
      searchTerm,
      dropdown = false,
    } = payload;

    const where: Record<string, any> = { isDeleted: false };
    if (filters.isActive === true || filters.isActive === 'true') where.isActive = true;
    else if (filters.isActive === false || filters.isActive === 'false') where.isActive = false;

    if (filters.createdBy) where.createdBy = filters.createdBy;
    if (filters.updatedBy) where.updatedBy = filters.updatedBy;

    const queryOptions = buildQueryOptions({
      entityName: 'motorMake',
      filters: where,
      searchTerm,
      sortBy,
      sortOrder,
      page,
      limit,
      dropdown,
      deletedField: 'isDeleted',
    });

    const { dropdown: _unused, ...repoQuery } = queryOptions;

    const [items, totalItems] = await this.repo.runInTransaction(async () => [
      await this.repo.findAll<MotorMake>('motorMake', {
        where: repoQuery.where,
        skip: repoQuery.skip,
        take: repoQuery.take,
        orderBy: repoQuery.orderBy,
        select: repoQuery.select,
      }),
      await this.repo.count<MotorMake>('motorMake', repoQuery.where),
    ]);

    const totalPages = Math.ceil(totalItems / limit);

    return { items, totalItems, totalPages, currentPage: page, limit };
  }


async deleteMake(ids: string[] | string): Promise<{ message: string; deletedIds: string[] }> {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  const existingMakes = await this.repo.findAll<MotorMake>('motorMake', {
    where: {
      id: { in: idArray },
      isDeleted: false,
    },
  });

  if (!existingMakes.length) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `No active makes found for the given IDs.`,
    });
  }

  const foundIds = existingMakes.map(m => m.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Makes with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
    });
  }

  for (const make of existingMakes) {
    try {
      if (make.logo) {
        this.logger.log(`Deleting logo for make ${make.id}: ${make.logo}`);
        
        await this.fileUploadService.deleteFile('make', make.logo).catch((error) => {
          this.logger.warn(
            `Failed to delete logo for make ${make.id}: ${error.message}`
          );
        });
      }

      await this.repo.update<MotorMake, Partial<MotorMake>>(
        'motorMake',
        { id: make.id },
        { 
          isDeleted: true, 
          isActive: false, 
        }
      );

      this.logger.log(`Successfully deleted make: ${make.id}`);
    } catch (error) {
      this.logger.error(
        `Error deleting make ${make.id}: ${error.message}`,
        error.stack
      );
    }
  }

  return {
    message: `Successfully deleted ${foundIds.length} make(s).`,
    deletedIds: foundIds,
  };
}



  async createModel(dto: CreateModelDto) {
    try {
      const make = await this.repo.findFirst("motorMake", { id: dto.motorMakeId, isDeleted: false });
      if (!make) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.MAKE.NOT_FOUND,
          details: `Motor Make with ID '${dto.motorMakeId}' not found or deleted`,
        });
      }

      const category = await this.repo.findFirst("motorKeyValueStore", { id: dto.motorCategoryId, isDeleted: false });
      if (!category) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.CATEGORY.NOT_FOUND,
          details: `Motor Category with ID '${dto.motorCategoryId}' not found or deleted`,
        });
      }

      const existingModel = await this.repo.findFirst("motorModel", {
        name: dto.name,
        motorMakeId: dto.motorMakeId,
        isDeleted: false,
      });
      if (existingModel) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: ResponseMessages.MODEL.ALREADY_EXISTS,
          details: `Model '${dto.name}' already exists for this make`,
        });
      }

      const model = await this.repo.create("motorModel", {
        name: dto.name,
        motorCategoryId: dto.motorCategoryId,
        motorMakeId: dto.motorMakeId,
        isActive:dto.isActive??true,
      });

      return model;

    } catch (error) {
      if (!(error instanceof RpcException)) {
        throw new RpcException({
          code: status.INTERNAL,
          message: error.message || 'Internal server error',
        });
      }
      throw error;
    }
  }


  async getModel(id: string) {
    try {
      const model = await this.repo.getModel('motorModel').findFirst({
        where: { id, isDeleted: false },
        include: {
          make: true,
          motorCategory: true
        }
      });

      if (!model) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.MODEL.NOT_FOUND,
          details: `Model with ID '${id}' not found or deleted`,
        });
      }

      return {
        id: model.id,
        name: model.name,
        motorCategoryId: model.motorCategoryId,
        motorMakeId: model.motorMakeId,
        isActive: model.isActive,
        createdBy: model.createdBy,
        updatedBy: model.updatedBy,
        createdAt: model.createdAt,
        updatedAt: model.updatedAt,
        make: model.make ? {
          id: model.make.id,
          name: model.make.name,
        } : null,
        motorCategory: model.motorCategory ? {
          id: model.motorCategory.id,
          keyName: model.motorCategory.keyName,
        } : null
      };
    } catch (error) {
      if (!(error instanceof RpcException)) {
        throw new RpcException({
          code: status.INTERNAL,
          message: error.message || 'Internal server error',
        });
      }
      throw error;
    }
  }


  async updateModel(dto: { id: string } & UpdateModelDto) {
    try {
      const existingModel = await this.repo.findFirst(
        "motorModel",
        { id: dto.id, isDeleted: false },
        { id: true, motorMakeId: true, name: true }
      );

      if (!existingModel) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.MODEL.NOT_FOUND,
          details: `Model with ID '${dto.id}' not found or deleted`,
        });
      }

      if (dto.motorMakeId) {
        const make = await this.repo.findFirst("motorMake", {
          id: dto.motorMakeId,
          isDeleted: false
        });
        if (!make) {
          throw new RpcException({
            code: status.NOT_FOUND,
            message: ResponseMessages.MAKE.NOT_FOUND,
            details: `Motor Make with ID '${dto.motorMakeId}' not found or deleted`,
          });
        }
      }

      if (dto.motorCategoryId) {
        const category = await this.repo.findFirst("motorKeyValueStore", {
          id: dto.motorCategoryId,
          isDeleted: false
        });
        if (!category) {
          throw new RpcException({
            code: status.NOT_FOUND,
            message: ResponseMessages.CATEGORY.NOT_FOUND,
            details: `Motor Category with ID '${dto.motorCategoryId}' not found or deleted`,
          });
        }
      }

      if (dto.name) {
        const duplicateModel = await this.repo.findFirst("motorModel", {
          name: dto.name,
          motorMakeId: dto.motorMakeId,
          isDeleted: false,
          NOT: { id: dto.id }
        });

        if (duplicateModel) {
          throw new RpcException({
            code: status.ALREADY_EXISTS,
            message: ResponseMessages.MODEL.ALREADY_EXISTS,
            details: `Model '${dto.name}' already exists for this make`,
          });
        }
      }

      const updateData: any = {
        ...(dto.name && { name: dto.name }),
        ...(dto.motorCategoryId && { motorCategoryId: dto.motorCategoryId }),
        ...(dto.motorMakeId && { motorMakeId: dto.motorMakeId }),
        ...(dto.isActive !== undefined && { isActive: dto.isActive }),
        updatedAt: new Date(),
      };

      const updatedModel = await this.repo.update("motorModel", { id: dto.id }, updateData);

      return updatedModel;

    } catch (error) {
      if (!(error instanceof RpcException)) {
        throw new RpcException({
          code: status.INTERNAL,
          message: error.message || 'Internal server error',
        });
      }
      throw error;
    }
  }

 async listModels(payload: {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const {
    page = 1,
    limit = 10,
    filters = {},
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = payload;

  const where: Record<string, any> = { isDeleted: false };

  // --- Filters ---
  if (filters.isActive === true || filters.isActive === 'true') where.isActive = true;
  else if (filters.isActive === false || filters.isActive === 'false') where.isActive = false;

  if (filters.createdBy) where.createdBy = filters.createdBy;
  if (filters.updatedBy) where.updatedBy = filters.updatedBy;
  if (filters.motorCategoryId) where.motorCategoryId = filters.motorCategoryId;
  if (filters.motorMakeId) where.motorMakeId = filters.motorMakeId;

  // --- Query Options ---
  const queryOptions = buildQueryOptions({
    entityName: 'motorModel',
    filters: where,
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
    deletedField: 'isDeleted',
  });

  const { dropdown: _unused, ...repoQuery } = queryOptions;

  // --- Select Fields ---
  let selectSafe: Record<string, any> | undefined;

  if (dropdown) {
    // Minimal fields for dropdown
    selectSafe = { id: true, name: true };
  } else {
    // Include associations when not in dropdown mode
    selectSafe = {
      id: true,
      name: true,
      isActive: true,
      motorMakeId: true,
      motorCategoryId: true,
      createdBy: true,
      updatedBy: true,
      createdAt: true,
      updatedAt: true,
      make: { select: { id: true, name: true } },
      motorCategory: { select: { id: true, keyName: true } },
    };
  }

  // --- Fetch Data ---
  const [items, totalItems] = await this.repo.runInTransaction(async () => [
    await this.repo.findAll('motorModel', {
      where: repoQuery.where,
      skip: repoQuery.skip,
      take: repoQuery.take,
      orderBy: repoQuery.orderBy,
      select: selectSafe,
    }),
    await this.repo.count('motorModel', repoQuery.where),
  ]);
  const totalPages = limit > 0 ? Math.ceil(totalItems / limit) : 1;

  return {
    items,
    totalItems,
    totalPages,
    currentPage: page,
    limit,
  };
}






  async deleteModel(ids: string[] | string) {
    const idArray = Array.isArray(ids)
      ? ids.filter(Boolean)
      : ids.split(',').map(id => id.trim()).filter(Boolean);
    const existingModels = await this.repo.findAll<MotorModel>('motorModel', {
      where: {
        id: { in: idArray },
        isDeleted: false,
      },
    });
    if (!existingModels.length) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `No active models found for the given IDs.`,
      });
    }

    const foundIds = existingModels.map(m => m.id);
    const notFoundIds = idArray.filter(id => !foundIds.includes(id));

    if (notFoundIds.length > 0) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: `Models with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
      });
    }
    for (const id of foundIds) {
      await this.repo.update<MotorModel, Partial<MotorModel>>(
        'motorModel',
        { id },
        { isDeleted: true, isActive: false, updatedAt: new Date() }
      );
    }

    return {
      message: `Successfully deleted ${foundIds.length} model(s).`,
      deletedIds: foundIds,
    };
  }


async createVariant(dto: CreateVariantDto) {
  const motorModel = await this.prisma.motorModel.findFirst({
    where: {
      id: dto.motorModelId,
      isDeleted: false,
    },
    include: {
      make: true, 
    },
  });

  if (!motorModel) {
    return ResponseFactory.notFound(ResponseMessages.MODEL.NOT_FOUND);
  }

  const motorCategory = await this.repo.findFirst("motorKeyValueStore", {
    id: dto.motorCategoryId,
    isDeleted: false,
  });
  if (!motorCategory) {
    return ResponseFactory.notFound(ResponseMessages.CATEGORY.NOT_FOUND);
  }

  const fuelType = await this.repo.findFirst("motorKeyValueStore", {
    id: dto.fuelTypeId,
    isDeleted: false,
  });
  if (!fuelType) {
    return ResponseFactory.notFound(ResponseMessages.FUEL_TYPE.NOT_FOUND);
  }

  const bodyType = await this.repo.findFirst("motorBodyType", {
    id: dto.bodyTypeId,
    isDeleted: false,
  });
  if (!bodyType) {
    return ResponseFactory.notFound(ResponseMessages.BODY_TYPE.NOT_FOUND);
  }

  let bodyStyle: any = null;
  if (dto.bodyStyleId) {
    bodyStyle = await this.repo.findFirst("motorBodyStyle", {
      id: dto.bodyStyleId,
      isDeleted: false,
    });
    if (!bodyStyle) {
      return ResponseFactory.notFound('bodystyle not found');
    }
  }

  // Check if the variant already exists
  const existingVariant = await this.repo.findFirst("motorVariant", {
    name: dto.name,
    motorModelId: dto.motorModelId,
    isDeleted: false,
  });

  if (existingVariant) {
    return ResponseFactory.conflict(ResponseMessages.VARIANT.ALREADY_EXISTS); // 409
  }

  // Generate normalized MMV
  const makeName = motorModel.make?.name || '';
  const modelName = motorModel.name;
  const normalizedMmv = [makeName, modelName, dto.name, bodyStyle?.name].filter(Boolean).join(' ');

  const variantData: any = {
    name: dto.name,
    launchYear: dto.launchYear,
    motorCategoryId: dto.motorCategoryId, 
    motorModelId: motorModel.id,
    normalizedMmv,
    fuelTypeId: dto.fuelTypeId,
    bodyTypeId: dto.bodyTypeId,
    bodyStyleId: dto.bodyStyleId,
    engineCapacity: dto.engineCapacity,
    seatCapacity: dto.seatCapacity,
    carryingCapacity: dto.carryingCapacity,
    iibCode: dto.iibCode,
    wheels: dto.wheels,
    isActive: dto.isActive ?? true,
  };

  const createdVariant = await this.repo.create("motorVariant", variantData);

  return createdVariant;
}



 async getVariant(id: string) {
  try {
    const variant = await this.repo.getModel('motorVariant').findFirst({
      where: { id, isDeleted: false },
      include: {
        model: true,          
        motorCategory: true,
        fuelType: true,
        bodyType: true,
        bodyStyle: true,
      },
    });

    if (!variant) return ResponseFactory.notFound(`Variant with ID '${id}' not found`);
    return {
      id: variant.id,
      name: variant.name,
      motorModelId: variant.motorModelId,
      motorCategoryId: variant.motorCategoryId,
      fuelTypeId: variant.fuelTypeId,
      bodyTypeId: variant.bodyTypeId,
      bodyStyleId: variant.bodyStyleId ?? '',
      engineCapacity: variant.engineCapacity,
      seatCapacity: variant.seatCapacity,
      carryingCapacity: variant.carryingCapacity,
      iibCode: variant.iibCode,
      wheels: variant.wheels,
      launchYear: variant.launchYear,
      normalizedMmv: variant.normalizedMmv,
      isActive: variant.isActive,
      createdBy: variant.createdBy,
      updatedBy: variant.updatedBy,
      createdAt: variant.createdAt,
      updatedAt: variant.updatedAt,

      motorModel: variant.model
        ? { id: variant.model.id, name: variant.model.name }
        : null,
      motorCategory: variant.motorCategory
        ? { id: variant.motorCategory.id, keyName: variant.motorCategory.keyName }
        : null,
      fuelType: variant.fuelType
        ? { id: variant.fuelType.id, name: variant.fuelType.keyName }
        : null,
      bodyType: variant.bodyType
        ? { id: variant.bodyType.id, name: variant.bodyType.name }
        : null,
      bodyStyle: variant.bodyStyle
        ? { id: variant.bodyStyle.id, name: variant.bodyStyle.name }
        : null,
    };
  } catch (error) {
    return ResponseFactory.error(
      error.message || 'Internal server error while fetching variant',
      [],
      500
    );
  }
}



 async updateVariant(dto: { id: string } & UpdateVariantDto) {
  try {
    // Fetch existing variant with model and make relations
    const existing = await this.prisma.motorVariant.findFirst({
      where: { 
        id: dto.id, 
        isDeleted: false 
      },
      include: {
        model: {
          include: {
            make: true
          }
        }
      }
    });

    if (!existing) {
      throw new RpcException({
        code: status.NOT_FOUND,
        message: ResponseMessages.VARIANT.NOT_FOUND,
        details: `Variant with ID '${dto.id}' not found or deleted`,
      });
    }

    let motorModel = existing.model;
    let motorModelId = existing.motorModelId;

    // Validate and get new motorModel if provided
    if (dto.motorModelId && dto.motorModelId !== existing.motorModelId) {
      const newMotorModel = await this.prisma.motorModel.findFirst({
        where: {
          id: dto.motorModelId,
          isDeleted: false,
        },
        include: {
          make: true
        }
      });
      
      if (!newMotorModel) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.MODEL.NOT_FOUND,
          details: `Motor Model with ID '${dto.motorModelId}' not found or deleted`,
        });
      }
      
      motorModel = newMotorModel;
      motorModelId = dto.motorModelId;
    }

    // Validate motorCategory if provided
    if (dto.motorCategoryId) {
      const category = await this.repo.findFirst("motorKeyValueStore", {
        id: dto.motorCategoryId,
        isDeleted: false,
      });
      if (!category) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.CATEGORY.NOT_FOUND,
          details: `Motor Category with ID '${dto.motorCategoryId}' not found or deleted`,
        });
      }
    }

    // Validate fuelType if provided
    if (dto.fuelTypeId) {
      const fuel = await this.repo.findFirst("motorKeyValueStore", {
        id: dto.fuelTypeId,
        isDeleted: false,
      });
      if (!fuel) {
        throw new RpcException({
          code: status.NOT_FOUND,
          message: ResponseMessages.FUEL_TYPE.NOT_FOUND,
          details: `Fuel Type with ID '${dto.fuelTypeId}' not found or deleted`,
        });
      }
    }

    // Check duplicate variant name under the same model if name is provided
    if (dto.name) {
      const duplicate = await this.repo.findFirst("motorVariant", {
        name: dto.name,
        motorModelId: motorModelId,
        isDeleted: false,
        NOT: { id: dto.id },
      });
      if (duplicate) {
        throw new RpcException({
          code: status.ALREADY_EXISTS,
          message: ResponseMessages.VARIANT.ALREADY_EXISTS,
          details: `Variant '${dto.name}' already exists for this model`,
        });
      }
    }

    // Generate normalized MMV (make + model + variant name)
    const makeName = motorModel.make?.name || '';
    const modelName = motorModel.name;
    const variantName = dto.name || existing.name;
    const normalizedMmv = `${makeName} ${modelName} ${variantName}`.trim();

    // Prepare update data
    const updateData: any = {
      ...(dto.name && { name: dto.name }),
      ...(dto.motorCategoryId && { motorCategoryId: dto.motorCategoryId }),
      ...(dto.motorModelId && { motorModelId: dto.motorModelId }),
      ...(dto.fuelTypeId && { fuelTypeId: dto.fuelTypeId }),
      ...(dto.bodyTypeId && { bodyTypeId: dto.bodyTypeId }),
      ...(dto.bodyStyleId && { bodyStyleId: dto.bodyStyleId }),
      ...(dto.engineCapacity !== undefined && { engineCapacity: dto.engineCapacity }),
      ...(dto.seatCapacity !== undefined && { seatCapacity: dto.seatCapacity }),
      ...(dto.carryingCapacity !== undefined && { carryingCapacity: dto.carryingCapacity }),
      ...(dto.iibCode !== undefined && { iibCode: dto.iibCode }),
      ...(dto.wheels !== undefined && { wheels: dto.wheels }),
      ...(dto.launchYear !== undefined && { launchYear: dto.launchYear }),
      normalizedMmv: normalizedMmv, // Always update normalizedMmv with generated value
      ...(dto.isActive !== undefined && { isActive: dto.isActive }),
      updatedAt: new Date(),
    };

    const updatedVariant = await this.repo.update(
      "motorVariant",
      { id: dto.id },
      updateData
    );

    return updatedVariant;

  } catch (error) {
    if (!(error instanceof RpcException)) {
      throw new RpcException({
        code: status.INTERNAL,
        message: error.message || "Internal server error",
      });
    }
    throw error;
  }
}


async listVariants(payload: {
  page?: number;
  limit?: number;
  filters?: Record<string, any>;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  searchTerm?: string;
  dropdown?: boolean;
}) {
  const {
    page = 1,
    limit = 10,
    filters = {},
    sortBy = 'createdAt',
    sortOrder = 'desc',
    searchTerm,
    dropdown = false,
  } = payload;

  const { motorModelId, motorCategoryId, fuelTypeId, ...otherFilters } = filters;
  const where: Record<string, any> = { ...otherFilters, isDeleted: false };

  if (motorModelId) where.motorModelId = motorModelId;
  if (motorCategoryId) where.motorCategoryId = motorCategoryId;
  if (fuelTypeId) where.fuelTypeId = fuelTypeId;

  const queryOptions = buildQueryOptions({
    entityName: 'motorvariant',
    filters: where,
    searchTerm,
    sortBy,
    sortOrder,
    page,
    limit,
    dropdown,
    deletedField: 'isDeleted',
  });

  const { where: repoWhere, orderBy, take, skip } = queryOptions;

  const includeRelations = {
    model: true,
    motorCategory: true,
    fuelType: true,
    bodyType: true,
    bodyStyle: true,
  };

  const prismaOptions: Record<string, any> = {
    where: repoWhere,
    orderBy,
    skip,
    take,
  };

  if (dropdown) {
    prismaOptions.select = { id: true, name: true };
  } else {
    prismaOptions.include = includeRelations;
  }

  const [items, totalItems] = await Promise.all([
    this.repo.getModel('motorVariant').findMany(prismaOptions),
    this.repo.count<VehicleVariant>('motorVariant', repoWhere),
  ]);

  if (!items.length) {
    return {
      items: [],
      totalItems: 0,
      totalPages: 0,
      currentPage: page,
      limit,
    };
  }

  const formattedItems = dropdown
    ? items 
    : items.map(v => ({
        id: v.id,
        name: v.name,
        motorModelId: v.motorModelId,
        motorCategoryId: v.motorCategoryId,
        fuelTypeId: v.fuelTypeId,
        bodyTypeId: v.bodyTypeId,
        bodyStyleId: v.bodyStyleId ?? '',
        engineCapacity: v.engineCapacity,
        seatCapacity: v.seatCapacity,
        carryingCapacity: v.carryingCapacity,
        iibCode: v.iibCode,
        wheels: v.wheels,
        launchYear: v.launchYear,
        normalizedMmv: v.normalizedMmv,
        isActive: v.isActive,
        createdBy: v.createdBy,
        updatedBy: v.updatedBy,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
        motorModel: v.model ? { id: v.model.id, name: v.model.name } : null,
        motorCategory: v.motorCategory
          ? { id: v.motorCategory.id, keyName: v.motorCategory.keyName }
          : null,
        fuelType: v.fuelType ? { id: v.fuelType.id, name: v.fuelType.keyName } : null,
        bodyType: v.bodyType ? { id: v.bodyType.id, name: v.bodyType.name } : null,
        bodyStyle: v.bodyStyle ? { id: v.bodyStyle.id, name: v.bodyStyle.name } : null,
      }));

  return {
    items: formattedItems,
    totalItems,
    totalPages: limit > 0 ? Math.ceil(totalItems / limit) : 1,
    currentPage: page,
    limit,
  };
}




async deleteVariant(ids: string[] | string) {
  const idArray = Array.isArray(ids)
    ? ids.filter(Boolean)
    : ids.split(',').map(id => id.trim()).filter(Boolean);

  const existingVariants = await this.repo.findAll<VehicleVariant>('motorVariant', {
    where: {
      id: { in: idArray },
      isDeleted: false,
    },
  });

  if (!existingVariants.length) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `No active variants found for the given IDs.`,
    });
  }

  const foundIds = existingVariants.map(v => v.id);
  const notFoundIds = idArray.filter(id => !foundIds.includes(id));

  if (notFoundIds.length > 0) {
    throw new RpcException({
      code: status.NOT_FOUND,
      message: `Variants with IDs ${notFoundIds.join(', ')} not found or already deleted.`,
    });
  }

  // Soft delete each variant
  for (const id of foundIds) {
    await this.repo.update<VehicleVariant, Partial<VehicleVariant>>(
      'motorVariant',
      { id },
      { isDeleted: true, isActive: false, updatedAt: new Date() }
    );
  }

  return {
    message: `Successfully deleted ${foundIds.length} variant(s).`,
    deletedIds: foundIds,
  };
}


  async parseVehicle(query: string, topK = 1) {
    function normalizeForSearch(s: string): string {
      return (s || "")
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    }

    const normalized = normalizeForSearch(query);

    console.log(`Normalized query: "${normalized}", query: "${query}"`);

    const sql = `
  SELECT 
    v.id AS variant_id, 
    v.name AS variant,
    md.name AS model, 
    mk.name AS make,
    similarity(v."normalized_mmv", $1) AS score
  FROM "motor_variant" v
  JOIN "motor_model" md ON md.id = v."motor_model_id"
  JOIN "motor_make" mk ON mk.id = md."motor_make_id"
  ORDER BY score DESC
  LIMIT $2;
`;


    const rows: any[] = await this.prisma.$queryRawUnsafe(
      sql,
      normalized,
      topK
    );

    const mmvs = rows.map((r) => ({
      make: r.make,
      model: r.model,
      variant: r.variant,
      confidence: parseFloat(r.score) || 0,
    }));

    return { mmvs: mmvs };
  }
}
