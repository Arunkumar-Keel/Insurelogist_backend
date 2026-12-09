import { resolveBySourceType } from "./generation-type.resolver";

describe("ARRAY_FILTER valueMap", () => {
  const H = "8e010003-4000-8000-0000-000000000003";
  const baseCfg = {
    sourceType: "ARRAY_FILTER",
    arrayPath: "addons",
    filters: { id: [H] },
    returnField: "value",
  };
  const masterRepo = { verify: async () => null } as any;
  const validator = { addSimple() {}, add() {} } as any;

  it('a) addons [{id:H,value:"1500"}], valueMap {"1500":"Yes"}, valueMapDefault "No" -> "Yes"', async () => {
    const cfg = { ...baseCfg, valueMap: { "1500": "Yes" }, valueMapDefault: "No" };
    const ctx = { addons: [{ id: H, value: "1500" }] };
    const res = await resolveBySourceType(undefined, cfg, masterRepo, validator, "x", ctx);
    expect(res).toBe("Yes");
  });

  it('b) value "6500", same cfg -> "No"', async () => {
    const cfg = { ...baseCfg, valueMap: { "1500": "Yes" }, valueMapDefault: "No" };
    const ctx = { addons: [{ id: H, value: "6500" }] };
    const res = await resolveBySourceType(undefined, cfg, masterRepo, validator, "x", ctx);
    expect(res).toBe("No");
  });

  it('c) addons [{id:H}] (no value) -> "No"', async () => {
    const cfg = { ...baseCfg, valueMap: { "1500": "Yes" }, valueMapDefault: "No" };
    const ctx = { addons: [{ id: H }] };
    const res = await resolveBySourceType(undefined, cfg, masterRepo, validator, "x", ctx);
    expect(res).toBe("No");
  });

  it('d) addons missing -> "No"', async () => {
    const cfg = { ...baseCfg, valueMap: { "1500": "Yes" }, valueMapDefault: "No" };
    const ctx = {};
    const res = await resolveBySourceType(undefined, cfg, masterRepo, validator, "x", ctx);
    expect(res).toBe("No");
  });

  it('e) no valueMap, value "1500" -> "1500" (old behaviour unchanged)', async () => {
    const ctx = { addons: [{ id: H, value: "1500" }] };
    const res = await resolveBySourceType(undefined, baseCfg, masterRepo, validator, "x", ctx);
    expect(res).toBe("1500");
  });
});
