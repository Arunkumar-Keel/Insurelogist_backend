import { InsurerAddonsService } from "./insurer-addons.service";

describe("InsurerAddonsService - Dynamic Sourcing Rules Overlay", () => {
  let service: InsurerAddonsService;
  let mockRepo: any;
  let mockRedis: any;
  let mockPrisma: any;
  let mockGrpc: any;
  let mockAudit: any;
  let mockLogger: any;

  beforeEach(() => {
    mockRepo = {
      runInTransaction: jest.fn(async (cb) => cb()),
      findAll: jest.fn().mockImplementation((entity) => {
        if (entity === "insurerAddon") {
          return [
            {
              id: "addon-1",
              name: "Nil Depreciation",
              code: "NilDep",
              gAddonId: "g-addon-1",
              gInsurerId: "ins-1",
              isActive: true,
              isDeleted: false,
              createdAt: new Date(),
              updatedAt: new Date(),
            },
            {
              id: "addon-2",
              name: "RoadSide Assistance",
              code: "RSA",
              gAddonId: "g-addon-2",
              gInsurerId: "ins-1",
              isActive: true,
              isDeleted: false,
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          ];
        }
        if (entity === "insurerAddonMap") {
          return [
            {
              iAddonId: "addon-1",
              gProductId: "prod-1",
              gSubProductId: "subprod-gold",
              gPolicyTypeId: "pol-1",
              isActive: true,
            },
            {
              iAddonId: "addon-2",
              gProductId: "prod-1",
              gSubProductId: "subprod-gold",
              gPolicyTypeId: "pol-1",
              isActive: true,
            },
          ];
        }
        return [];
      }),
      count: jest.fn().mockResolvedValue(2),
    };

    mockRedis = {
      get: jest.fn(),
      set: jest.fn(),
      del: jest.fn(),
    };

    mockPrisma = {};
    mockGrpc = {
      verify: jest.fn().mockImplementation(async (service, method, payload) => {
        if (method === "GetInsurer") return { id: payload.id, companyName: "SBI General" };
        if (method === "GetGeneralAddons") return { addon: { id: payload.id, name: "Master Addon" } };
        if (method === "GetProduct") return { id: payload.id, keyName: "Motor Insurance" };
        if (method.toLowerCase() === "getgeneralkeyvaluestore") return { id: payload.id, keyName: "Comprehensive" };
        return null;
      }),
    };
    mockAudit = { publish: jest.fn() };
    mockLogger = { warn: jest.fn(), error: jest.fn(), info: jest.fn() };

    service = new InsurerAddonsService(
      mockPrisma,
      mockRepo,
      mockGrpc,
      mockAudit,
      mockRedis,
      mockLogger,
    );
  });

  it("TEST 1: Baseline call without workflowInstanceId should return default values", async () => {
    const result = await service.listInsurerAddons({
      filters: {
        gSubProductId: "subprod-gold",
      },
    });

    expect(mockRedis.get).not.toHaveBeenCalled();
    const nilDep = result.items.find((item: any) => item.code === "NilDep");
    expect(nilDep).toBeDefined();
    expect(nilDep.mandatory).toBe(false);
    expect(nilDep.selectionType).toBe("OPTIONAL");
    expect(nilDep.premium).toBeNull();
  });

  it("TEST 2: Dynamic overlay with workflowInstanceId should override mandatory, selectionType & premium from Redis", async () => {
    const cachedDynamicRules = {
      "subprod-gold": {
        NilDep: {
          mandatory: true,
          selectionType: "MANDATORY",
          premium: 1850,
          isAutoApplied: true,
        },
        RSA: {
          mandatory: false,
          selectionType: "OPTIONAL",
          premium: 250,
          isAutoApplied: false,
        },
      },
    };

    mockRedis.get.mockResolvedValue(JSON.stringify(cachedDynamicRules));

    const result = await service.listInsurerAddons({
      filters: {
        gSubProductId: "subprod-gold",
        workflowInstanceId: "wf-12345",
      },
    });

    expect(mockRedis.get).toHaveBeenCalledWith("quote:wf-12345:subproducts");

    const nilDep = result.items.find((item: any) => item.code === "NilDep");
    expect(nilDep).toBeDefined();
    expect(nilDep.mandatory).toBe(true);
    expect(nilDep.selectionType).toBe("MANDATORY");
    expect(nilDep.premium).toBe(1850);
    expect(nilDep.isAutoApplied).toBe(true);

    const rsa = result.items.find((item: any) => item.code === "RSA");
    expect(rsa).toBeDefined();
    expect(rsa.mandatory).toBe(false);
    expect(rsa.selectionType).toBe("OPTIONAL");
    expect(rsa.premium).toBe(250);
    expect(rsa.isAutoApplied).toBe(false);
  });
});
