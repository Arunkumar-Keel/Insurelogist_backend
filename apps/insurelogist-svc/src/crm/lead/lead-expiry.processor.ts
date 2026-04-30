import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma-service/prisma.service';
import { NotificationService } from '../../notification/notification.service';
import moment from 'moment';

@Injectable()
export class LeadExpiryProcessor {
  private readonly logger = new Logger(LeadExpiryProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationService: NotificationService,
  ) {}

  // @Cron(CronExpression.EVERY_MINUTE)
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
          code: { notIn: ['CONVERTED', 'NOT_INTERESTED'] }
        }
      },
    });

    for (const lead of idleLeads) {
      // Fetch assignee and cluster lead info 
      // Note: In a real scenario, we'd fetch this from the User/Ops service
      // For now, we'll use the IDs and default values
      const assignee = { 
        id: lead.assignedToOpsId, 
        name: 'Ops Member', 
        email: 'ops@example.com' // Should be fetched from Auth/Posp service
      }; 
      const clusterLead = { 
        id: lead.clusterLeadId, 
        name: 'Cluster Lead', 
        email: 'cluster@example.com' 
      };

      await this.notificationService.sendIdleLeadReminder(lead, assignee);
      if (lead.clusterLeadId) {
        await this.notificationService.sendIdleLeadAlertToClusterLead(lead, clusterLead);
      }
    }
  }

  // @Cron(CronExpression.EVERY_MINUTE)
  async handleFollowUpReminders() {
    this.logger.log('Checking for upcoming follow-ups...');
    
    const targetTime = moment().add(30, 'minutes').startOf('minute');
    
    const followUps = await this.prisma.lead.findMany({
      where: {
        nextFollowUp: {
          gte: targetTime.toDate(),
          lt: moment(targetTime).add(1, 'minute').toDate(),
        },
        assignedToOpsId: { not: null },
      },
    });

    for (const lead of followUps) {
      const assignee = { 
        id: lead.assignedToOpsId, 
        name: 'Ops Member', 
        email: 'ops@example.com' 
      };
      await this.notificationService.sendFollowUpReminder(lead, assignee);
    }
  }
}
