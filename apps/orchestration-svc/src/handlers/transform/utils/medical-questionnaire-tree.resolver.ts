import { randomUUID } from 'crypto';
import { getValue as getNestedValue } from './path-utils';

export interface MedicalQuestionnaireTreeParams {
  config: Record<string, any>;
  contextData: Record<string, any>;
  inputValue: any;
  grpc?: {
    verify(
      service: string,
      method: string,
      payload: any,
      label?: string,
      options?: { returnData?: boolean },
    ): Promise<any>;
  };
  /** Optional pre-loaded insurer questions (used by unit tests or pre-fetched contexts). */
  preloadedQuestions?: any[];
}

interface QuestionGraphNode {
  raw: any;
  id: string;
  code: string;
  text: string;
  config: Record<string, any>;
  scopeKey: string;
  isRepeatable: boolean;
  sortOrder: number;
  gQuestionIds: string[];
  optionMaps: any[];
  childLinks: any[];
  parentLinks: any[];
}

interface EmittedTreeEntry {
  node: Record<string, any>;
  children?: EmittedTreeEntry[];
}

function tryParseJson(value: any): any {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function readPath(obj: any, path?: string): any {
  if (!obj || !path) return undefined;
  return getNestedValue(obj, path) ?? obj[path];
}

function toCamelCase(str: string): string {
  if (!str) return '';
  return str.charAt(0).toLowerCase() + str.slice(1);
}

function normalizeTruthyToken(val: any): string | undefined {
  if (val === undefined || val === null || val === '') return undefined;
  if (val === true || val === 1) return 'true';
  if (val === false || val === 0) return 'false';
  const s = String(val).trim();
  const upper = s.toUpperCase();
  if (upper === 'TRUE' || upper === 'YES' || upper === 'Y' || s === '1') return 'true';
  if (upper === 'FALSE' || upper === 'NO' || upper === 'N' || s === '0') return 'false';
  return s;
}

/**
 * Evaluates a parent -> child link condition against a resolved answer.
 */
export function evaluateLinkCondition(condition: any, answer: any, optionResolved?: string): boolean {
  if (!condition || (typeof condition === 'object' && Object.keys(condition).length === 0)) {
    return true;
  }
  const parsed = tryParseJson(condition);
  if (!parsed || typeof parsed !== 'object') return true;
  if (parsed.always === true) return true;

  const candidates = [optionResolved, answer]
    .filter((v) => v !== undefined && v !== null && v !== '')
    .map((v) => String(v).trim());

  if (candidates.length === 0) return false;

  const matchesTarget = (expected: any): boolean => {
    const expStr = String(expected).trim();
    if (candidates.some((c) => c === expStr || c.toLowerCase() === expStr.toLowerCase())) {
      return true;
    }
    const expNorm = normalizeTruthyToken(expected);
    return expNorm !== undefined && candidates.some((c) => normalizeTruthyToken(c) === expNorm);
  };

  if (parsed.eq !== undefined) return matchesTarget(parsed.eq);
  if (parsed.in !== undefined && Array.isArray(parsed.in)) {
    return parsed.in.some((item: any) => matchesTarget(item));
  }
  if (parsed.notEq !== undefined) return !matchesTarget(parsed.notEq);
  if (parsed.exists === true) return candidates.length > 0;

  return true;
}

function buildQuestionGraph(rawItems: any[], subProductId?: string, variantId?: string) {
  const byId = new Map<string, QuestionGraphNode>();
  const activeIds = new Set<string>();

  for (const item of rawItems) {
    if (!item?.id || item.isActive === false || item.isDeleted === true) continue;
    activeIds.add(item.id);

    const mappings: any[] = Array.isArray(item.mappings) ? item.mappings : [];
    const matchedMapping =
      (variantId ? mappings.find((m) => m.iPlanVariantId === variantId && !m.isDeleted) : undefined) ||
      (subProductId ? mappings.find((m) => m.gSubProductId === subProductId && !m.isDeleted) : undefined) ||
      mappings.find((m) => !m.isDeleted) ||
      mappings[0];

    const gQuestionIds = Array.from(
      new Set(
        [
          item.gQuestionId,
          ...((Array.isArray(item.generalMaps) ? item.generalMaps : [])
            .filter((m: any) => !m.isDeleted && m.isActive !== false)
            .map((m: any) => m.gQuestionId)),
        ].filter(Boolean),
      ),
    );

    const node: QuestionGraphNode = {
      raw: item,
      id: item.id,
      code: item.insurerQuestionCode,
      text: item.insurerQuestionText ?? '',
      config: tryParseJson(item.config) || {},
      scopeKey: matchedMapping?.scopeKey ?? 'PROPOSAL',
      isRepeatable: Boolean(item.isRepeatable),
      sortOrder: matchedMapping?.sortOrder ?? Number.MAX_SAFE_INTEGER,
      gQuestionIds,
      optionMaps: Array.isArray(item.optionMaps)
        ? item.optionMaps.filter((o: any) => !o.isDeleted && o.isActive !== false)
        : [],
      childLinks: (Array.isArray(item.childLinks) ? item.childLinks : [])
        .filter((l: any) => !l.isDeleted && l.isActive !== false)
        .map((l: any) => ({
          ...l,
          condition: tryParseJson(l.condition),
          config: tryParseJson(l.config) || {},
        }))
        .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
      parentLinks: (Array.isArray(item.parentLinks) ? item.parentLinks : [])
        .filter((l: any) => !l.isDeleted && l.isActive !== false)
        .map((l: any) => ({
          ...l,
          condition: tryParseJson(l.condition),
          config: tryParseJson(l.config) || {},
        })),
    };

    byId.set(node.id, node);
  }

  const roots = Array.from(byId.values())
    .filter((n) => !n.parentLinks.some((l) => activeIds.has(l.parentId)))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return { byId, roots };
}

function resolveOptionCode(node: QuestionGraphNode, rawVal: any): any {
  if (rawVal === undefined || rawVal === null || rawVal === '') return undefined;

  const strVal = String(rawVal).trim();
  // Direct option UUID match (gOptionId or InsurerOptionMap.id)
  const byUuid = node.optionMaps.find(
    (o) => o.gOptionId === strVal || o.id === strVal || o.insurerOptionCode === strVal,
  );
  if (byUuid) return byUuid.insurerOptionCode;

  // Match option label case-insensitively
  const lower = strVal.toLowerCase();
  const byLabel = node.optionMaps.find(
    (o) => o.insurerOptionLabel && o.insurerOptionLabel.toLowerCase() === lower,
  );
  if (byLabel) return byLabel.insurerOptionCode;

  // Match boolean equivalence (true/"YES"/"1" vs false/"NO"/"0") when question has options
  const norm = normalizeTruthyToken(rawVal);
  if (norm && node.optionMaps.length > 0) {
    const byBool = node.optionMaps.find(
      (o) =>
        normalizeTruthyToken(o.insurerOptionCode) === norm ||
        normalizeTruthyToken(o.insurerOptionLabel) === norm,
    );
    if (byBool) return byBool.insurerOptionCode;
  }

  return rawVal;
}

function extractAnswerFromContainer(container: any, node: QuestionGraphNode): any {
  if (!container || typeof container !== 'object') return undefined;

  const keysToTry = Array.from(
    new Set(
      [
        node.id,
        ...node.gQuestionIds,
        node.code,
        toCamelCase(node.code),
        node.config?.inputKey,
        node.config?.sourceKey,
      ].filter(Boolean),
    ),
  );

  for (const k of keysToTry) {
    if (container[k] !== undefined && container[k] !== null && container[k] !== '') {
      return container[k];
    }
  }
  return undefined;
}

function extractAnswersFromStructuredList(
  list: any[],
  node: QuestionGraphNode,
  memberKeyCandidates: string[],
  parentAnswerId?: string,
): Array<{ value: any; answerId?: string; repeatIndex?: number }> {
  if (!Array.isArray(list) || list.length === 0) return [];

  const gSet = new Set(node.gQuestionIds);
  const matches = list.filter((ans) => {
    if (!ans || typeof ans !== 'object') return false;
    const matchesQuestion =
      ans.iQuestionId === node.id ||
      (ans.gQuestionId && gSet.has(ans.gQuestionId)) ||
      ans.questionId === node.id ||
      (ans.questionId && gSet.has(ans.questionId)) ||
      ans.insurerQuestionCode === node.code ||
      ans.questionCode === node.code;

    if (!matchesQuestion) return false;
    if (parentAnswerId !== undefined && ans.parentAnswerId && ans.parentAnswerId !== parentAnswerId) {
      return false;
    }
    if (memberKeyCandidates.length > 0 && ans.memberKey) {
      return memberKeyCandidates.some(
        (mk) => String(ans.memberKey).toLowerCase() === String(mk).toLowerCase(),
      );
    }
    return true;
  });

  return matches
    .sort((a, b) => (a.repeatIndex ?? 0) - (b.repeatIndex ?? 0))
    .map((m) => ({
      value:
        m.selectedOptionCodes?.[0] ??
        m.valueBoolean ??
        m.valueText ??
        m.valueNumber ??
        m.valueDate ??
        m.valueJson ??
        m.answer ??
        m.value,
      answerId: m.id,
      repeatIndex: m.repeatIndex,
    }))
    .filter((x) => x.value !== undefined && x.value !== null && x.value !== '');
}

function resolveMemberEntries(contextData: Record<string, any>, config: Record<string, any>) {
  const membersRaw =
    (config.membersPath ? readPath(contextData, config.membersPath) : undefined) ??
    readPath(contextData, 'members') ??
    readPath(contextData, 'insuredMembers') ??
    [];

  if (!Array.isArray(membersRaw) || membersRaw.length === 0) {
    return [];
  }

  return membersRaw.map((m: any, idx: number) => {
    const details = m?.memberDetails && typeof m.memberDetails === 'object' ? m.memberDetails : m;
    const guid =
      (config.memberGuidPath ? readPath(m, config.memberGuidPath) ?? readPath(details, config.memberGuidPath) : undefined) ??
      m?.guid ??
      details?.guid ??
      `${config.memberGuidPrefix ?? 'member'}${idx + 1}`;
    const keyCandidates = Array.from(
      new Set(
        [
          guid,
          m?.memberKey,
          details?.memberKey,
          m?.relationship,
          details?.relationship,
          m?.id,
          details?.id,
          `member${idx + 1}`,
        ]
          .filter(Boolean)
          .map(String),
      ),
    );
    return { index: idx, raw: m, details, guid, keyCandidates };
  });
}

function generateNodeId(config: Record<string, any>, counterRef: { count: number }): string {
  counterRef.count += 1;
  if (config.guidStrategy === 'uuid') {
    return randomUUID();
  }
  const prefix = config.guidPrefix ?? 'qnode-';
  return `${prefix}${counterRef.count}`;
}

function buildMappedNodeObject(
  fieldMappings: Record<string, string> | undefined,
  nodeCtx: {
    guid: string;
    parentGuid?: string;
    refGuid?: string;
    answer: any;
    question: QuestionGraphNode;
    mergedConfig: Record<string, any>;
    linkConfig: Record<string, any>;
    level: number;
  },
): Record<string, any> {
  const defaultMap: Record<string, string> = {
    guid: 'guid',
    ...(nodeCtx.parentGuid ? { parentGuid: 'parentGuid' } : {}),
    ...(nodeCtx.refGuid ? { refGuid: 'refGuid' } : {}),
    questionSetCd: 'config.questionSetCd',
    questionCd: 'config.questionCd',
    subQuestionCd: 'config.subQuestionCd',
    subQuestionCode: 'config.subQuestionCode',
    response: 'answer',
  };

  const mapToUse =
    fieldMappings && typeof fieldMappings === 'object' && Object.keys(fieldMappings).length > 0
      ? fieldMappings
      : defaultMap;

  const out: Record<string, any> = {};
  for (const [targetKey, sourceExpr] of Object.entries(mapToUse)) {
    let val: any;
    if (sourceExpr === 'guid') val = nodeCtx.guid;
    else if (sourceExpr === 'parentGuid') val = nodeCtx.parentGuid;
    else if (sourceExpr === 'refGuid') val = nodeCtx.refGuid;
    else if (sourceExpr === 'answer') val = nodeCtx.answer;
    else if (sourceExpr === 'questionCode') val = nodeCtx.question.code;
    else if (sourceExpr === 'questionText') val = nodeCtx.question.text;
    else if (sourceExpr === 'level') val = nodeCtx.level;
    else if (sourceExpr.startsWith('config.')) {
      val = readPath(nodeCtx.mergedConfig, sourceExpr.slice(7));
    } else if (sourceExpr.startsWith('linkConfig.')) {
      val = readPath(nodeCtx.linkConfig, sourceExpr.slice(11));
    } else if (sourceExpr.startsWith('literal:')) {
      val = sourceExpr.slice(8);
    } else {
      val = readPath(nodeCtx.mergedConfig, sourceExpr);
    }

    if (val !== undefined && val !== null && val !== '') {
      out[targetKey] = val;
    }
  }

  return out;
}

/**
 * Generic DB-driven N-level medical questionnaire serializer.
 * Reads question hierarchy, link overrides (config/scopeOverride/repeatMode), and option mappings
 * from MotorInsuranceService and transforms answers into either a linked flat node list
 * (guid / parentGuid / refGuid) or a nested object tree without insurer-specific code.
 */
export async function resolveMedicalQuestionnaireTree({
  config,
  contextData,
  inputValue,
  grpc,
  validator,
  fieldPath,
  preloadedQuestions,
}: MedicalQuestionnaireTreeParams & { validator?: any; fieldPath?: string }): Promise<any> {
  const gInsurerId =
    readPath(contextData, config.gInsurerIdPath ?? 'gInsurerId') ??
    config.gInsurerId;
  const gProductId =
    readPath(contextData, config.gProductIdPath ?? 'gProductId') ??
    config.gProductId;
  const gSubProductId =
    readPath(contextData, config.gSubProductIdPath ?? 'gSubProductId') ??
    config.gSubProductId;
  const iPlanVariantId =
    readPath(contextData, config.iPlanVariantIdPath ?? 'iPlanVariantId') ??
    config.iPlanVariantId;

  let rawItems: any[] = preloadedQuestions ?? [];
  if (!preloadedQuestions && grpc) {
    try {
      const res = await grpc.verify(
        config.service ?? 'motor_insurer',
        config.method ?? 'ListInsurerMedicalQuestions',
        {
          ...(gInsurerId ? { gInsurerId } : {}),
          ...(gProductId ? { gProductId } : {}),
          ...(gSubProductId ? { gSubProductId } : {}),
          ...(iPlanVariantId ? { iPlanVariantId } : {}),
          isActive: true,
          fetchAll: true,
        },
        'ListInsurerMedicalQuestions',
        { returnData: true },
      );
      rawItems = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
    } catch (err: any) {
      validator?.addSimple?.(
        'GENERATION',
        `MEDICAL_QUESTIONNAIRE_TREE gRPC failed: ${err?.message ?? err}`,
        fieldPath,
        config,
      );
      return [];
    }
  }

  if (rawItems.length === 0) return [];

  const { byId, roots } = buildQuestionGraph(rawItems, gSubProductId, iPlanVariantId);
  const startRoots =
    Array.isArray(config.rootQuestionCodes) && config.rootQuestionCodes.length > 0
      ? roots.filter((r) => config.rootQuestionCodes.includes(r.code))
      : Array.isArray(config.rootQuestionIds) && config.rootQuestionIds.length > 0
        ? roots.filter((r) => config.rootQuestionIds.includes(r.id))
        : roots;

  const structuredAnswers =
    (config.answersPath ? readPath(contextData, config.answersPath) : undefined) ??
    readPath(contextData, 'proposalMedicalAnswers') ??
    readPath(contextData, 'medicalAnswers') ??
    (Array.isArray(inputValue) ? inputValue : undefined) ??
    [];

  const members = resolveMemberEntries(contextData, config);
  const counterRef = { count: 0 };
  const outputMode: string = config.outputMode ?? 'LINKED_FLAT_LIST';
  const childrenKey: string = config.childrenKey ?? 'children';
  const flatList: Record<string, any>[] = [];

  const emitEntries: EmittedTreeEntry[] = [];

  const walkNode = (
    question: QuestionGraphNode,
    link: any | null,
    parentGuid: string | undefined,
    memberCtx: { index: number; raw: any; details: any; guid: string; keyCandidates: string[] } | null,
    parentAnswerCtx: { answerId?: string; itemContainer?: any; branchKey?: string } | null,
    level: number,
    visited: Set<string>,
  ): EmittedTreeEntry[] => {
    const linkConfig = link?.config ?? {};
    const mergedConfig = { ...question.config, ...linkConfig };
    const effectiveScope =
      link?.scopeOverride ?? mergedConfig.scopeOverride ?? question.scopeKey;
    const effectiveRepeatMode =
      link?.repeatMode ??
      mergedConfig.repeatMode ??
      (effectiveScope === 'INSURED' ? 'PER_MEMBER' : question.isRepeatable ? 'REPEATABLE' : 'NONE');

    // Switch to per-member fan-out whenever scope/repeat transitions to PER_MEMBER
    if (!memberCtx && (effectiveRepeatMode === 'PER_MEMBER' || effectiveScope === 'INSURED')) {
      const allMemberEntries: EmittedTreeEntry[] = [];
      for (const m of members) {
        allMemberEntries.push(
          ...walkNode(question, link, parentGuid, m, parentAnswerCtx, level, visited),
        );
      }
      return allMemberEntries;
    }

    const cycleKey = `${question.id}::${memberCtx?.guid ?? 'PROPOSAL'}::${parentGuid ?? 'ROOT'}`;
    if (visited.has(cycleKey)) return [];

    // Gather answer(s) for this node
    let resolvedAnswers: Array<{ value: any; answerId?: string; itemContainer?: any }> = [];

    if (parentAnswerCtx?.itemContainer) {
      const val = extractAnswerFromContainer(parentAnswerCtx.itemContainer, question);
      if (val !== undefined) {
        resolvedAnswers.push({ value: val, itemContainer: parentAnswerCtx.itemContainer });
      }
    }

    if (resolvedAnswers.length === 0 && Array.isArray(structuredAnswers) && structuredAnswers.length > 0) {
      resolvedAnswers = extractAnswersFromStructuredList(
        structuredAnswers,
        question,
        memberCtx ? memberCtx.keyCandidates : ['PROPOSAL'],
        parentAnswerCtx?.answerId,
      );
    }

    if (resolvedAnswers.length === 0 && memberCtx) {
      const memberMedical = memberCtx.details?.medicalQuestions ?? memberCtx.raw?.medicalQuestions;
      if (Array.isArray(memberMedical) && memberMedical.length > 0) {
        resolvedAnswers = extractAnswersFromStructuredList(
          memberMedical,
          question,
          [],
          parentAnswerCtx?.answerId,
        );
      }
      if (resolvedAnswers.length === 0) {
        const val =
          extractAnswerFromContainer(memberCtx.details, question) ??
          extractAnswerFromContainer(memberCtx.raw, question);
        if (val !== undefined) {
          resolvedAnswers.push({ value: val });
        }
      }
    } else if (resolvedAnswers.length === 0 && !memberCtx) {
      const val =
        extractAnswerFromContainer(contextData, question) ??
        extractAnswerFromContainer(contextData?.answers, question) ??
        extractAnswerFromContainer(contextData?.medicalAnswers, question);
      if (val !== undefined) {
        resolvedAnswers.push({ value: val });
      }
    }

    // Apply default or skip unanswered nodes unless configured to emit defaults
    if (resolvedAnswers.length === 0) {
      const shouldEmit =
        mergedConfig.emitWhenUnanswered === true ||
        (level === 1 && config.includeUnansweredRoots === true);
      if (!shouldEmit) return [];

      const defaultOpt = question.optionMaps.find((o) => o.isDefault);
      const fallbackAnswer =
        defaultOpt?.insurerOptionCode ??
        mergedConfig.defaultAnswer ??
        config.defaultUnansweredValue ??
        (mergedConfig.emitIfChildrenHaveAnswers ? '' : undefined);
      if (fallbackAnswer === undefined && !mergedConfig.emitIfChildrenHaveAnswers) return [];
      resolvedAnswers = [{ value: fallbackAnswer ?? '', isImplicitGroup: Boolean(mergedConfig.emitIfChildrenHaveAnswers && !shouldEmit) } as any];
    }

    const nextVisited = new Set(visited);
    nextVisited.add(cycleKey);

    const results: EmittedTreeEntry[] = [];
    for (const ansItem of resolvedAnswers as any[]) {
      const resolvedCode = resolveOptionCode(question, ansItem.value);
      const nodeGuid = generateNodeId(config, counterRef);
      const refGuid = memberCtx?.guid ?? mergedConfig.refGuid;

      const nodeObj = buildMappedNodeObject(config.fieldMappings, {
        guid: nodeGuid,
        parentGuid,
        refGuid,
        answer: resolvedCode,
        question,
        mergedConfig,
        linkConfig,
        level,
      });

      const flatInsertIdx = flatList.length;
      if (outputMode === 'LINKED_FLAT_LIST') {
        flatList.push(nodeObj);
      }

      const childEntries: EmittedTreeEntry[] = [];
      for (const childLink of question.childLinks) {
        const childNode = byId.get(childLink.childId);
        if (!childNode) continue;
        if (
          !ansItem.isImplicitGroup &&
          !evaluateLinkCondition(childLink.condition, ansItem.value, String(resolvedCode ?? ''))
        ) {
          continue;
        }
        const sub = walkNode(
          childNode,
          childLink,
          nodeGuid,
          memberCtx,
          { answerId: ansItem.answerId, itemContainer: ansItem.itemContainer },
          level + 1,
          nextVisited,
        );
        childEntries.push(...sub);
      }

      if (ansItem.isImplicitGroup && childEntries.length === 0) {
        if (outputMode === 'LINKED_FLAT_LIST') {
          flatList.splice(flatInsertIdx, 1);
        }
        continue;
      }

      results.push({
        node: nodeObj,
        ...(outputMode !== 'LINKED_FLAT_LIST' && childEntries.length > 0
          ? { children: childEntries }
          : {}),
      });
    }

    return results;
  };

  for (const root of startRoots) {
    const built = walkNode(root, null, undefined, null, null, 1, new Set<string>());
    emitEntries.push(...built);
  }

  if (outputMode === 'LINKED_FLAT_LIST') {
    return flatList;
  }

  const toNested = (entry: EmittedTreeEntry): Record<string, any> => ({
    ...entry.node,
    ...(entry.children && entry.children.length > 0
      ? { [childrenKey]: entry.children.map(toNested) }
      : {}),
  });

  return emitEntries.map(toNested);
}
