import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { format } from "date-fns";

export default function ObligationsList({ groupId, isAdmin }) {
    const [isGenerateOpen, setIsGenerateOpen] = useState(false);
    const queryClient = useQueryClient();

    // Fetch data
    const { data: obligations, isLoading } = useQuery({
        queryKey: ['obligations', groupId],
        queryFn: () => base44.entities.ContributionObligation.filter({ group_id: groupId }),
    });

    const { data: members } = useQuery({
        queryKey: ['members-basic', groupId],
        queryFn: () => base44.entities.Membership.filter({ group_id: groupId }),
    });

    const { data: types } = useQuery({
        queryKey: ['contribution-types', groupId],
        queryFn: () => base44.entities.ContributionType.filter({ group_id: groupId }),
    });

    // Helper to resolve names
    const getMemberName = (id) => {
        const m = members?.find(x => x.id === id);
        return m ? (m.full_name || `Member ${id.substr(0,4)}`) : id;
    };

    const getTypeName = (id) => {
        const t = types?.find(x => x.id === id);
        return t ? t.name : id;
    };

    const generateMutation = useMutation({
        mutationFn: async ({ typeId, period }) => {
            const type = types.find(t => t.id === typeId);
            if (!type) throw new Error("Type not found");

            const activeMembers = await base44.entities.Membership.filter({ group_id: groupId, membership_status: 'active' });
            
            const newObligations = activeMembers.map(m => ({
                group_id: groupId,
                membership_id: m.id,
                contribution_type_id: typeId,
                period: period,
                expected_amount: type.default_amount,
                status: 'expected',
                due_date: new Date().toISOString() // Simplified due date
            }));

            // Use bulkCreate
            return base44.entities.ContributionObligation.bulkCreate(newObligations);
        },
        onSuccess: () => {
            setIsGenerateOpen(false);
            queryClient.invalidateQueries(['obligations', groupId]);
        }
    });

    const handleGenerate = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        generateMutation.mutate({
            typeId: formData.get('contribution_type_id'),
            period: formData.get('period'),
        });
    };

    // Prepare table data with resolved names
    const tableData = obligations?.map(o => ({
        ...o,
        memberName: getMemberName(o.membership_id),
        typeName: getTypeName(o.contribution_type_id),
        // paidAmount: 0 // Calculation would require joining payments. For now, 0 or derived from status.
    })) || [];

    return (
        <div className="space-y-4">
            {isAdmin && (
                <div className="flex justify-end">
                    <Button onClick={() => setIsGenerateOpen(true)}><Calendar className="mr-2 h-4 w-4"/> Generate Obligations</Button>
                </div>
            )}
            
            <DataTable 
                data={tableData}
                isLoading={isLoading}
                columns={[
                    { header: "Member", accessor: "memberName" },
                    { header: "Type", accessor: "typeName" },
                    { header: "Period", accessor: "period" },
                    { header: "Expected", accessor: "expected_amount", render: (row) => `$${row.expected_amount}` },
                    { header: "Paid", accessor: "status", render: (row) => row.status === 'paid' ? `$${row.expected_amount}` : '$0.00' }, // Simplified
                    { header: "Status", accessor: "status", render: (row) => <StatusBadge status={row.status} /> },
                    { header: "Due Date", accessor: "due_date", render: (row) => row.due_date ? format(new Date(row.due_date), 'MMM d, yyyy') : '-' },
                ]}
                filters={[
                    { key: 'status', label: 'Status', options: [{label: 'Expected', value: 'expected'}, {label: 'Paid', value: 'paid'}, {label: 'Overdue', value: 'overdue'}] },
                    { key: 'typeName', label: 'Type', options: types?.map(t => ({label: t.name, value: t.name})) || [] }
                ]}
                searchPlaceholder="Search member..."
            />

            <Dialog open={isGenerateOpen} onOpenChange={setIsGenerateOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Generate Obligations</DialogTitle></DialogHeader>
                    <form onSubmit={handleGenerate} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Contribution Type</Label>
                            <Select name="contribution_type_id" required>
                                <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                                <SelectContent>
                                    {types?.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Period</Label>
                            <Input name="period" placeholder="e.g. 2024, or Jan-2024" required />
                        </div>
                        <DialogFooter className="mt-4">
                            <Button type="submit">Generate</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}