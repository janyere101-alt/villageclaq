import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Ticket, Copy, Check, Plus, RefreshCw } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import { toast } from "sonner";

export default function AdminVouchers() {
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const queryClient = useQueryClient();

    // Fetch Vouchers
    const { data: vouchers, isLoading } = useQuery({
        queryKey: ['admin-vouchers'],
        queryFn: () => base44.entities.SubscriptionVoucher.list({ sort: { created_date: -1 } }),
    });

    // Fetch Plans for dropdown
    const { data: plans } = useQuery({
        queryKey: ['plans'],
        queryFn: () => base44.entities.SubscriptionPlan.list(),
    });

    // Helper to resolve plan name
    const getPlanName = (id) => plans?.find(p => p.id === id)?.name || id;

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-neutral-dark">Subscription Vouchers</h1>
                    <p className="text-gray-500">Generate and manage prepaid codes for offline subscription payments.</p>
                </div>
                <Button onClick={() => setIsCreateOpen(true)} className="bg-primary hover:bg-teal-800">
                    <Plus className="mr-2 h-4 w-4" /> Generate Voucher
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <StatCard label="Total Vouchers" value={vouchers?.length || 0} />
                <StatCard label="Unassigned" value={vouchers?.filter(v => v.status === 'unassigned').length || 0} className="bg-blue-50 text-blue-700" />
                <StatCard label="Redeemed" value={vouchers?.filter(v => v.status === 'redeemed').length || 0} className="bg-green-50 text-green-700" />
                <StatCard label="Expired" value={vouchers?.filter(v => v.status === 'expired').length || 0} className="bg-red-50 text-red-700" />
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>All Vouchers</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable 
                        data={vouchers || []}
                        isLoading={isLoading}
                        columns={[
                            { header: "Code", accessor: "code", render: (row) => <CodeDisplay code={row.code} /> },
                            { header: "Plan", accessor: "subscription_plan_id", render: (row) => getPlanName(row.subscription_plan_id) },
                            { header: "Duration", accessor: "months_covered", render: (row) => `${row.months_covered} Month(s)` },
                            { header: "Amount", accessor: "amount_paid", render: (row) => `${row.amount_paid} ${row.currency || 'USD'}` },
                            { header: "Channel", accessor: "payment_channel", render: (row) => <span className="capitalize">{row.payment_channel?.replace(/_/g, ' ')}</span> },
                            { header: "Status", accessor: "status", render: (row) => <StatusBadge status={row.status} /> },
                            { header: "Redeemed At", accessor: "redeemed_at", render: (row) => row.redeemed_at ? new Date(row.redeemed_at).toLocaleDateString() : '-' },
                        ]}
                        filters={[
                            { key: 'status', label: 'Status', options: [
                                { label: 'Unassigned', value: 'unassigned' },
                                { label: 'Assigned', value: 'assigned' },
                                { label: 'Redeemed', value: 'redeemed' },
                                { label: 'Expired', value: 'expired' }
                            ]}
                        ]}
                        searchPlaceholder="Search code..."
                    />
                </CardContent>
            </Card>

            <CreateVoucherDialog 
                open={isCreateOpen} 
                onOpenChange={setIsCreateOpen} 
                plans={plans}
                onSuccess={() => queryClient.invalidateQueries(['admin-vouchers'])}
            />
        </div>
    );
}

function StatCard({ label, value, className }) {
    return (
        <div className={`p-4 rounded-xl border bg-white shadow-sm ${className}`}>
            <div className="text-sm font-medium opacity-80">{label}</div>
            <div className="text-2xl font-bold">{value}</div>
        </div>
    );
}

function CodeDisplay({ code }) {
    const [copied, setCopied] = useState(false);
    const copy = () => {
        navigator.clipboard.writeText(code);
        setCopied(true);
        toast.success("Code copied to clipboard");
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="flex items-center gap-2 group">
            <code className="bg-slate-100 px-2 py-1 rounded text-sm font-mono font-bold text-slate-700">{code}</code>
            <button onClick={copy} className="text-slate-400 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            </button>
        </div>
    );
}

function CreateVoucherDialog({ open, onOpenChange, plans, onSuccess }) {
    const [generatedCode, setGeneratedCode] = useState("");
    const user = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() }).data;

    const generateCode = () => {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I, O, 0, 1
        let result = 'VC-';
        for (let i = 0; i < 4; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
        result += '-';
        for (let i = 0; i < 4; i++) result += chars.charAt(Math.floor(Math.random() * chars.length));
        setGeneratedCode(result);
    };

    const mutation = useMutation({
        mutationFn: (data) => base44.entities.SubscriptionVoucher.create(data),
        onSuccess: () => {
            toast.success("Voucher generated successfully");
            onSuccess();
            onOpenChange(false);
            setGeneratedCode("");
        },
        onError: () => toast.error("Failed to generate voucher")
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        mutation.mutate({
            code: formData.get('code'),
            subscription_plan_id: formData.get('subscription_plan_id'),
            billing_cycle: formData.get('billing_cycle'),
            months_covered: parseInt(formData.get('months_covered')),
            amount_paid: parseFloat(formData.get('amount_paid')),
            currency: 'USD', // Default for now
            payment_channel: formData.get('payment_channel'),
            status: 'unassigned',
            created_by_admin_user_id: user?.id
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Generate Voucher</DialogTitle>
                    <DialogDescription>Create a new prepaid subscription voucher.</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label>Voucher Code</Label>
                        <div className="flex gap-2">
                            <Input 
                                name="code" 
                                value={generatedCode} 
                                onChange={(e) => setGeneratedCode(e.target.value.toUpperCase())}
                                placeholder="Click generate..." 
                                required 
                                className="font-mono"
                            />
                            <Button type="button" variant="outline" onClick={generateCode}>
                                <RefreshCw className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Plan</Label>
                            <Select name="subscription_plan_id" required>
                                <SelectTrigger><SelectValue placeholder="Select Plan" /></SelectTrigger>
                                <SelectContent>
                                    {plans?.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Billing Cycle</Label>
                            <Select name="billing_cycle" defaultValue="monthly">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="monthly">Monthly</SelectItem>
                                    <SelectItem value="annual">Annual</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Months Covered</Label>
                            <Input name="months_covered" type="number" min="1" defaultValue="1" required />
                        </div>
                        <div className="space-y-2">
                            <Label>Amount Paid ($)</Label>
                            <Input name="amount_paid" type="number" min="0" step="0.01" required />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Payment Received Via</Label>
                        <Select name="payment_channel" defaultValue="mobile_money_manual">
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="mobile_money_manual">Mobile Money</SelectItem>
                                <SelectItem value="zelle">Zelle</SelectItem>
                                <SelectItem value="cash_app">Cash App</SelectItem>
                                <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                                <SelectItem value="cash">Cash</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <DialogFooter className="mt-4">
                        <Button type="submit" disabled={mutation.isPending}>
                            {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Generate
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}