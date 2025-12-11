import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Pencil, ShieldAlert, Copy, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { PERMISSION_MODULES, PERMISSION_ACTIONS, DEFAULT_POSITIONS } from "@/components/services/PermissionsService";

export default function PermissionMatrix({ position, isOpen, onClose }) {
    const queryClient = useQueryClient();
    const [permissions, setPermissions] = useState({});
    const [isSaving, setIsSaving] = useState(false);

    // Fetch existing permissions for this position
    const { data: existingPermissions, isLoading } = useQuery({
        queryKey: ['position-permissions', position?.id],
        queryFn: async () => {
            if (!position?.id) return [];
            return await base44.entities.PositionPermission.filter({ group_position_id: position.id });
        },
        enabled: !!position?.id,
    });

    // Initialize state when data loads
    useEffect(() => {
        if (existingPermissions) {
            const permMap = {};
            Object.values(PERMISSION_MODULES).forEach(mod => {
                const found = existingPermissions.find(p => p.module === mod);
                permMap[mod] = found || {
                    module: mod,
                    can_view: false,
                    can_create: false,
                    can_edit: false,
                    can_delete: false,
                    can_purge: false,
                    can_export: false,
                    can_approve: false
                };
            });
            setPermissions(permMap);
        }
    }, [existingPermissions]);

    const handleToggle = (module, action, value) => {
        setPermissions(prev => {
            const modPerms = { ...prev[module] };
            modPerms[`can_${action}`] = value;
            
            // If view is turned off, turn off everything else
            if (action === PERMISSION_ACTIONS.VIEW && !value) {
                Object.keys(modPerms).forEach(key => {
                    if (key !== 'module' && key !== 'id' && key !== 'group_position_id') {
                        modPerms[key] = false;
                    }
                });
            }

            // If any action is turned on, view must be on
            if (action !== PERMISSION_ACTIONS.VIEW && value) {
                modPerms[`can_${PERMISSION_ACTIONS.VIEW}`] = true;
            }

            return { ...prev, [module]: modPerms };
        });
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const promises = Object.values(permissions).map(async (perm) => {
                if (perm.id) {
                    // Update existing
                    // Strip non-schema fields if any, but update method usually handles it or we send specific fields
                    const { id, group_position_id, created_at, updated_at, created_by, ...updateData } = perm;
                    return base44.entities.PositionPermission.update(perm.id, updateData);
                } else {
                    // Create new
                    return base44.entities.PositionPermission.create({
                        group_position_id: position.id,
                        module: perm.module,
                        can_view: perm.can_view,
                        can_create: perm.can_create,
                        can_edit: perm.can_edit,
                        can_delete: perm.can_delete,
                        can_purge: perm.can_purge,
                        can_export: perm.can_export,
                        can_approve: perm.can_approve
                    });
                }
            });
            await Promise.all(promises);
            toast.success("Permissions updated successfully");
            queryClient.invalidateQueries(['position-permissions', position.id]);
            onClose();
        } catch (error) {
            console.error("Failed to save permissions", error);
            toast.error("Failed to save permissions");
        } finally {
            setIsSaving(false);
        }
    };

    const modules = [
        { key: PERMISSION_MODULES.MEMBERS, label: "Members" },
        { key: PERMISSION_MODULES.CONTRIBUTIONS, label: "Contributions" },
        { key: PERMISSION_MODULES.RELIEF_PLANS, label: "Relief Plans" },
        { key: PERMISSION_MODULES.RELIEF_CLAIMS, label: "Relief Claims" },
        { key: PERMISSION_MODULES.EVENTS, label: "Events" },
        { key: PERMISSION_MODULES.ATTENDANCE, label: "Attendance" },
        { key: PERMISSION_MODULES.REPORTS, label: "Reports" },
        { key: PERMISSION_MODULES.GROUP_SETTINGS, label: "Group Settings" },
        { key: PERMISSION_MODULES.ROLES_PERMISSIONS, label: "Roles & Permissions" },
    ];

    const actions = [
        { key: PERMISSION_ACTIONS.VIEW, label: "View" },
        { key: PERMISSION_ACTIONS.CREATE, label: "Create" },
        { key: PERMISSION_ACTIONS.EDIT, label: "Edit" },
        { key: PERMISSION_ACTIONS.DELETE, label: "Delete" },
        { key: PERMISSION_ACTIONS.APPROVE, label: "Approve" },
        { key: PERMISSION_ACTIONS.EXPORT, label: "Export" },
        { key: PERMISSION_ACTIONS.PURGE, label: "Purge", danger: true },
    ];

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Edit Permissions: {position?.name}</DialogTitle>
                    <DialogDescription>
                        Configure what this position can do in each module.
                        <div className="flex items-center gap-2 mt-2 text-amber-600 bg-amber-50 p-2 rounded text-xs">
                            <AlertTriangle className="w-4 h-4" />
                            <span>Warning: 'Purge' allows permanent deletion. 'Approve' allows financial authorization. Grant carefully.</span>
                        </div>
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-4">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[180px]">Module</TableHead>
                                {actions.map(action => (
                                    <TableHead key={action.key} className="text-center">
                                        <span className={action.danger ? "text-red-600 font-bold" : ""}>{action.label}</span>
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow><TableCell colSpan={8} className="text-center py-8">Loading permissions...</TableCell></TableRow>
                            ) : (
                                modules.map(mod => {
                                    const perm = permissions[mod.key] || {};
                                    return (
                                        <TableRow key={mod.key}>
                                            <TableCell className="font-medium">{mod.label}</TableCell>
                                            {actions.map(action => {
                                                const isEnabled = perm[`can_${action.key}`];
                                                
                                                // Specific disabled logic for certain nonsensical combinations could go here
                                                // e.g., you can't "approve" reports
                                                let disabled = false;
                                                if (action.key !== PERMISSION_ACTIONS.VIEW && !perm.can_view) disabled = true;

                                                return (
                                                    <TableCell key={action.key} className="text-center">
                                                        <Checkbox 
                                                            checked={isEnabled} 
                                                            onCheckedChange={(val) => handleToggle(mod.key, action.key, val)}
                                                            disabled={disabled}
                                                            className={action.danger && isEnabled ? "data-[state=checked]:bg-red-600 data-[state=checked]:border-red-600" : ""}
                                                        />
                                                    </TableCell>
                                                );
                                            })}
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>

                <DialogFooter className="mt-6">
                    <Button variant="outline" onClick={onClose} disabled={isSaving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={isSaving || isLoading}>
                        {isSaving ? "Saving..." : "Save Permissions"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}