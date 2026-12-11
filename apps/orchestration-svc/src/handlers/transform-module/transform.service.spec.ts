import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';
import { TransformService } from './transform.service';

describe('TransformService Galaxy Proposal effectiveContext preservation', () => {
  const csvPath = path.resolve(
    process.cwd(),
    'seeders/api-engine/fieldMapping_HS.csv',
  );
  const rows = parse(fs.readFileSync(csvPath, 'utf8'), {
    columns: true,
    skip_empty_lines: true,
    relax_column_count: true,
  });

  const galaxyProposalMappings = rows
    .filter(
      (r: any) =>
        r.iRegistryId === 'b6e2d4f9-1a7c-4f8e-92d5-6c3a0b7e5f21' &&
        r.apiCategoryId === '9ba281ae-45e5-48b4-b93f-dd981461cf7d' &&
        r.dataDirectionId === '17af23e2-7c41-4cec-8457-5a4c3b991dbb' &&
        String(r.isActive).toUpperCase() === 'TRUE' &&
        String(r.isDeleted).toUpperCase() !== 'TRUE',
    )
    .map((r: any) => ({
      ...r,
      arrayDepth: Number(r.arrayDepth || 0),
      isArrayMapping: String(r.isArrayMapping).toUpperCase() === 'TRUE',
      isActive: true,
      isDeleted: false,
      isExternalOnlyField:
        String(r.isExternalOnlyField).toUpperCase() === 'TRUE',
    }));

  const kvsMap: Record<string, string> = {
    '1111a1a1-aaaa-4aaa-9aaa-000000000001': 'M',
    '2222b2b2-bbbb-4bbb-8bbb-000000000002': 'F',
    '8888b8b8-bbbb-4bbb-9bbb-000000000008': '1045',
    '1a7c9e42-5d63-4b8f-a2c1-6e3d7f9b1001': '1',
    '2b8d1f53-6e74-4c9a-b3d2-7f4e8a1c2002': '13',
    '76a7b8c9-a3b4-46c6-a7b8-c9d0e1f20037': '1000000',
    'a1b2fr4566r-e5f6-4a71-b8c9-0t5e2f3a4006': 'M',
    'c1f2a3b4-d5e6-4a71-b8c9-0d1e2f3a1063': 'Y',
    '2b4c6d8e-9f10-4b21-c3d4-e5f6a7b80012': '2A',
    'dd44ee55-4444-4444-d444-dddddddd0004': 'FLOATER',
    'cc22dd33-2001-4000-8000-000000000001': '1Y',
    'aa11bb22-0001-4000-8000-000000000001': 'B',
  };

  function createService(customMappings?: any[]) {
    const grpc = {
      verify: jest.fn(async (service: string, method: string, params: any) => {
        if (service === 'api_engine') {
          if (method === 'GetInsurerRegistry') {
            return {
              insurerRegistry: {
                gInsurerId: 'eba73a84-bfb1-4fee-9c00-8e67d14b35dc',
              },
            };
          }
          if (method === 'getFieldMap') {
            return { items: customMappings ?? galaxyProposalMappings };
          }
          if (method === 'getFieldDictionary') {
            return null;
          }
          if (method === 'getApiSchema') {
            return {
              requestSchemaId: 'schema-req-id',
            };
          }
          if (method === 'GetSchemaOverlayTransform') {
            return null;
          }
          if (method === 'GetSchema') {
            return { id: 'schema-req-id', jsonSchema: {} };
          }
        }
        if (service === 'motor_insurer') {
          if (method === 'GetInsurerKeyValueByPolicy') {
            const code = kvsMap[params.baseKvsId];
            return code ? { code, keyName: code } : null;
          }
          if (method === 'GetInsurerAddons') {
            if (params.gAddonId === 'fa2138e6-1234-4bc7-9abc-df76a1bc0001') {
              return { code: 'PPN', name: 'Preferred Partner Network' };
            }
            return null;
          }
          if (method === 'GetInsurerAddonMappingById') {
            return null;
          }
        }
        return null;
      }),
    };

    const dataTransformer = {
      transform: jest.fn((val: any, code: string) => {
        if (code === 'date_format') return val ?? null;
        if (code === 'age') return val ? '25' : '';
        if (code === 'boolean_to_string') {
          if (val === true || val === 'Y') return 'Y';
          if (val === false || val === 'N') return 'N';
          return val;
        }
        return val;
      }),
    };

    const repo = {
      findActiveById: jest.fn(async () => ({ contextData: {} })),
      update: jest.fn(async () => null),
    };

    const dataDirectionService = {
      resolveDataDirectionItem: jest.fn(async () => ({
        id: '17af23e2-7c41-4cec-8457-5a4c3b991dbb',
      })),
    };

    const fileUploadService = { buildFileUrl: () => null };

    return new TransformService(
      grpc as any,
      dataTransformer as any,
      {} as any,
      repo as any,
      dataDirectionService as any,
      fileUploadService as any,
    );
  }

  it('preserves multi-member array and populates party.sex, party.occupation, memberDetails, nominee, and benefits for GHI_MARVEL_PROPOSAL', async () => {
    const svc = createService();

    const internalData = {
      insurerId: 'eba73a84-bfb1-4fee-9c00-8e67d14b35dc',
      confirmedQuoteId: '17969016016800969',
      confirmedPolicyStartDate: '2026-12-11',
      confirmedPolicyExpiryDate: '2027-12-10',
      numberOfMembers: '2',
      familySize: '2b4c6d8e-9f10-4b21-c3d4-e5f6a7b80012',
      planType: 'dd44ee55-4444-4444-d444-dddddddd0004',
      basicDetails: {
        policyTenure: 'cc22dd33-2001-4000-8000-000000000001',
        premiumFrequency: 'aa11bb22-0001-4000-8000-000000000001',
      },
      proposer: {
        firstName: 'Siva',
        lastName: 'S',
        dateOfBirth: '2001-12-10',
        gender: '1111a1a1-aaaa-4aaa-9aaa-000000000001',
        mobileNumber: '9962774613',
        email: 'siva.s@keelis.com',
        proposerPan: 'OSNDS4534D',
        occupation1: '8888b8b8-bbbb-4bbb-9bbb-000000000008',
        annualGrossIncome: '',
        nationality: 'Indian',
        isProposerAlsoAmember: 'c1f2a3b4-d5e6-4a71-b8c9-0d1e2f3a1063',
      },
      address: {
        isPermanentAddressSameAsCommunication: true,
        addressLine1: '32',
        addressLine2: 'Abc',
        pincode: '600070',
        city: 'Chennai',
        state: 'Tamil Nadu',
        district: 'Kanchipuram',
        country: 'India',
        permanentAddressLine1: '32',
        permanentAddressLine2: 'Abc',
        permanentPincode: '600070',
        permanentCity: 'Chennai',
        permanentState: 'Tamil Nadu',
        permanentDistrict: 'Kanchipuram',
      },
      members: [
        {
          firstName: 'Siva',
          lastName: 'S',
          dateOfBirth: '2001-12-10',
          gender: '1111a1a1-aaaa-4aaa-9aaa-000000000001',
          relationship: '1a7c9e42-5d63-4b8f-a2c1-6e3d7f9b1001',
          occupation: '8888b8b8-bbbb-4bbb-9bbb-000000000008',
          occupation1: '8888b8b8-bbbb-4bbb-9bbb-000000000008',
          sumInsured: '76a7b8c9-a3b4-46c6-a7b8-c9d0e1f20037',
          maritalStatus: 'a1b2fr4566r-e5f6-4a71-b8c9-0t5e2f3a4006',
          heightFeet: '6',
          heightInch: '0',
          heightCm: 183,
          weightKg: 84,
          isPregnant: 'N',
          memberHistoryOfCholesterol: 'N',
          diabetes: 'N',
          hba1c: '',
          otherDisease: '',
          existingIllness: 'N',
          covers: [
            {
              name: 'Preferred Partner Network',
              addonId: 'fa2138e6-1234-4bc7-9abc-df76a1bc0001',
            },
          ],
        },
        {
          firstName: 'Deepa',
          lastName: 'S',
          dateOfBirth: '2002-12-10',
          gender: '2222b2b2-bbbb-4bbb-8bbb-000000000002',
          relationship: '2b8d1f53-6e74-4c9a-b3d2-7f4e8a1c2002',
          occupation: '8888b8b8-bbbb-4bbb-9bbb-000000000008',
          occupation1: '8888b8b8-bbbb-4bbb-9bbb-000000000008',
          sumInsured: '76a7b8c9-a3b4-46c6-a7b8-c9d0e1f20037',
          maritalStatus: 'a1b2fr4566r-e5f6-4a71-b8c9-0t5e2f3a4006',
          heightFeet: '5',
          heightInch: '0',
          heightCm: 152,
          weightKg: 50,
          isPregnant: 'N',
          memberHistoryOfCholesterol: 'N',
          diabetes: 'N',
          hba1c: '',
          otherDisease: '',
          existingIllness: 'N',
          covers: [
            {
              name: 'Preferred Partner Network',
              addonId: 'fa2138e6-1234-4bc7-9abc-df76a1bc0001',
            },
          ],
        },
      ],
      nominee: {
        nomineeName: 'Deepa S',
        relationship: '2b8d1f53-6e74-4c9a-b3d2-7f4e8a1c2002',
        dateOfBirth: '2002-12-10',
        gender: '2222b2b2-bbbb-4bbb-8bbb-000000000002',
      },
      bank: {
        proposerBankAccountNumber: '5353535353533',
        confirmAccountNumber: '5353535353533',
        proposerBankIFSC: 'SBIN0001234',
        proposerBankName: 'SBI',
        accountType: 'SAVINGS',
      },
      payment: {
        collectionAmount: '5300100',
        collectionRefNo: '2517261210169247VZ2E7',
      },
    };

    const out = await svc.transformData(internalData, {
      iRegistryId: 'b6e2d4f9-1a7c-4f8e-92d5-6c3a0b7e5f21',
      apiCategoryId: '9ba281ae-45e5-48b4-b93f-dd981461cf7d',
      requestSchemaId: 'schema-req-id',
      dataDirection: 'request',
      gSubProductId: '6d2f9c4e-1b7a-4c90-8e53-2f6a1d9b7b99',
      variantId: '37f382d3-616c-4e37-a050-693fdc49508f',
      productCategory: 'health',
    });

    expect(out.members).toHaveLength(2);

    expect(out.members[0].party.firstName).toBe('Siva');
    expect(out.members[0].party.sex).toBe('M');
    expect(out.members[0].party.occupation).toBe('1045');
    expect(out.members[0].party.dateOfBirth).toBe('2001-12-10');
    expect(out.members[0].memberDetails[0].title).toBe('Mr.');
    expect(out.members[0].memberDetails[0].gender).toBe('M');
    expect(out.members[0].memberDetails[0].occupation1).toBe('1045');
    expect(out.members[0].memberDetails[0].relationship).toBe('1');
    expect(out.members[0].memberDetails[0].applicableSumInsured).toBe('1000000');
    expect(out.members[0].memberDetails[0].heightOfTheInsuredInCms).toBe(183);
    expect(out.members[0].memberDetails[0].weightInKgs).toBe(84);
    expect(out.members[0].memberDetails[0].nominee[0].nomineeName).toBe('Deepa S');
    expect(out.members[0].benefits).toHaveLength(1);
    expect(out.members[0].benefits[0].benefitCode).toBe('PPN');

    expect(out.members[1].party.firstName).toBe('Deepa');
    expect(out.members[1].party.sex).toBe('F');
    expect(out.members[1].party.occupation).toBe('1045');
    expect(out.members[1].party.dateOfBirth).toBe('2002-12-10');
    expect(out.members[1].memberDetails[0].gender).toBe('F');
    expect(out.members[1].memberDetails[0].relationship).toBe('13');
    expect(out.members[1].memberDetails[0].heightOfTheInsuredInCms).toBe(152);
    expect(out.members[1].memberDetails[0].weightInKgs).toBe(50);
    expect(out.members[1].benefits).toHaveLength(1);
    expect(out.members[1].benefits[0].benefitCode).toBe('PPN');
  });

  it('still exposes scalar mappedOutput fields for declarative fallbackWhenField in arrayMetadata', async () => {
    const scalarFlagMappings = [
      {
        id: 'm1',
        externalFieldPath: 'ElectricalAccessories',
        arrayDepth: 0,
        isArrayMapping: false,
        isActive: true,
        isDeleted: false,
        mappingConfig: JSON.stringify({
          sourceType: 'STATIC_VALUE',
          value: 'Yes',
        }),
      },
      {
        id: 'm2',
        externalFieldPath: 'lstAccessories[*].Description',
        arrayDepth: 1,
        isArrayMapping: true,
        isActive: true,
        isDeleted: false,
        arrayMetadata: JSON.stringify({
          iterationType: 'FLAT',
          genericArrayPath: 'lstAccessories',
          externalArrayPath: 'lstAccessories',
          genericItemPath: 'Description',
          externalItemPath: 'Description',
          fallbackWhenField: 'ElectricalAccessories',
          fallbackWhenValue: 'Yes',
        }),
        mappingConfig: JSON.stringify({
          sourceType: 'STATIC_VALUE',
          value: 'Multimedia speakers',
        }),
      },
      {
        id: 'm3',
        externalFieldPath: 'status',
        arrayDepth: 0,
        isArrayMapping: false,
        isActive: true,
        isDeleted: false,
        mappingConfig: JSON.stringify({
          sourceType: 'STATIC_VALUE',
          value: 'MAPPED_STATUS',
        }),
      },
      {
        id: 'm4',
        externalFieldPath: 'lstAccessories[*].ContextStatus',
        arrayDepth: 1,
        isArrayMapping: true,
        isActive: true,
        isDeleted: false,
        arrayMetadata: JSON.stringify({
          iterationType: 'FLAT',
          genericArrayPath: 'lstAccessories',
          externalArrayPath: 'lstAccessories',
          genericItemPath: 'status',
          externalItemPath: 'ContextStatus',
          fallbackWhenField: 'ElectricalAccessories',
          fallbackWhenValue: 'Yes',
        }),
        mappingConfig: JSON.stringify({
          sourceType: 'USER_INPUT',
          sourcePath: 'status',
        }),
      },
    ];

    const svc = createService(scalarFlagMappings);
    const out = await svc.transformData(
      { productCategory: 'motor', status: 'INPUT_STATUS' },
      {
        iRegistryId: 'r1',
        apiCategoryId: 'c1',
        requestSchemaId: 's1',
        dataDirection: 'request',
        productCategory: 'motor',
      },
    );

    expect(out.ElectricalAccessories).toBe('Yes');
    expect(out.status).toBe('MAPPED_STATUS');
    expect(out.lstAccessories).toEqual([
      { Description: 'Multimedia speakers', ContextStatus: 'INPUT_STATUS' },
    ]);
  });

  it('resolves SBI Alpha Select variant addons (Room Rent, Maternity, Air Ambulance) when variantID is passed', async () => {
    const sbiCsvPath = path.resolve(
      process.cwd(),
      'seeders/api-engine/fieldMapping_SBI_AS.csv',
    );
    const sbiRows = parse(fs.readFileSync(sbiCsvPath, 'utf8'), {
      columns: true,
      skip_empty_lines: true,
      relax_column_count: true,
    });
    const sbiQuoteMappings = sbiRows
      .filter(
        (r: any) =>
          r.iRegistryId === '1740e027-1566-4f57-b3d3-051f0c2ae79a' &&
          r.apiCategoryId === 'd283fa5d-2809-498a-8f13-d92085ff8288' &&
          r.dataDirectionId === '17af23e2-7c41-4cec-8457-5a4c3b991dbb' &&
          String(r.isActive).toUpperCase() === 'TRUE' &&
          String(r.isDeleted).toUpperCase() !== 'TRUE',
      )
      .map((r: any) => ({
        ...r,
        arrayDepth: Number(r.arrayDepth || 0),
        isArrayMapping: String(r.isArrayMapping).toUpperCase() === 'TRUE',
        isActive: true,
        isDeleted: false,
        isExternalOnlyField:
          String(r.isExternalOnlyField).toUpperCase() === 'TRUE',
      }));

    const selectVariantId = '8b43aba6-8961-4058-a323-b07f65287c6f';
    const selectAddonsByGAddonId: Record<string, any> = {
      'ac4a97ca-1a98-4d8c-bd54-b0d3f2f000fd': {
        id: 'sbiadd-0000-4000-8000-000000000002',
        gAddonId: 'ac4a97ca-1a98-4d8c-bd54-b0d3f2f000fd',
        code: 'NHV_PRHO',
        gSubProductId: 'sbi00001-0000-4000-8000-000000000001',
        iPlanVariantId: selectVariantId,
        config: JSON.stringify({
          benefitCode: 'NHV_PRHO',
          coverageGroup: 'HOSPIZ',
          attributeName: 'RoomRentCoverage',
          isMandatory: true,
          defaultValue: 'AN',
          valueMapping: {
            'hlthroom-0000-4000-8000-000000000001': 'AN',
            'hlthroom-0000-4000-8000-000000000002': 'EFQ',
            'hlthroom-0000-4000-8000-000000000003': 'TS',
          },
        }),
      },
      '5c1b9a2d-1111-4000-8000-000000000014': {
        id: 'sbiadd-0000-4000-8000-000000000019',
        gAddonId: '5c1b9a2d-1111-4000-8000-000000000014',
        code: 'NHV_MA',
        gSubProductId: 'sbi00001-0000-4000-8000-000000000001',
        iPlanVariantId: selectVariantId,
        config: JSON.stringify({
          benefitCode: 'NHV_MA',
          coverageGroup: 'MATERNITY',
          attributeName: 'MaternityExpensesSI',
          valueMapping: {
            'val-75000-4000-8000-00000000001': '75000',
          },
        }),
      },
      '5babf3a3-f7af-4439-aabf-585679ee44e6': {
        id: 'sbiadd-0000-4000-8000-000000000003',
        gAddonId: '5babf3a3-f7af-4439-aabf-585679ee44e6',
        code: 'AIR001',
        gSubProductId: 'sbi00001-0000-4000-8000-000000000001',
        iPlanVariantId: selectVariantId,
        config: JSON.stringify({
          benefitCode: 'AIR001',
          coverageGroup: 'ESSENTIAL',
          attributeName: 'AirAmbulanceSI',
          valueMapping: {
            '6f3b5d8e-9c2a-4e47-b1d6-4b5a7c2e4f96': '200000',
          },
        }),
      },
    };

    const getAddonCalls: any[] = [];
    const grpc = {
      verify: jest.fn(async (service: string, method: string, params: any) => {
        if (service === 'api_engine') {
          if (method === 'GetInsurerRegistry') {
            return {
              insurerRegistry: {
                gInsurerId: '7e670f8b-bae3-4c17-8e37-b8ec535dad78',
              },
            };
          }
          if (method === 'getFieldMap') return { items: sbiQuoteMappings };
          if (method === 'getFieldDictionary') return null;
          if (method === 'getApiSchema') return { requestSchemaId: 'schema-req-id' };
          if (method === 'GetSchemaOverlayTransform') return null;
          if (method === 'GetSchema') return { id: 'schema-req-id', jsonSchema: {} };
        }
        if (service === 'motor_insurer') {
          if (method === 'GetInsurerKeyValueByPolicy') {
            const extraKvs: Record<string, string> = {
              ...kvsMap,
              '76a7b8c9-a3b4-46c6-a7b8-c9d0e1f20037': '1000000',
            };
            const code = extraKvs[params.baseKvsId];
            return code ? { code, keyName: code } : null;
          }
          if (method === 'GetInsurerAddons') {
            getAddonCalls.push(params);
            // Simulate fallback returning Alpha Ultimate (without the Select option) if iPlanVariantId is omitted
            if (params.iPlanVariantId !== selectVariantId) {
              return {
                id: 'ult-fallback',
                gAddonId: params.gAddonId,
                config: JSON.stringify({ valueMapping: {} }),
              };
            }
            return selectAddonsByGAddonId[params.gAddonId] ?? null;
          }
          if (method === 'ListInsurerAddons') {
            if (params.iPlanVariantId !== selectVariantId) return { items: [] };
            return { items: Object.values(selectAddonsByGAddonId) };
          }
        }
        return null;
      }),
    };

    const svc = new TransformService(
      grpc as any,
      {
        transform: jest.fn((val: any) => val ?? null),
      } as any,
      {} as any,
      {
        findActiveById: jest.fn(async () => ({ contextData: {} })),
        update: jest.fn(async () => null),
      } as any,
      {
        resolveDataDirectionItem: jest.fn(async () => ({
          id: '17af23e2-7c41-4cec-8457-5a4c3b991dbb',
        })),
      } as any,
      { buildFileUrl: jest.fn(() => null) } as any,
    );

    const out = await svc.transformData(
      {
        productCategory: 'health',
        variantID: selectVariantId,
        gInsurerId: '7e670f8b-bae3-4c17-8e37-b8ec535dad78',
        gSubproductID: 'sbi00001-0000-4000-8000-000000000001',
        isInsurerSpecificAddon: true,
        basicDetails: {
          planType: 'dd44ee55-4444-4444-d444-dddddddd0004',
          familySize: '2b4c6d8e-9f10-4b21-c3d4-e5f6a7b80012',
          policyTenure: 'cc22dd33-2001-4000-8000-000000000001',
          policyStartDate: '2026-12-12',
          applicableSumInsured: '76a7b8c9-a3b4-46c6-a7b8-c9d0e1f20037',
          dateOfBirth: '2000-12-11',
          gender: '1111a1a1-aaaa-4aaa-9aaa-000000000001',
          mobileNo: '8458393274',
          proposerPinCode: '600070',
        },
        members: [
          {
            covers: [
              {
                name: 'Room Rent Type',
                addonId: 'ac4a97ca-1a98-4d8c-bd54-b0d3f2f000fd',
                selectedValue: 'hlthroom-0000-4000-8000-000000000002',
              },
              {
                name: 'Maternity Cover',
                addonId: '5c1b9a2d-1111-4000-8000-000000000014',
                selectedValue: 'val-75000-4000-8000-00000000001',
              },
              {
                name: 'Air Ambulance',
                addonId: '5babf3a3-f7af-4439-aabf-585679ee44e6',
                selectedValue: '6f3b5d8e-9c2a-4e47-b1d6-4b5a7c2e4f96',
              },
            ],
            memberDetails: {
              age: '26',
              gender: '1111a1a1-aaaa-4aaa-9aaa-000000000001',
              dateOfBirth: '2000-12-11',
              relationship: '1a7c9e42-5d63-4b8f-a2c1-6e3d7f9b1001',
              applicableSumInsured: '76a7b8c9-a3b4-46c6-a7b8-c9d0e1f20037',
            },
          },
        ],
      },
      {
        iRegistryId: '1740e027-1566-4f57-b3d3-051f0c2ae79a',
        apiCategoryId: 'd283fa5d-2809-498a-8f13-d92085ff8288',
        requestSchemaId: 'schema-req-id',
        dataDirection: 'request',
        productCategory: 'health',
        gSubProductId: 'sbi00001-0000-4000-8000-000000000001',
        variantId: selectVariantId,
      },
    );

    expect(
      getAddonCalls.every((c) => c.iPlanVariantId === selectVariantId),
    ).toBe(true);
    expect(out.RequestBody.RoomRentCoverage).toBe('EFQ');
    expect(out.RequestBody.MaternityExpensesSI).toBe('75000');
    expect(out.RequestBody.AirAmbulanceSI).toBe('200000');

    const covList = out.RequestBody.PolicyLobList[0].PolicyRiskList[0].PolicyCoverageList;
    const essentialCodes = covList
      .find((c: any) => c.ProductElementCode === 'ESSENTIAL')
      ?.PolicyBenefitList.map((b: any) => b.ProductElementCode);
    const maternityCodes = covList
      .find((c: any) => c.ProductElementCode === 'MATERNITY')
      ?.PolicyBenefitList.map((b: any) => b.ProductElementCode);

    expect(essentialCodes).toContain('AIR001');
    expect(maternityCodes).toContain('NHV_MA');
  });
});
