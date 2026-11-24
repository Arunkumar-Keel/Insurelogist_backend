import { AuditPublisher } from '@app/shared/audit-log/audit-publisher';
import { RepositoryService } from '@app/shared/repositories/prisma.respository';
import { Inject, Injectable } from '@nestjs/common';
import { CreateProposalTransactionDto, UpdateProposalTransactionStatusDto, GetAllPoliciesDto } from './dto/proposal.dto';
import type { Logger } from 'pino';
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';
import { PolicyUploadService } from './policy-upload.service';
import { PolicyUploadProcessor } from './policy-upload.processor';

@Injectable()
export class ProposalService {
  private readonly kvsCache = new Map<string, any>();
  private readonly productSubProductsCache = new Map<string, Array<{ id: string; keyName: string }>>();

  constructor(
    private readonly repo: RepositoryService,
    private readonly auditHelper: AuditPublisher,
    @Inject('LOGGER') private readonly logger: Logger,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly policyUploadService: PolicyUploadService,
    private readonly policyUploadProcessor: PolicyUploadProcessor,
  ) { }

  private cachedProducts: Array<{ id: string; name: string }> = [];

  private async getKnownProducts(): Promise<Array<{ id: string; name: string }>> {
    if (this.cachedProducts.length > 0) {
      return this.cachedProducts;
    }

    try {
      if (this.grpcValidator) {
        // 1. Fetch Line of Business category stores dynamically (code: 'LI_OF_015')
        const lobResult: any = await this.grpcValidator.verify(
          'masters',
          'ListGeneralKeyValueStoreAll',
          { code: 'LI_OF_015', isDeleted: false, isActive: true, limit: 100 },
          'generalKeyValueStore',
          { returnData: true },
        );

        const lobItems = lobResult?.items || [];
        const productList: Array<{ id: string; name: string }> = [];

        // 2. Fetch products under each Line of Business category store (parentKeyId = lob.id)
        for (const lob of lobItems) {
          try {
            const prodResult: any = await this.grpcValidator.verify(
              'masters',
              'ListGeneralKeyValueStoreAll',
              { parentKeyId: lob.id, isDeleted: false, isActive: true, limit: 100 },
              'generalKeyValueStore',
              { returnData: true },
            );

            for (const p of prodResult?.items || []) {
              productList.push({ id: p.id, name: p.keyName });
            }
          } catch {
            // ignore if this lob category has no direct child products
          }
        }

        const unique = Array.from(new Map(productList.map((p) => [p.id, p])).values());
        if (unique.length > 0) {
          this.cachedProducts = unique;
          return this.cachedProducts;
        }
      }
    } catch (err: any) {
      this.logger.warn(
        { action: 'GET_KNOWN_PRODUCTS_WARN', error: err?.message },
        'Could not dynamically fetch products from master',
      );
    }

    return this.cachedProducts;
  }

