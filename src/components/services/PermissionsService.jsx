import { base44 } from '@/api/base44Client';

export const PERMISSION_MODULES = {
    MEMBERS: 'members',
    CONTRIBUTIONS: 'contributions',
    RELIEF_PLANS: 'relief_plans',
    RELIEF_CLAIMS: 'relief_claims',
    EVENTS: 'events',
    ATTENDANCE: 'attendance',
    REPORTS: 'reports',
    FINANCE_REPORTS: 'finance_reports',
    GROUP_SETTINGS: 'group_settings',
    ROLES_PERMISSIONS: 'roles_permissions'
};

export const PERMISSION_ACTIONS = {
    VIEW: 'view',
    CREATE: 'create',
    EDIT: 'edit',
    DELETE: 'delete',
    PURGE: 'purge',
    EXPORT: 'export',
    APPROVE: 'approve'
};

export const DEFAULT_POSITIONS = [
    { name: "President", description: "Full access to all modules and settings", is_system_default: true, is_protected: true },
    { name: "Secretary General", description: "Manage members, events, and minutes", is_system_default: true, is_protected: false },
    { name: "Treasurer", description: "Manage finances, contributions, and payments", is_system_default: true, is_protected: false },
    { name: "Cultural Secretary", description: "Manage events and cultural activities", is_system_default: true, is_protected: false },
    { name: "Adviser", description: "Read-only access to most records", is_system_default: true, is_protected: false },
    { name: "Member", description: "Standard member with self-service access only", is_system_default: true, is_protected: false }
];

export const POSITION_TEMPLATES = [
    { 
        id: "blank", 
        defaultName: "New Position", 
        description: "Start with no permissions.", 
        permissions: [] 
    },
    {
        id: "treasurer",
        defaultName: "Treasurer",
        description: "Finance-heavy role. Can manage contributions, approve payments, view relief claims.",
        permissions: [
            { module: "contributions", can_view: true, can_create: true, can_edit: true, can_delete: true, can_export: true, can_approve: true },
            { module: "relief_claims", can_view: true, can_approve: true },
            { module: "members", can_view: true },
            { module: "reports", can_view: true, can_export: true },
            { module: "relief_plans", can_view: true }
        ]
    },
    {
        id: "secretary_general",
        defaultName: "Secretary General",
        description: "Strong on members and events. Limited finance access.",
        permissions: [
            { module: "members", can_view: true, can_create: true, can_edit: true, can_delete: true, can_export: true },
            { module: "events", can_view: true, can_create: true, can_edit: true, can_delete: true, can_export: true },
            { module: "attendance", can_view: true, can_create: true, can_edit: true, can_delete: true, can_export: true },
            { module: "reports", can_view: true, can_export: true },
            { module: "contributions", can_view: true, can_export: true },
            { module: "relief_plans", can_view: true },
            { module: "group_settings", can_view: true, can_edit: true }
        ]
    },
    {
        id: "welfare_officer",
        defaultName: "Welfare Officer",
        description: "Focus on relief plans and claims.",
        permissions: [
            { module: "relief_plans", can_view: true, can_create: true, can_edit: true },
            { module: "relief_claims", can_view: true, can_create: true, can_edit: true, can_approve: true },
            { module: "members", can_view: true },
            { module: "reports", can_view: true }
        ]
    },
    {
        id: "cultural_secretary",
        defaultName: "Cultural Secretary",
        description: "Full control over events and attendance.",
        permissions: [
            { module: "events", can_view: true, can_create: true, can_edit: true, can_delete: true },
            { module: "attendance", can_view: true, can_create: true, can_edit: true, can_delete: true },
            { module: "members", can_view: true },
            { module: "reports", can_view: true }
        ]
    },
    {
        id: "adviser",
        defaultName: "Adviser",
        description: "Read-only access to key records.",
        permissions: [
            { module: "members", can_view: true },
            { module: "contributions", can_view: true },
            { module: "relief_plans", can_view: true },
            { module: "relief_claims", can_view: true },
            { module: "events", can_view: true },
            { module: "reports", can_view: true }
        ]
    },
    {
        id: "auditor",
        defaultName: "Auditor",
        description: "View and export rights for auditing.",
        permissions: [
            { module: "members", can_view: true, can_export: true },
            { module: "contributions", can_view: true, can_export: true },
            { module: "relief_plans", can_view: true, can_export: true },
            { module: "relief_claims", can_view: true, can_export: true },
            { module: "reports", can_view: true, can_export: true }
        ]
    },
    {
        id: "finance_committee_member",
        defaultName: "Finance Committee Member",
        description: "Assist treasurer with recording payments.",
        permissions: [
            { module: "contributions", can_view: true, can_create: true, can_edit: true },
            { module: "members", can_view: true }
        ]
    },
    {
        id: "observer",
        defaultName: "Observer",
        description: "Minimal view access.",
        permissions: [
            { module: "members", can_view: true },
            { module: "events", can_view: true }
        ]
    }
];

export class PermissionsService {
    
