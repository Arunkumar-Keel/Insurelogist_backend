import { RepositoryService } from "@app/shared/repositories/prisma.respository";
import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma-service/prisma.service";
import { ResponseFactory } from "@app/shared";
import { KeyValueStore } from "../key-value-store/interface/key-value-store.interface";
import { DynamicGrpcValidationService } from "@app/shared/grpc/validation/dynamic-grpc-validation.service";
import { buildQueryOptions } from "@app/shared/utils/query-utils";
import { HttpService } from "@nestjs/axios";
import { lastValueFrom } from "rxjs";
import { safe } from "@app/shared/utils/safe-execute";

import { NotificationService } from "../../notification/notification.service";
import { KeyValueCode } from "@app/shared";
import { RedisService } from "@app/shared/redis/redis.service";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class LeadService {
  private readonly repo: RepositoryService;
  private readonly logger = new Logger(LeadService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly httpService: HttpService,
    private readonly notificationService: NotificationService,
    private readonly redisService: RedisService,
    private readonly configService: ConfigService,
  ) {
    this.repo = new RepositoryService(prisma);
  }

  public async getHrmsUserDetail(employeeId: string) {
    if (!employeeId) return null;
    try {
      const cacheKey = `hrms_user:${employeeId}`;
      let cached: string | null = null;
      try {
        cached = await this.redisService.get(cacheKey);
      } catch (redisError) {
        this.logger.warn(`Redis get failed for ${cacheKey}, proceeding without cache. Error: ${redisError?.message}`);
      }

      if (cached) {
        return JSON.parse(cached);
      }

      const hrmsUrl = this.configService.get("HRMS_API_URL") || ""
      const query = `
        query getUserDetail($id: String!) {
          userDetail(Id: $id) {
            id
            firstName
            lastName
            isActive
            email    
            contactNumber
            emergencyContact    
            empid
            role {
              id
              description
              role
            }
            officialMail
          }
        }
      `;

      const response = await lastValueFrom(
        this.httpService.post(hrmsUrl, {
          query,
          variables: { id: String(employeeId) }
        })
      );



      const userDetail = response?.data?.data?.userDetail;
      if (userDetail) {
        const result = {
          id: userDetail.id,
          name: `${userDetail.firstName || ""} ${userDetail.lastName || ""}`.trim(),
          email: userDetail.email,
          mobile: userDetail.contactNumber,
        };
        try {
          await this.redisService.set(cacheKey, JSON.stringify(result), 3600); // cache for 1 hour
        } catch (redisError) {
          this.logger.warn(`Redis set failed for ${cacheKey}. Error: ${redisError?.message}`);
        }
        return result;
      }
      return null;
    } catch (error) {
      this.logger.error(`Error fetching HRMS user detail for ${employeeId}:`, error);
      return null;
    }
  }

  private async getClusterManager(pospCode: string, token?: string) {
    const baseUrl = process.env.POSP_API_URL;
    // User requested to use person-hierarchy-cluster/?code=
    const url = `${baseUrl}/person-hierarchy-cluster/?code=${pospCode}`;
    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token ? { Authorization: token } : undefined,
        }),
      );

      const hierarchy = response?.data?.data?.hierarchy || [];
      const clusterManager = hierarchy.find((h: any) => h.role === 'Cluster Manager');

      if (clusterManager) {
        const hrmsDetail = await this.getHrmsUserDetail(String(clusterManager.employee_id));
        return {
          id: String(clusterManager.employee_id),
          name: clusterManager.employee_name,
          email: hrmsDetail?.email || '',
          mobile: hrmsDetail?.mobile || ''
        };
      }
      return null;
    } catch (error) {
      this.logger.error(`Error fetching cluster manager for ${pospCode}:`, error?.message);
      return null;
    }
  }

  private async getTelecallers(clusterLeadId: string, token?: string) {
    const baseUrl = process.env.POSP_API_URL;
    const url = `${baseUrl}/target-management/telecaller-details-cluster/${clusterLeadId}/`;
    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token ? { Authorization: token } : undefined,
        }),
      );
      // The API returns an object in data, and the array is inside the "telecallers" property
      const telecallers = response?.data?.data?.telecallers ?? [];

      if (Array.isArray(telecallers)) {
        await Promise.all(telecallers.map(async (tc: any) => {
          const hrmsId = tc.id || tc.employee_id;

          // Set the "id" property explicitly because autoAssignLead relies on it 
          // (your JSON only has "employee_id")
          if (hrmsId) {
            tc.id = String(hrmsId);
            tc.name = tc.name || tc.employee_name || 'Telecaller';

            const hrmsDetail = await this.getHrmsUserDetail(String(hrmsId));
            if (hrmsDetail) {
              tc.email = hrmsDetail.email || tc.email;
              tc.mobile = hrmsDetail.mobile || tc.mobile;
            }
          }
        }));
      }

      return telecallers;
    } catch (error) {
      return [];
    }
  }

  private async getPospHierarchy(pospCode: string, token?: string) {
    const baseUrl = process.env.POSP_API_URL;
    const url = `${baseUrl}/person-hierarchy-cluster/?code=${pospCode}`;
    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token ? { Authorization: token } : undefined,
        }),
      );
      const data = response?.data?.data;
      if (!data) return null;

      const path = data.hierarchy_path || [];
      const hierarchy: any = {};

      for (const item of path) {
        const hrmsId = item.employee_id;
        const member: any = {
          id: String(hrmsId),
          name: item.employee_name,
          employee_id: hrmsId,
          role: item.role,
          email: '',
          mobile: '',
        };

        const hrmsDetail = await this.getHrmsUserDetail(String(hrmsId));
        if (hrmsDetail) {
          member.email = hrmsDetail.email || '';
          member.mobile = hrmsDetail.contactNumber || '';
        }

        // Use the role name directly as the key (e.g., "Reporting Manager")
        hierarchy[item.role] = member;
      }

      return hierarchy;
    } catch (error) {
      this.logger.error(`Error fetching POSP hierarchy for ${pospCode}:`, error.message);
      return null;
    }
  }

  private async getTelecallerHierarchy(telecallerId: string, token?: string) {
    if (!telecallerId) return null;
    const baseUrl = this.configService.get("POSP_API_URL");
    const url = `${baseUrl}/target-management/cluster-details-telecaller/${telecallerId}/`;
    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token ? { Authorization: token } : undefined,
        }),
      );
      const data = response?.data?.data;
      if (!data || !data.hierarchy_path) return null;

      const hierarchy: any = {};
      for (const item of data.hierarchy_path) {
        const hrmsDetail = await this.getHrmsUserDetail(String(item.employee_id));
        const member: any = {
          id: String(item.employee_id),
          name: item.employee_name,
          email: hrmsDetail?.email || '',
          mobile: hrmsDetail?.mobile || '',
        };
        hierarchy[item.role] = member;
      }
      return hierarchy;
    } catch (error) {
      this.logger.error(`Error fetching telecaller hierarchy for ${telecallerId}:`, error.message);
      return null;
    }
  }

  private getPospUrl(pospType: string, pospId: string): string {
    const baseUrl = process.env.POSP_API_URL;

    switch (pospType) {
      case "posp":
        return `${baseUrl}/posp/${pospId}/`;

      case "insposp":
        return `${baseUrl}/parent/${pospId}/`;

      case "inschildposp":
        return `${baseUrl}/child/${pospId}/`;

      default:
        throw ResponseFactory.badRequest(`Invalid pospType: ${pospType}`);
    }
  }

  async getPospData(pospId?: string, pospType?: string, token?: string) {
    if (!pospId || !pospType) return null;

    const url = this.getPospUrl(pospType, pospId);

    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token ? { Authorization: token } : undefined,
        }),
      );

      return response?.data?.data ?? null;
    } catch (error) {
      return null;
    }
  }

  async validatePospId(pospId?: string, pospType?: string, token?: string) {
    if (!pospId || !pospType) return;

    const url = this.getPospUrl(pospType, pospId);

    try {
      const response = await lastValueFrom(
        this.httpService.get(url, {
          headers: token ? { Authorization: token } : undefined,
        }),
      );

      const posp = response?.data?.data;
      if (!posp?.id) {
        return ResponseFactory.notFound(
          `${pospType.toUpperCase()} ID ${pospId} not found`,
        );
      }

      return response.data;
    } catch (error) {
      throw ResponseFactory.badRequest(
        `Failed to validate ${pospType.toUpperCase()} ID ${pospId}`,
      );
    }
  }

  // private mapPosp(posps: any, pospType: string) {
  //   if (!posps) return null;

  //   return {
  //     id: posps.id,
  //     code: posps.code || posps.parent_id || posps.child_id,
  //     name:
  //       [posps.first_name, posps.last_name].filter(Boolean).join(" ") ||
  //       posps.branch_name ||
  //       posps.institution_name,
  //     email:
  //       posps.email || posps.reporting_to_details?.email || posps.email_address,
  //     mobile:
  //       posps.mobile ||
  //       posps.reporting_to_details?.contact_number ||
  //       posps.contact_number,
  //   };
  // }



  async autoAssignLead(leadId: string, token?: string) {
    try {
      const lead = await this.prisma.lead.findUnique({
        where: { id: leadId },
      });
      if (!lead || (!lead.pospId && !lead.pospCode)) return;

      const pospIdentifier = lead.pospCode || lead.pospId;
      if (!pospIdentifier) return;

      const clusterLead = await this.getClusterManager(pospIdentifier, token);
      if (!clusterLead) {
        this.logger.warn(`AutoAssign: No cluster manager found for POSP ${pospIdentifier}`);
        return;
      }


      // 2. Get Telecallers (MOCKED FOR TESTING)
      // const telecallers = [
      //   { id: 'TC_001', name: 'Telecaller Alpha', email: 'alpha@example.com' },
      //   { id: 'TC_002', name: 'Telecaller Beta', email: 'beta@example.com' },
      //   { id: 'TC_003', name: 'Telecaller Gamma', email: 'gamma@example.com' },
      //   { id: 'TC_004', name: 'Telecaller Delta', email: 'delta@example.com' },
      //   { id: 'TC_005', name: 'Telecaller Epsilon', email: 'epsilon@example.com' },
      // ];      
      const telecallers = await this.getTelecallers(clusterLead.id, token);
      if (!telecallers || telecallers.length === 0) {
        this.logger.warn(`AutoAssign: No telecallers found for Cluster ${clusterLead.id}`);
        return;
      }

      // Sort telecallers by ID to ensure a consistent sequence for round-robin
      telecallers.sort((a, b) => String(a.id).localeCompare(String(b.id)));

      // 3. Round-robin logic: Find the last assigned lead in this cluster
      const lastAssignedLead = await this.prisma.lead.findFirst({
        where: {
          clusterLeadId: clusterLead.id,
          assignedToOpsId: { not: null },
        },
        orderBy: { assignedAt: "desc" },
      });

      let nextAssigneeIndex = 0;
      if (lastAssignedLead) {
        const lastIndex = telecallers.findIndex(
          (t) => String(t.id) === lastAssignedLead.assignedToOpsId,
        );
        // If last assignee is found, move to next (modulo length). If not found, start from 0.
        nextAssigneeIndex = lastIndex !== -1 ? (lastIndex + 1) % telecallers.length : 0;
      }

      const assignee = telecallers[nextAssigneeIndex];

      // 4. Update lead with assignment details
      await this.prisma.lead.update({
        where: { id: leadId },
        data: {
          clusterLeadId: clusterLead.id,
          assignedToOpsId: String(assignee.id),
          assignedAt: new Date(),
          lastActionedAt: new Date(),
        },
      });

      this.logger.log(
        `AutoAssign: Lead ${leadId} assigned to Telecaller ${assignee.id} (Index ${nextAssigneeIndex}/${telecallers.length}) in Cluster ${clusterLead.id}`,
      );

      // 5. Send notification
      await this.notificationService.sendLeadAssignmentNotification(
        lead,
        assignee,
        clusterLead,
      );
    } catch (error) {
      this.logger.error(`AutoAssign failed for lead ${leadId}: ${error.message}`);
    }
  }

  private async logLeadHistory(
    leadId: string,
    oldStatusId: string | null,
    newStatusId: string,
    updatedBy: string | null,
    remarks?: string,
  ) {
    await this.prisma.leadHistory.create({
      data: {
        leadId,
        previousStatusId: oldStatusId,
        newStatusId,
        updatedBy,
        remarks,
      },
    });
  }

  private mapPosp(posps: any, pospType: string) {
    if (!posps) return null;


    switch (pospType) {
      case "posp":
        return {
          id: String(posps.id),
          code: posps.code,
          name: [posps.first_name, posps.last_name].filter(Boolean).join(" "),
          email: posps.email ?? "",
          mobile: posps.mobile ?? "",
        };

      case "insposp":
        return {
          id: String(posps.id),
          code: posps.parent_id,
          name: posps.institution_name,
          email: posps.email_address,
          mobile: posps.contact_number,
        };

      case "inschildposp":
        return {
          id: String(posps.id),
          code: posps.child_id,
          name: posps.branch_name,
          email: "",
          mobile: "",
        };

      default:
        return {
          id: String(posps.id),
          code: posps.code ?? "",
          name: "",
          email: "",
          mobile: "",
        };
    }
  }

  async createLead(dto: any, meta?: any) {
    try {
      // if (dto.pospId) {
      //   await this.validatePospId(dto.pospId, dto.authToken);
      // }
      if (dto.pospId && dto.pospType) {
        await this.validatePospId(dto.pospId, dto.pospType, dto.authToken);
      }
      let statusId = dto.statusId;
      let sourceTypeId = dto.sourceTypeId;

      if (!sourceTypeId) {
        const qrKv = await this.repo.findFirst<KeyValueStore>("keyValueStore", {
          code: KeyValueCode.QR,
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
          { code: KeyValueCode.FRESH, isDeleted: false },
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
          { returnData: false },
        );
      }

      if (dto.gSubProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general Key Value Store",
          { returnData: false },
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
                { returnData: false },
              ),
            );
          }

          if (addr.gPincodeId) {
            checks.push(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralPincode",
                { id: addr.gPincodeId },
                "general pincode",
                { returnData: false },
              ),
            );
          }
          let addressType: any = null;
          if (addr.addressTypeId) {
            addressType = await this.repo.findFirst<KeyValueStore>(
              "keyValueStore",
              {
                id: addr.addressTypeId,
                isDeleted: false,
              },
            );
            if (!addressType) {
              return ResponseFactory.notFound(
                `Address Type with id ${addr.addressTypeId} not found`,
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
        pospCode: dto.pospCode || dto.pospId,
        pospType: dto.pospType,
        statusId,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        dispositionId: dto.dispositionId ?? null,
        remarks: dto.remarks ?? null,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });

      // Auto-assignment
      await this.autoAssignLead(lead.id, dto.authToken);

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
            },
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

  async createLeadNew(dto: any, meta?: any) {
    try {
      let statusId = dto.statusId;
      let sourceTypeId = dto.sourceTypeId;

      if (!sourceTypeId) {
        const qrKv = await this.repo.findFirst<KeyValueStore>("keyValueStore", {
          code: KeyValueCode.QR,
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
          { code: KeyValueCode.FRESH, isDeleted: false },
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
          { returnData: false },
        );
      }

      if (dto.gSubProductId) {
        await this.grpcValidator.verify(
          "masters",
          "GetGeneralKeyValueStore",
          { id: dto.gSubProductId },
          "general Key Value Store",
          { returnData: false },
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
                { returnData: false },
              ),
            );
          }

          if (addr.gPincodeId) {
            checks.push(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralPincode",
                { id: addr.gPincodeId },
                "general pincode",
                { returnData: false },
              ),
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
        pospCode: dto.pospCode,
        pospType: dto.pospType,
        statusId,
        gProductId: dto.gProductId,
        gSubProductId: dto.gSubProductId,
        dispositionId: dto.dispositionId ?? null,
        remarks: dto.remarks ?? null,
        isActive: dto.isActive ?? true,
        createdBy: meta?.createdBy,
      });

      // Auto-assignment
      await this.autoAssignLead(lead.id, dto.authToken);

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
            },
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

      // 1. Status specific validations
      if (dto.statusId && dto.statusId !== existingLead.statusId) {
        if (existingLead.isConverted) {
          throw ResponseFactory.badRequest(
            "Status cannot be changed once lead is Converted",
          );
        }

        const newStatus = await this.repo.findFirst<any>("keyValueStore", {
          id: dto.statusId,
        });
        const statusCode = newStatus?.code;

        if (statusCode === "CONVERTED") {
          if (!dto.policyNumber) {
            throw ResponseFactory.badRequest("Policy Number is required for Converted status");
          }
          // Check for duplicate policy number
          const duplicatePolicy = await this.prisma.lead.findFirst({
            where: { policyNumber: dto.policyNumber, id: { not: id } },
          });
          if (duplicatePolicy) {
            throw ResponseFactory.badRequest("Policy Number already exists in the system");
          }
          dto.isConverted = true;
        }

        if (statusCode === "CALL_BACK") {
          if (!dto.nextFollowUp || !dto.callbackReasonId) {
            throw ResponseFactory.badRequest("Follow-up date-time and reason are required for Call Back status");
          }
        }

        if (statusCode === "NOT_INTERESTED") {
          if (!dto.notInterestedReasonId) {
            throw ResponseFactory.badRequest("Reason is required for Not Interested status");
          }
        }

        if (statusCode === "MEET_IN_PERSON") {
          // Auto assign based on telecaller's hierarchy: Reporting Manager -> Area Manager -> Cluster Manager
          const telecallerId = existingLead.assignedToOpsId;
          if (!telecallerId) {
            throw ResponseFactory.badRequest("Lead must be assigned to a telecaller");
          }

          const hierarchy = await this.getTelecallerHierarchy(telecallerId, dto.authToken);

          let assigneeId = null;

          if (hierarchy?.['Reporting Manager']?.id) assigneeId = hierarchy['Reporting Manager'].id;
          else if (hierarchy?.['Area Manager']?.id) assigneeId = hierarchy['Area Manager'].id;
          else if (hierarchy?.['Cluster Manager']?.id) assigneeId = hierarchy['Cluster Manager'].id;

          if (assigneeId) {
            dto.assignedToOpsId = String(assigneeId);
            dto.assignedAt = new Date();
            // Notification
            const manager = hierarchy?.['Reporting Manager'] || hierarchy?.['Area Manager'] || hierarchy?.['Cluster Manager'];
            await this.notificationService.sendMeetingNotification(existingLead, manager);
          }
        }

        if (statusCode === "QUOTE_SHARED") {
          if (!dto.quoteDocumentUrl) {
            throw ResponseFactory.badRequest("Quote Document is required for Quote Shared status");
          }
        }

        if (statusCode === "PAYMENT_RECEIVED") {
          if (!dto.paymentMode || !dto.transactionRefNo || !dto.paymentDateTime || !dto.premiumAmount || !dto.insuranceCompany) {
            throw ResponseFactory.badRequest("Payment details (mode, ref, date, amount, company) are required for Payment Received status");
          }
        }

        // Log history
        await this.logLeadHistory(
          id,
          existingLead.statusId,
          dto.statusId,
          meta?.createdBy,
          dto.remarks,
        );
      }

      // if (dto.pospId) await this.validatePospId(dto.pospId, dto.authToken);
      const finalPospId = dto.pospId ?? existingLead.pospId;
      const finalPospType = dto.pospType ?? existingLead.pospType;

      if (finalPospId && finalPospType) {
        await this.validatePospId(finalPospId, finalPospType, dto.authToken);
      }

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
              { returnData: false },
            );
          }
          if (addr.gPincodeId) {
            await this.grpcValidator.verify(
              "masters",
              "GetGeneralPincode",
              { id: addr.gPincodeId },
              "general pincode",
              { returnData: false },
            );
          }
          if (addr.addressTypeId) {
            const addressType = await this.repo.findFirst("keyValueStore", {
              id: addr.addressTypeId,
              isDeleted: false,
            });
            if (!addressType) {
              return ResponseFactory.notFound(
                `Address Type ${addr.addressTypeId} not found`,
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
          pospCode: dto.pospCode ?? existingLead.pospCode,
          pospType: dto.pospType ?? existingLead.pospType,
          statusId: dto.statusId ?? existingLead.statusId,
          gProductId: dto.gProductId ?? existingLead.gProductId,
          gSubProductId: dto.gSubProductId ?? existingLead.gSubProductId,
          dispositionId: dto.dispositionId ?? existingLead.dispositionId,
          remarks: dto.remarks ?? existingLead.remarks,
          isActive: dto.isActive ?? existingLead.isActive,

          // New fields
          assignedToOpsId: dto.assignedToOpsId ?? existingLead.assignedToOpsId,
          assignedAt: dto.assignedAt ?? existingLead.assignedAt,
          clusterLeadId: dto.clusterLeadId ?? existingLead.clusterLeadId,
          lastActionedAt: new Date(),

          nextFollowUp: dto.nextFollowUp ? new Date(dto.nextFollowUp) : existingLead.nextFollowUp,
          callbackReasonId: dto.callbackReasonId ?? existingLead.callbackReasonId,
          callbackReasonText: dto.callbackReasonText ?? existingLead.callbackReasonText,
          notInterestedReasonId: dto.notInterestedReasonId ?? existingLead.notInterestedReasonId,
          notInterestedText: dto.notInterestedText ?? existingLead.notInterestedText,

          policyNumber: dto.policyNumber ?? existingLead.policyNumber,
          policyDocumentUrl: dto.policyDocumentUrl ?? existingLead.policyDocumentUrl,
          isConverted: dto.isConverted ?? existingLead.isConverted,
          quoteDocumentUrl: dto.quoteDocumentUrl ?? existingLead.quoteDocumentUrl,

          paymentMode: dto.paymentMode ?? existingLead.paymentMode,
          transactionRefNo: dto.transactionRefNo ?? existingLead.transactionRefNo,
          paymentDateTime: dto.paymentDateTime ? new Date(dto.paymentDateTime) : existingLead.paymentDateTime,
          premiumAmount: dto.premiumAmount ?? existingLead.premiumAmount,
          insuranceCompany: dto.insuranceCompany ?? existingLead.insuranceCompany,
          paymentProofUrl: dto.paymentProofUrl ?? existingLead.paymentProofUrl,

          updatedAt: new Date(),
          updatedBy: meta?.createdBy,
        },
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
              updateData,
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
            },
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
              },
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

      return await this.getLead(id, meta);
    } catch (error) {
      console.error("Lead update failed:", error);
      throw error;
    }
  }

  async getLead(id: string, meta?: any) {
    try {
      const lead = await this.repo.findActiveById<any>("lead", id);

      if (!lead) {
        return ResponseFactory.notFound("Lead not found");
      }
      const posps = lead.pospId
        ? await this.getPospData(
          lead.pospId,
          lead.pospType,
          meta?.authorization,
        )
        : null;
      const posp = this.mapPosp(posps, lead.pospType);

      const [sourceType, status, disposition, callbackReason, notInterestedReason] = await Promise.all([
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
        lead.callbackReasonId
          ? this.repo.findFirst<any>("keyValueStore", {
            id: lead.callbackReasonId,
            isDeleted: false,
          })
          : null,
        lead.notInterestedReasonId
          ? this.repo.findFirst<any>("keyValueStore", {
            id: lead.notInterestedReasonId,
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
              { returnData: true },
            ),
          )
          : null,
        lead.gSubProductId
          ? safe(
            this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: lead.gSubProductId },
              "product",
              { returnData: true },
            ),
          )
          : null,
      ]);

      // Fetch Assignee and Cluster Lead details from HRMS
      const [assignedToOps, clusterLead] = await Promise.all([
        lead.assignedToOpsId ? this.getHrmsUserDetail(lead.assignedToOpsId) : null,
        lead.clusterLeadId ? this.getHrmsUserDetail(lead.clusterLeadId) : null,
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
                { returnData: true },
              ),
            )
            : null,
          addr.gPincodeId
            ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralPincode",
                { id: addr.gPincodeId },
                "pincode",
                { returnData: true },
              ),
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

      return {
        ...lead,
        posp,
        sourceType,
        status,
        disposition,
        callbackReason,
        notInterestedReason,
        gProduct,
        gSubProduct,
        addresses,
        contacts,
        assignedToOps,
        clusterLead,
        premiumAmount: lead.premiumAmount ? Number(lead.premiumAmount) : null,
        nextFollowUpDate: lead.nextFollowUp ? lead.nextFollowUp.toISOString().split("T")[0] : null,
        nextFollowUpTime: lead.nextFollowUp ? lead.nextFollowUp.toISOString().split("T")[1].substring(0, 5) : null,
        dateOfBirth: lead.dateOfBirth ? lead.dateOfBirth.toISOString() : null,
        statusUpdatedAt: lead.statusUpdatedAt ? lead.statusUpdatedAt.toISOString() : null,
        assignedAt: lead.assignedAt ? lead.assignedAt.toISOString() : null,
        lastActionedAt: lead.lastActionedAt ? lead.lastActionedAt.toISOString() : null,
        paymentDateTime: lead.paymentDateTime ? lead.paymentDateTime.toISOString() : null,
        createdAt: lead.createdAt ? lead.createdAt.toISOString() : null,
        updatedAt: lead.updatedAt ? lead.updatedAt.toISOString() : null,
      };
    } catch (error) {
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

      // ── Role-based visibility filtering ──────────────────────────────────
      // Role names come from the external auth service (e.g. role_name field):
      //  Telecaller       → sees only leads assigned to themselves
      //  Cluster Manager  → sees leads for their cluster
      //  Area Manager / Regional Manager / Reporting Manager / CEO → see all
      const roleName: string = meta?.user?.role ?? meta?.user?.roleName ?? '';



      if (roleName === 'Telecaller') {
        // Telecaller can only see leads assigned to them
        where.assignedToOpsId = meta.user.id;
      } else if (roleName === 'Cluster Manager') {
        // Cluster Manager sees all leads in their cluster
        // Their own ID acts as the clusterLeadId on leads they manage
        const clusterInfo = await this.getClusterManager(
          meta.user.id,
          meta.authorization,
        );
        if (clusterInfo?.id) {
          where.clusterLeadId = clusterInfo.id;
        } else {
          // Fallback: show only directly assigned leads
          where.assignedToOpsId = meta.user.id;
        }
      }
      // Area Manager, Regional Manager, Reporting Manager, CEO → no filter
      // (they see the full unfiltered list)

      const allLeads = await this.repo.findAll<any>("lead", {
        where,
        orderBy,
        select: select ? { ...select, assignedToOpsId: true, clusterLeadId: true } : undefined,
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
          (m) => m.entityId === lead.id && m.address,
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
                { returnData: false },
              );
            }

            if (addr.gPincodeId) {
              await this.grpcValidator.verify(
                "masters",
                "GetGeneralPincode",
                { id: addr.gPincodeId },
                "pincode",
                { returnData: false },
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
              { returnData: false },
            );
          }

          if (lead.gSubProductId) {
            await this.grpcValidator.verify(
              "masters",
              "GetGeneralKeyValueStore",
              { id: lead.gSubProductId },
              "sub product",
              { returnData: false },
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

        const [sourceType, status, disposition, callbackReason, notInterestedReason] = await Promise.all([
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
          lead.callbackReasonId
            ? this.repo.findFirst<any>("keyValueStore", {
              id: lead.callbackReasonId,
              isDeleted: false,
            })
            : null,
          lead.notInterestedReasonId
            ? this.repo.findFirst<any>("keyValueStore", {
              id: lead.notInterestedReasonId,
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
                { returnData: true },
              ),
            )
            : null,

          lead.gSubProductId
            ? safe(
              this.grpcValidator.verify(
                "masters",
                "GetGeneralKeyValueStore",
                { id: lead.gSubProductId },
                "sub product",
                { returnData: true },
              ),
            )
            : null,
        ]);

        // Fetch Assignee and Cluster Lead details from HRMS
        const [assignedToOps, clusterLead] = await Promise.all([
          lead.assignedToOpsId ? this.getHrmsUserDetail(lead.assignedToOpsId) : null,
          lead.clusterLeadId ? this.getHrmsUserDetail(lead.clusterLeadId) : null,
        ]);



        const contacts = entityTypeId
          ? await this.repo.findAll<any>("contact", {
            where: { entityId: lead.id, entityTypeId, isDeleted: false },
          })
          : [];

        const posps =
          lead.pospId && lead.pospType
            ? await this.getPospData(
              lead.pospId,
              lead.pospType,
              meta?.authorization,
            )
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
                  { returnData: true },
                ),
              )
              : null,
            addr.gPincodeId
              ? safe(
                this.grpcValidator.verify(
                  "masters",
                  "GetGeneralPincode",
                  { id: addr.gPincodeId },
                  "pincode",
                  { returnData: true },
                ),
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

        const posp =
          posps && lead.pospType ? this.mapPosp(posps, lead.pospType) : null;


        validItems.push({
          ...lead,
          sourceType,
          status,
          disposition,
          callbackReason,
          notInterestedReason,
          gProduct,
          gSubProduct,
          addresses: validAddresses,
          contacts,
          posp: posp,
          assignedToOps,
          clusterLead,
          premiumAmount: lead.premiumAmount ? Number(lead.premiumAmount) : null,
          nextFollowUpDate: lead.nextFollowUp ? lead.nextFollowUp.toISOString().split("T")[0] : null,
          nextFollowUpTime: lead.nextFollowUp ? lead.nextFollowUp.toISOString().split("T")[1].substring(0, 5) : null,
          dateOfBirth: lead.dateOfBirth ? lead.dateOfBirth.toISOString() : null,
          statusUpdatedAt: lead.statusUpdatedAt ? lead.statusUpdatedAt.toISOString() : null,
          assignedAt: lead.assignedAt ? lead.assignedAt.toISOString() : null,
          lastActionedAt: lead.lastActionedAt ? lead.lastActionedAt.toISOString() : null,
          paymentDateTime: lead.paymentDateTime ? lead.paymentDateTime.toISOString() : null,
          createdAt: lead.createdAt ? lead.createdAt.toISOString() : null,
          updatedAt: lead.updatedAt ? lead.updatedAt.toISOString() : null,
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
          `Leads with IDs ${idArray.join(", ")} not found or already deleted`,
        );
      }

      const foundIds = existingLeads.map((lead) => lead.id);
      const notFoundIds = idArray.filter((id) => !foundIds.includes(id));

      if (notFoundIds.length > 0) {
        return ResponseFactory.notFound(
          `Leads with IDs ${notFoundIds.join(", ")} not found or already deleted`,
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
        },
      );

      return ResponseFactory.success(
        { deletedIds: foundIds },
        "Lead deleted successfully",
      );
    } catch (error) {
      throw error;
    }
  }

  async reassignLead(leadId: string, newAssigneeId: string, meta?: any) {
    const lead = await this.prisma.lead.findUnique({ where: { id: leadId } });
    if (!lead) throw ResponseFactory.notFound("Lead not found");

    const updatedLead = await this.prisma.lead.update({
      where: { id: leadId },
      data: {
        assignedToOpsId: newAssigneeId,
        assignedAt: new Date(),
        lastActionedAt: new Date(),
        updatedBy: meta?.createdBy,
      },
    });

    // TODO: Fetch new assignee details from Soucient
    const newAssignee = {
      name: "New Ops Member",
      email: "new_ops@example.com",
    };
    await this.notificationService.sendReassignmentNotification(
      updatedLead,
      newAssignee,
    );

    return updatedLead;
  }

  async getLeadHistory(leadId: string, meta?: any) {
    const lead = await this.getLead(leadId, meta);
    if (!lead) throw ResponseFactory.notFound("Lead not found");

    const historyRecords = await this.prisma.leadHistory.findMany({
      where: { leadId },
      orderBy: { createdAt: "desc" },
    });

    // Resolve status names manually
    const statusIds = new Set<string>();
    historyRecords.forEach((h) => {
      if (h.previousStatusId) statusIds.add(h.previousStatusId);
      statusIds.add(h.newStatusId);
    });

    const statuses = await this.prisma.keyValueStore.findMany({
      where: { id: { in: Array.from(statusIds) } },
      select: { id: true, keyName: true, code: true },
    });

    const statusMap = new Map(statuses.map((s) => [s.id, s]));

    const history = historyRecords.map((h) => ({
      ...h,
      previousStatus: h.previousStatusId ? statusMap.get(h.previousStatusId) : null,
      newStatus: statusMap.get(h.newStatusId),
    }));

    return {
      lead,
      history,
    };
  }

  async listLeadHistory(query: any, meta?: any) {
    const {
      page = 1,
      limit = 10,
      leadId,
      statusId,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};
    if (leadId) where.leadId = leadId;
    if (statusId) where.newStatusId = statusId;

    const [items, total] = await Promise.all([
      this.prisma.leadHistory.findMany({
        where,
        include: {
          lead: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: Number(limit),
      }),
      this.prisma.leadHistory.count({ where }),
    ]);

    // Resolve status names manually
    const statusIds = new Set<string>();
    items.forEach((h) => {
      if (h.previousStatusId) statusIds.add(h.previousStatusId);
      statusIds.add(h.newStatusId);
    });

    const statuses = await this.prisma.keyValueStore.findMany({
      where: { id: { in: Array.from(statusIds) } },
      select: { id: true, keyName: true, code: true },
    });

    const statusMap = new Map(statuses.map((s) => [s.id, s]));

    const enrichedItems = items.map((h) => ({
      ...h,
      previousStatus: h.previousStatusId ? statusMap.get(h.previousStatusId) : null,
      newStatus: statusMap.get(h.newStatusId),
    }));

    return {
      items: enrichedItems,
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)),
    };
  }
}