  private async getSubProductsForProduct(productId: string): Promise<Array<{ id: string; keyName: string }>> {
    if (!productId || productId === 'unspecified') {
      return [];
    }

    if (this.productSubProductsCache.has(productId)) {
      return this.productSubProductsCache.get(productId)!;
    }

    const subProductsList: Array<{ id: string; keyName: string }> = [];

    try {
      if (this.grpcValidator) {
        const result: any = await this.grpcValidator.verify(
          'masters',
          'ListGeneralKeyValueStoreAll',
          { parentKeyId: productId, isDeleted: false, isActive: true, limit: 100 },
          'generalKeyValueStore',
          { returnData: true },
        );

        const items = result?.items || [];
        for (const item of items) {
          // Check if this item has children (intermediate container, like Commercial having child subproducts)
          let hasChildren = false;
          try {
            const childResult: any = await this.grpcValidator.verify(
              'masters',
              'ListGeneralKeyValueStoreAll',
              { parentKeyId: item.id, isDeleted: false, isActive: true, limit: 100 },
              'generalKeyValueStore',
              { returnData: true },
            );
            const childItems = childResult?.items || [];
            if (childItems.length > 0) {
              hasChildren = true;
              for (const child of childItems) {
                subProductsList.push({ id: child.id, keyName: child.keyName });
              }
            }
          } catch {
            // ignore
          }

          if (!hasChildren) {
            subProductsList.push({ id: item.id, keyName: item.keyName });
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(
        { action: 'GET_SUBPRODUCTS_FOR_PRODUCT_WARN', productId, error: err?.message },
        `Could not dynamically fetch subproducts for product ${productId}`,
      );
    }

    const unique = Array.from(new Map(subProductsList.map((s) => [s.id, s])).values());
    if (unique.length > 0) {
      this.productSubProductsCache.set(productId, unique);
    }

    return unique;
  }

  private async getKvsRecord(id?: string | null): Promise<any | null> {
    if (!id || typeof id !== 'string' || id.trim().length === 0) {
      return null;
    }
    const cleanId = id.trim();
    if (this.kvsCache.has(cleanId)) {
      return this.kvsCache.get(cleanId);
    }

    try {
      if (this.grpcValidator) {
        const record = await this.grpcValidator.verify(
          'masters',
          'GetGeneralKeyValueStore',
          { id: cleanId },
          'generalKeyValueStore',
          { returnData: true },
        );
        if (record && record.id) {
          this.kvsCache.set(cleanId, record);
          return record;
        }
      }
    } catch (err: any) {
      this.logger.warn(
        { action: 'RESOLVE_KVS_WARN', id: cleanId, error: err?.message },
        `Could not resolve generalKeyValueStore for id ${cleanId}`,
      );
    }
    return null;
  }

  private async getChildKvsItems(parentKeyId: string): Promise<Array<any>> {
    try {
      if (this.grpcValidator && parentKeyId) {
        const result: any = await this.grpcValidator.verify(
          'masters',
          'ListGeneralKeyValueStoreAll',
          { parentKeyId, isDeleted: false, isActive: true, limit: 100 },
          'generalKeyValueStore',
          { returnData: true },
        );
        return result?.items || [];
      }
    } catch {
      // ignore
    }
    return [];
  }

  private async getInsurerCode(insurerId?: string | null): Promise<string | null> {
    if (!insurerId || typeof insurerId !== 'string' || insurerId.trim().length === 0) {
      return null;
    }
    try {
      if (this.grpcValidator) {
        const insurerRecord = await this.grpcValidator.verify(
          'masters',
          'GetInsurer',
          { id: insurerId.trim() },
          'generalInsurer',
          { returnData: true },
        );
        if (insurerRecord?.companyCode) {
          return insurerRecord.companyCode;
        }
      }
    } catch (err: any) {
      this.logger.warn(`Could not resolve insurer companyCode for id ${insurerId}: ${err?.message}`);
    }
    return null;
  }

  private async resolveProductAndSubProduct(p: any): Promise<{
    gProduct: { id: string; name: string };
    gSubProduct: { id: string; name: string };
  }> {
    let rawMetadata: any = {};
    if (p?.metadata) {
      if (typeof p.metadata === 'string') {
        try {
          rawMetadata = JSON.parse(p.metadata);
        } catch {
          rawMetadata = {};
        }
      } else if (typeof p.metadata === 'object') {
        rawMetadata = p.metadata;
      }
    }

    const rawSubId = p?.gSubProductId || rawMetadata?.gSubProductId || rawMetadata?.subProductId || null;
    const rawProdId = p?.gProductId || rawMetadata?.gProductId || rawMetadata?.productCategory || null;

    let subProductKvs: any = null;
    let productKvs: any = null;

    // 1. Dynamic lookup for sub-product from GeneralKeyValueStore
    if (rawSubId) {
      subProductKvs = await this.getKvsRecord(rawSubId);
    }

    // 2. Dynamic lookup for product from GeneralKeyValueStore (direct or via parent relation)
    const effectiveProdId = rawProdId || subProductKvs?.parentKeyId || subProductKvs?.parent?.id || null;
    if (effectiveProdId) {
      productKvs = await this.getKvsRecord(effectiveProdId);
      // If the resolved product has a parent that is a top product, move up to top product
      if (productKvs?.parentKeyId) {
        const parentProduct = await this.getKvsRecord(productKvs.parentKeyId);
        const knownProds = await this.getKnownProducts();
        if (parentProduct && knownProds.some((kp) => kp.id === parentProduct.id)) {
          productKvs = parentProduct;
        }
      }
    }

    let subProductId = subProductKvs?.id || (rawSubId ? String(rawSubId) : '');
    let subProductName = subProductKvs?.keyName || '';
    let productId = productKvs?.id || (effectiveProdId ? String(effectiveProdId) : '');
    let productName = productKvs?.keyName || subProductKvs?.parent?.keyName || subProductKvs?.category?.categoryName || '';

    // If subProduct has child items in Master DB, it is an intermediate container.
    // Dynamically resolve to the leaf child subproduct based on vehicleType / metadata!
    if (subProductKvs?.id) {
      const childItems = await this.getChildKvsItems(subProductKvs.id);
      if (childItems.length > 0) {
        const vType = String(rawMetadata?.vehicleType || '').toLowerCase();
        const pcv = childItems.find((s: any) => s.keyName.toLowerCase().includes('pcv') || s.keyName.toLowerCase().includes('passenger'));
        const mcv = childItems.find((s: any) => s.keyName.toLowerCase().includes('mcv') || s.keyName.toLowerCase().includes('misc'));
        const gcv = childItems.find((s: any) => s.keyName.toLowerCase().includes('gcv') || s.keyName.toLowerCase().includes('goods'));

        let matched: any = null;
        if ((vType.includes('passenger') || vType.includes('pcv') || vType.includes('bus') || vType.includes('taxi')) && pcv) {
          matched = pcv;
        } else if ((vType.includes('misc') || vType.includes('mcv') || vType.includes('special')) && mcv) {
          matched = mcv;
        } else if (gcv) {
          matched = gcv;
        } else {
          matched = childItems[0];
        }

        if (matched) {
          subProductId = matched.id;
          subProductName = matched.keyName;
        }
      }
    }

    // If product is Health or subproduct is Health, resolve dynamically to Health Product and Individual Health Product
    const isHealthProd =
      String(productName).toLowerCase().includes('health') ||
      String(rawProdId).toLowerCase().includes('health') ||
      String(subProductName).toLowerCase().includes('health') ||
      String(p?.insurerCode || '').toLowerCase().includes('health');

    if (isHealthProd) {
      const knownProds = await this.getKnownProducts();
      const healthProd = knownProds.find((prod) => prod.name.toLowerCase().includes('health'));
      if (healthProd) {
        productId = healthProd.id;
        productName = healthProd.name;
        const healthSubs = await this.getSubProductsForProduct(healthProd.id);
        const individualSub = healthSubs.find((s) => s.keyName.toLowerCase().includes('individual')) || healthSubs[0];
        if (individualSub) {
          subProductId = individualSub.id;
          subProductName = individualSub.keyName;
        }
      }
    }

    return {
      gProduct: {
        id: productId,
        name: productName,
      },
      gSubProduct: {
        id: subProductId,
        name: subProductName,
      },
    };
  }

  private async mapToResponse(item: any, success = true, message = 'Success'): Promise<any> {
    const { gProduct, gSubProduct } = await this.resolveProductAndSubProduct(item);
    const isDownloaded = Boolean(
      item?.policyDocumentUrl &&
      String(item.policyDocumentUrl).trim().length > 0 &&
      item.policyDocumentUrl !== '[object Object]',
    );
    const statusUpper = String(item?.proposalStatus || '').toUpperCase();
    const isPaymentSuccess =
      ['SUCCESS', 'CONVERTED_TO_POLICY', 'COMPLETED', 'PAYMENT_SUCCESS'].includes(statusUpper) ||
      Boolean(item?.policyNumber) ||
      isDownloaded;

    const isHealth =
      gProduct.name.toLowerCase().includes('health') ||
      String(item?.gProductId || '').toLowerCase().includes('health');

    const downloadWorkflowCode = isHealth
      ? 'HLTH_POLICY_DOWNLOAD_WF'
      : 'MTOR_POLICY_DOWNLOAD_WF';

    let metaObj: any = null;
    if (item?.metadata) {
      metaObj =
        typeof item.metadata === 'string'
          ? (() => {
              try {
                return JSON.parse(item.metadata);
              } catch {
                return null;
              }
            })()
          : item.metadata;
    }
    const policyUploadMeta = metaObj?.policyUpload || {};

    const uploadStatus = item?.policyUploadStatus || policyUploadMeta.status || null;
    const uploadResp = item?.policyUploadResponse || policyUploadMeta.response || null;
    const uploadErr = item?.policyUploadError || policyUploadMeta.error || null;
    const uploadRetry = item?.policyUploadRetryCount ?? policyUploadMeta.retryCount ?? 0;
    const uploadAttempt = item?.policyUploadAttemptedAt || policyUploadMeta.attemptedAt || null;

    return {
      id: item?.id,
      entityId: item?.entityId,
      instanceKey: item?.instanceKey,
      transactionId: item?.transactionId,
      orderId: item?.orderId,
      proposalNumber: item?.proposalNumber,
      policyNumber: item?.policyNumber,
      proposalStatus: isPaymentSuccess && statusUpper !== 'CONVERTED_TO_POLICY' ? 'SUCCESS' : item?.proposalStatus,
      insurerCode: item?.insurerCode,
      gProductId: item?.gProductId || gProduct.id,
      gSubProductId: item?.gSubProductId || gSubProduct.id,
      gProductName: gProduct.name,
      gSubProductName: gSubProduct.name,
      canDownloadPolicy: isPaymentSuccess && !isDownloaded,
      isPolicyDownloaded: isDownloaded,
      downloadWorkflowCode,
      variantId: item?.variantId,
      uwDecision: item?.uwDecision,
      uwRemarks: item?.uwRemarks,
      premiumAmount: item?.premiumAmount ? Number(item.premiumAmount) : 0,
      loadingAmount: item?.loadingAmount ? Number(item.loadingAmount) : 0,
      metadata: item?.metadata ? (typeof item.metadata === 'string' ? item.metadata : JSON.stringify(item.metadata)) : null,
      policyDocumentUrl: isDownloaded ? item?.policyDocumentUrl : null,
      policyUploadStatus: uploadStatus,
      policyUploadResponse: uploadResp ? (typeof uploadResp === 'string' ? uploadResp : JSON.stringify(uploadResp)) : null,
      policyUploadError: uploadErr,
      policyUploadRetryCount: uploadRetry,
      policyUploadAttemptedAt: uploadAttempt ? (uploadAttempt.toISOString ? uploadAttempt.toISOString() : String(uploadAttempt)) : null,
      createdAt: item?.createdAt ? (item.createdAt.toISOString ? item.createdAt.toISOString() : String(item.createdAt)) : null,
      updatedAt: item?.updatedAt ? (item.updatedAt.toISOString ? item.updatedAt.toISOString() : String(item.updatedAt)) : null,
      success,
      message,
    };
  }

  async createTransaction(payload: { meta?: any } & CreateProposalTransactionDto) {
    const { meta, ...dto } = payload;
    try {
      const creatorId =
        (meta?.createdBy && meta.createdBy !== 'system_webhook' ? meta.createdBy : null) ||
        (dto as any).createdBy ||
        (dto as any).userId ||
        meta?.createdBy ||
        'system';

      let prodId = dto.gProductId || (dto as any).g_product_id;
      let subProdId = dto.gSubProductId || (dto as any).g_sub_product;

      // 2. Resolve insurerCode dynamically from Masters
      let insCode = dto.insurerCode;
      const rawMeta =
        typeof dto.metadata === 'string'
          ? (() => { try { return JSON.parse(dto.metadata); } catch { return {}; } })()
          : (dto.metadata || {});
      const effectiveInsurerId = (dto as any).insurerId || (dto as any).gInsurerId || rawMeta.insurerId || rawMeta.gInsurerId;

      if ((!insCode || insCode === 'CM') && effectiveInsurerId) {
        const dynamicCode = await this.getInsurerCode(effectiveInsurerId);
        if (dynamicCode) {
          insCode = dynamicCode;
        }
      }

      const knownProds = await this.getKnownProducts();
      const healthProd = knownProds.find((prod) => prod.name.toLowerCase().includes('health'));
      const isHealth =
        (healthProd && prodId === healthProd.id) ||
        String(prodId || '').toLowerCase().includes('health') ||
        String(insCode || '').toLowerCase().includes('health');

      if (isHealth && healthProd) {
        prodId = healthProd.id;
        if (!subProdId) {
          const healthSubs = await this.getSubProductsForProduct(healthProd.id);
          const defaultSub = healthSubs.find((s) => s.keyName.toLowerCase().includes('individual')) || healthSubs[0];
          if (defaultSub) {
            subProdId = defaultSub.id;
          }
        }
      }

      const transaction = await this.repo.create<any, any>(
        'proposalTransaction',
        {
          ...dto,
          insurerCode: insCode,
          gProductId: prodId,
          gSubProductId: subProdId,
          createdBy: creatorId,
        },
      );

      const docUrl = transaction.policyDocumentUrl;
      if (
        docUrl &&
        typeof docUrl === 'string' &&
        docUrl.startsWith('http') &&
        docUrl !== '[object Object]'
      ) {
        const token = meta?.authorization || meta?.token || (dto as any)?.authToken;

        if (token) {
          const currentMeta =
            typeof transaction.metadata === 'string'
              ? (() => { try { return JSON.parse(transaction.metadata); } catch { return {}; } })()
              : { ...(transaction.metadata || {}) };
          if (!currentMeta.authToken) {
            currentMeta.authToken = token;
            this.repo
              .update<any, any>(
                'proposalTransaction',
                { id: transaction.id },
                { metadata: currentMeta },
              )
              .catch(() => {});
          }
        }

        this.policyUploadService
          .triggerPolicyUpload(transaction.id, docUrl, token)
          .then(() => {
            // Pick up and retry any past failed policies (e.g. from yesterday)
            return this.policyUploadProcessor.handleFailedPolicyUploads();
          })
          .catch((uploadErr) => {
            this.logger.error(
              { action: 'IMMEDIATE_POLICY_UPLOAD_ERROR', error: uploadErr.message },
              'Immediate OCR policy upload failed on create',
            );
            this.policyUploadProcessor.handleFailedPolicyUploads().catch(() => {});
          });
      }

      return await this.mapToResponse(transaction);
    } catch (error) {
      this.logger.error(
        { action: 'CREATE_PROPOSAL_TRANSACTION_ERROR', error: error.message, stack: error.stack },
        'Failed to create proposal transaction',
      );

      await this.auditHelper.log({
        entityTypeId: 'ProposalTransaction',
        actionDesc: 'CREATE',
        sourceService: 'insurelogist-svc',
        severity: 'ERROR',
        metadata: { error: error.message, stack: error.stack, payload: dto },
        requestId: meta?.requestId,
        correlationId: meta?.correlationId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
        performedByName: meta?.username,
        performedBy: meta?.createdBy,
        eventCategory: 'DOMAIN',
      }).catch((err) => this.logger.error({ action: 'AUDIT_LOG_FAILED', error: err.message }));

      throw error;
    }
  }

  async getTransaction(id?: string, transactionId?: string, meta?: any) {
    try {
      const where: any = { isDeleted: false };
      if (id) {
        where.id = id;
      } else if (transactionId) {
        where.OR = [
          { id: transactionId },
          { transactionId },
          { instanceKey: transactionId },
          { entityId: transactionId },
          { orderId: transactionId },
          { proposalNumber: transactionId },
          { policyNumber: transactionId },
        ];
      }

      const transaction = await this.repo.getModel('proposalTransaction').findFirst({
        where,
        orderBy: { createdAt: 'desc' },
      });

      if (!transaction) {
        return { success: false, message: 'Proposal transaction not found' };
      }

      return await this.mapToResponse(transaction);
    } catch (error) {
      this.logger.error(
        { action: 'GET_PROPOSAL_TRANSACTION_ERROR', error: error.message },
        'Error fetching proposal transaction',
      );
      throw error;
    }
  }

  async updateStatus(id: string, dto: UpdateProposalTransactionStatusDto, meta?: any) {
    try {
      const searchKey = id || dto.entityId;
      let existing: any = null;

      if (searchKey) {
        existing = await this.repo.getModel('proposalTransaction').findFirst({
          where: {
            isDeleted: false,
            OR: [
              { entityId: searchKey },
              { id: searchKey },
              { transactionId: searchKey },
              { instanceKey: searchKey },
              { orderId: searchKey },
              { proposalNumber: searchKey },
              { policyNumber: searchKey },
            ],
          },
          orderBy: { createdAt: 'desc' },
        });
      }

      if (!existing) {
        return { success: false, message: 'Proposal transaction not found' };
      }

      let existingMetadata: any = {};
      if (existing.metadata) {
        if (typeof existing.metadata === 'string') {
          try {
            existingMetadata = JSON.parse(existing.metadata);
          } catch {
            existingMetadata = { raw: existing.metadata };
          }
        } else if (typeof existing.metadata === 'object') {
          existingMetadata = existing.metadata;
        }
      }

      let updatedCreatedBy = existing.createdBy;
      if (
        (!existing.createdBy || existing.createdBy === 'system_webhook' || existing.createdBy === 'system') &&
        meta?.createdBy && meta.createdBy !== 'system_webhook' && meta.createdBy !== 'system'
      ) {
        updatedCreatedBy = meta.createdBy;
      }

      const finalMeta = dto.metadata ? { ...existingMetadata, ...dto.metadata } : { ...existingMetadata };
      if (dto.policyUploadStatus !== undefined) {
        finalMeta.policyUpload = {
          ...(finalMeta.policyUpload || {}),
          status: dto.policyUploadStatus,
          response: dto.policyUploadResponse !== undefined ? dto.policyUploadResponse : (finalMeta.policyUpload?.response || null),
          error: dto.policyUploadError !== undefined ? dto.policyUploadError : (finalMeta.policyUpload?.error || null),
          retryCount: dto.policyUploadRetryCount !== undefined ? dto.policyUploadRetryCount : (finalMeta.policyUpload?.retryCount || 0),
          attemptedAt: dto.policyUploadAttemptedAt ? (dto.policyUploadAttemptedAt.toISOString ? dto.policyUploadAttemptedAt.toISOString() : String(dto.policyUploadAttemptedAt)) : new Date().toISOString(),
        };
      }

      let prodId = dto.gProductId || (dto as any).g_product_id || existing.gProductId;
      let subProdId = dto.gSubProductId || (dto as any).g_sub_product || existing.gSubProductId;

      let insCode = dto.insurerCode || existing.insurerCode;
      const effectiveInsurerId = (dto as any).insurerId || (dto as any).gInsurerId || finalMeta.insurerId || finalMeta.gInsurerId;
      if ((!insCode || insCode === 'CM') && effectiveInsurerId) {
        const dynamicCode = await this.getInsurerCode(effectiveInsurerId);
        if (dynamicCode) {
          insCode = dynamicCode;
        }
      }

      const updateData: any = {
        proposalStatus: dto.proposalStatus || existing.proposalStatus,
        policyNumber: dto.policyNumber || existing.policyNumber,
        proposalNumber: dto.proposalNumber || existing.proposalNumber,
        orderId: dto.orderId || existing.orderId,
        transactionId: dto.transactionId || existing.transactionId,
        ...(insCode ? { insurerCode: insCode } : {}),
        policyDocumentUrl: dto.policyDocumentUrl !== undefined ? dto.policyDocumentUrl : existing.policyDocumentUrl,
        uwDecision: dto.uwDecision || existing.uwDecision,
        uwRemarks: dto.uwRemarks || existing.uwRemarks,
        premiumAmount: dto.premiumAmount !== undefined && dto.premiumAmount !== null ? dto.premiumAmount : existing.premiumAmount,
        loadingAmount: dto.loadingAmount !== undefined && dto.loadingAmount !== null ? dto.loadingAmount : existing.loadingAmount,
        metadata: finalMeta,
        gProductId: prodId,
        gSubProductId: subProdId,
        createdBy: updatedCreatedBy,
        updatedBy: (meta?.updatedBy && meta.updatedBy !== 'system_webhook' ? meta.updatedBy : null) || (meta?.createdBy && meta.createdBy !== 'system_webhook' ? meta.createdBy : null) || existing.updatedBy || 'system',
      };

      let updated: any;
      try {
        updated = await this.repo.update<any, any>(
          'proposalTransaction',
          { id: existing.id },
          {
            ...updateData,
            ...(dto.policyUploadStatus !== undefined ? { policyUploadStatus: dto.policyUploadStatus } : {}),
            ...(dto.policyUploadResponse !== undefined ? { policyUploadResponse: dto.policyUploadResponse } : {}),
            ...(dto.policyUploadError !== undefined ? { policyUploadError: dto.policyUploadError } : {}),
            ...(dto.policyUploadRetryCount !== undefined ? { policyUploadRetryCount: dto.policyUploadRetryCount } : {}),
            ...(dto.policyUploadAttemptedAt !== undefined ? { policyUploadAttemptedAt: dto.policyUploadAttemptedAt } : {}),
          },
        );
      } catch {
        updated = await this.repo.update<any, any>(
          'proposalTransaction',
          { id: existing.id },
          updateData,
        );
      }

      // Trigger immediate OCR Policy Upload if policyDocumentUrl is present and not already successfully uploaded
      const docUrl = updated.policyDocumentUrl;
      const isDocUrlValid =
        docUrl &&
        typeof docUrl === 'string' &&
        docUrl.startsWith('http') &&
        docUrl !== '[object Object]';
      const wasAlreadyUploaded =
        (existing.policyUploadStatus === 'SUCCESS' || existingMetadata?.policyUpload?.status === 'SUCCESS') &&
        existing.policyDocumentUrl === docUrl;

      if (isDocUrlValid && !wasAlreadyUploaded) {
        const token =
          meta?.authorization ||
          meta?.token ||
          (dto as any)?.authToken;

        if (token) {
          const currentMeta =
            typeof updated.metadata === 'string'
              ? (() => { try { return JSON.parse(updated.metadata); } catch { return {}; } })()
              : { ...(updated.metadata || {}) };
          if (!currentMeta.authToken) {
            currentMeta.authToken = token;
            this.repo
              .update<any, any>(
                'proposalTransaction',
                { id: updated.id },
                { metadata: currentMeta },
              )
              .catch(() => {});
          }
        }

        this.policyUploadService
          .triggerPolicyUpload(updated.id, docUrl, token)
          .then(() => {
            // Pick up and retry any past failed policies (e.g. from yesterday)
            return this.policyUploadProcessor.handleFailedPolicyUploads();
          })
          .catch((uploadErr) => {
            this.logger.error(
              { action: 'IMMEDIATE_POLICY_UPLOAD_ERROR', error: uploadErr.message },
              'Immediate OCR policy upload failed on update',
            );
            this.policyUploadProcessor.handleFailedPolicyUploads().catch(() => {});
          });
      }

      return await this.mapToResponse(updated);
    } catch (error) {
      this.logger.error(
        { action: 'UPDATE_PROPOSAL_STATUS_ERROR', error: error.message },
        'Failed to update proposal status',
      );
      throw error;
    }
  }

  async getJourneyDomainDetails(entityIds: string[], meta?: any) {
    if (!entityIds || !entityIds.length) {
      return { items: [], success: true, message: 'No entityIds provided' };
    }

    try {
      const [leads, proposals, payments, leadContacts, statuses] = await Promise.all([
        this.repo.findAll<any>('lead', {
          where: { id: { in: entityIds }, isDeleted: false },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            statusId: true,
            gProductId: true,
            gSubProductId: true,
            premiumAmount: true,
            createdBy: true,
          },
        }),
        this.repo.findAll<any>('proposalTransaction', {
          where: {
            OR: [
              { entityId: { in: entityIds } },
              { instanceKey: { in: entityIds } },
              { transactionId: { in: entityIds } },
              { orderId: { in: entityIds } },
            ],
            isDeleted: false,
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.repo.findAll<any>('paymentTransaction', {
          where: {
            OR: [
              { entityId: { in: entityIds } },
              { instanceKey: { in: entityIds } },
              { transactionId: { in: entityIds } },
              { orderId: { in: entityIds } },
            ],
            isDeleted: false,
          },
          orderBy: { createdAt: 'desc' },
        }),
        this.repo.findAll<any>('contact', {
          where: { entityId: { in: entityIds }, isDeleted: false },
        }),
        this.repo.findAll<any>('keyValueStore', {
          where: { isDeleted: false },
          select: { id: true, keyName: true },
        }),
      ]);

      const statusMap = new Map((statuses || []).map((s: any) => [s.id, s.keyName]));

      const items = await Promise.all(
        entityIds.map(async (entityId) => {
          const lead = (leads || []).find((l: any) => l.id === entityId);
          const entityContacts = (leadContacts || []).filter((c: any) => c.entityId === entityId);
          const mobileContact = entityContacts.find(
            (c: any) => c.contactType === 'mobile' || c.contactType === 'phone',
          );
          const emailContact = entityContacts.find((c: any) => c.contactType === 'email');

          const matchingProposals = (proposals || []).filter(
            (p: any) =>
              p.entityId === entityId ||
              p.instanceKey === entityId ||
              p.transactionId === entityId ||
              p.orderId === entityId,
          );
          const entityProposals = await Promise.all(
            matchingProposals.map((p: any) => this.mapToResponse(p)),
          );

          const entityPayments = (payments || [])
            .filter(
              (pm: any) =>
                pm.entityId === entityId ||
                pm.instanceKey === entityId ||
                pm.transactionId === entityId ||
                pm.orderId === entityId,
            )
            .map((pm: any) => ({
              id: pm.id,
              orderId: pm.orderId || '',
              transactionId: pm.transactionId || undefined,
              amount: pm.amount ? Number(pm.amount) : 0,
              paymentStatus: pm.paymentStatus || 'INITIATED',
              gateway: pm.paymentGateway || undefined,
              metadata: pm.metadata ? JSON.stringify(pm.metadata) : undefined,
              createdAt: pm.createdAt ? pm.createdAt.toISOString() : '',
              updatedAt: pm.updatedAt ? pm.updatedAt.toISOString() : '',
              success: true,
              message: 'Success',
            }));

          return {
            entityId,
            lead: lead
              ? {
                id: lead.id,
                firstName: lead.firstName,
                lastName: lead.lastName,
                mobile: mobileContact?.value || undefined,
                email: emailContact?.value || undefined,
                statusName: lead.statusId ? statusMap.get(lead.statusId) : undefined,
                gProductId: lead.gProductId || undefined,
                gSubProductId: lead.gSubProductId || undefined,
                gSubProductName: lead.gSubProductId ? statusMap.get(lead.gSubProductId) : undefined,
                premiumAmount: lead.premiumAmount ? Number(lead.premiumAmount) : undefined,
                createdBy: lead.createdBy || undefined,
                agentName: lead.createdBy || undefined,
                user_name: lead.createdBy || undefined,
              }
              : undefined,
            proposals: entityProposals,
            payments: entityPayments,
          };
        }),
      );

      return { items, success: true, message: 'Journey domain details fetched successfully' };
    } catch (error) {
      this.logger.error(
        { action: 'GET_JOURNEY_DOMAIN_DETAILS_ERROR', error: error.message },
        'Failed to fetch journey domain details',
      );
      return { items: [], success: false, message: error.message };
    }
  }

  async getProposalDashboardStats(query?: { userId?: string; gProductId?: string }) {
    try {
      const whereDownloaded: any = {
        isDeleted: false,
        AND: [
          { policyDocumentUrl: { not: null } },
          { policyDocumentUrl: { not: '' } },
        ],
      };

      const wherePaymentSuccess: any = {
        isDeleted: false,
        OR: [
          { proposalStatus: { in: ['SUCCESS', 'CONVERTED_TO_POLICY', 'COMPLETED', 'PAYMENT_SUCCESS'] } },
          { policyNumber: { not: null } },
          { policyDocumentUrl: { not: null } },
        ],
      };

      const whereTotalPolicies: any = {
        isDeleted: false,
        OR: [
          { policyNumber: { not: null } },
          { policyDocumentUrl: { not: null } },
          { proposalStatus: { in: ['SUCCESS', 'CONVERTED_TO_POLICY', 'COMPLETED', 'PAYMENT_SUCCESS'] } },
        ],
      };

      const knownProducts = await this.getKnownProducts();
      const healthProduct = knownProducts.find((p) => p.name.toLowerCase().includes('health'));
      const healthSubs = healthProduct ? await this.getSubProductsForProduct(healthProduct.id) : [];
      const individualHealthSub = healthSubs.find((s) => s.keyName.toLowerCase().includes('individual')) || healthSubs[0];

      const motorProduct = knownProducts.find((p) => p.name.toLowerCase().includes('motor'));
      const motorSubs = motorProduct ? await this.getSubProductsForProduct(motorProduct.id) : [];

      if (query?.userId && query.userId !== 'system') {
        whereDownloaded.createdBy = query.userId;
        wherePaymentSuccess.createdBy = query.userId;
        whereTotalPolicies.createdBy = query.userId;
      }
      if (query?.gProductId) {
        const selectedProd = knownProducts.find((p) => p.id === query.gProductId);
        const isHealthFilter = selectedProd && selectedProd.name.toLowerCase().includes('health');

        let prodMatch: any = { gProductId: query.gProductId };
        if (isHealthFilter && selectedProd) {
          const subIds = healthSubs.map((s) => s.id);
          prodMatch = {
            OR: [
              { gProductId: query.gProductId },
              ...(subIds.length > 0 ? [{ gSubProductId: { in: subIds } }] : []),
            ],
          };
        }

        whereDownloaded.AND = [...(whereDownloaded.AND || []), prodMatch];
        wherePaymentSuccess.AND = [...(wherePaymentSuccess.AND || []), prodMatch];
        whereTotalPolicies.AND = [...(whereTotalPolicies.AND || []), prodMatch];
      }

      const [successfulPaymentsCount, downloadedCount, totalPoliciesCount, totalProposals, premiumSum, recent, allActiveRecords] =
        await Promise.all([
          this.repo.getModel('proposalTransaction').count({
            where: wherePaymentSuccess,
          }),
          this.repo.getModel('proposalTransaction').count({
            where: whereDownloaded,
          }),
          this.repo.getModel('proposalTransaction').count({
            where: whereTotalPolicies,
          }),
          this.repo.getModel('proposalTransaction').count({
            where: {
              isDeleted: false,
              ...(query?.userId && query.userId !== 'system' ? { createdBy: query.userId } : {}),
              ...(query?.gProductId
                ? (() => {
                    const selectedProd = knownProducts.find((p) => p.id === query.gProductId);
                    const isHealthFilter = selectedProd && selectedProd.name.toLowerCase().includes('health');
                    if (isHealthFilter && selectedProd) {
                      const subIds = healthSubs.map((s) => s.id);
                      return {
                        OR: [
                          { gProductId: query.gProductId },
                          ...(subIds.length > 0 ? [{ gSubProductId: { in: subIds } }] : []),
                        ],
                      };
                    }
                    return { gProductId: query.gProductId };
                  })()
                : {}),
            },
          }),
          this.repo.getModel('proposalTransaction').aggregate({
            where: wherePaymentSuccess,
            _sum: {
              premiumAmount: true,
            },
          }),
          this.repo.getModel('proposalTransaction').findMany({
            where: wherePaymentSuccess,
            select: {
              id: true,
              entityId: true,
              instanceKey: true,
              transactionId: true,
              orderId: true,
              proposalNumber: true,
              policyNumber: true,
              proposalStatus: true,
              insurerCode: true,
              gProductId: true,
              gSubProductId: true,
              variantId: true,
              uwDecision: true,
              uwRemarks: true,
              premiumAmount: true,
              loadingAmount: true,
              metadata: true,
              policyDocumentUrl: true,
              policyUploadStatus: true,
              policyUploadResponse: true,
              policyUploadError: true,
              policyUploadRetryCount: true,
              policyUploadAttemptedAt: true,
              createdAt: true,
              updatedAt: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 10,
          }),
          this.repo.getModel('proposalTransaction').findMany({
            where: {
              isDeleted: false,
              ...(query?.userId && query.userId !== 'system' ? { createdBy: query.userId } : {}),
              ...(query?.gProductId
                ? query.gProductId === '286e0c4f-47b5-41e6-a841-d780cf7c1edd'
                  ? {
                      OR: [
                        { gProductId: '286e0c4f-47b5-41e6-a841-d780cf7c1edd' },
                        { gSubProductId: '1253ba76-eaa7-48c3-9c17-0c664757d97e' },
                      ],
                    }
                  : { gProductId: query.gProductId }
                : {}),
            },
            select: {
              gProductId: true,
              gSubProductId: true,
              proposalStatus: true,
              policyNumber: true,
              policyDocumentUrl: true,
              premiumAmount: true,
              metadata: true,
              insurerCode: true,
            },
          }),
        ]);

      // Calculate product-wise and subproduct-wise breakdown
      const productMap = new Map<string, {
        gProductId: string;
        gProductName: string;
        totalProposalsCount: number;
        totalPoliciesCount: number;
        downloadedPoliciesCount: number;
        totalPremiumAmount: number;
        subProductMap: Map<string, {
          gSubProductId: string;
          gSubProductName: string;
          gProductId: string;
          gProductName: string;
          totalProposalsCount: number;
          totalPoliciesCount: number;
          downloadedPoliciesCount: number;
          totalPremiumAmount: number;
        }>;
      }>();

      // Pre-initialize known products and their subproducts with 0 counts
      const productsToInit = query?.gProductId
        ? knownProducts.filter((p) => p.id === query.gProductId)
        : knownProducts;

      for (const p of productsToInit) {
        const subMap = new Map<string, any>();
        const knownSubs = await this.getSubProductsForProduct(p.id);

        for (const sub of knownSubs) {
          subMap.set(sub.id, {
            gSubProductId: sub.id,
            gSubProductName: sub.keyName,
            gProductId: p.id,
            gProductName: p.name,
            totalProposalsCount: 0,
            totalPoliciesCount: 0,
            downloadedPoliciesCount: 0,
            totalPremiumAmount: 0,
          });
        }

        productMap.set(p.id, {
          gProductId: p.id,
          gProductName: p.name,
          totalProposalsCount: 0,
          totalPoliciesCount: 0,
          downloadedPoliciesCount: 0,
          totalPremiumAmount: 0,
          subProductMap: subMap,
        });
      }

      for (const r of allActiveRecords || []) {
        let prodId = r.gProductId || 'unspecified';
        let subId = r.gSubProductId || 'unspecified';

        let meta: any = r.metadata;
        if (typeof meta === 'string') {
          try {
            meta = JSON.parse(meta);
          } catch {
            meta = {};
          }
        }

        // Check metadata for prodId / subId if missing
        if (prodId === 'unspecified') {
          if (meta?.gProductId) prodId = meta.gProductId;
          else if (meta?.productCategory) prodId = meta.productCategory;
        }
        if (subId === 'unspecified') {
          if (meta?.gSubProductId) subId = meta.gSubProductId;
          else if (meta?.subProductId) subId = meta.subProductId;
        }

        // Dynamic Health Product mapping
        const isHealth =
          (healthProduct && (prodId === healthProduct.id || String(meta?.gProductId || '').toLowerCase() === healthProduct.id.toLowerCase())) ||
          (individualHealthSub && subId === individualHealthSub.id) ||
          healthSubs.some((s) => s.id === subId) ||
          String(prodId).toLowerCase().includes('health') ||
          String(meta?.productCategory || '').toLowerCase().includes('health') ||
          String(r.insurerCode || '').toLowerCase().includes('health') ||
          String(meta?.planName || '').toLowerCase().includes('health');

        if (isHealth && healthProduct) {
          prodId = healthProduct.id;
          subId = individualHealthSub ? individualHealthSub.id : subId;
        }

        // If subId is not already a leaf subproduct under motor, remap dynamically to child subproduct based on vehicleType
        const isKnownMotorSub = motorSubs.some((s) => s.id === subId);
        if (!isKnownMotorSub && motorSubs.length > 0 && (meta?.vehicleType || r.insurerCode)) {
          const vType = String(meta?.vehicleType || '').toLowerCase();
          const pcv = motorSubs.find((s) => s.keyName.toLowerCase().includes('pcv') || s.keyName.toLowerCase().includes('passenger'));
          const mcv = motorSubs.find((s) => s.keyName.toLowerCase().includes('mcv') || s.keyName.toLowerCase().includes('misc'));
          const gcv = motorSubs.find((s) => s.keyName.toLowerCase().includes('gcv') || s.keyName.toLowerCase().includes('goods'));

          if ((vType.includes('passenger') || vType.includes('pcv') || vType.includes('bus') || vType.includes('taxi')) && pcv) {
            subId = pcv.id;
          } else if ((vType.includes('misc') || vType.includes('mcv') || vType.includes('special')) && mcv) {
            subId = mcv.id;
          } else if (gcv) {
            subId = gcv.id;
          }
        }

        if (!productMap.has(prodId)) {
          const prodObj = knownProducts.find((p) => p.id === prodId);
          productMap.set(prodId, {
            gProductId: prodId,
            gProductName: prodObj?.name || (healthProduct && prodId === healthProduct.id ? healthProduct.name : ''),
            totalProposalsCount: 0,
            totalPoliciesCount: 0,
            downloadedPoliciesCount: 0,
            totalPremiumAmount: 0,
            subProductMap: new Map(),
          });
        }

        const prodEntry = productMap.get(prodId)!;
        prodEntry.totalProposalsCount++;

        if (!prodEntry.subProductMap.has(subId)) {
          prodEntry.subProductMap.set(subId, {
            gSubProductId: subId,
            gSubProductName:
              individualHealthSub && subId === individualHealthSub.id
                ? individualHealthSub.keyName
                : subId === 'unspecified'
                ? 'General Subproduct'
                : '',
            gProductId: prodId,
            gProductName: prodEntry.gProductName || (healthProduct && prodId === healthProduct.id ? healthProduct.name : ''),
            totalProposalsCount: 0,
            totalPoliciesCount: 0,
            downloadedPoliciesCount: 0,
            totalPremiumAmount: 0,
          });
        }

        const subEntry = prodEntry.subProductMap.get(subId)!;
        subEntry.totalProposalsCount++;

        const isDownloaded = Boolean(
          r.policyDocumentUrl &&
          String(r.policyDocumentUrl).trim().length > 0 &&
          r.policyDocumentUrl !== '[object Object]'
        );

        const isPolicy =
          ['SUCCESS', 'CONVERTED_TO_POLICY', 'COMPLETED', 'PAYMENT_SUCCESS'].includes(
            String(r.proposalStatus || '').toUpperCase()
          ) ||
          Boolean(r.policyNumber) ||
          isDownloaded;

        if (isPolicy) {
          prodEntry.totalPoliciesCount++;
          prodEntry.totalPremiumAmount += Number(r.premiumAmount || 0);

          subEntry.totalPoliciesCount++;
          subEntry.totalPremiumAmount += Number(r.premiumAmount || 0);
        }

        if (isDownloaded) {
          prodEntry.downloadedPoliciesCount++;
          subEntry.downloadedPoliciesCount++;
        }
      }

      const allSubProductWiseCounts: any[] = [];

      const productWiseCounts = await Promise.all(
        Array.from(productMap.values()).map(async (prodItem) => {
          if (!prodItem.gProductName) {
            if (prodItem.gProductId && prodItem.gProductId !== 'unspecified') {
              const kvs = await this.getKvsRecord(prodItem.gProductId);
              prodItem.gProductName = kvs?.keyName || 'General Product';
            } else {
              prodItem.gProductName = 'General Product';
            }
          }

          const subProducts = await Promise.all(
            Array.from(prodItem.subProductMap.values()).map(async (subItem: any) => {
              if (!subItem.gSubProductName) {
                if (subItem.gSubProductId && subItem.gSubProductId !== 'unspecified') {
                  const subKvs = await this.getKvsRecord(subItem.gSubProductId);
                  subItem.gSubProductName = subKvs?.keyName || 'General Subproduct';
                } else {
                  subItem.gSubProductName = 'General Subproduct';
                }
              }
              subItem.gProductName = prodItem.gProductName;
              return subItem;
            })
          );

          // Keep only valid leaf subproducts (intermediate parent containers were already resolved to child leaf nodes)
          const validSubProducts = subProducts.filter(
            (subItem: any) => subItem.gSubProductId !== 'unspecified'
          );

          delete (prodItem as any).subProductMap;
          (prodItem as any).subProducts = validSubProducts;
          allSubProductWiseCounts.push(...validSubProducts);

          return prodItem;
        })
      );

      // Map recent policies including proposal metadata
      const recentPolicies = await Promise.all(
        (recent || []).map(async (p: any) => {
          return await this.mapToResponse(p);
        })
      );

      return {
        success: true,
        successfulPaymentsCount,
        downloadedPoliciesCount: downloadedCount,
        pendingDownloadPoliciesCount: Math.max(0, successfulPaymentsCount - downloadedCount),
        totalPoliciesCount,
        totalProposalsCount: totalProposals,
        totalPremiumAmount: Number(premiumSum?._sum?.premiumAmount || 0),
        productWiseCounts,
        subProductWiseCounts: allSubProductWiseCounts,
        recentPolicies,
        message: 'Proposal dashboard stats fetched successfully',
      };
    } catch (error: any) {
      this.logger.error(
        { action: 'GET_PROPOSAL_DASHBOARD_STATS_ERROR', error: error.message },
        'Failed to fetch proposal dashboard stats',
      );
      return {
        success: false,
        successfulPaymentsCount: 0,
        downloadedPoliciesCount: 0,
        pendingDownloadPoliciesCount: 0,
        totalPoliciesCount: 0,
        totalProposalsCount: 0,
        totalPremiumAmount: 0,
        productWiseCounts: [],
        subProductWiseCounts: [],
        recentPolicies: [],
        message: error.message,
      };
    }
  }

  async getAllPolicies(query?: GetAllPoliciesDto) {
    try {
      const page = Math.max(1, Number(query?.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(query?.limit) || 10));
      const skip = (page - 1) * limit;

      const where: any = {
        isDeleted: false,
      };

      // Filter by User / Creator if provided
      if (query?.userId && query.userId !== 'system') {
        where.createdBy = query.userId;
      }

      // Filter by Product if provided
      if (query?.gProductId) {
        where.gProductId = query.gProductId;
      }

      // Filter by SubProduct if provided
      if (query?.gSubProductId) {
        const knownProds = await this.getKnownProducts();
        const healthProd = knownProds.find((p) => p.name.toLowerCase().includes('health'));
        const healthSubs = healthProd ? await this.getSubProductsForProduct(healthProd.id) : [];
        const isHealthSubFilter =
          healthSubs.some((s) => s.id === query.gSubProductId) ||
          String(query.gSubProductId).trim().toLowerCase().includes('health');

        if (isHealthSubFilter && healthProd) {
          where.OR = [
            { gSubProductId: query.gSubProductId },
            { gProductId: healthProd.id },
            ...healthSubs.map((s) => ({ gSubProductId: s.id })),
          ];
        } else {
          // If query.gSubProductId is an intermediate parent container, dynamically include all its child leaf subproducts
          const containerChildren = await this.getChildKvsItems(query.gSubProductId);
          if (containerChildren.length > 0) {
            where.gSubProductId = {
              in: [query.gSubProductId, ...containerChildren.map((c: any) => c.id)],
            };
          } else {
            where.gSubProductId = query.gSubProductId;
          }
        }
      }

      // Filter by Date range
      if (query?.startDate || query?.endDate) {
        where.createdAt = {};
        if (query.startDate) {
          where.createdAt.gte = new Date(query.startDate);
        }
        if (query.endDate) {
          where.createdAt.lte = new Date(query.endDate);
        }
      }

      // Base policy criteria: has policyNumber, policyDocumentUrl, or successful proposalStatus
      const basePolicyCriteria = {
        OR: [
          { proposalStatus: { in: ['SUCCESS', 'CONVERTED_TO_POLICY', 'COMPLETED', 'PAYMENT_SUCCESS'] } },
          { policyNumber: { not: null } },
          { policyDocumentUrl: { not: null } },
        ],
      };

      const statusUpper = String(query?.status || '').toUpperCase();

      if (query?.isDownloaded === true || (query as any)?.isDownloaded === 'true' || statusUpper === 'DOWNLOADED') {
        where.AND = [
          ...(where.AND || []),
          { policyDocumentUrl: { not: null } },
          { policyDocumentUrl: { not: '' } },
          { policyDocumentUrl: { not: '[object Object]' } },
        ];
      } else if (query?.isDownloaded === false || (query as any)?.isDownloaded === 'false' || statusUpper === 'PENDING_DOWNLOAD') {
        where.AND = [
          ...(where.AND || []),
          basePolicyCriteria,
          {
            OR: [
              { policyDocumentUrl: null },
              { policyDocumentUrl: '' },
              { policyDocumentUrl: '[object Object]' },
            ],
          },
        ];
      } else if (statusUpper === 'POLICY' || statusUpper === 'POLICIES') {
        where.AND = [
          ...(where.AND || []),
          basePolicyCriteria,
        ];
      } else if (statusUpper && statusUpper !== 'ALL' && statusUpper !== 'ALL_POLICIES') {
        where.proposalStatus = query?.status;
      }

      // Filter by search keyword (proposalNumber, policyNumber, entityId, transactionId, orderId, insurerCode)
      if (query?.search && typeof query.search === 'string' && query.search.trim().length > 0) {
        const term = query.search.trim();
        const searchCondition = {
          OR: [
            { proposalNumber: { contains: term, mode: 'insensitive' } },
            { policyNumber: { contains: term, mode: 'insensitive' } },
            { entityId: { contains: term, mode: 'insensitive' } },
            { transactionId: { contains: term, mode: 'insensitive' } },
            { orderId: { contains: term, mode: 'insensitive' } },
            { insurerCode: { contains: term, mode: 'insensitive' } },
          ],
        };
        where.AND = [...(where.AND || []), searchCondition];
      }

      const [totalCount, records] = await Promise.all([
        this.repo.getModel('proposalTransaction').count({ where }),
        this.repo.getModel('proposalTransaction').findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip,
          take: limit,
        }),
      ]);

      // Trigger non-blocking check to retry any past failed policies in the background
      this.policyUploadProcessor.handleFailedPolicyUploads().catch(() => {});

      const policies = await Promise.all(
        (records || []).map((r: any) => this.mapToResponse(r))
      );

      return {
        success: true,
        message: 'Policies fetched successfully',
        totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit) || 1,
        policies,
      };
    } catch (error: any) {
      this.logger.error(
        { action: 'GET_ALL_POLICIES_ERROR', error: error.message, stack: error.stack },
        'Failed to fetch all policies',
      );
      return {
        success: false,
        message: error.message || 'Failed to fetch policies',
        totalCount: 0,
        page: Number(query?.page) || 1,
        limit: Number(query?.limit) || 10,
        totalPages: 0,
        policies: [],
      };
    }
  }
}



