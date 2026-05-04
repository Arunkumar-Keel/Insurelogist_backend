import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

@Injectable()
export class EmailService {
    private readonly logger = new Logger(EmailService.name);

    constructor(private readonly configService: ConfigService) {}

    private async getAccessToken(): Promise<string> {
        const tenantId = this.configService.get('MS_TENANT_ID');
        const clientId = this.configService.get('MS_CLIENT_ID');
        const clientSecret = this.configService.get('MS_CLIENT_SECRET');

        if (!tenantId || !clientId || !clientSecret) {
            throw new Error('Microsoft 365 OAuth credentials are not configured in environment variables.');
        }

        const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;

        const params = new URLSearchParams();
        params.append('client_id', clientId);
        params.append('client_secret', clientSecret);
        params.append('scope', 'https://graph.microsoft.com/.default');
        params.append('grant_type', 'client_credentials');

        try {
            const response = await axios.post(tokenUrl, params, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            });
            return response.data.access_token;
        } catch (error: any) {
            this.logger.error('Failed to get MS Graph access token', error?.response?.data || error?.message);
            throw error;
        }
    }

    async sendMail(to: string, subject: string, text: string, html?: string, cc?: string) {
        try {
            if (!to) {
                this.logger.warn(`Skipping email sending to empty recipient. Subject: ${subject}`);
                return;
            }

            const accessToken = await this.getAccessToken();
            const userEmail = this.configService.get('MS_USER_EMAIL');

            if (!userEmail) {
                throw new Error('MS_USER_EMAIL is not configured in environment variables.');
            }

            const sendMailUrl = `https://graph.microsoft.com/v1.0/users/${userEmail}/sendMail`;

            const toRecipients = to.split(',').map(email => ({
                emailAddress: { address: email.trim() }
            }));

            const ccRecipients = cc ? cc.split(',').map(email => ({
                emailAddress: { address: email.trim() }
            })) : [];

            const message: any = {
                subject: subject,
                toRecipients: toRecipients,
                body: {
                    contentType: html ? 'HTML' : 'Text',
                    content: html || text,
                },
            };

            if (ccRecipients.length > 0) {
                message.ccRecipients = ccRecipients;
            }

            await axios.post(
                sendMailUrl,
                {
                    message: message,
                    saveToSentItems: 'true'
                },
                {
                    headers: {
                        Authorization: `Bearer ${accessToken}`,
                        'Content-Type': 'application/json',
                    },
                }
            );

            this.logger.log(`Email sent successfully to ${to}`);
        } catch (error: any) {
            this.logger.error('Failed to send email via MS Graph', error?.response?.data || error?.message);
            throw error;
        }
    }

    async sendEmail(to: string, subject: string, html: string, cc?: string) {
        await this.sendMail(to, subject, html.replace(/<[^>]*>?/gm, ''), html, cc);
    }
}
