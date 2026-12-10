import * as fs from 'fs';
import * as path from 'path';
import { parse } from 'csv-parse/sync';
import { resolveMedicalQuestionnaireTree } from './medical-questionnaire-tree.resolver';

describe('resolveMedicalQuestionnaireTree', () => {
  const sampleQuestions = [
    {
      id: 'q-ped-root',
      insurerQuestionCode: 'pedYesNo',
      insurerQuestionText: 'Any existing disease?',
      isRepeatable: false,
      config: { questionSetCd: 'PED', questionCd: 'pedYesNo' },
      mappings: [{ scopeKey: 'PROPOSAL', sortOrder: 1 }],
      generalMaps: [{ gQuestionId: 'g-ped-root', isPrimary: true }],
      optionMaps: [
        { id: 'opt-ped-yes', gOptionId: 'g-opt-yes', insurerOptionCode: 'YES', insurerOptionLabel: 'Yes' },
        { id: 'opt-ped-no', gOptionId: 'g-opt-no', insurerOptionCode: 'NO', insurerOptionLabel: 'No', isDefault: true },
      ],
      parentLinks: [],
      childLinks: [
        {
          id: 'lnk-1',
          parentId: 'q-ped-root',
          childId: 'q-ped-cancer',
          sortOrder: 1,
          condition: { eq: 'YES' },
          scopeOverride: 'INSURED',
          repeatMode: 'PER_MEMBER',
          config: { questionSetCd: 'PED1' },
        },
      ],
    },
    {
      id: 'q-ped-cancer',
      insurerQuestionCode: 'PED1',
      insurerQuestionText: 'Cancer/Tumor/Cyst/Polyp',
      isRepeatable: false,
      config: { questionSetCd: 'PED1', questionCd: 'PED1' },
      mappings: [{ scopeKey: 'INSURED', sortOrder: 2 }],
      generalMaps: [{ gQuestionId: 'g-ped-cancer', isPrimary: true }],
      optionMaps: [
        { id: 'opt-c-yes', gOptionId: 'g-opt-yes', insurerOptionCode: 'YES', insurerOptionLabel: 'Yes' },
        { id: 'opt-c-no', gOptionId: 'g-opt-no', insurerOptionCode: 'NO', insurerOptionLabel: 'No', isDefault: true },
      ],
      parentLinks: [{ id: 'lnk-1', parentId: 'q-ped-root', childId: 'q-ped-cancer', condition: { eq: 'YES' } }],
      childLinks: [
        {
          id: 'lnk-2',
          parentId: 'q-ped-cancer',
          childId: 'q-existing-since',
          sortOrder: 1,
          condition: { eq: 'YES' },
          config: { subQuestionCode: 'PED1_SINCE', subQuestionCd: '101' },
        },
      ],
    },
    {
      id: 'q-existing-since',
      insurerQuestionCode: 'EXISTING_SINCE',
      insurerQuestionText: 'Existing since',
      isRepeatable: false,
      config: { questionSetCd: 'COMMON', questionCd: 'EXISTING_SINCE' },
      mappings: [{ scopeKey: 'INSURED', sortOrder: 3 }],
      generalMaps: [{ gQuestionId: 'g-existing-since', isPrimary: true }],
      optionMaps: [],
      parentLinks: [{ id: 'lnk-2', parentId: 'q-ped-cancer', childId: 'q-existing-since', condition: { eq: 'YES' } }],
      childLinks: [
        {
          id: 'lnk-3',
          parentId: 'q-existing-since',
          childId: 'q-treatment-status',
          sortOrder: 1,
          condition: { exists: true },
          config: { subQuestionCd: '102' },
        },
      ],
    },
    {
      id: 'q-treatment-status',
      insurerQuestionCode: 'TREATMENT_STATUS',
      insurerQuestionText: 'Currently on treatment?',
      isRepeatable: false,
      config: { questionSetCd: 'COMMON', questionCd: 'TREATMENT_STATUS' },
      mappings: [{ scopeKey: 'INSURED', sortOrder: 4 }],
      generalMaps: [{ gQuestionId: 'g-treatment-status', isPrimary: true }],
      optionMaps: [
        { id: 'opt-t-yes', gOptionId: 'g-opt-yes', insurerOptionCode: 'YES' },
        { id: 'opt-t-no', gOptionId: 'g-opt-no', insurerOptionCode: 'NO' },
      ],
      parentLinks: [{ id: 'lnk-3', parentId: 'q-existing-since', childId: 'q-treatment-status' }],
      childLinks: [],
    },
  ];

  it('builds a 4-level linked flat node tree with per-member fan-out and link config overrides', async () => {
    const contextData = {
      pedYesNo: 'g-opt-yes',
      members: [
        {
          guid: 'member1',
          PED1: 'g-opt-yes',
          EXISTING_SINCE: '01/2020',
          TREATMENT_STATUS: 'g-opt-no',
        },
        {
          guid: 'member2',
          PED1: 'g-opt-no',
        },
      ],
    };

    const result = await resolveMedicalQuestionnaireTree({
      config: {
        outputMode: 'LINKED_FLAT_LIST',
        fieldMappings: {
          guid: 'guid',
          parentGuid: 'parentGuid',
          refGuid: 'refGuid',
          questionSetCd: 'config.questionSetCd',
          questionCd: 'config.questionCd',
          subQuestionCd: 'config.subQuestionCd',
          subQuestionCode: 'config.subQuestionCode',
          response: 'answer',
        },
      },
      contextData,
      inputValue: null,
      preloadedQuestions: sampleQuestions,
    });

    expect(result).toHaveLength(5);
    expect(result[0]).toMatchObject({
      guid: 'qnode-1',
      questionSetCd: 'PED',
      questionCd: 'pedYesNo',
      response: 'YES',
    });
    expect(result[0].parentGuid).toBeUndefined();
    expect(result[0].refGuid).toBeUndefined();

    expect(result[1]).toMatchObject({
      guid: 'qnode-2',
      parentGuid: 'qnode-1',
      refGuid: 'member1',
      questionSetCd: 'PED1',
      questionCd: 'PED1',
      response: 'YES',
    });

    // Level 3 child inherits parentGuid=qnode-2, refGuid=member1, and uses link-level subQuestionCd override
    expect(result[2]).toMatchObject({
      guid: 'qnode-3',
      parentGuid: 'qnode-2',
      refGuid: 'member1',
      questionCd: 'EXISTING_SINCE',
      subQuestionCode: 'PED1_SINCE',
      subQuestionCd: '101',
      response: '01/2020',
    });

    // Level 4 grandchild preserves chain
    expect(result[3]).toMatchObject({
      guid: 'qnode-4',
      parentGuid: 'qnode-3',
      refGuid: 'member1',
      questionCd: 'TREATMENT_STATUS',
      subQuestionCd: '102',
      response: 'NO',
    });

    // member2 answered NO at PED1, so no level 3/4 follow-ups emitted for member2
    expect(result[4]).toMatchObject({
      guid: 'qnode-5',
      parentGuid: 'qnode-1',
      refGuid: 'member2',
      questionCd: 'PED1',
      response: 'NO',
    });
  });

  it('supports nested object tree output for insurers expecting nested children', async () => {
    const contextData = {
      pedYesNo: 'YES',
      members: [
        {
          guid: 'member1',
          PED1: 'YES',
          EXISTING_SINCE: '05/2021',
        },
      ],
    };

    const result = await resolveMedicalQuestionnaireTree({
      config: {
        outputMode: 'NESTED_TREE',
        childrenKey: 'subQuestions',
        fieldMappings: {
          questionCd: 'config.questionCd',
          subQuestionCd: 'config.subQuestionCd',
          refGuid: 'refGuid',
          response: 'answer',
        },
      },
      contextData,
      inputValue: null,
      preloadedQuestions: sampleQuestions,
    });

    expect(result).toHaveLength(1);
    expect(result[0].questionCd).toBe('pedYesNo');
    expect(result[0].subQuestions).toHaveLength(1);
    expect(result[0].subQuestions[0].refGuid).toBe('member1');
    expect(result[0].subQuestions[0].subQuestions[0].subQuestionCd).toBe('101');
  });

  it('builds Care Health policyQuestionarieDOList directly from Care seeder CSVs (PED, Habits H068, HED8)', async () => {
    const seederDir = path.resolve(process.cwd(), 'seeders', 'motor-insurance');
    const readCsv = (name: string) =>
      parse(fs.readFileSync(path.join(seederDir, name), 'utf-8'), {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

    const careInsurerId = '82faad16-a2b0-44db-8838-78d388b5a6a5';
    const imqRows : any[]= readCsv('insurerMedicalQuestion.csv').filter((r: any) => r.gInsurerId === careInsurerId);
    const iqgmRows = readCsv('insurerQuestionGeneralMap.csv');
    const imqlRows = readCsv('insurerMedicalQuestionLink.csv').filter(
      (r: any) => r.isActive === 'TRUE' && r.isDeleted === 'FALSE',
    );
    const iomRows = readCsv('insurerOptionMap.csv').filter(
      (r: any) => r.isActive === 'TRUE' && r.isDeleted === 'FALSE',
    );
    const imqmRows = readCsv('insurerMedicalQuestionMap.csv');

    const byId = new Map<string, any>();
    for (const r of imqRows) {
      byId.set(r.id, {
        id: r.id,
        insurerQuestionCode: r.insurerQuestionCode,
        insurerQuestionText: r.insurerQuestionText,
        isMandatory: r.isMandatory === 'TRUE',
        isRepeatable: r.isRepeatable === 'TRUE',
        config: r.config ? JSON.parse(r.config) : {},
        mappings: imqmRows
          .filter((m: any) => m.iQuestionId === r.id)
          .map((m: any) => ({ ...m, sortOrder: Number(m.sortOrder), isDeleted: false })),
        generalMaps: iqgmRows
          .filter((g: any) => g.iQuestionId === r.id)
          .map((g: any) => ({ ...g, isPrimary: g.isPrimary === 'TRUE', isDeleted: false })),
        optionMaps: iomRows
          .filter((o: any) => o.iQuestionId === r.id)
          .map((o: any) => ({ ...o, isDefault: o.isDefault === 'TRUE', isActive: true, isDeleted: false })),
        childLinks: imqlRows
          .filter((l: any) => l.parentId === r.id)
          .map((l: any) => ({
            ...l,
            sortOrder: Number(l.sortOrder),
            condition: l.condition ? JSON.parse(l.condition) : null,
            config: l.config ? JSON.parse(l.config) : {},
            scopeOverride: l.scopeOverride || undefined,
            repeatMode: l.repeatMode || undefined,
            isActive: true,
            isDeleted: false,
          })),
        parentLinks: imqlRows
          .filter((l: any) => l.childId === r.id)
          .map((l: any) => ({
            ...l,
            condition: l.condition ? JSON.parse(l.condition) : null,
            config: l.config ? JSON.parse(l.config) : {},
            isActive: true,
            isDeleted: false,
          })),
      });
    }

    const contextData = {
      gInsurerId: careInsurerId,
      gProductId: '286e0c4f-47b5-41e6-a841-d780cf7c1edd',
      gSubProductId: '54bce3b9-21dd-4753-99b6-0c7e260963e0',
      members: [
        { guid: 'member1' },
        { guid: 'member2' },
      ],
      proposalMedicalAnswers: [
        { insurerQuestionCode: 'pedYesNo', memberKey: 'PROPOSAL', selectedOptionCodes: ['YES'] },
        { insurerQuestionCode: '114', memberKey: 'member1', selectedOptionCodes: ['YES'] },
        { insurerQuestionCode: 'cancerExistingSince', memberKey: 'member1', valueText: '01/2020' },
        { insurerQuestionCode: 'PED1A', memberKey: 'member1', selectedOptionCodes: ['NO'] },
        { insurerQuestionCode: 'H068', memberKey: 'PROPOSAL', selectedOptionCodes: ['YES'] },
        { insurerQuestionCode: 'H068beer', memberKey: 'member1', selectedOptionCodes: ['YES'] },
        { insurerQuestionCode: 'H068beerfrequency', memberKey: 'member1', selectedOptionCodes: ['Daily'] },
        { insurerQuestionCode: 'H068beerunitofmeasure', memberKey: 'member1', selectedOptionCodes: ['PINT'] },
        { insurerQuestionCode: 'H068beervolume', memberKey: 'member1', valueNumber: 2 },
        { insurerQuestionCode: 'H066', memberKey: 'member2', selectedOptionCodes: ['YES'] },
        { insurerQuestionCode: 'H066impairement', memberKey: 'member2', valueText: 'Low Vision' },
        { insurerQuestionCode: 'H066percentageimpairement', memberKey: 'member2', valueNumber: 40 },
        { insurerQuestionCode: 'H066udid', memberKey: 'member2', valueText: 'UDID12345' },
      ],
    };

    const result = await resolveMedicalQuestionnaireTree({
      config: {
        outputMode: 'NESTED_TREE',
        childrenKey: 'children',
        memberRefKey: 'refGuid',
        memberGroupMode: 'WRAP_BY_MEMBER',
        memberGuidPrefix: 'member',
        emitFullTree: true,
        autoComputeGroupResponse: true,
        alwaysIncludeChildrenArray: true,
        allowEmptyValues: true,
        fieldMappings: {
          questionCode: 'questionCode',
          questionSetCd: 'config.questionSetCd',
          questionCd: 'config.questionCd',
          questionResponseValue: 'answer',
        },
      },
      contextData,
      inputValue: null,
      preloadedQuestions: Array.from(byId.values()),
    });

    expect(result).toHaveLength(9);

    const pedRoot = result.find((n: any) => n.questionCode === 'pedYesNo');
    const ped1Group = pedRoot.children.find((n: any) => n.questionCode === 'PED1');
    const ped2Group = pedRoot.children.find((n: any) => n.questionCode === 'PED2');
    expect(pedRoot).toMatchObject({ questionSetCd: 'yesNoExist', questionCd: '800', questionResponseValue: 'YES' });
    expect(pedRoot.children).toHaveLength(14);
    expect(ped1Group).toMatchObject({ questionSetCd: 'PEDcancertumorsetcd', questionCd: '601', questionResponseValue: 'YES' });
    expect(ped2Group).toMatchObject({ questionSetCd: 'PEDcardiovascularsetcd', questionCd: '602', questionResponseValue: 'NO' });

    const ped1Member1 = ped1Group.children.find((m: any) => m.refGuid === 'member1');
    const ped1Member2 = ped1Group.children.find((m: any) => m.refGuid === 'member2');
    expect(ped1Member1.children[0]).toMatchObject({
      questionCode: '114',
      questionSetCd: 'PEDcancer',
      questionCd: '801',
      questionResponseValue: 'YES',
    });
    expect(ped1Member1.children[0].children[0]).toMatchObject({
      questionCode: 'cancerExistingSince',
      questionSetCd: 'PEDcancerExistingSince',
      questionCd: '802',
      questionResponseValue: '01/2020',
      children: [],
    });
    expect(ped1Member2.children[0]).toMatchObject({
      questionCode: '114',
      questionResponseValue: 'NO',
    });
    expect(ped1Member2.children[0].children[0]).toMatchObject({
      questionCode: 'cancerExistingSince',
      questionResponseValue: '',
      children: [],
    });

    const habitRoot = result.find((n: any) => n.questionCode === 'H068');
    const alcGroup = habitRoot.children.find((n: any) => n.questionCode === 'H068alcohol');
    const alcMember1 = alcGroup.children.find((m: any) => m.refGuid === 'member1');
    const beerNode = alcMember1.children.find((d: any) => d.questionCode === 'H068beer');
    expect(habitRoot).toMatchObject({ questionSetCd: 'HEDsmoke', questionCd: '925', questionResponseValue: 'YES' });
    expect(alcGroup).toMatchObject({ questionSetCd: 'HEDalcohol', questionCd: '926', questionResponseValue: 'YES' });
    expect(beerNode).toMatchObject({ questionCode: 'H068beer', questionCd: '927', questionResponseValue: 'YES' });
    expect(beerNode.children[0]).toMatchObject({ questionCode: 'H068beerfrequency', questionCd: '929', questionResponseValue: 'Daily', children: [] });

    const hed8Group = result.find((n: any) => n.questionCode === 'HED8');
    const hed8Member2 = hed8Group.children.find((m: any) => m.refGuid === 'member2');
    const h066Node = hed8Member2.children.find((d: any) => d.questionCode === 'H066');
    expect(hed8Group).toMatchObject({ questionSetCd: 'HEDdisabilitysetcd', questionCd: '621', questionResponseValue: 'YES' });
    expect(h066Node).toMatchObject({ questionCode: 'H066', questionCd: '994', questionResponseValue: 'YES' });
    expect(h066Node.children.find((d: any) => d.questionCode === 'H066impairement')).toMatchObject({
      questionCode: 'H066impairement',
      questionCd: '995',
      questionResponseValue: 'Low Vision',
      children: [],
    });
  });

  it('accepts SBI-style members[i].pedList with iQuestionId and gOptionId UUIDs', async () => {
    const contextData = {
      pedYesNo: 'g-opt-yes',
      members: [
        {
          guid: 'member1',
          pedList: [
            { iQuestionId: 'q-ped-cancer', gOptionId: 'g-opt-yes' },
            { iQuestionId: 'q-existing-since', valueText: '03/2021' },
            { iQuestionId: 'q-treatment-status', optionId: 'g-opt-no' },
          ],
        },
      ],
    };

    const result = await resolveMedicalQuestionnaireTree({
      config: {
        outputMode: 'LINKED_FLAT_LIST',
        fieldMappings: {
          guid: 'guid',
          parentGuid: 'parentGuid',
          refGuid: 'refGuid',
          questionSetCd: 'config.questionSetCd',
          questionCd: 'config.questionCd',
          subQuestionCd: 'config.subQuestionCd',
          subQuestionCode: 'config.subQuestionCode',
          response: 'answer',
        },
      },
      contextData,
      inputValue: null,
      preloadedQuestions: sampleQuestions,
    });

    expect(result).toHaveLength(4);
    expect(result[1]).toMatchObject({ parentGuid: 'qnode-1', refGuid: 'member1', questionCd: 'PED1', response: 'YES' });
    expect(result[2]).toMatchObject({ parentGuid: 'qnode-2', refGuid: 'member1', questionCd: 'EXISTING_SINCE', response: '03/2021' });
    expect(result[3]).toMatchObject({ parentGuid: 'qnode-3', refGuid: 'member1', questionCd: 'TREATMENT_STATUS', response: 'NO' });
  });
});

