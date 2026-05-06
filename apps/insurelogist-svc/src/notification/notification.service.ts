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
    const leadName = `${lead?.firstName || ''} ${lead?.lastName || ''}`.trim() || 'Customer';
    const assigneeName = assignee?.name || assignee?.employee_name || 'Team Member';
    const subject = `New Lead Assigned: ${leadName}`;
    const html = `
      <p>Hello ${assigneeName},</p>
      <p>A new lead has been assigned to you.</p>
      <p><strong>Lead Name:</strong> ${leadName}</p>
      <p><strong>Assigned At:</strong> ${new Date().toLocaleString()}</p>
      <p>Please take action on this lead within 30 minutes.</p>
    `;
    
    await this.emailService.sendEmail(assignee?.email, subject, html, clusterLead?.email);
    // TODO: Implement Application Notification (Web/Push)
  }

  async sendIdleLeadReminder(lead: any, assignee: any) {
    const leadName = `${lead?.firstName || ''} ${lead?.lastName || ''}`.trim() || 'Customer';
    const assigneeName = assignee?.name || assignee?.employee_name || 'Team Member';
    const subject = `REMINDER: Idle Lead Action Required`;
    const html = `
      <p>Hello ${assigneeName},</p>
      <p>The lead <strong>${leadName}</strong> has been idle for 30 minutes.</p>
      <p>Please update the lead status immediately.</p>
    `;
    
    await this.emailService.sendEmail(assignee?.email, subject, html);
    // TODO: Implement Application Notification
  }

  async sendIdleLeadAlertToClusterLead(lead: any, clusterLead: any) {
    const leadName = `${lead?.firstName || ''} ${lead?.lastName || ''}`.trim() || 'Customer';
    const clusterLeadName = clusterLead?.name || clusterLead?.employee_name || 'Cluster Manager';
    const assigneeName = lead?.assigneeName || 'an agent';
    const subject = `ALERT: Idle Lead in your Cluster`;
    const html = `
      <p>Hello ${clusterLeadName},</p>
      <p>The lead <strong>${leadName}</strong> assigned to <strong>${assigneeName}</strong> has been idle for 30 minutes.</p>
      <p>Please review and reassign if required.</p>
    `;
    
    await this.emailService.sendEmail(clusterLead?.email, subject, html);
    // TODO: Implement Application Notification
  }

  async sendFollowUpReminder(lead: any, assignee: any) {
    const leadName = `${lead?.firstName || ''} ${lead?.lastName || ''}`.trim() || 'Customer';
    const assigneeName = assignee?.name || assignee?.employee_name || 'Team Member';
    const subject = `Upcoming Follow-up Reminder`;
    const followUpTime = lead?.nextFollowUp ? moment(lead.nextFollowUp).format('LLL') : 'N/A';
    const html = `
      <p>Hello ${assigneeName},</p>
      <p>You have an upcoming follow-up for lead <strong>${leadName}</strong> at ${followUpTime}.</p>
    `;
    
    await this.emailService.sendEmail(assignee?.email, subject, html);
    // TODO: Implement Application Notification
  }

  async sendMeetingNotification(lead: any, assignee: any) {
    const leadName = `${lead?.firstName || ''} ${lead?.lastName || ''}`.trim() || 'Customer';
    const assigneeName = assignee?.name || assignee?.employee_name || 'Team Member';
    const subject = `New Meeting in Person Lead Assigned`;
    const html = `
      <p>Hello ${assigneeName},</p>
      <p>A lead has been marked as 'Meeting in Person' and assigned to you.</p>
      <p><strong>Lead Name:</strong> ${leadName}</p>
    `;
    
    await this.emailService.sendEmail(assignee?.email, subject, html);
    // TODO: Implement Application Notification
  }

  async sendReassignmentNotification(lead: any, newAssignee: any) {
    const leadName = `${lead?.firstName || ''} ${lead?.lastName || ''}`.trim() || 'Customer';
    const assigneeName = newAssignee?.name || newAssignee?.employee_name || 'Team Member';
    const subject = `Lead Reassigned to You`;
    const html = `
      <p>Hello ${assigneeName},</p>
      <p>The lead <strong>${leadName}</strong> has been reassigned to you.</p>
    `;
    
    await this.emailService.sendEmail(newAssignee?.email, subject, html);
    // TODO: Implement Application Notification
  }
}
