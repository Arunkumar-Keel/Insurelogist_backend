import { Controller, Post, Body, Param, Headers, UnauthorizedException, Logger, HttpCode, SetMetadata, Res } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiParam, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { WebhookService } from './webhook.service';
import { WebhookAuthDto } from './dto/webhook.dto';
import { CryptoTransformService, ResponseFactory } from '@app/shared';
import { ConfigService } from '@nestjs/config';
import * as express from 'express';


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

  @Post(':insurerCode/payment/callback')
  @SetMetadata('bypassResponseInterceptor', true)
  @HttpCode(200)
  @ApiOperation({ summary: 'Provider payment redirect callback handler' })
  async handlePaymentCallback(
    @Param('insurerCode') insurerCode: string,
    @Body() body: any,
    @Res() res: express.Response,
  ) {
    try {
      this.logger.log(`Received payment callback for provider: ${insurerCode}`);

      const msg = body.msg;
      if (msg) {
        // ── Case A: Pipe-separated BillDesk redirect msg payload ──
        this.logger.log(`Processing BillDesk redirect message for ${insurerCode}`);
        const parts = msg.split('|');
        if (parts.length < 2) {
          throw new Error('Invalid payment message format');
        }

        const receivedChecksum = parts.pop();
        const rawMessage = parts.join('|');

        const checksumKey = process.env.CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY ?? '';
        let isChecksumValid = false;
        if (checksumKey) {
          const crypto = require('crypto');
          const calculatedChecksum = crypto
            .createHmac('sha256', checksumKey)
            .update(rawMessage, 'utf8')
            .digest('hex')
            .toUpperCase();
          isChecksumValid = receivedChecksum === calculatedChecksum;
        } else {
          this.logger.warn('CHOLA_MOTOR_PAYMENT_CHECKSUM_KEY is not configured. Skipping checksum validation.');
          isChecksumValid = true; 
        }

        if (!isChecksumValid) {
          throw new Error('Payment message checksum verification failed');
        }

        const merchantId = parts[0];
        const transactionId = parts[1];
        const billdeskTxnRef = parts[2];
        const amount = parts[3];
        const bankRefNo = parts[4];
        const authStatus = parts[14];
        const errorStatus = parts[23] || '';
        const errorDescription = parts[24] || '';

        this.logger.log(`Payment status parsed: transactionId=${transactionId}, authStatus=${authStatus}, amount=${amount}`);

        const status = authStatus === '0300' ? 'SUCCESS' : 'FAILED';

        // ── Normalize insurer code (CM or CHOLA maps to CM) ──
        const normalizedInsurer = insurerCode.toUpperCase() === 'CM' || insurerCode.toUpperCase() === 'CHOLA' ? 'CM' : insurerCode.toUpperCase();

        // ── Trigger Webhook service callback handler to update status in DB ──
        try {
          await this.webhookService.handleCallback(
            normalizedInsurer,
            {
              orderId: transactionId,
              status,
              amount,
              bankRefNo,
              errorStatus,
              errorDescription,
              billdeskTxnRef,
              merchantId,
            },
            'PAYMENT'
          );
          this.logger.log(`Successfully executed handleCallback for transactionId=${transactionId}`);
        } catch (err: any) {
          this.logger.error(`Failed to handle callback for transactionId=${transactionId}: ${err.message}`);
        }

        // ── Redirect user browser back to frontend (PAYMENT_RETURN_URL on success, PAYMENT_RETURN_FAILED_URL on failure) ──
        const targetUrl = status === 'SUCCESS'
          ? (process.env.PAYMENT_RETURN_URL || 'http://localhost:3000/en/insurelogist/payment-success')
          : (process.env.PAYMENT_RETURN_FAILED_URL || 'http://localhost:3000/en/insurelogist/payment-failed');

        const redirectUrl = new URL(targetUrl);
        redirectUrl.searchParams.set('status', status.toLowerCase());
        redirectUrl.searchParams.set('transactionId', transactionId);
        if (status !== 'SUCCESS') {
          redirectUrl.searchParams.set('reason', errorDescription || 'Payment failed');
        }

        this.logger.log(`Redirecting browser back to frontend: ${redirectUrl.toString()}`);
        return res.redirect(302, redirectUrl.toString());
      } else {
        // ── Case B: Direct JSON payload (e.g. Server-to-server callback or test payload) ──
        this.logger.log(`Processing JSON callback for ${insurerCode}`);
        const transactionId = body.transactionId || body.orderId;
        const status = body.status ? body.status.toUpperCase() : 'FAILED';
        const amount = body.amount || '';
        const errorDescription = body.reason || body.message || '';
        const bankRefNo = body.bankRefNo || '';
        const billdeskTxnRef = body.billdeskTxnRef || '';
        const merchantId = body.merchantId || '';

        if (!transactionId) {
          throw new Error('No transactionId found in the callback payload');
        }

        const normalizedInsurer = insurerCode.toUpperCase() === 'CM' || insurerCode.toUpperCase() === 'CHOLA' ? 'CM' : insurerCode.toUpperCase();

        await this.webhookService.handleCallback(
          normalizedInsurer,
          {
            orderId: transactionId,
            status,
            amount,
            bankRefNo,
            errorStatus: status === 'SUCCESS' ? '' : 'ERROR',
            errorDescription,
            billdeskTxnRef,
            merchantId,
          },
          'PAYMENT'
        );

        return res.json({
          success: true,
          message: 'Payment callback processed successfully',
          data: {
            transactionId,
            status
          }
        });
      }
    } catch (error) {
      this.logger.error(`Exception during handlePaymentCallback: ${error.message}`);
      if (body.msg) {
        const targetUrl = process.env.PAYMENT_RETURN_FAILED_URL || 'http://localhost:3000/en/insurelogist/payment-failed';
        const redirectUrl = new URL(targetUrl);
        redirectUrl.searchParams.set('status', 'failed');
        redirectUrl.searchParams.set('reason', error.message || 'Payment processing error');
        return res.redirect(302, redirectUrl.toString());
      } else {
        return res.status(400).json({
          success: false,
          message: error.message || 'Failed to process payment callback'
        });
      }
    }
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
