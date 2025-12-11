import { base44 } from '@/api/base44Client';

/**
 * NotificationService - Centralized notification creation service
 * Handles in-app and email notifications for various app events
 */

export class NotificationService {
  /**
   * Send a notification to a user
   */
  static async sendNotification({
    groupId,
    recipientUserId,
    notificationType,
    title,
    body,
    linkUrl = null,
    channel = 'in_app',
    sendEmail = false
  }) {
    try {
      // Create in-app notification
      const notification = await base44.entities.Notification.create({
        group_id: groupId,
        recipient_user_id: recipientUserId,
        notification_type: notificationType,
        title,
        body,
        channel,
        sent_at: new Date().toISOString(),
        is_read: false,
        link_url: linkUrl
      });

      // Send email if requested
      if (sendEmail) {
        try {
          const user = await base44.entities.User.get(recipientUserId);
          await base44.integrations.Core.SendEmail({
            to: user.email,
            subject: title,
            body: `${body}\n\n${linkUrl ? `View details: ${window.location.origin}${linkUrl}` : ''}`
          });
        } catch (emailError) {
          console.error('Failed to send email notification:', emailError);
        }
      }

      return notification;
    } catch (error) {
      console.error('Failed to create notification:', error);
      throw error;
    }
  }

  /**
   * Notify group admins
   */
  static async notifyGroupAdmins({ groupId, title, body, linkUrl, sendEmail = false }) {
    try {
      const admins = await base44.entities.Membership.filter({
        group_id: groupId,
        is_group_admin: true,
        membership_status: 'active'
      });

      const promises = admins.map(admin =>
        this.sendNotification({
          groupId,
          recipientUserId: admin.user_id,
          notificationType: 'admin_alert',
          title,
          body,
          linkUrl,
          sendEmail
        })
      );

      await Promise.all(promises);
    } catch (error) {
      console.error('Failed to notify group admins:', error);
    }
  }

  /**
   * Notify all group members
   */
  static async notifyGroupMembers({ groupId, title, body, linkUrl, respectPreferences = true }) {
    try {
      const members = await base44.entities.Membership.filter({
        group_id: groupId,
        membership_status: 'active'
      });

      const promises = members.map(member => {
        // Check notification preferences
        if (respectPreferences && member.notification_preferences) {
          const prefs = member.notification_preferences;
          if (!prefs.announcements) return Promise.resolve();
        }

        return this.sendNotification({
          groupId,
          recipientUserId: member.user_id,
          notificationType: 'announcement',
          title,
          body,
          linkUrl,
          sendEmail: member.notification_preferences?.email_alerts
        });
      });

      await Promise.all(promises);
    } catch (error) {
      console.error('Failed to notify group members:', error);
    }
  }

  // Specific notification types

  static async notifyNewMember({ groupId, memberName }) {
    await this.notifyGroupAdmins({
      groupId,
      title: 'New Member Joined',
      body: `${memberName} has joined the group.`,
      linkUrl: `/Members?groupId=${groupId}`,
      sendEmail: false
    });
  }

  static async notifyMembershipRenewal({ groupId, userId, dueDate }) {
    await this.sendNotification({
      groupId,
      recipientUserId: userId,
      notificationType: 'renewal_reminder',
      title: 'Membership Renewal Due',
      body: `Your membership renewal is due on ${new Date(dueDate).toLocaleDateString()}.`,
      linkUrl: `/MyContributions?groupId=${groupId}`,
      sendEmail: true
    });
  }

  static async notifyContributionReceived({ groupId, userId, amount, contributionType }) {
    await this.sendNotification({
      groupId,
      recipientUserId: userId,
      notificationType: 'payment_confirmed',
      title: 'Payment Received',
      body: `Your ${contributionType} payment of ${amount} has been confirmed.`,
      linkUrl: `/MyContributions?groupId=${groupId}`,
      sendEmail: false
    });
  }

  static async notifyContributionOverdue({ groupId, userId, amount, dueDate }) {
    await this.sendNotification({
      groupId,
      recipientUserId: userId,
      notificationType: 'contribution_overdue',
      title: 'Payment Overdue',
      body: `Your contribution of ${amount} was due on ${new Date(dueDate).toLocaleDateString()}.`,
      linkUrl: `/MyContributions?groupId=${groupId}`,
      sendEmail: true
    });
  }

  static async notifyEventReminder({ groupId, userId, eventTitle, eventDate }) {
    await this.sendNotification({
      groupId,
      recipientUserId: userId,
      notificationType: 'meeting_reminder',
      title: `Upcoming: ${eventTitle}`,
      body: `Reminder: ${eventTitle} is scheduled for ${new Date(eventDate).toLocaleDateString()}.`,
      linkUrl: `/Events?groupId=${groupId}`,
      sendEmail: false
    });
  }

  static async notifyEventCreated({ groupId, eventTitle, eventDate }) {
    await this.notifyGroupMembers({
      groupId,
      title: 'New Event Created',
      body: `${eventTitle} has been scheduled for ${new Date(eventDate).toLocaleDateString()}.`,
      linkUrl: `/Events?groupId=${groupId}`,
      respectPreferences: true
    });
  }

  static async notifyReliefClaimStatusChange({ groupId, userId, claimId, status }) {
    const statusMessages = {
      approved: 'Your relief claim has been approved.',
      rejected: 'Your relief claim has been reviewed.',
      paid: 'Your relief payout has been processed.'
    };

    await this.sendNotification({
      groupId,
      recipientUserId: userId,
      notificationType: 'relief_claim_update',
      title: 'Relief Claim Update',
      body: statusMessages[status] || 'Your relief claim status has been updated.',
      linkUrl: `/MyRelief?groupId=${groupId}`,
      sendEmail: true
    });
  }

  static async notifyHostingAssignment({ groupId, userId, eventTitle, role }) {
    await this.sendNotification({
      groupId,
      recipientUserId: userId,
      notificationType: 'hosting_assignment',
      title: 'Hosting Assignment',
      body: `You've been assigned as ${role} for ${eventTitle}.`,
      linkUrl: `/Events?groupId=${groupId}`,
      sendEmail: true
    });
  }

  static async notifyInviteAccepted({ groupId, inviterUserId, acceptedMemberName }) {
    await this.sendNotification({
      groupId,
      recipientUserId: inviterUserId,
      notificationType: 'invite_accepted',
      title: 'Invitation Accepted',
      body: `${acceptedMemberName} has accepted your invitation to join the group.`,
      linkUrl: `/Members?groupId=${groupId}`,
      sendEmail: false
    });
  }
}

export default NotificationService;