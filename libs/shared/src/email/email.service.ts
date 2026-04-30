import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
    private transporter: nodemailer.Transporter;

    constructor() {
        this.transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: Number(process.env.EMAIL_PORT),
            secure: true,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    }

    async sendMail(to: string, subject: string, text: string, html?: string, cc?: string) {
        await this.transporter.sendMail({
            from: `"Insurologist" <${process.env.EMAIL_USER}>`,
            to,
            cc,
            subject,
            text,
            html,
        });
    }

    async sendEmail(to: string, subject: string, html: string, cc?: string) {
        await this.sendMail(to, subject, html.replace(/<[^>]*>?/gm, ''), html, cc);
    }
}
