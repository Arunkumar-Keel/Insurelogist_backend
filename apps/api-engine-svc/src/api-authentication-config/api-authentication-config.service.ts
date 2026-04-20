import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma-service/prisma.service";
import { ResponseFactory } from "@app/shared";
import type { Logger } from "pino";

@Injectable()
export class ApiAuthenticationConfigService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject("LOGGER") private readonly logger: Logger,
  ) {}

  async getApiAuthenticationConfig(id: string, meta?: any) {
    try {
      console.log("idddddddddddddddddddddddd", id);

      const config = await this.prisma.apiAuthenticationConfig.findFirst({
        where: {
          id: id,
          isDeleted: false,
        },
      });

      console.log("configconfigconfigconfigconfigconfigconfigconfig", config);

      if (!config) {
        throw ResponseFactory.notFound(
          `apiAuthentication config with ID ${id} not found.`,
        );
      }

      return {
        ...config,
        staticCredentials: config.staticCredentials
          ? JSON.stringify(config.staticCredentials)
          : null,
        encryptionConfig: config.encryptionConfig
          ? JSON.stringify(config.encryptionConfig)
          : null,
        keyRotationConfig: config.keyRotationConfig
          ? JSON.stringify(config.keyRotationConfig)
          : null,
      };
    } catch (error) {
      this.logger.error(
        `Error fetching apiAuthentication config with ID ${id}:`,
        error,
      );
      throw ResponseFactory.internalError(
        `Failed to fetch apiAuthentication config with ID ${id}.`,
      );
    }
  }

  async listApiAuthenticationConfigs(payload: any) {
    try {
      const { apiRegistryId, environmentId, authSchemeId, isActive } = payload;

      const configs = await this.prisma.apiAuthenticationConfig.findMany({
        where: {
          apiRegistryId: apiRegistryId || undefined,
          environmentId: environmentId || undefined,
          authSchemeId: authSchemeId || undefined,
          isActive: isActive !== undefined ? isActive : undefined,
          isDeleted: false,
        },
      });

      const items = configs.map((config) => ({
        ...config,
        staticCredentials: config.staticCredentials
          ? JSON.stringify(config.staticCredentials)
          : null,
        encryptionConfig: config.encryptionConfig
          ? JSON.stringify(config.encryptionConfig)
          : null,
        keyRotationConfig: config.keyRotationConfig
          ? JSON.stringify(config.keyRotationConfig)
          : null,
      }));

      return {
        items,
        total: items.length,
        page: payload.page || 1,
        limit: payload.limit || 10,
      };
    } catch (error) {
      this.logger.error(
        `Error listing apiAuthentication configs:`,
        error,
      );
      throw ResponseFactory.internalError(
        `Failed to fetch apiAuthentication configs.`,
      );
    }
  }
}