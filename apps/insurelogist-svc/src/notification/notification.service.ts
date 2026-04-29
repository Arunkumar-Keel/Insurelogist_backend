import { Injectable } from '@nestjs/common';
import { EmailService } from '@app/shared/email/email.service';
import { PrismaService } from '../prisma-service/prisma.service';
import moment from 'moment';

@Injectable()
export class NotificationService {
  constructor(
    private readonly emailService: EmailService,
    private readonly prisma: PrismaService,
  ) {}

  async sendLeadAssignmentNotification(lead: any, assignee: any, clusterLead: any) {
    const subject = `New Lead Assigned: ${lead.firstName} ${lead.lastName}`;
    const html = `
      <p>Hello ${assignee.name},</p>
      <p>A new lead has been assigned to you.</p>
      <p><strong>Lead Name:</strong> ${lead.firstName} ${lead.lastName}</p>
      <p><strong>Assigned At:</strong> ${new Date().toLocaleString()}</p>
      <p>Please take action on this lead within 30 minutes.</p>
    `;
    
    await this.emailService.sendEmail(assignee.email, subject, html, clusterLead?.email);
    // TODO: Implement Application Notification (Web/Push)
  }

  async sendIdleLeadReminder(lead: any, assignee: any) {
    const subject = `REMINDER: Idle Lead Action Required`;
    const html = `
      <p>Hello ${assignee.name},</p>
      <p>The lead <strong>${lead.firstName} ${lead.lastName}</strong> has been idle for 30 minutes.</p>
      <p>Please update the lead status immediately.</p>
    `;
    
    await this.emailService.sendEmail(assignee.email, subject, html);
    // TODO: Implement Application Notification
  }

  async sendIdleLeadAlertToClusterLead(lead: any, clusterLead: any) {
    const subject = `ALERT: Idle Lead in your Cluster`;
    const html = `
      <p>Hello ${clusterLead.name},</p>
      <p>The lead <strong>${lead.firstName} ${lead.lastName}</strong> assigned to <strong>${lead.assigneeName}</strong> has been idle for 30 minutes.</p>
      <p>Please review and reassign if required.</p>
    `;
    
    await this.emailService.sendEmail(clusterLead.email, subject, html);
    // TODO: Implement Application Notification
  }

  async sendFollowUpReminder(lead: any, assignee: any) {
    const subject = `Upcoming Follow-up Reminder`;
    const followUpTime = lead.nextFollowUp ? moment(lead.nextFollowUp).format('LLL') : 'N/A';
    const html = `
      <p>Hello ${assignee.name},</p>
      <p>You have an upcoming follow-up for lead <strong>${lead.firstName} ${lead.lastName}</strong> at ${followUpTime}.</p>
    `;
    
    await this.emailService.sendEmail(assignee.email, subject, html);
    // TODO: Implement Application Notification
  }

  async sendMeetingNotification(lead: any, assignee: any) {
    const subject = `New Meeting in Person Lead Assigned`;
    const html = `
      <p>Hello ${assignee.name},</p>
      <p>A lead has been marked as 'Meeting in Person' and assigned to you.</p>
      <p><strong>Lead Name:</strong> ${lead.firstName} ${lead.lastName}</p>
    `;
    
    await this.emailService.sendEmail(assignee.email, subject, html);
    // TODO: Implement Application Notification
  }

  async sendReassignmentNotification(lead: any, newAssignee: any) {
    const subject = `Lead Reassigned to You`;
    const html = `
      <p>Hello ${newAssignee.name},</p>
      <p>The lead <strong>${lead.firstName} ${lead.lastName}</strong> has been reassigned to you.</p>
    `;
    
    await this.emailService.sendEmail(newAssignee.email, subject, html);
    // TODO: Implement Application Notification
  }
}
