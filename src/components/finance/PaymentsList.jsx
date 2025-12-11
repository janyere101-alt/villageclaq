import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Wallet } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import SyncIndicator from "@/components/ui/SyncIndicator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { format } from "date-fns";
import { useOfflineMutation } from '@/components/hooks/useOfflineMutation';
import { SyncManager } from '@/components/services/SyncManager';

export default function PaymentsList({ groupId, isAdmin }) {
    const [isRecordOpen, setIsRecordOpen] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const queryClient = useQueryClient(); // Add queryClient import

    // Fetch Data
    const { data: payments, isLoading } = useQuery({
        queryKey: ['payments', groupId],
        queryFn: async () => {
            const serverData = await base44.entities.ContributionPayment.filter({ group_id: groupId });
            const localData = SyncManager.getPendingItems('ContributionPayment');
            return [...localData, ...serverData];
        },
    });

    const confirmMutation = useMutation({
        mutationFn: async ({ id, status, membershipId }) => {
            const user = await base44.auth.me();
            const adminMembership = (await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId }))?.[0];
            
            return base44.entities.ContributionPayment.update(id, {
                confirmation_status: status,
                confirmed_by_membership_id: adminMembership?.id,
                confirmed_at: new Date().toISOString()
            });
        },
        onSuccess: () => queryClient.invalidateQueries(['payments', groupId])
    });

    const { data: members } = useQuery({
        queryKey: ['members-basic', groupId],
        queryFn: () => base44.entities.Membership.filter({ group_id: groupId }),
    });

    const { data: types } = useQuery({
        queryKey: ['contribution-types', groupId],
        queryFn: () => base44.entities.ContributionType.filter({ group_id: groupId }),
    });

    // Resolve Names
    const getMemberName = (id) => {
        const m = members?.find(x => x.id === id);
        return m ? (m.full_name || `Member ${id.substr(0,4)}`) : id;
    };
    const getTypeName = (id) => {
        const t = types?.find(x => x.id === id);
        return t ? t.name : id;
    };

    const recordMutation = useOfflineMutation({
        entity: 'ContributionPayment',
        action: 'create',
        queryKeyToInvalidate: ['payments', groupId],
        onSuccess: () => setIsRecordOpen(false)
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        
        const user = await base44.auth.me();
        const adminMembership = (await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId }))?.[0];
        
        const channel = formData.get('payment_method');
        // Map channel to method category
        const methodMap = {
            'cash': 'cash',
            'mobile_money': 'mobile_money',
            'bank_transfer': 'bank_transfer'
        };

        recordMutation.mutate({
            group_id: groupId,
            membership_id: formData.get('membership_id'),
            contribution_type_id: formData.get('contribution_type_id'),
            amount: parseFloat(formData.get('amount')),
            payment_date: formData.get('payment_date'),
            payment_method: methodMap[channel] || 'other',
            payment_channel: channel,
            confirmation_status: 'confirmed',
            reference: formData.get('reference'),
            recorded_by_membership_id: adminMembership?.id
        });
    };

    const filteredPayments = payments?.filter(p => {
        if (statusFilter === 'all') return true;
        return p.confirmation_status === statusFilter;
    });

    const tableData = filteredPayments?.map(p => ({
        ...p,
        memberName: getMemberName(p.membership_id),
        typeName: getTypeName(p.contribution_type_id),
        recordedBy: p.recorded_by_membership_id ? getMemberName(p.recorded_by_membership_id) : (p.paid_by_user_id ? 'Self-Reported' : 'Admin')
    })) || [];

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <div className="flex gap-2">
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="pending">Pending Confirmation</SelectItem>
                            <SelectItem value="confirmed">Confirmed</SelectItem>
                            <SelectItem value="rejected">Rejected</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                {isAdmin && (
                    <Button onClick={() => setIsRecordOpen(true)} className="bg-emerald-600 hover:bg-emerald-700">
                        <Wallet className="mr-2 h-4 w-4"/> Record Payment
                    </Button>
                )}
            </div>

            <DataTable 
                data={tableData}
                isLoading={isLoading}
                columns={[
                    { header: "Date", accessor: "payment_date", render: (row) => (
                        <div className="flex items-center gap-2">
                            {row.payment_date ? format(new Date(row.payment_date), 'MMM d, yyyy') : '-'}
                            <SyncIndicator isOffline={row.is_offline_capture} status={row.sync_status} error={row.sync_error_message} />
                        </div>
                    )},
                    { header: "Member", accessor: "memberName" },
                    { header: "Contribution Type", accessor: "typeName" },
                    { header: "Amount", accessor: "amount", render: (row) => `$${row.amount}` },
                    { header: "Channel", accessor: "payment_channel", render: (row) => <span className="capitalize text-xs bg-slate-100 px-2 py-1 rounded">{row.payment_channel?.replace('_', ' ') || row.payment_method}</span> },
                    { header: "Status", accessor: "confirmation_status", render: (row) => {
                        const colors = { confirmed: 'bg-green-100 text-green-800', pending: 'bg-yellow-100 text-yellow-800', rejected: 'bg-red-100 text-red-800' };
                        return <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${colors[row.confirmation_status || 'pending']}`}>{row.confirmation_status || 'pending'}</span>
                    }},
                    { header: "Ext. Ref", accessor: "external_reference", render: (row) => row.external_reference || row.reference },
                    { header: "Reported By", accessor: "recordedBy", render: (row) => <span className="text-xs text-gray-500">{row.recordedBy}</span> },
                    { header: "Actions", accessor: "id", render: (row) => (
                        isAdmin && row.confirmation_status === 'pending' && (
                            <div className="flex gap-2">
                                <Button size="sm" variant="outline" className="h-7 text-green-600 hover:bg-green-50 hover:text-green-700" onClick={() => confirmMutation.mutate({ id: row.id, status: 'confirmed' })}>Confirm</Button>
                                <Button size="sm" variant="outline" className="h-7 text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => confirmMutation.mutate({ id: row.id, status: 'rejected' })}>Reject</Button>
                            </div>
                        )
                    )}
                ]}
                searchPlaceholder="Search payments..."
            />

            <Dialog open={isRecordOpen} onOpenChange={setIsRecordOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Record Payment</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Member</Label>
                            <Select name="membership_id" required>
                                <SelectTrigger><SelectValue placeholder="Select member" /></SelectTrigger>
                                <SelectContent>
                                    {members?.map(m => <SelectItem key={m.id} value={m.id}>{m.full_name || `Member ${m.id.substr(0,4)}`}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Contribution Type</Label>
                            <Select name="contribution_type_id" required>
                                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                                <SelectContent>
                                    {types?.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Amount</Label>
                                <Input name="amount" type="number" step="0.01" required />
                            </div>
                            <div className="space-y-2">
                                <Label>Payment Date</Label>
                                <Input name="payment_date" type="date" defaultValue={new Date().toISOString().split('T')[0]} required />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Payment Method</Label>
                            <Select name="payment_method" defaultValue="cash">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cash">Cash</SelectItem>
                                    <SelectItem value="mobile_money">Mobile Money</SelectItem>
                                    <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Reference</Label>
                            <Input name="reference" placeholder="Receipt number, etc." />
                        </div>
                        <DialogFooter className="mt-4">
                            <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">Save Payment</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}