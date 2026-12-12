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
  preloadedQuestions?: any[];
}

interface QuestionGraphNode {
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

interface MemberEntry {
  index: number;
  raw: any;
  details: any;
  guid: string;
  keyCandidates: string[];
}

interface ResolvedAnswerItem {
  value: any;
  answerId?: string;
  isImplicitGroup?: boolean;
  wasUnanswered?: boolean;
}

interface EmittedTreeEntry {
  node: Record<string, any>;
  children?: EmittedTreeEntry[];
  isAffirmative?: boolean;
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
 * Evaluates a DB parent -> child link condition against the resolved answer.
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
      mappings.find((m) => !m.isDeleted);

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
  if (rawVal === undefined || rawVal === null || rawVal === '') return rawVal;

  const strVal = String(rawVal).trim();
  const byIdOrCode = node.optionMaps.find(
    (o) => o.id === strVal || o.gOptionId === strVal || o.insurerOptionCode === strVal,
  );
  if (byIdOrCode) return byIdOrCode.insurerOptionCode;

  const lower = strVal.toLowerCase();
  const byLabel = node.optionMaps.find(
    (o) => o.insurerOptionLabel && o.insurerOptionLabel.toLowerCase() === lower,
  );
  if (byLabel) return byLabel.insurerOptionCode;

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

  const keys = Array.from(
    new Set(
      [node.id, ...node.gQuestionIds, node.code, node.config?.inputKey].filter(Boolean),
    ),
  );

  for (const k of keys) {
    if (container[k] !== undefined && container[k] !== null && container[k] !== '') {
      return container[k];
    }
  }
  return undefined;
}

function extractAnswersFromList(
  list: any[],
  node: QuestionGraphNode,
  memberKeyCandidates: string[],
  parentAnswerId?: string,
): ResolvedAnswerItem[] {
  if (!Array.isArray(list) || list.length === 0) return [];

  const gSet = new Set(node.gQuestionIds);
  const matches = list.filter((ans) => {
    if (!ans || typeof ans !== 'object') return false;
    const matchesQuestion =
      ans.iQuestionId === node.id ||
      (ans.gQuestionId && gSet.has(ans.gQuestionId)) ||
      ans.insurerQuestionCode === node.code;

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
        m.optionId ??
        m.gOptionId ??
        m.valueBoolean ??
        m.valueText ??
        m.valueNumber ??
        m.valueDate ??
        m.valueJson ??
        m.value,
      answerId: m.id,
    }))
    .filter((x) => x.value !== undefined && x.value !== null && x.value !== '');
}

function resolveMemberEntries(contextData: Record<string, any>, config: Record<string, any>): MemberEntry[] {
  const membersRaw = readPath(contextData, config.membersPath ?? 'members') ?? [];
  if (!Array.isArray(membersRaw) || membersRaw.length === 0) return [];

  return membersRaw.map((m: any, idx: number) => {
    const details = m?.memberDetails && typeof m.memberDetails === 'object' ? m.memberDetails : m;
    const guid =
      (config.memberGuidPath
        ? (readPath(m, config.memberGuidPath) ?? readPath(details, config.memberGuidPath))
        : undefined) ??
      m?.guid ??
      details?.guid ??
      `${config.memberGuidPrefix ?? 'member'}${idx + 1}`;
    const keyCandidates = Array.from(
      new Set([guid, m?.memberKey, details?.memberKey, m?.id, details?.id].filter(Boolean).map(String)),
    );
    return { index: idx, raw: m, details, guid, keyCandidates };
  });
}

