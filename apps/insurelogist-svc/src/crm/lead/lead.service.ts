import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Inject, Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma-service/prisma.service";
import { ResponseFactory } from "@app/shared";
import { KeyValueStore } from "../key-value-store/interface/key-value-store.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { HttpService } from "@nestjs/axios";
import { lastValueFrom } from "rxjs";
import { safe } from "@app/shared/utils/safe-execute";
import type { Logger } from 'pino';
import { AuditPublisher } from "@app/shared/audit-log/audit-publisher";

@Injectable()
export class LeadService {
  private readonly repo: RepositoryService;

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly httpService: HttpService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  async getPospData(pospId?: string, token?: string) {
    if (!pospId) return null;

    const url = `${process.env.POSP_API_URL}/${pospId}/`;
    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token ? { Authorization: token } : undefined,
        })
      );
      return response?.data?.data ?? null;
    } catch (error) {
      return null;
    }
  }

  async validatePospId(pospId?: string, token?: string) {
    if (!pospId) return;

    const url = `${process.env.POSP_API_URL}/${pospId}/`;
    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token ? { Authorization: token } : undefined,
        })
      );
      const posp = response?.data?.data;
      if (!posp?.id) {
        return ResponseFactory.notFound(`POSP ID ${pospId} not found`);
      }

      return response.data;
    } catch (error) {
      throw ResponseFactory.badRequest(`Failed to validate POSP ID ${pospId}`);
    }
  }

  async createLead(dto: any, meta?: any) {
    try {
      if (dto.pospId) {
        await this.validatePospId(dto.pospId, dto.authToken);
      }

      let statusId = dto.statusId;
      let sourceTypeId = dto.sourceTypeId;

      if (!sourceTypeId) {
        const qrKv = await this.repo.findFirst<KeyValueStore>("keyValueStore", {
          code: "QR",
          isDeleted: false,
        });
        if (!qrKv) {
          return ResponseFactory.notFound("Default QR key value not found");
        }
        sourceTypeId = qrKv.id;
      }

      if (!statusId) {
        const statusKv = await this.repo.findFirst<KeyValueStore>(
          "keyValueStore",
          { code: "NEW", isDeleted: false }
        );
        if (!statusKv) {
          return ResponseFactory.notFound("Default Status key value not found");
        }
        statusId = statusKv.id;
      }

      const [disposition, status, sourceType] = await Promise.all([
        this.repo.findFirst<KeyValueStore>("keyValueStore", {
          id: dto.dispositionId,
        }),
        this.repo.findFirst<KeyValueStore>("keyValueStore", { id: statusId }),
        this.repo.findFirst<KeyValueStore>("keyValueStore", {
          id: sourceTypeId,
        }),
      ]);

      if (!disposition)
        return ResponseFactory.notFound("Disposition not found");
      if (!status) return ResponseFactory.notFound("Status not found");
      if (!sourceType) return ResponseFactory.notFound("SourceType not found");

      if (dto.gProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general Key Value Store",
          { returnData: false }
        );
      }

      if (dto.gSubProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general Key Value Store",
          { returnData: false }
        );
      }

      if (dto.addresses && dto.addresses.length > 0) {
        for (const addr of dto.addresses) {
          const checks: Promise<any>[] = [];

          if (addr.gCityId) {
            checks.push(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralCity",
                { id: addr.gCityId },
                "general city",
                { returnData: false }
              )
            );
          }

          if (addr.gPincodeId) {
            checks.push(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralPincode",
                { id: addr.gPincodeId },
                "general pincode",
                { returnData: false }
              )
            );
          }
          let addressType: any = null;
          if (addr.addressTypeId) {
            addressType = await this.repo.findFirst<KeyValueStore>(
              "keyValueStore",
              {
                id: addr.addressTypeId,
                isDeleted: false,
              }
            );
            if (!addressType) {
              return ResponseFactory.notFound(
                `Address Type with id ${addr.addressTypeId} not found`
              );
            }
          }

          await Promise.all(checks);
        }
      }

      const lead = await this.repo.create<{ id: string }, any>("lead", {
        firstName: dto.firstName,
        lastName: dto.lastName,
        dateOfBirth: dto.dateOfBirth
          ? new Date(`${dto.dateOfBirth}T00:00:00.000Z`)
          : null,
        sourceTypeId,
        pospId: dto.pospId,
        statusId,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        dispositionId: dto.dispositionId ?? null,
        remarks: dto.remarks ?? null,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });

      let entity = await this.repo.findFirst<any>("entityType", {
        name: "Lead",
      });
      if (!entity) {
        entity = await this.repo.create<any, any>("entityType", {
          name: "Lead",
          code: "Lead",
          description: "Lead entity",
          isActive: true,
        });
      }
      const entityTypeId: string = entity.id;

      let addressResults: any[] = [];
      if (dto.addresses && dto.addresses.length > 0) {
        for (const addr of dto.addresses) {
          const result = await this.repo.create<{ id: string }, any>(
            "address",
            {
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2 ?? null,
              landmark: addr.landmark ?? null,
              gPincodeId: addr.gPincodeId,
              gCityId: addr.gCityId,
              addressTypeId: addr.addressTypeId,
              latitude: parseFloat(addr.latitude),
              longitude: parseFloat(addr.longitude),
              createdBy: meta?.createdBy,
            }
          );

          await this.repo.create("addressMapping", {
            addressId: result.id,
            entityId: lead.id,
            entityTypeId: entityTypeId,
            createdBy: meta?.createdBy,
          });

          addressResults.push(result);
        }
      }
      let contacts: any[] = [];
      if (dto.contacts && dto.contacts.length > 0) {
        contacts = dto.contacts.map((c) => ({
          entityTypeId,
          entityId: lead.id,
          value: c.value,
          contactType: c.contactType,
          primary: c.primary ?? false,
          isActive: c.isActive ?? true,
          createdBy: meta?.createdBy,
        }));

        await this.repo.createMany("contact", contacts);
      }
      await this.auditHelper
        .log({
          entityTypeId: 'lead',
          entityId: dto.id,
          actionDesc: 'CREATE',
          sourceService: 'insurelogist-svc',
          severity: 'INFO',
          deltaData: {
            ...lead,
            sourceType,
            status,
            contacts,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
      return {
        ...lead,
        sourceType,
        status,
        contacts,
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'lead',
          actionDesc: 'CREATE',
          sourceService: 'insurelogist-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );
      console.error("Lead creation failed:", error);
      throw error;
    }
  }

  async createLeadNew(dto: any, meta?: any) {
    try {
      let statusId = dto.statusId;
      let sourceTypeId = dto.sourceTypeId;

      if (!sourceTypeId) {
        const qrKv = await this.repo.findFirst<KeyValueStore>("keyValueStore", {
          code: "QR",
          isDeleted: false,
        });
        if (!qrKv) {
          return ResponseFactory.notFound("Default QR key value not found");
        }
        sourceTypeId = qrKv.id;
      }

      if (!statusId) {
        const statusKv = await this.repo.findFirst<KeyValueStore>(
          "keyValueStore",
          { code: "NEW", isDeleted: false }
        );
        if (!statusKv) {
          return ResponseFactory.notFound("Default Status key value not found");
        }
        statusId = statusKv.id;
      }

      const [disposition, status, sourceType] = await Promise.all([
        this.repo.findFirst<KeyValueStore>("keyValueStore", {
          id: dto.dispositionId,
        }),
        this.repo.findFirst<KeyValueStore>("keyValueStore", { id: statusId }),
        this.repo.findFirst<KeyValueStore>("keyValueStore", {
          id: sourceTypeId,
        }),
      ]);

      if (!disposition)
        return ResponseFactory.notFound("Disposition not found");
      if (!status) return ResponseFactory.notFound("Status not found");
      if (!sourceType) return ResponseFactory.notFound("SourceType not found");

      if (dto.gProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gProductId },
          "general Key Value Store",
          { returnData: false }
        );
      }

      if (dto.gSubProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general Key Value Store",
          { returnData: false }
        );
      }

      if (dto.addresses && dto.addresses.length > 0) {
        for (const addr of dto.addresses) {
          const checks: Promise<any>[] = [];

          if (addr.gCityId) {
            checks.push(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralCity",
                { id: addr.gCityId },
                "general city",
                { returnData: false }
              )
            );
          }

          if (addr.gPincodeId) {
            checks.push(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralPincode",
                { id: addr.gPincodeId },
                "general pincode",
                { returnData: false }
              )
            );
          }

          await Promise.all(checks);
        }
      }

      const lead = await this.repo.create<{ id: string }, any>("lead", {
        firstName: dto.firstName,
        lastName: dto.lastName,
        dateOfBirth: dto.dateOfBirth
          ? new Date(`${dto.dateOfBirth}T00:00:00.000Z`)
          : null,
        sourceTypeId,
        pospId: dto.pospId,
        statusId,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        dispositionId: dto.dispositionId ?? null,
        remarks: dto.remarks ?? null,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });

      let entity = await this.repo.findFirst<any>("entityType", {
        name: "Lead",
      });
      if (!entity) {
        entity = await this.repo.create<any, any>("entityType", {
          name: "Lead",
          code: "Lead",
          description: "Lead entity",
          isActive: true,
        });
      }
      const entityTypeId: string = entity.id;

      let addressResults: any[] = [];
      if (dto.addresses && dto.addresses.length > 0) {
        for (const addr of dto.addresses) {
          const result = await this.repo.create<{ id: string }, any>(
            "address",
            {
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2 ?? null,
              landmark: addr.landmark ?? null,
              gPincodeId: addr.gPincodeId,
              gCityId: addr.gCityId,
              latitude: parseFloat(addr.latitude),
              longitude: parseFloat(addr.longitude),
              createdBy: meta?.createdBy,
            }
          );

          await this.repo.create("addressMapping", {
            addressId: result.id,
            entityId: lead.id,
            entityTypeId: entityTypeId,
            createdBy: meta?.createdBy,
          });

          addressResults.push(result);
        }
      }
      let contacts: any[] = [];
      if (dto.contacts && dto.contacts.length > 0) {
        contacts = dto.contacts.map((c) => ({
          entityTypeId,
          entityId: lead.id,
          value: c.value,
          contactType: c.contactType,
          primary: c.primary ?? false,
          isActive: c.isActive ?? true,
          createdBy: meta?.createdBy,
        }));

        await this.repo.createMany("contact", contacts);
      }

      return {
        ...lead,
        sourceType,
        status,
        contacts,
      };
    } catch (error) {
      console.error("Lead creation failed:", error);
      throw error;
    }
  }

  async updateLead(id: string, dto: any, meta?: any) {
    try {
      const existingLead = await this.repo.findFirst<any>("lead", {
        id,
        isDeleted: false,
      });
      if (!existingLead) return ResponseFactory.notFound("Lead not found");

      if (dto.pospId) await this.validatePospId(dto.pospId, dto.authToken);

      if (dto.dispositionId) {
        const disposition = await this.repo.findFirst("keyValueStore", {
          id: dto.dispositionId,
          isDeleted: false,
        });
        if (!disposition)
          return ResponseFactory.notFound("Disposition not found");
      }

      if (dto.statusId) {
        const status = await this.repo.findFirst("keyValueStore", {
          id: dto.statusId,
          isDeleted: false,
        });
        if (!status) return ResponseFactory.notFound("Status not found");
      }

      if (dto.sourceTypeId) {
        const sourceType = await this.repo.findFirst("keyValueStore", {
          id: dto.sourceTypeId,
          isDeleted: false,
        });
        if (!sourceType)
          return ResponseFactory.notFound("Source Type not found");
      }

      if (dto.addresses?.length) {
        for (const addr of dto.addresses) {
          if (addr.gCityId) {
            await this.grpcValidator.verify(
              "masters",
              "GetGeneralCity",
              { id: addr.gCityId },
              "general city",
              { returnData: false }
            );
          }
          if (addr.gPincodeId) {
            await this.grpcValidator.verify(
              "masters",
              "GetGeneralPincode",
              { id: addr.gPincodeId },
              "general pincode",
              { returnData: false }
            );
          }
          if (addr.addressTypeId) {
            const addressType = await this.repo.findFirst("keyValueStore", {
              id: addr.addressTypeId,
              isDeleted: false,
            });
            if (!addressType) {
              return ResponseFactory.notFound(
                `Address Type ${addr.addressTypeId} not found`
              );
            }
          }
        }
      }

      const updatedLead = await this.repo.update(
        "lead",
        { id },
        {
          firstName: dto.firstName ?? existingLead.firstName,
          lastName: dto.lastName ?? existingLead.lastName,
          dateOfBirth: dto.dateOfBirth
            ? new Date(`${dto.dateOfBirth}T00:00:00.000Z`)
            : existingLead.dateOfBirth,
          sourceTypeId: dto.sourceTypeId ?? existingLead.sourceTypeId,
          pospId: dto.pospId ?? existingLead.pospId,
          statusId: dto.statusId ?? existingLead.statusId,
          gProductId: dto.gProductId ?? existingLead.gProductId,
          gSubProductId: dto.gSubProductId ?? existingLead.gSubProductId,
          dispositionId: dto.dispositionId ?? existingLead.dispositionId,
          remarks: dto.remarks ?? existingLead.remarks,
          isActive: dto.isActive ?? existingLead.isActive,
          updatedAt: new Date(),
          updatedBy: meta?.createdBy,
        }
      );

      const updatedAddresses: any[] = [];
      const entityType = await this.repo.findFirst<any>("entityType", {
        name: "Lead",
      });
      if (!entityType)
        return ResponseFactory.notFound("EntityType Lead not found");
      const entityTypeId = entityType.id;

      if (dto.addresses?.length) {
        for (const addr of dto.addresses) {
          let address;

          if (addr.id) {
            const updateData: any = {
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2 ?? null,
              landmark: addr.landmark ?? null,
              addressTypeId: addr.addressType?.id ?? null,
              gPincodeId: addr.gPincodeId,
              gCityId: addr.gCityId,
              updatedAt: new Date(),
              updatedBy: meta?.createdBy,
            };
            if (addr.latitude !== undefined)
              updateData.latitude = parseFloat(addr.latitude);
            if (addr.longitude !== undefined)
              updateData.longitude = parseFloat(addr.longitude);

            address = await this.repo.update(
              "address",
              { id: addr.id },
              updateData
            );
          } else {
            address = await this.repo.create("address", {
              addressLine1: addr.addressLine1,
              addressLine2: addr.addressLine2 ?? null,
              landmark: addr.landmark ?? null,
              gPincodeId: addr.gPincodeId,
              gCityId: addr.gCityId,
              addressTypeId: addr.addressType?.id ?? null,
              latitude: addr.latitude ? parseFloat(addr.latitude) : null,
              longitude: addr.longitude ? parseFloat(addr.longitude) : null,
              createdBy: meta?.createdBy,
            });
          }

          const mappingExists = await this.repo.findFirst<any>(
            "addressMapping",
            {
              addressId: address.id,
              entityId: id,
              entityTypeId,
              isDeleted: false,
            }
          );

          if (!mappingExists) {
            await this.repo.create("addressMapping", {
              addressId: address.id,
              entityId: id,
              entityTypeId,
              createdBy: meta?.createdBy,
            });
          }

          updatedAddresses.push(address);
        }
      }

      const updatedContacts: any[] = [];
      if (dto.contacts?.length) {
        for (const c of dto.contacts) {
          let contact;
          if (c.id) {
            contact = await this.repo.update(
              "contact",
              { id: c.id },
              {
                value: c.value,
                contactType: c.contactType,
                primary: c.primary ?? false,
                isActive: c.isActive ?? true,
                updatedAt: new Date(),
                updatedBy: meta?.createdBy,
              }
            );
          } else {
            contact = await this.repo.create("contact", {
              entityId: id,
              entityTypeId,
              value: c.value,
              contactType: c.contactType,
              primary: c.primary ?? false,
              isActive: c.isActive ?? true,
              createdBy: meta?.createdBy,
            });
          }
          updatedContacts.push(contact);
        }
      }
      await this.auditHelper
        .log({
          entityTypeId: 'lead',
          entityId: id,
          actionDesc: 'UPDATE',
          sourceService: 'insurelogist-svc',
          severity: 'INFO',
          fullAfterData: {
            ...updatedLead,
            addresses: updatedAddresses,
            contacts: updatedContacts,
          },
          fullBeforeData: existingLead,
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );
      return {
        ...updatedLead,
        addresses: updatedAddresses,
        contacts: updatedContacts,
      };
    } catch (error) {
      await this.auditHelper
        .log({
          entityTypeId: 'lead',
          entityId: id,
          actionDesc: 'UPDATE',
          sourceService: 'insurelogist-svc',
          severity: 'ERROR',
          metadata: { error: error.message, stack: error.stack },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        })
        .catch((err) =>
          this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message })
        );
      console.error("Lead update failed:", error);
      throw error;
    }
  }

  async getLead(id: string, meta?: any) {
    try {
      const lead = await this.repo.findActiveById<any>("lead",
        id,
      );

      if (!lead) {
        return ResponseFactory.notFound("Lead not found");
      }

      const posps = lead.pospId
        ? await this.getPospData(lead.pospId, meta?.authorization)
        : null;

      const posp = posps
        ? {
          id: posps.id,
          code: posps.code,
          name: [posps.first_name, posps.last_name].filter(Boolean).join(" "),
          email: posps.email,
          mobile: posps.mobile,
        }
        : null;

      const [sourceType, status, disposition] = await Promise.all([
        lead.sourceTypeId
          ? this.repo.findFirst<any>("keyValueStore", {
            id: lead.sourceTypeId,
            isDeleted: false,
          })
          : null,
        lead.statusId
          ? this.repo.findFirst<any>("keyValueStore", {
            id: lead.statusId,
            isDeleted: false,
          })
          : null,
        lead.dispositionId
          ? this.repo.findFirst<any>("keyValueStore", {
            id: lead.statusId,
            isDeleted: false,
          })
          : null,
      ]);

      // Validate Product & SubProduct
      const [gProduct, gSubProduct] = await Promise.all([
        lead.gProductId
          ? safe(
            this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: lead.gProductId },
              "product",
              { returnData: true }
            )
          )
          : null,
        lead.gSubProductId
          ? safe(
            this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: lead.gSubProductId },
              "product",
              { returnData: true }
            )
          )
          : null,
      ]);

      if (!gProduct || !gSubProduct) {
        return ResponseFactory.notFound("Lead not found");
      }

      const entity = await this.repo.findFirst<any>("entityType", {
        name: "Lead",
      });
      if (!entity) return ResponseFactory.notFound("Lead not found");

      // Fetch and validate addresses
      const addressMappings = await this.repo.findAll<any>("addressMapping", {
        where: { entityId: id, entityTypeId: entity.id, isDeleted: false },
      });

      const addresses: any[] = [];
      for (const mapping of addressMappings) {
        const addr = await this.repo.findFirst<any>("address", {
          id: mapping.addressId,
          isDeleted: false,
        });
        if (!addr) continue;

        const [gCity, gPincode, addressType] = await Promise.all([
          addr.gCityId
            ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralCity",
                { id: addr.gCityId },
                "city",
                { returnData: true }
              )
            )
            : null,
          addr.gPincodeId
            ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralPincode",
                { id: addr.gPincodeId },
                "pincode",
                { returnData: true }
              )
            )
            : null,
          addr.addressTypeId
            ? this.repo.findFirst<KeyValueStore>("keyValueStore", {
              id: addr.addressTypeId,
              isDeleted: false,
            })
            : null,
        ]);

        // If city or pincode invalid → lead is invalid
        if (!gCity || !gPincode) {
          return ResponseFactory.notFound("Lead not found");
        }

        addresses.push({
          id: addr.id,
          addressLine1: addr.addressLine1,
          addressLine2: addr.addressLine2,
          landmark: addr.landmark,
          latitude: addr.latitude,
          longitude: addr.longitude,
          gCity,
          gPincode,
          addressType,
          isActive: addr.isActive,
          posp,
        });
      }

      // Fetch contacts
      const contacts = await this.repo.findAll<any>("contact", {
        where: { entityId: id, entityTypeId: entity.id, isDeleted: false },
      });
      if (meta?.authorization) {
        await this.auditHelper.log({
          entityTypeId: 'lead',
          entityId: id,
          actionDesc: 'VIEW',
          sourceService: 'insurelogist-svc',
          severity: 'INFO',
          deltaData: {
            id: lead.id,
            firstName: lead.firstName,
            lastName: lead.lastName,
            dateOfBirth: lead.dateOfBirth,
            pospId: lead.pospId,
            posp,
            dispositionId: lead.dispositionId,
            disposition,
            sourceTypeId: lead.sourceTypeId,
            statusId: lead.statusId,
            gProductId: lead.gProductId,
            gSubProductId: lead.gSubProductId,
            remarks: lead.remarks,
            isActive: lead.isActive,
            createdAt: lead.createdAt,
            updatedAt: lead.updatedAt,
            sourceType,
            status,
            gProduct,
            gSubProduct,
            addresses,
            contacts,
          },
          requestId: meta?.requestId,
          correlationId: meta?.correlationId,
          ipAddress: meta?.ipAddress,
          userAgent: meta?.userAgent,
          performedByName: meta?.username,
          performedBy: meta?.createdBy,
          eventCategory: 'DOMAIN',
        }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      } return {
        id: lead.id,
        firstName: lead.firstName,
        lastName: lead.lastName,
        dateOfBirth: lead.dateOfBirth,
        pospId: lead.pospId,
        posp,
        dispositionId: lead.dispositionId,
        disposition,
        sourceTypeId: lead.sourceTypeId,
        statusId: lead.statusId,
        gProductId: lead.gProductId,
        gSubProductId: lead.gSubProductId,
        remarks: lead.remarks,
        isActive: lead.isActive,
        createdAt: lead.createdAt,
        updatedAt: lead.updatedAt,
        sourceType,
        status,
        gProduct,
        gSubProduct,
        addresses,
        contacts,
      };
    } catch (error) {
      if (meta?.authorization) {
        await this.auditHelper
          .log({
            entityTypeId: 'lead',
            entityId: id,
            actionDesc: 'VIEW',
            sourceService: 'insurelogist-svc',
            severity: 'ERROR',
            metadata: { error: error.message, stack: error.stack },
            requestId: meta?.requestId,
            correlationId: meta?.correlationId,
            ipAddress: meta?.ipAddress,
            userAgent: meta?.userAgent,
            performedByName: meta?.username,
            performedBy: meta?.createdBy,
            eventCategory: 'DOMAIN',
          })
          .catch((err) =>
            this.logger.error({
              action: 'AUDIT_LOG_FAILED',
              error: err.message,
            })
          );
      }

      console.error("Get lead failed:", error);
      throw error;
    }
  }

  async listLead(query: any, meta?: any) {
    try {
      const { where, orderBy, select } = buildQueryOptions({
        entityName: "lead",
        filters: query.filters,
        searchTerm: query.searchTerm,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
        page: query.page,
        limit: query.limit,
        dropdown: query.dropdown,
        deletedField: "isDeleted",
      });

      const allLeads = await this.repo.findAll<any>("lead", {
        where,
        orderBy,
        select,
      });

      if (!allLeads.length) {
        return {
          items: [],
          total: 0,
          page: query.page || 1,
          limit: query.limit || 0,
        };
      }

      const leadIds = allLeads.map((l) => l.id);

      const entity = await this.repo.findFirst<any>("entityType", {
        name: "Lead",
      });
      const entityTypeId = entity?.id;

      const addressMappings = entityTypeId
        ? await this.repo.findAll<any>("addressMapping", {
          where: { entityId: { in: leadIds }, entityTypeId },
          include: { address: true },
        })
        : [];

      const validItems: any[] = [];

      for (const lead of allLeads) {
        /* =====================================================
         ADDRESS VALIDATION (COMMON FOR DROPDOWN & NORMAL)
      ===================================================== */
        const leadAddresses = addressMappings.filter(
          (m) => m.entityId === lead.id && m.address
        );

        let invalidLead = false;

        for (const mapping of leadAddresses) {
          const addr = mapping.address;

          try {
            if (addr.gCityId) {
              await this.grpcValidator.verify(
                "masters",
                "GetGeneralCity",
                { id: addr.gCityId },
                "city",
                { returnData: false }
              );
            }

            if (addr.gPincodeId) {
              await this.grpcValidator.verify(
                "masters",
                "GetGeneralPincode",
                { id: addr.gPincodeId },
                "pincode",
                { returnData: false }
              );
            }
          } catch {
            invalidLead = true;
            break;
          }
        }

        if (invalidLead) continue;

        /* =====================================================
         PRODUCT & SUB PRODUCT VALIDATION (COMMON)
      ===================================================== */
        try {
          if (lead.gProductId) {
            await this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: lead.gProductId },
              "product",
              { returnData: false }
            );
          }

          if (lead.gSubProductId) {
            await this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: lead.gSubProductId },
              "sub product",
              { returnData: false }
            );
          }
        } catch {
          continue; // ❌ invalid product → skip lead
        }

        /* =====================================================
         DROPDOWN RESPONSE (NO ADDRESS / NO CONCAT / NO PRODUCT DATA)
      ===================================================== */
        if (query.dropdown) {
          validItems.push({
            id: lead.id,
            firstName: lead.firstName,
            lastName: lead.lastName,
          });
          continue;
        }

        /* =====================================================
         NORMAL RESPONSE (FETCH EXTRA DATA)
      ===================================================== */

        const [sourceType, status, disposition] = await Promise.all([
          lead.sourceTypeId
            ? this.repo.findFirst<any>("keyValueStore", {
              id: lead.sourceTypeId,
              isDeleted: false,
            })
            : null,
          lead.statusId
            ? this.repo.findFirst<any>("keyValueStore", {
              id: lead.statusId,
              isDeleted: false,
            })
            : null,
          lead.dispositionId
            ? this.repo.findFirst<any>("keyValueStore", {
              id: lead.dispositionId,
              isDeleted: false,
            })
            : null,
        ]);

        const [gProduct, gSubProduct] = await Promise.all([
          lead.gProductId
            ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: lead.gProductId },
                "product",
                { returnData: true }
              )
            )
            : null,

          lead.gSubProductId
            ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: lead.gSubProductId },
                "sub product",
                { returnData: true }
              )
            )
            : null,
        ]);

        const contacts = entityTypeId
          ? await this.repo.findAll<any>("contact", {
            where: { entityId: lead.id, entityTypeId, isDeleted: false },
          })
          : [];

        const posps = lead.pospId
          ? await this.getPospData(lead.pospId, meta?.authorization)
          : null;

        const validAddresses: any[] = [];

        for (const mapping of leadAddresses) {
          const addr = mapping.address;

          const [gCity, gPincode, addressType] = await Promise.all([
            addr.gCityId
              ? safe(
                this.grpcValidator.verify(
                  "masters",
                  "GetGeneralCity",
                  { id: addr.gCityId },
                  "city",
                  { returnData: true }
                )
              )
              : null,
            addr.gPincodeId
              ? safe(
                this.grpcValidator.verify(
                  "masters",
                  "GetGeneralPincode",
                  { id: addr.gPincodeId },
                  "pincode",
                  { returnData: true }
                )
              )
              : null,
            addr.addressTypeId
              ? this.repo.findFirst<any>("keyValueStore", {
                id: addr.addressTypeId,
                isDeleted: false,
              })
              : null,
          ]);

          if (!gCity || !gPincode) continue;

          validAddresses.push({
            id: addr.id,
            addressLine1: addr.addressLine1,
            addressLine2: addr.addressLine2,
            landmark: addr.landmark,
            latitude: addr.latitude,
            longitude: addr.longitude,
            gCity,
            gPincode,
            addressType,
            isActive: addr.isActive,
          });
        }

        validItems.push({
          ...lead,
          sourceType,
          status,
          disposition,
          gProduct,
          gSubProduct,
          addresses: validAddresses,
          contacts,
          posp: posps
            ? {
              id: posps.id,
              code: posps.code,
              name: [posps.first_name, posps.last_name]
                .filter(Boolean)
                .join(" "),
              email: posps.email,
              mobile: posps.mobile,
            }
            : null,
        });
      }

      const page = query.page || 1;
      const limit = query.limit || validItems.length;
      const paginatedItems = validItems.slice((page - 1) * limit, page * limit);

      return {
        items: paginatedItems,
        total: validItems.length,
        page,
        limit,
      };
    } catch (error) {
      throw ResponseFactory.internalError("Failed to list leads");
    }
  }

  async deleteLead(ids: string[] | string, meta?: any) {
    try {
      const idArray = Array.isArray(ids)
        ? ids.filter(Boolean)
        : typeof ids === "string"
          ? ids
            .split(",")
            .map((id) => id.trim())
            .filter(Boolean)
          : [];

      const existingLeads = await this.repo.findAll<any>("lead", {
        where: { id: { in: idArray }, isDeleted: false },
      });

      if (!existingLeads.length) {
        return ResponseFactory.notFound(
          `Leads with IDs ${idArray.join(", ")} not found or already deleted`
        );
      }

      const foundIds = existingLeads.map((lead) => lead.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Leads with IDs ${notFoundIds.join(", ")} not found or already deleted`
        );
      }

      await this.repo.updateMany(
        "lead",
        { id: { in: foundIds } },
        {
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: meta?.createdBy,
          updatedAt: new Date(),
        }
      );
      await this.auditHelper.log({
        entityTypeId: 'lead',
        entityId: foundIds.join(','),
        actionDesc: 'DELETE',
        sourceService: 'insurelogist-svc',
        severity: 'INFO',
        deltaData: { deletedIds: foundIds },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      return ResponseFactory.success(
        { deletedIds: foundIds },
        "Lead deleted successfully"
      );

    } catch (error) {
      await this.auditHelper.log({
        entityTypeId: 'lead',
        entityId: Array.isArray(ids) ? ids.join(',') : ids,
        actionDesc: 'DELETE',
        sourceService: 'insurelogist-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch(err => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));
      throw error;
    }
  }

}
