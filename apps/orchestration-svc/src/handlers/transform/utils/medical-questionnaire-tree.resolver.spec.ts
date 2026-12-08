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
      config: { outputMode: 'LINKED_FLAT_LIST' },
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
      config: { outputMode: 'NESTED_TREE', childrenKey: 'subQuestions' },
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
});

