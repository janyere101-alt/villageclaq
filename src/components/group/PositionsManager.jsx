import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Settings, Users, Shield, ShieldAlert, Lock, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import PermissionMatrix from './PermissionMatrix';
import { DEFAULT_POSITIONS, POSITION_TEMPLATES, PERMISSION_MODULES, PERMISSION_ACTIONS } from "@/components/services/PermissionsService";

export default function PositionsManager({ groupId }) {
    const queryClient = useQueryClient();
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [createStep, setCreateStep] = useState(1);
    const [editingPermissionsFor, setEditingPermissionsFor] = useState(null);
    
    // Create Form State
    const [newPosition, setNewPosition] = useState({ name: "", description: "", templateId: "blank" });
    const [previewPermissions, setPreviewPermissions] = useState({});

    // Fetch Positions
    const { data: positions, isLoading } = useQuery({
        queryKey: ['group-positions', groupId],
        queryFn: async () => {
            if (!groupId) return [];
            return await base44.entities.GroupPosition.filter({ group_id: groupId });
        },
        enabled: !!groupId
    });

    // Create Position and Permissions
    const handleCreateSave = async () => {
        try {
            // 1. Create Position
            const pos = await base44.entities.GroupPosition.create({
                group_id: groupId,
                name: newPosition.name,
                description: newPosition.description,
                is_system_default: false,
                is_protected: false
            });

            // 2. Create Permissions
            const promises = Object.values(previewPermissions).map(perm => 
                base44.entities.PositionPermission.create({
                    group_position_id: pos.id,
                    module: perm.module,
                    can_view: perm.can_view,
                    can_create: perm.can_create,
                    can_edit: perm.can_edit,
                    can_delete: perm.can_delete,
                    can_purge: perm.can_purge,
                    can_export: perm.can_export,
                    can_approve: perm.can_approve
                })
            );
            
            await Promise.all(promises);

            queryClient.invalidateQueries(['group-positions', groupId]);
            setIsCreateOpen(false);
            setCreateStep(1);
            setNewPosition({ name: "", description: "", templateId: "blank" });
            setPreviewPermissions({});
            toast.success("Position created successfully");
        } catch (error) {
            console.error("Failed to create position", error);
            toast.error("Failed to create position");
        }
    };

    // Delete Mutation
    const deleteMutation = useMutation({
        mutationFn: (id) => base44.entities.GroupPosition.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries(['group-positions', groupId]);
            toast.success("Position deleted");
        },
        onError: () => toast.error("Failed to delete position")
    });

    const handleDelete = (id) => {
        if (confirm("Are you sure? This will remove permissions for any member currently assigned this position.")) {
            deleteMutation.mutate(id);
        }
    };

    const handleTemplateChange = (templateId) => {
        const template = POSITION_TEMPLATES.find(t => t.id === templateId);
        setNewPosition(prev => ({
            ...prev,
            templateId,
            name: prev.name || template?.defaultName || "",
            description: prev.description || template?.description || ""
        }));
    };

    const initializePreview = () => {
        const template = POSITION_TEMPLATES.find(t => t.id === newPosition.templateId);
        const permMap = {};
        
        Object.values(PERMISSION_MODULES).forEach(mod => {
            // Find if template has override for this module
            const tPerm = template?.permissions?.find(p => p.module === mod);
            
            permMap[mod] = {
                module: mod,
                can_view: tPerm?.can_view || false,
                can_create: tPerm?.can_create || false,
                can_edit: tPerm?.can_edit || false,
                can_delete: tPerm?.can_delete || false,
                can_purge: tPerm?.can_purge || false,
                can_export: tPerm?.can_export || false,
                can_approve: tPerm?.can_approve || false
            };
        });
        setPreviewPermissions(permMap);
        setCreateStep(2);
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h3 className="text-lg font-medium">Positions & Permissions</h3>
                    <p className="text-sm text-slate-500">Define roles and what they can do in the group.</p>
                </div>
                <Button onClick={() => { setIsCreateOpen(true); setCreateStep(1); }}>
                    <Plus className="w-4 h-4 mr-2" /> Add Position
                </Button>
            </div>

            <div className="border rounded-md">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Position Name</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-4">Loading...</TableCell></TableRow>
                        ) : positions?.length === 0 ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8 text-slate-500">No positions defined.</TableCell></TableRow>
                        ) : (
                            positions?.map(pos => (
                                <TableRow key={pos.id}>
                                    <TableCell className="font-medium">{pos.name}</TableCell>
                                    <TableCell className="text-slate-500 text-sm">{pos.description}</TableCell>
                                    <TableCell>
                                        {pos.is_system_default && (
                                            <Badge variant="secondary" className="text-xs">System Default</Badge>
                                        )}
                                        {pos.is_protected && (
                                            <Badge variant="outline" className="ml-2 text-xs border-amber-200 text-amber-600 bg-amber-50">Protected</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button 
                                                variant="outline" 
                                                size="sm"
                                                onClick={() => setEditingPermissionsFor(pos)}
                                            >
                                                <Shield className="w-3.5 h-3.5 mr-2" />
                                                Permissions
                                            </Button>
                                            {!pos.is_protected && (
                                                <Button 
                                                    variant="ghost" 
                                                    size="icon" 
                                                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                                    onClick={() => handleDelete(pos.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Create Dialog */}
            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent className={createStep === 2 ? "max-w-4xl" : "max-w-lg"}>
                    <DialogHeader>
                        <DialogTitle>{createStep === 1 ? "Create New Position" : "Configure Permissions"}</DialogTitle>
                        <DialogDescription>
                            {createStep === 1 ? "Start from a template or create a custom role." : `Review permissions for ${newPosition.name}.`}
                        </DialogDescription>
                    </DialogHeader>
                    
                    {createStep === 1 ? (
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Template</label>
                                <Select value={newPosition.templateId} onValueChange={handleTemplateChange}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a template" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {POSITION_TEMPLATES.map(t => (
                                            <SelectItem key={t.id} value={t.id}>{t.defaultName}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-slate-500">Templates pre-fill permissions for common roles. You can still adjust them next.</p>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Position Name</label>
                                <Input 
                                    value={newPosition.name} 
                                    onChange={(e) => setNewPosition({...newPosition, name: e.target.value})}
                                    placeholder="e.g. Welfare Officer"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Description</label>
                                <Textarea 
                                    value={newPosition.description} 
                                    onChange={(e) => setNewPosition({...newPosition, description: e.target.value})}
                                    placeholder="Describe the role..."
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="py-4 max-h-[60vh] overflow-y-auto">
                            {/* Reuse PermissionMatrix logic via a mock component or direct render */}
                            {/* We can't reuse PermissionMatrix directly because it fetches from DB. We render the table here directly. */}
                            <PermissionTable 
                                permissions={previewPermissions} 
                                onToggle={(mod, action, val) => {
                                    setPreviewPermissions(prev => {
                                        const modPerms = { ...prev[mod] };
                                        modPerms[`can_${action}`] = val;
                                        if (action === PERMISSION_ACTIONS.VIEW && !val) {
                                            Object.keys(modPerms).forEach(key => {
                                                if (key.startsWith('can_') && key !== 'can_view') modPerms[key] = false;
                                            });
                                        }
                                        if (action !== PERMISSION_ACTIONS.VIEW && val) modPerms.can_view = true;
                                        return { ...prev, [mod]: modPerms };
                                    });
                                }} 
                            />
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => createStep === 1 ? setIsCreateOpen(false) : setCreateStep(1)}>
                            {createStep === 1 ? 'Cancel' : 'Back'}
                        </Button>
                        {createStep === 1 ? (
                            <Button onClick={initializePreview} disabled={!newPosition.name}>
                                Next <ArrowRight className="w-4 h-4 ml-2" />
                            </Button>
                        ) : (
                            <Button onClick={handleCreateSave}>Save Position</Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Existing Permissions Matrix Dialog */}
            {editingPermissionsFor && (
                <PermissionMatrix 
                    position={editingPermissionsFor} 
                    isOpen={!!editingPermissionsFor}
                    onClose={() => setEditingPermissionsFor(null)}
                />
            )}
        </div>
    );
}

// Helper for the Create Wizard preview
function PermissionTable({ permissions, onToggle }) {
    const { Checkbox } = require("@/components/ui/checkbox");
    // Note: importing checkbox inside function component is weird, assuming it's available in scope or standard import
    // Let's trust standard imports at top.
    
    // Reuse module/action defs
    const modules = Object.values(PERMISSION_MODULES);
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
                {modules.map(mod => {
                    const perm = permissions[mod] || {};
                    return (
                        <TableRow key={mod}>
                            <TableCell className="font-medium capitalize">{mod.replace('_', ' ')}</TableCell>
                            {actions.map(action => {
                                const isEnabled = perm[`can_${action.key}`];
                                let disabled = false;
                                if (action.key !== PERMISSION_ACTIONS.VIEW && !perm.can_view) disabled = true;

                                return (
                                    <TableCell key={action.key} className="text-center">
                                        <input
                                            type="checkbox"
                                            checked={isEnabled || false}
                                            onChange={(e) => onToggle(mod, action.key, e.target.checked)}
                                            disabled={disabled}
                                            className={`h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary ${action.danger && isEnabled ? "accent-red-600" : ""}`}
                                        />
                                    </TableCell>
                                );
                            })}
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );
}