    /**
     * Checks if a user has permission to perform an action on a module.
     * 
     * @param {Object} membership - The user's membership object
     * @param {string} module - The module name (from PERMISSION_MODULES)
     * @param {string} action - The action name (from PERMISSION_ACTIONS)
     * @param {Array} positionPermissions - Array of PositionPermission objects for the user's position
     * @param {Object} user - The user object (optional, for super admin check)
     * @returns {boolean}
     */
    static can(membership, module, action, positionPermissions = [], user = null) {
        if (!membership) return false;

        // 1. Super Admin Check (Platform Level)
        if (user?.is_super_admin) return true;

        // 2. Group Admin Check (Owner/Full Rights)
        if (membership.is_group_admin) return true;

        // 3. Enterprise Admin Check (for their branches)
        // Note: Logic for ensuring this is the correct branch is assumed to be handled by the caller/context
        if (membership.is_enterprise_admin) return true; 

        // 4. Position-based Permissions
        if (!membership.position_id) return false;

        // Find the permission record for this module
        const perm = positionPermissions.find(p => p.module === module);
        if (!perm) return false;

        // Map action to field
        switch (action) {
            case PERMISSION_ACTIONS.VIEW: return perm.can_view;
            case PERMISSION_ACTIONS.CREATE: return perm.can_create;
            case PERMISSION_ACTIONS.EDIT: return perm.can_edit;
            case PERMISSION_ACTIONS.DELETE: return perm.can_delete;
            case PERMISSION_ACTIONS.PURGE: return perm.can_purge;
            case PERMISSION_ACTIONS.EXPORT: return perm.can_export;
            case PERMISSION_ACTIONS.APPROVE: return perm.can_approve;
            default: return false;
        }
    }

    /**
     * Seeds default positions and permissions for a new group.
     * @param {string} groupId 
     */
    static async seedDefaultPositions(groupId) {
        const createdPositions = {};

        // 1. Create Positions
        for (const posDef of DEFAULT_POSITIONS) {
            const pos = await base44.entities.GroupPosition.create({
                group_id: groupId,
                name: posDef.name,
                description: posDef.description,
                is_system_default: posDef.is_system_default,
                is_protected: posDef.is_protected
            });
            createdPositions[posDef.name] = pos;
        }

        // 2. Assign Permissions
        const permissionsToCreate = [];

        // Helper to push permissions
        const addPerm = (posName, module, flags = {}) => {
            const pos = createdPositions[posName];
            if (!pos) return;
            
            permissionsToCreate.push({
                group_position_id: pos.id,
                module: module,
                can_view: flags.view || false,
                can_create: flags.create || false,
                can_edit: flags.edit || false,
                can_delete: flags.delete || false,
                can_purge: flags.purge || false,
                can_export: flags.export || false,
                can_approve: flags.approve || false
            });
        };

        const allModules = Object.values(PERMISSION_MODULES);

        // -- President --
        // Re-fetch all modules to include new ones
        const updatedModules = Object.values(PERMISSION_MODULES);
        updatedModules.forEach(mod => addPerm("President", mod, { 
            view: true, create: true, edit: true, delete: true, purge: true, export: true, approve: true 
        }));

        // -- Secretary General --
        addPerm("Secretary General", PERMISSION_MODULES.MEMBERS, { view: true, create: true, edit: true, delete: true, export: true });
        addPerm("Secretary General", PERMISSION_MODULES.CONTRIBUTIONS, { view: true, export: true });
        addPerm("Secretary General", PERMISSION_MODULES.RELIEF_PLANS, { view: true });
        addPerm("Secretary General", PERMISSION_MODULES.RELIEF_CLAIMS, { view: true });
        addPerm("Secretary General", PERMISSION_MODULES.EVENTS, { view: true, create: true, edit: true, delete: true, export: true });
        addPerm("Secretary General", PERMISSION_MODULES.ATTENDANCE, { view: true, create: true, edit: true, delete: true, export: true });
        addPerm("Secretary General", PERMISSION_MODULES.REPORTS, { view: true, export: true });
        addPerm("Secretary General", PERMISSION_MODULES.GROUP_SETTINGS, { view: true, edit: true }); // Limited via UI logic ideally, but 'edit' implies some access
        
        // -- Treasurer --
        addPerm("Treasurer", PERMISSION_MODULES.MEMBERS, { view: true });
        addPerm("Treasurer", PERMISSION_MODULES.CONTRIBUTIONS, { view: true, create: true, edit: true, delete: true, export: true, approve: true });
        addPerm("Treasurer", PERMISSION_MODULES.RELIEF_PLANS, { view: true });
        addPerm("Treasurer", PERMISSION_MODULES.RELIEF_CLAIMS, { view: true, approve: true });
        addPerm("Treasurer", PERMISSION_MODULES.REPORTS, { view: true, export: true });
        addPerm("Treasurer", PERMISSION_MODULES.FINANCE_REPORTS, { view: true, export: true });
        addPerm("Treasurer", PERMISSION_MODULES.GROUP_SETTINGS, { view: true, edit: true }); // Ideally restricted to finance settings
        
        // -- Cultural Secretary --
        addPerm("Cultural Secretary", PERMISSION_MODULES.EVENTS, { view: true, create: true, edit: true, delete: true });
        addPerm("Cultural Secretary", PERMISSION_MODULES.ATTENDANCE, { view: true, create: true, edit: true, delete: true });
        addPerm("Cultural Secretary", PERMISSION_MODULES.MEMBERS, { view: true });

        // -- Adviser --
        allModules.forEach(mod => {
            if (mod !== PERMISSION_MODULES.ROLES_PERMISSIONS && mod !== PERMISSION_MODULES.GROUP_SETTINGS) {
                addPerm("Adviser", mod, { view: true });
            }
        });

        // -- Member --
        // No admin permissions by default

        // Bulk create permissions
        // Note: bulkCreate might not be available on all entities depending on setup, using loop if needed or parallel promises
        await Promise.all(permissionsToCreate.map(p => base44.entities.PositionPermission.create(p)));
        
        return createdPositions;
    }
}