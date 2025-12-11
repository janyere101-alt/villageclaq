import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Check, X } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";

export default function ContributionTypes({ groupId, isAdmin }) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedType, setSelectedType] = useState(null);
    const [detailYear, setDetailYear] = useState(new Date().getFullYear());
    const queryClient = useQueryClient();

    // Fetch Group to check Org context
    const { data: group } = useQuery({
        queryKey: ['group', groupId],
        queryFn: () => base44.entities.Group.get(groupId),
        enabled: !!groupId
    });

    const organizationId = group?.organization_id;

    // Fetch Sharing Settings if Org exists
    const { data: sharingSettings } = useQuery({
        queryKey: ['org-sharing', organizationId],
        queryFn: async () => {
             const res = await base44.entities.OrgSharingSettings.filter({ organization_id: organizationId });
             return res?.[0];
        },
        enabled: !!organizationId
    });

    const { data: types, isLoading } = useQuery({
        queryKey: ['contribution-types', groupId, organizationId],
        queryFn: async () => {
            // 1. Fetch Local
            const local = await base44.entities.ContributionType.filter({ group_id: groupId });
            
            // 2. Fetch Shared (if enabled)
            let shared = [];
            if (organizationId && sharingSettings?.sharing_mode === 'shared_resources' && sharingSettings?.share_contribution_types) {
                // Fetch Org-scoped types. Note: ideally we filter by scope_level='org' but API filter is simple equality.
                // Assuming we fetch all for org and filter client side or backend handles it.
                // Let's assume we fetch by organization_id and then filter for scope_level='org'
                try {
                     const orgTypes = await base44.entities.ContributionType.filter({ organization_id: organizationId });
                     shared = orgTypes.filter(t => t.scope_level === 'org');
                } catch (e) {
                    console.error("Failed to fetch shared types", e);
                }
            }
            
            // Merge: avoid duplicates if any (though IDs should differ)
            return [...local, ...shared];
        },
        enabled: !!groupId && (organizationId ? !!sharingSettings : true) // Wait for settings if org exists
    });

    // Check if current user is Enterprise Admin (to allow creating Org-scoped types)
    // We need user membership context. Passed 'isAdmin' is generic.
    // Let's re-fetch membership detailed check or assume passed prop is sufficient?
    // Passed 'isAdmin' is true for group admin. Enterprise admin is also group admin.
    // We need specific 'is_enterprise_admin' check.
    const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
    const { data: membership } = useQuery({
        queryKey: ['my-membership', groupId, user?.id],
        queryFn: async () => (await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId }))?.[0],
        enabled: !!user && !!groupId
    });
    const isEnterpriseAdmin = membership?.is_enterprise_admin;
    const isHQ = group?.group_level === 'hq';

    const createMutation = useMutation({
        mutationFn: (data) => base44.entities.ContributionType.create({ ...data, group_id: groupId }),
        onSuccess: () => {
            setIsDialogOpen(false);
            queryClient.invalidateQueries(['contribution-types', groupId]);
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const scope = formData.get('scope_level') || 'group';
        
        createMutation.mutate({
            name: formData.get('name'),
            category: formData.get('category'),
            frequency: formData.get('frequency'),
            default_amount: parseFloat(formData.get('default_amount')),
            is_mandatory: formData.get('is_mandatory') === 'on',
            scope_level: scope,
            organization_id: scope === 'org' ? organizationId : null,
            // active: true 
        });
    };

    return (
        <div className="space-y-4">
            {isAdmin && (
                <div className="flex justify-end">
                    <Button onClick={() => setIsDialogOpen(true)}><Plus className="mr-2 h-4 w-4"/> Create Contribution Type</Button>
                </div>
            )}
            <DataTable 
                data={types || []}
                isLoading={isLoading}
                columns={[
                    { header: "Name", accessor: "name", render: (row) => (
                        <div className="cursor-pointer hover:text-primary transition-colors" onClick={() => setSelectedType(row)}>
                            <div className="font-medium flex items-center gap-2">
                                {row.name}
                                <span className="text-[10px] text-gray-400 bg-gray-100 px-1.5 rounded-full border border-gray-200">View History</span>
                            </div>
                            {row.scope_level === 'org' && <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">ORG SHARED</span>}
                        </div>
                    )},
                    { header: "Category", accessor: "category", render: (row) => <span className="capitalize">{row.category?.replace(/_/g, ' ')}</span> },
                    { header: "Frequency", accessor: "frequency", render: (row) => <span className="capitalize">{row.frequency?.replace(/_/g, ' ')}</span> },
                    { header: "Default Amount", accessor: "default_amount", render: (row) => `$${row.default_amount}` },
                    { header: "Mandatory?", accessor: "is_mandatory", render: (row) => row.is_mandatory ? <Check className="w-4 h-4 text-green-500"/> : <X className="w-4 h-4 text-gray-300"/> },
                    { header: "Active?", accessor: "id", render: () => <Check className="w-4 h-4 text-green-500"/> }, 
                ]}
            />

            <TypeHistorySheet 
                type={selectedType} 
                isOpen={!!selectedType} 
                onClose={() => setSelectedType(null)} 
                year={detailYear}
                onYearChange={setDetailYear}
                groupId={groupId}
            />

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Create Contribution Type</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Name</Label>
                            <Input name="name" required placeholder="e.g. Monthly Dues" />
                        </div>
                        <div className="space-y-2">
                            <Label>Category</Label>
                            <Select name="category" defaultValue="membership_fee">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="membership_fee">Membership Fee</SelectItem>
                                    <SelectItem value="custom_contribution">Custom Contribution</SelectItem>
                                    <SelectItem value="relief_plan_contribution">Relief Plan Linked</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Frequency</Label>
                            <Select name="frequency" defaultValue="monthly">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="monthly">Monthly</SelectItem>
                                    <SelectItem value="annual">Annual</SelectItem>
                                    <SelectItem value="per_event">Per Event</SelectItem>
                                    <SelectItem value="one_time">One Time</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Default Amount</Label>
                            <Input name="default_amount" type="number" step="0.01" required />
                        </div>
                        <div className="flex items-center space-x-2 pt-2">
                            <Switch name="is_mandatory" id="is_mandatory" defaultChecked />
                            <Label htmlFor="is_mandatory">Mandatory Contribution</Label>
                        </div>

                        {isEnterpriseAdmin && isHQ && (
                            <div className="space-y-2 pt-2 border-t mt-2">
                                <Label>Scope (Enterprise)</Label>
                                <Select name="scope_level" defaultValue="group">
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="group">This Group Only</SelectItem>
                                        <SelectItem value="org">Organization Wide (Shared)</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-xs text-gray-500">
                                    Org-wide types are visible to branches if sharing is enabled.
                                </p>
                            </div>
                        )}

                        <DialogFooter className="mt-4">
                            <Button type="submit">Create Type</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function TypeHistorySheet({ type, isOpen, onClose, year, onYearChange, groupId }) {
    // Fetch Summary (Totals)
    const { data: summary } = useQuery({
        queryKey: ['type-summary', type?.id, year],
        queryFn: async () => {
             if (!type) return null;
             // Try to fetch aggregate if exists, or calculate
             const res = await base44.entities.ContributionTypeYearSummary.filter({ contribution_type_id: type.id, year });
             return res[0];
        },
        enabled: !!type && isOpen
    });

    // Fetch Member Details (Obligations)
    const { data: memberDetails, isLoading } = useQuery({
        queryKey: ['type-members', type?.id, year],
        queryFn: async () => {
             if (!type) return [];
             const obligations = await base44.entities.ContributionObligation.filter({ 
                 group_id: groupId, 
                 contribution_type_id: type.id
             });
             // Filter by year
             const yearObs = obligations.filter(o => (o.period || o.due_date)?.includes(String(year)));
             
             // Fetch members to resolve names
             const members = await base44.entities.Membership.filter({ group_id: groupId });
             
             return yearObs.map(o => {
                 const m = members.find(mem => mem.id === o.membership_id);
                 return {
                     ...o,
                     member_name: m?.role_name === 'President' ? 'Admin User' : `Member ${o.membership_id.substr(0,4)}`,
                     expected: o.expected_amount || o.amount,
                     paid: o.status === 'paid' ? (o.amount || o.expected_amount) : 0, // Simplification
                     outstanding: o.status === 'paid' ? 0 : (o.amount || o.expected_amount),
                     status: o.status
                 };
             });
        },
        enabled: !!type && isOpen
    });

    return (
        <Sheet open={isOpen} onOpenChange={onClose}>
            <SheetContent className="sm:max-w-xl overflow-y-auto">
                <SheetHeader>
                    <SheetTitle>{type?.name} History</SheetTitle>
                    <SheetDescription>Track performance for {year}</SheetDescription>
                </SheetHeader>
                
                <div className="py-6 space-y-6">
                    <div className="flex items-center gap-4">
                        <Label>Select Year</Label>
                        <Select value={String(year)} onValueChange={(v) => onYearChange(parseInt(v))}>
                             <SelectTrigger className="w-32"><SelectValue/></SelectTrigger>
                             <SelectContent>
                                 {[0,1,2,3].map(i => <SelectItem key={i} value={String(new Date().getFullYear()-i)}>{new Date().getFullYear()-i}</SelectItem>)}
                             </SelectContent>
                        </Select>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        <div className="bg-slate-50 p-3 rounded text-center">
                            <div className="text-xs text-slate-500 font-bold">Expected</div>
                            <div className="text-lg font-bold">${summary?.total_expected || 0}</div>
                        </div>
                        <div className="bg-emerald-50 p-3 rounded text-center">
                            <div className="text-xs text-emerald-600 font-bold">Paid</div>
                            <div className="text-lg font-bold text-emerald-700">${summary?.total_paid || 0}</div>
                        </div>
                        <div className="bg-rose-50 p-3 rounded text-center">
                            <div className="text-xs text-rose-600 font-bold">Outstanding</div>
                            <div className="text-lg font-bold text-rose-700">${summary?.total_outstanding || 0}</div>
                        </div>
                    </div>

                    <div>
                        <h4 className="font-bold text-sm mb-2">Member Breakdown</h4>
                        <DataTable 
                            data={memberDetails || []}
                            isLoading={isLoading}
                            columns={[
                                { header: "Member", accessor: "member_name" },
                                { header: "Exp", accessor: "expected", render: r => `$${r.expected}` },
                                { header: "Paid", accessor: "paid", render: r => `$${r.paid}` },
                                { header: "Status", accessor: "status", render: r => 
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                        {r.status}
                                    </span> 
                                }
                            ]}
                            emptyMessage="No obligations found for this year."
                        />
                    </div>
                </div>
            </SheetContent>
        </Sheet>
    );
}