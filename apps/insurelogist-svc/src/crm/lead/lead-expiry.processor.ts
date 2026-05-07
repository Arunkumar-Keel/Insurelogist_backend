import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma-service/prisma.service';
import { NotificationService } from '../../notification/notification.service';
import moment from 'moment';
import { LeadService } from './lead.service';

@Injectable()
export class LeadExpiryProcessor {
  private readonly logger = new Logger(LeadExpiryProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
    private readonly leadService: LeadService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleIdleLeads() {
    this.logger.log('Checking for idle leads...');

    const thirtyMinutesAgo = moment().subtract(30, 'minutes').toDate();

    // Find leads that are assigned but not actioned for 30 minutes
    const idleLeads = await this.prisma.lead.findMany({
      where: {
        assignedToOpsId: { not: null },
        lastActionedAt: { lt: thirtyMinutesAgo },
        isConverted: false,
        status: {
          is: {
            code: { notIn: ['CONVERTED', 'NOT_INTERESTED'] }
          }
        }
      },
    });

    for (const lead of idleLeads) {
      // Calculate total idle time in minutes
      const idleMinutes = moment().diff(moment(lead.lastActionedAt), 'minutes');

      // Only send notification every 30 minutes (30, 60, 90, 120...)
      if (idleMinutes >= 30 && idleMinutes % 30 === 0) {
        // Fetch real assignee and cluster lead info from HRMS
        const [assignee, clusterLead] = await Promise.all([
          lead.assignedToOpsId ? this.leadService.getHrmsUserDetail(lead.assignedToOpsId) : null,
          lead.clusterLeadId ? this.leadService.getHrmsUserDetail(lead.clusterLeadId) : null,
        ]);

        if (assignee) {
          await this.notificationService.sendIdleLeadReminder(lead, assignee);
        }
        
        if (clusterLead) {
          await this.notificationService.sendIdleLeadAlertToClusterLead(lead, clusterLead);
        }

        this.logger.log(`Sent idle reminder for Lead ${lead.id} (Idle for ${idleMinutes} minutes)`);
      }
    }
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async handleFollowUpReminders() {
    this.logger.log('Checking for upcoming follow-ups...');

    // Find all leads with an upcoming follow-up that are not converted
    const followUps = await this.prisma.lead.findMany({
      where: {
        nextFollowUp: {
          gt: new Date(), // Only upcoming ones
        },
        assignedToOpsId: { not: null },
        status: {
          is: {
            code: { notIn: ['CONVERTED', 'NOT_INTERESTED'] }
          }
        }
      },
    });

    for (const lead of followUps) {
      // Calculate minutes until follow-up
      const minutesUntilFollowUp = moment(lead.nextFollowUp).diff(moment(), 'minutes');

      // Only send reminder every 30 minutes (30, 60, 90...)
      if (minutesUntilFollowUp > 0 && minutesUntilFollowUp % 30 === 0) {
        const assignee = lead.assignedToOpsId 
          ? await this.leadService.getHrmsUserDetail(lead.assignedToOpsId) 
          : null;
          
        if (assignee) {
          await this.notificationService.sendFollowUpReminder(lead, assignee);
          this.logger.log(`Sent follow-up reminder for Lead ${lead.id} (${minutesUntilFollowUp} minutes remaining)`);
        }
      }
    }
  }
}
