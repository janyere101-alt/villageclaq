import { base44 } from '@/api/base44Client';

export const AuditLogger = {
  log: async (groupId, action, targetEntity, targetId, details = {}) => {
    try {
      const user = await base44.auth.me();
      // Find membership for this user in this group to associate
      const memberships = await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId });
      const membershipId = memberships?.[0]?.id;

      if (!membershipId) {
          console.warn("AuditLog: No membership found for actor");
          return;
      }

      await base44.entities.AuditLog.create({
        group_id: groupId,
        actor_membership_id: membershipId,
        action,
        target_entity: targetEntity,
        target_id: targetId,
        details: JSON.stringify(details),
        created_at: new Date().toISOString()
      });
    } catch (error) {
      console.error("Failed to create audit log", error);
    }
  }
};