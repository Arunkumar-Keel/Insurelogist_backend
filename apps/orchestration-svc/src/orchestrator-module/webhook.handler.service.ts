import { Injectable, Logger } from '@nestjs/common';
import { CryptoTransformService } from '@app/shared';
import { DynamicGrpcValidationService } from '@app/shared/grpc/validation/dynamic-grpc-validation.service';
import { ResponseFactory } from '@app/shared';
import { WorkflowOrchestratorService } from './orchestrator.service';

@Injectable()
export class WebhookHandlerService {
  private readonly logger = new Logger(WebhookHandlerService.name);

  constructor(
    private readonly cryptoTransform: CryptoTransformService,
    private readonly grpcValidator: DynamicGrpcValidationService,
    private readonly orchestratorService: WorkflowOrchestratorService,
  ) { }

  /**
   * Handle Webhook Authentication - 100% Dynamic Version
   */
  async authenticateWebhook(insurerCode: string, payload: any): Promise<any> {
    this.logger.log(`Dynamic Auth Request for: ${insurerCode}`);

    if (!payload.email && !payload.username && !payload.pwd && !payload.password) {
      return { success: false, message: 'Missing credentials in payload' };
    }

    try {
      // 1. Find the Security Registry for this insurer by Code convention
      const authCode = `${insurerCode.toUpperCase()}_WEBHOOK_AUTH`;
      const registryResponse = await this.grpcValidator.verify(
        'api_engine',
        'ListApiRegistry',
        { searchTerm: authCode, isActive: true },
        'security registry',
        { returnData: true }
      );

      const registry = registryResponse?.items?.find((item: any) => item.code === authCode);
      if (!registry) {
        this.logger.error(`No security registry found with code: ${authCode}`);
        return { success: false, message: `Inbound auth not configured for ${insurerCode}` };
      }

      // 2. Fetch Auth Config for this registry
      const authConfigs = await this.grpcValidator.verify(
        'api_engine',
        'ListApiAuthenticationConfigs',
        { apiRegistryId: registry.id, isActive: true },
        'auth configs',
        { returnData: true }
      );

      const config = authConfigs?.items?.[0];
      if (!config) {
        return { success: false, message: 'Auth credentials not found in registry' };
      }

      // 3. Parse credentials and transformation rules
      const staticCreds = JSON.parse(config.staticCredentials || '{}');
      const encryptionConfig = JSON.parse(config.encryptionConfig || '{}');

      // 4. Apply dynamic transformations to incoming payload
      const incomingEmail = payload.email || payload.username;
      const incomingPwd = payload.pwd || payload.password;

      const transformedEmail = this.applyDynamicTransform(incomingEmail, encryptionConfig.usernameTransform);
      const transformedPwd = this.applyDynamicTransform(incomingPwd, encryptionConfig.passwordTransform);

      // 5. Verify
      const expectedEmail = staticCreds.email || staticCreds.username;
      const expectedPwd = staticCreds.pwd || staticCreds.password;

      if (transformedEmail === expectedEmail && transformedPwd === expectedPwd) {
        this.logger.log(`Inbound auth successful for ${insurerCode}`);

        const jwtSecret = process.env.WEBHOOK_JWT_SECRET || 'secret';
        const token = this.cryptoTransform.jwtSign(
          {
            insurerCode,
            type: 'webhook_session',
            registryId: registry.id
          },
          { secret: jwtSecret, expiresIn: '1h' } as any
        );

        return {
          success: true,
          message: 'Authentication successful',
          data: JSON.stringify({
            access_token: token,
            token_type: 'Bearer',
            expires_in: 3600
          })
        };
      }

      this.logger.warn(`Auth failed for ${insurerCode}: Credential mismatch`);
      return { success: false, message: 'Invalid credentials' };

    } catch (error) {
      this.logger.error(`Auth Error: ${error.message}`);
      return { success: false, message: `Authentication process failed: ${error.message}` };
    }
  }

  /**
   * Applies transformation rules stored in the DB (e.g. "BASE64_ROT47_BASE64")
   */
  private applyDynamicTransform(value: string, transformRule: string): string {
    if (!value || !transformRule || transformRule === 'NONE') return value;

    let result = value;
    const steps = transformRule.split('_');

    for (const step of steps) {
      try {
        if (step === 'BASE64') result = this.cryptoTransform.base64Decode(result);
        if (step === 'ROT47') result = this.cryptoTransform.rot47(result);
      } catch (err) {
        this.logger.error(`Transform failed at step ${step}: ${err.message}`);
        return value;
      }
    }
    return result;
  }

  /**
   * Handle Webhook Callback
   */
  async handleWebhookCallback(insurerCode: string, payload: any, eventType?: string): Promise<any> {
    const normalizedInsurer = insurerCode.toUpperCase();
    const normalizedEvent = eventType ? eventType.toUpperCase() : 'GENERIC';

    this.logger.log(`Handling webhook callback for: ${normalizedInsurer} [${normalizedEvent}]`);

    try {
      // 1. Resolve dynamic workflow code based on insurer and event type
      // const workflowCode = `${normalizedInsurer}_${normalizedEvent}_CALLBACK_WF`;

      // // 2. Map Entity Type based on Event Type convention
      // let entityTypeId = 'ORDER'; // fallback
      // if (normalizedEvent === 'KYC') entityTypeId = 'PROPOSAL';
      // if (normalizedEvent === 'DOCUMENT') entityTypeId = 'CUSTOMER';
      // if (normalizedEvent.includes('PAYMENT')) entityTypeId = 'ORDER';

      // const orderId = payload.orderId || payload.referenceId || payload.transactionId;

      // const response = await this.orchestratorService.createExecuteWorkFlow({
      //   workflowCode,
      //   entityId: orderId,
      //   entityTypeId,
      //   insurerId: normalizedInsurer,
      //   workFlowInPut: JSON.stringify({
      //     insurerCode: normalizedInsurer,
      //     eventType: normalizedEvent,
      //     webhookPayload: payload,
      //     triggeredAt: new Date().toISOString()
      //   })
      // });

      return {
        success: true,
        message: 'Webhook callback processed',
        data: JSON.stringify({
          responseCode: "200",
          responseMessage: "Success"
        })
      };
    } catch (error) {
      this.logger.error(`Webhook callback handling failed: ${error.message}`);
      return {
        success: false,
        message: 'Failed to process webhook callback',
        error: { code: 'CALLBACK_ERROR', message: error.message }
      };
    }
  }
}