function generateNodeId(config: Record<string, any>, counterRef: { count: number }): string {
  counterRef.count += 1;
  if (config.guidStrategy === 'uuid') return randomUUID();
  return `${config.guidPrefix ?? 'qnode-'}${counterRef.count}`;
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
  options: { allowEmptyValues: boolean; preserveEmptyFields?: string[] },
): Record<string, any> {
  const genericMap: Record<string, string> = {
    guid: 'guid',
    ...(nodeCtx.parentGuid ? { parentGuid: 'parentGuid' } : {}),
    ...(nodeCtx.refGuid ? { refGuid: 'refGuid' } : {}),
    questionCode: 'questionCode',
    answer: 'answer',
  };

  const mapToUse =
    fieldMappings && typeof fieldMappings === 'object' && Object.keys(fieldMappings).length > 0
      ? fieldMappings
      : genericMap;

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
    else if (sourceExpr.startsWith('config.')) val = readPath(nodeCtx.mergedConfig, sourceExpr.slice(7));
    else if (sourceExpr.startsWith('linkConfig.')) val = readPath(nodeCtx.linkConfig, sourceExpr.slice(11));
    else if (sourceExpr.startsWith('literal:')) val = sourceExpr.slice(8);
    else val = readPath(nodeCtx.mergedConfig, sourceExpr);

    const keepEmpty =
      options.allowEmptyValues ||
      (Array.isArray(options.preserveEmptyFields) && options.preserveEmptyFields.includes(targetKey));

    if (val !== undefined && val !== null && (val !== '' || keepEmpty)) {
      out[targetKey] = val;
    } else if (keepEmpty && val === undefined && sourceExpr === 'answer') {
      out[targetKey] = '';
    }
  }

  return out;
}

