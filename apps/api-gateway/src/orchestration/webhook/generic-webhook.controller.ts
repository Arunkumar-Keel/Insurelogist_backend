import { Controller, Post, Body, Param, Headers, UnauthorizedException, Logger, HttpCode, SetMetadata } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiParam, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { WebhookService } from './webhook.service';
import { WebhookAuthDto } from './dto/webhook.dto';
import { CryptoTransformService, ResponseFactory } from '@app/shared';
import { ConfigService } from '@nestjs/config';

@ApiTags('Generic Webhook')
@Controller('webhook')
export class GenericWebhookController {
  private readonly logger = new Logger(GenericWebhookController.name);

  constructor(
    private readonly webhookService: WebhookService,
    private readonly cryptoTransform: CryptoTransformService,
    private readonly configService: ConfigService,
  ) { }

  @Post(':insurerCode/auth')
  @HttpCode(200)
  @ApiOperation({ summary: 'Webhook Token Generation for specific Provider strategy' })
  @ApiParam({ name: 'insurerCode', description: 'Code mapping to the insurer e.g. GHI, GALAXY' })
  @ApiResponse({
    status: 200,
    description: 'Authentication successful - Returns JWT token for callback authorization'
  })
  async authenticate(
    @Param('insurerCode') insurerCode: string,
    @Body() payload: WebhookAuthDto
  ) {
    const result = await this.webhookService.authenticateProvider(insurerCode, payload);
    return ResponseFactory.success(result, 'Authentication successful');
  }

  @Post(':insurerCode/:eventType/callback')
  @ApiOperation({ summary: 'Generic consumer for webhook payload callbacks to orchestrator' })
  @ApiBearerAuth('webhook-auth')
  @ApiBody({
    description: 'JSON payload from the insurer webhook',
    type: Object,
    examples: {
      ghi_example: {
        value: {
          transactionId: "TXN_12345",
          status: "SUCCESS",
          amount: 5000
        }
      }
    }
  })
  @ApiParam({ name: 'insurerCode', description: 'Code mapping to the insurer e.g. GHI, GALAXY' })
  @ApiParam({ name: 'eventType', description: 'The type of event (e.g. PAYMENT, KYC, DOCUMENT)' })
  @ApiResponse({
    status: 200,
    description: 'Callback processed successfully and handed off to orchestration'
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid Bearer token'
  })
  @SetMetadata('bypassResponseInterceptor', true)
  @HttpCode(200)
  async processCallback(
    @Param('insurerCode') insurerCode: string,
    @Param('eventType') eventType: string,
    @Headers() headers: Record<string, string>,
    @Body() payload: any
  ) {
    const authHeader = headers['authorization'] || headers['Authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Bearer token authorization header');
    }

    const token = authHeader.split(' ')[1];

    try {
      const secret = this.configService.get<string>('WEBHOOK_JWT_SECRET') || 'your-secret-key';
      this.cryptoTransform.jwtVerify(token, secret);
      this.logger.debug(`Successfully verified webhook JWT for ${insurerCode} [${eventType}]`);
    } catch (error) {
      this.logger.warn(`Webhook JWT verification failed for ${insurerCode} [${eventType}]: ${error.message}`);
      throw new UnauthorizedException('Invalid or expired authentication token');
    }

    return await this.webhookService.handleCallback(insurerCode, payload, eventType);
  }
}