/**
 * Pure DB-driven N-level medical questionnaire serializer.
 * Reads graph nodes, links (condition/config/scopeOverride/repeatMode), and option mappings from DB,
 * and projects them purely using FieldMapping.mappingConfig (no hardcoded outbound schemas or fallback values).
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
  const gInsurerId = readPath(contextData, config.gInsurerIdPath ?? 'gInsurerId') ?? config.gInsurerId;
  const gProductId = readPath(contextData, config.gProductIdPath ?? 'gProductId') ?? config.gProductId;
  const gSubProductId = readPath(contextData, config.gSubProductIdPath ?? 'gSubProductId') ?? config.gSubProductId;
  const iPlanVariantId = readPath(contextData, config.iPlanVariantIdPath ?? 'iPlanVariantId') ?? config.iPlanVariantId;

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
    readPath(contextData, config.answersPath ?? 'proposalMedicalAnswers') ??
    (Array.isArray(inputValue) ? inputValue : undefined) ??
    [];

  const members = resolveMemberEntries(contextData, config);
  const counterRef = { count: 0 };
  const outputMode: string = config.outputMode ?? 'NESTED_TREE';
  const childrenKey: string = config.childrenKey ?? 'children';
  const emitFullTree: boolean = config.emitFullTree === true;
  const wrapByMember: boolean = outputMode !== 'LINKED_FLAT_LIST' && config.memberGroupMode === 'WRAP_BY_MEMBER';
  const memberRefKey: string = config.memberRefKey ?? 'refGuid';
  const alwaysIncludeChildrenArray: boolean = config.alwaysIncludeChildrenArray === true;
  const allowEmptyValues: boolean = config.allowEmptyValues === true;
  const preserveEmptyFields: string[] | undefined = Array.isArray(config.preserveEmptyFields)
    ? config.preserveEmptyFields
    : undefined;
  const answerTargetKey =
    config.fieldMappings && Object.entries(config.fieldMappings).find(([, v]) => v === 'answer')?.[0];
  const flatList: Record<string, any>[] = [];

  const isPerMemberNode = (childLink: any, childNode: QuestionGraphNode): boolean => {
    const childMergedCfg = { ...childNode.config, ...(childLink?.config ?? {}) };
    const effScope = childLink?.scopeOverride ?? childMergedCfg.scopeOverride ?? childNode.scopeKey;
    const effRepeat =
      childLink?.repeatMode ??
      childMergedCfg.repeatMode ??
      (effScope === 'INSURED' ? 'PER_MEMBER' : 'NONE');
    return effRepeat === 'PER_MEMBER' || effScope === 'INSURED';
  };

  const resolveAnswersForNode = (
    question: QuestionGraphNode,
    memberCtx: MemberEntry | null,
    parentAnswerCtx: { answerId?: string } | null,
  ): ResolvedAnswerItem[] => {
    if (Array.isArray(structuredAnswers) && structuredAnswers.length > 0) {
      const fromList = extractAnswersFromList(
        structuredAnswers,
        question,
        memberCtx ? memberCtx.keyCandidates : ['PROPOSAL'],
        parentAnswerCtx?.answerId,
      );
      if (fromList.length > 0) return fromList;
    }

    if (memberCtx) {
      const listPath = config.memberAnswersPath ?? 'pedList';
      const memberList =
        readPath(memberCtx.details, listPath) ??
        readPath(memberCtx.raw, listPath) ??
        memberCtx.details?.medicalQuestions ??
        memberCtx.raw?.medicalQuestions;
      if (Array.isArray(memberList) && memberList.length > 0) {
        const fromMemberList = extractAnswersFromList(memberList, question, [], parentAnswerCtx?.answerId);
        if (fromMemberList.length > 0) return fromMemberList;
      }
      const val =
        extractAnswerFromContainer(memberCtx.details, question) ??
        extractAnswerFromContainer(memberCtx.raw, question);
      return val !== undefined ? [{ value: val }] : [];
    }

    const val = extractAnswerFromContainer(contextData, question);
    return val !== undefined ? [{ value: val }] : [];
  };

  const walkNode = (
    question: QuestionGraphNode,
    link: any | null,
    parentGuid: string | undefined,
    memberCtx: MemberEntry | null,
    parentAnswerCtx: { answerId?: string } | null,
    level: number,
    visited: Set<string>,
  ): EmittedTreeEntry[] => {
    const linkConfig = link?.config ?? {};
    const mergedConfig = { ...question.config, ...linkConfig };
    const effectiveScope = link?.scopeOverride ?? mergedConfig.scopeOverride ?? question.scopeKey;
    const effectiveRepeatMode =
      link?.repeatMode ??
      mergedConfig.repeatMode ??
      (effectiveScope === 'INSURED' ? 'PER_MEMBER' : question.isRepeatable ? 'REPEATABLE' : 'NONE');

    if (!memberCtx && (effectiveRepeatMode === 'PER_MEMBER' || effectiveScope === 'INSURED')) {
      return members.flatMap((m) => walkNode(question, link, parentGuid, m, parentAnswerCtx, level, visited));
    }

    const cycleKey = `${question.id}::${memberCtx?.guid ?? 'PROPOSAL'}::${parentGuid ?? 'ROOT'}`;
    if (visited.has(cycleKey)) return [];

    const defaultOptFromDb = question.optionMaps.find((o) => o.isDefault);
    let resolvedAnswers = resolveAnswersForNode(question, memberCtx, parentAnswerCtx);

    if (resolvedAnswers.length === 0) {
      const shouldEmit = emitFullTree || mergedConfig.emitWhenUnanswered === true;
      const isImplicitGroup = !emitFullTree && mergedConfig.emitIfChildrenHaveAnswers === true && !shouldEmit;
      if (!shouldEmit && !isImplicitGroup) return [];

      const dbDefault = isImplicitGroup
        ? (mergedConfig.groupResponse ?? '')
        : (defaultOptFromDb?.insurerOptionCode ?? mergedConfig.defaultAnswer);
      if (dbDefault === undefined && !isImplicitGroup) return [];

      resolvedAnswers = [{ value: dbDefault ?? '', isImplicitGroup, wasUnanswered: true }];
    }

    const nextVisited = new Set(visited);
    nextVisited.add(cycleKey);

    const results: EmittedTreeEntry[] = [];
    for (const ansItem of resolvedAnswers) {
      const resolvedCode = resolveOptionCode(question, ansItem.value);
      const nodeGuid = generateNodeId(config, counterRef);
      const refGuid = memberCtx?.guid ?? mergedConfig.refGuid;

      const nodeObj = buildMappedNodeObject(
        config.fieldMappings,
        { guid: nodeGuid, parentGuid, refGuid, answer: resolvedCode, question, mergedConfig, linkConfig, level },
        { allowEmptyValues, preserveEmptyFields },
      );

      const flatInsertIdx = flatList.length;
      if (outputMode === 'LINKED_FLAT_LIST') flatList.push(nodeObj);

      const childEntries: EmittedTreeEntry[] = [];
      const proposalLinks: any[] = [];
      const perMemberLinks: any[] = [];

      for (const childLink of question.childLinks) {
        const childNode = byId.get(childLink.childId);
        if (!childNode) continue;
        if (
          !emitFullTree &&
          !ansItem.isImplicitGroup &&
          !evaluateLinkCondition(childLink.condition, ansItem.value, String(resolvedCode ?? ''))
        ) {
          continue;
        }
        if (wrapByMember && !memberCtx && isPerMemberNode(childLink, childNode)) {
          perMemberLinks.push(childLink);
        } else {
          proposalLinks.push(childLink);
        }
      }

      for (const childLink of proposalLinks) {
        const childNode = byId.get(childLink.childId)!;
        childEntries.push(
          ...walkNode(childNode, childLink, nodeGuid, memberCtx, { answerId: ansItem.answerId }, level + 1, nextVisited),
        );
      }

      if (perMemberLinks.length > 0 && members.length > 0) {
        for (const m of members) {
          const memberChildren: EmittedTreeEntry[] = [];
          for (const childLink of perMemberLinks) {
            const childNode = byId.get(childLink.childId)!;
            memberChildren.push(
              ...walkNode(childNode, childLink, nodeGuid, m, { answerId: ansItem.answerId }, level + 1, nextVisited),
            );
          }
          if (memberChildren.length > 0) {
            childEntries.push({
              node: { [memberRefKey]: m.guid },
              children: memberChildren,
              isAffirmative: memberChildren.some((c) => c.isAffirmative),
            });
          }
        }
      }

      if (ansItem.isImplicitGroup && childEntries.length === 0) {
        if (outputMode === 'LINKED_FLAT_LIST') flatList.splice(flatInsertIdx, 1);
        continue;
      }

      let finalCode = resolvedCode;
      const affirmativeVal =
        mergedConfig.affirmativeValue ??
        question.optionMaps.find((o) => normalizeTruthyToken(o.insurerOptionCode) === 'true')?.insurerOptionCode;
      const negativeVal =
        mergedConfig.negativeValue ?? defaultOptFromDb?.insurerOptionCode ?? mergedConfig.defaultAnswer;

      if (ansItem.wasUnanswered && childEntries.length > 0 && mergedConfig.autoComputeFromChildren === true) {
        const computed = childEntries.some((c) => c.isAffirmative) ? affirmativeVal : negativeVal;
        if (computed !== undefined) {
          finalCode = computed;
          if (answerTargetKey && (nodeObj[answerTargetKey] !== undefined || allowEmptyValues)) {
            nodeObj[answerTargetKey] = finalCode;
          }
        }
      }

      const isSelfAffirmative =
        mergedConfig.autoComputeFromChildren !== true &&
        ((affirmativeVal !== undefined && finalCode === affirmativeVal) ||
          normalizeTruthyToken(finalCode) === 'true');

      results.push({
        node: nodeObj,
        isAffirmative: isSelfAffirmative || childEntries.some((c) => c.isAffirmative),
        ...(outputMode !== 'LINKED_FLAT_LIST' && (childEntries.length > 0 || alwaysIncludeChildrenArray)
          ? { children: childEntries }
          : {}),
      });
    }

    return results;
  };

  const emitEntries = startRoots.flatMap((root) => walkNode(root, null, undefined, null, null, 1, new Set<string>()));
  if (outputMode === 'LINKED_FLAT_LIST') return flatList;

  const toNested = (entry: EmittedTreeEntry): Record<string, any> => ({
    ...entry.node,
    ...(entry.children && entry.children.length > 0
      ? { [childrenKey]: entry.children.map(toNested) }
      : alwaysIncludeChildrenArray
        ? { [childrenKey]: [] }
        : {}),
  });

  return emitEntries.map(toNested);
}
