import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { CreditCard, Wallet, Ticket, CheckCircle2, AlertCircle, Loader2, History } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import { toast } from "sonner";
import { addMonths, format } from 'date-fns';
import { getBillingInstructionsForRegion, getUserRegionCode } from '@/components/utils/regionUtils';

export default function GroupBilling() {
    const [searchParams] = useSearchParams();
    const groupId = searchParams.get('groupId');
    const queryClient = useQueryClient();

    // Dialog States
    const [isVoucherOpen, setIsVoucherOpen] = useState(false);
    const [isOfflineOpen, setIsOfflineOpen] = useState(false);

    // Fetch User for Region
    const { data: user } = useQuery({
        queryKey: ['me'],
        queryFn: () => base44.auth.me(),
    });

    // Fetch Group Subscription
    const { data: subscription, isLoading: subLoading } = useQuery({
        queryKey: ['group-subscription', groupId],
        queryFn: async () => {
            const res = await base44.entities.GroupSubscription.filter({ group_id: groupId });
            return res[0];
        },
        enabled: !!groupId
    });

    const { data: group } = useQuery({
        queryKey: ['group', groupId],
        queryFn: () => base44.entities.Group.get(groupId),
        enabled: !!groupId
    });

    // Fetch Plan details
    const { data: plan } = useQuery({
        queryKey: ['plan', subscription?.subscription_plan_id],
        queryFn: () => base44.entities.SubscriptionPlan.get(subscription.subscription_plan_id),
        enabled: !!subscription
    });

    // Fetch Invoices
    const { data: invoices, isLoading: invoicesLoading } = useQuery({
        queryKey: ['subscription-invoices', groupId],
        queryFn: () => base44.entities.SubscriptionInvoice.filter({ group_id: groupId }, { created_date: -1 }),
        enabled: !!groupId
    });

    // --- Actions ---

    const handleStripePayment = async () => {
        // Mock Stripe Payment Flow
        try {
            toast.loading("Redirecting to Stripe...");
            await new Promise(r => setTimeout(r, 1500)); // Simulate delay
            
            // 1. Create Invoice if not exists (Simulated)
            const invoiceData = {
                group_id: groupId,
                subscription_plan_id: subscription.subscription_plan_id,
                billing_cycle: subscription.billing_cycle,
                amount_due: plan?.price_monthly || 0, // Simplified
                currency: 'USD',
                status: 'paid',
                due_date: new Date().toISOString(),
                period_start: new Date().toISOString(),
                period_end: addMonths(new Date(), 1).toISOString()
            };
            const invoice = await base44.entities.SubscriptionInvoice.create(invoiceData);

            // 2. Record Payment
            await base44.entities.SubscriptionPayment.create({
                group_id: groupId,
                invoice_id: invoice.id,
                amount: invoiceData.amount_due,
                currency: 'USD',
                payment_channel: 'stripe_card',
                status: 'confirmed',
                external_reference: `ch_${Math.random().toString(36).substr(2, 9)}`,
                processed_at: new Date().toISOString()
            });

            // 3. Update Subscription
            const newEndDate = subscription.end_date && new Date(subscription.end_date) > new Date()
                ? addMonths(new Date(subscription.end_date), 1)
                : addMonths(new Date(), 1);

            await base44.entities.GroupSubscription.update(subscription.id, {
                status: 'active',
                end_date: newEndDate.toISOString(),
                last_payment_at: new Date().toISOString(),
                next_payment_due_at: newEndDate.toISOString()
            });

            toast.dismiss();
            toast.success("Payment successful! Subscription extended.");
            queryClient.invalidateQueries(['group-subscription']);
            queryClient.invalidateQueries(['subscription-invoices']);
        } catch (err) {
            toast.dismiss();
            toast.error("Payment failed. Please try again.");
            console.error(err);
        }
    };

    const voucherRedemptionMutation = useMutation({
        mutationFn: async (code) => {
            // 1. Validate Voucher
            const vouchers = await base44.entities.SubscriptionVoucher.filter({ code: code.toUpperCase() });
            const voucher = vouchers[0];

            if (!voucher) throw new Error("Invalid voucher code");
            if (voucher.status === 'redeemed') throw new Error("Voucher already redeemed");
            if (voucher.status === 'expired') throw new Error("Voucher expired");
            if (voucher.status === 'cancelled') throw new Error("Voucher cancelled");
            if (voucher.assigned_to_group_id && voucher.assigned_to_group_id !== groupId) {
                throw new Error("Voucher is assigned to another group");
            }

            // 2. Redeem Voucher
            await base44.entities.SubscriptionVoucher.update(voucher.id, {
                status: 'redeemed',
                redeemed_by_group_id: groupId,
                assigned_to_group_id: groupId, // Ensure binding
                redeemed_at: new Date().toISOString()
            });

            // 3. Create Invoice Record
            const invoice = await base44.entities.SubscriptionInvoice.create({
                group_id: groupId,
                subscription_plan_id: voucher.subscription_plan_id,
                billing_cycle: voucher.billing_cycle,
                amount_due: voucher.amount_paid,
                currency: voucher.currency,
                status: 'paid',
                period_start: new Date().toISOString(),
                period_end: addMonths(new Date(), voucher.months_covered).toISOString(),
                due_date: new Date().toISOString()
            });

            // 4. Create Payment Record
            await base44.entities.SubscriptionPayment.create({
                group_id: groupId,
                invoice_id: invoice.id,
                amount: voucher.amount_paid,
                currency: voucher.currency,
                payment_channel: 'voucher',
                external_reference: voucher.code,
                status: 'confirmed',
                processed_at: new Date().toISOString()
            });

            // 5. Update Subscription
            // Determine start date logic: extends current end date if active/future, else starts now
            const currentEndDate = subscription.end_date ? new Date(subscription.end_date) : new Date();
            const effectiveStartDate = currentEndDate > new Date() ? currentEndDate : new Date();
            const newEndDate = addMonths(effectiveStartDate, voucher.months_covered);

            // Also check if plan needs updating if they bought a different plan voucher
            const planUpdate = voucher.subscription_plan_id !== subscription.subscription_plan_id 
                ? { subscription_plan_id: voucher.subscription_plan_id } 
                : {};

            await base44.entities.GroupSubscription.update(subscription.id, {
                status: 'active',
                end_date: newEndDate.toISOString(),
                last_payment_at: new Date().toISOString(),
                next_payment_due_at: newEndDate.toISOString(),
                ...planUpdate
            });

            return { newEndDate };
        },
        onSuccess: (data) => {
            setIsVoucherOpen(false);
            toast.success(`Voucher redeemed! Valid until ${format(data.newEndDate, 'MMM d, yyyy')}`);
            queryClient.invalidateQueries(['group-subscription']);
            queryClient.invalidateQueries(['subscription-invoices']);
        },
        onError: (err) => {
            toast.error(err.message);
        }
    });

    if (subLoading || !subscription) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

    const daysRemaining = subscription.end_date 
        ? Math.ceil((new Date(subscription.end_date) - new Date()) / (1000 * 60 * 60 * 24))
        : 0;

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div>
                <h1 className="text-3xl font-bold text-neutral-dark">Billing & Subscription</h1>
                <p className="text-gray-500">Manage your VillageClaq plan and billing history.</p>
            </div>

            {/* Current Plan Card */}
            <Card className="border-l-4 border-l-primary shadow-md">
                <CardHeader className="flex flex-row justify-between items-start pb-2">
                    <div>
                        <Badge variant="outline" className="mb-2 bg-primary/10 text-primary border-primary/20">
                            Current Plan
                        </Badge>
                        <CardTitle className="text-2xl">{plan?.name || "Loading..."}</CardTitle>
                        <CardDescription>{plan?.description}</CardDescription>
                    </div>
                    <div className="text-right">
                         <div className={`text-sm font-bold uppercase tracking-wider ${subscription.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
                             {subscription.status}
                         </div>
                         {daysRemaining > 0 ? (
                             <div className="text-sm text-gray-500">{daysRemaining} days remaining</div>
                         ) : (
                             <div className="text-sm text-red-500 font-medium">Expired</div>
                         )}
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                        <div>
                            <div className="text-xs text-gray-500 uppercase font-medium">Next Renewal</div>
                            <div className="font-semibold">{subscription.end_date ? format(new Date(subscription.end_date), 'MMM d, yyyy') : '-'}</div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 uppercase font-medium">Amount</div>
                            <div className="font-semibold">${plan?.price_monthly}/mo</div>
                        </div>
                        <div>
                            <div className="text-xs text-gray-500 uppercase font-medium">Billing Cycle</div>
                            <div className="font-semibold capitalize">{subscription.billing_cycle}</div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Payment Options */}
            <div className="space-y-4">
                <h2 className="text-xl font-bold text-neutral-dark">Renew Subscription</h2>
                <div className="grid md:grid-cols-3 gap-4">
                    <Card 
                        className="cursor-pointer hover:border-primary hover:shadow-md transition-all group"
                        onClick={handleStripePayment}
                    >
                        <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                <CreditCard className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold">Pay with Card</h3>
                                <p className="text-xs text-gray-500">Instant renewal via Stripe</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card 
                        className="cursor-pointer hover:border-orange-500 hover:shadow-md transition-all group"
                        onClick={() => setIsOfflineOpen(true)}
                    >
                        <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                            <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Wallet className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold">Pay Offline</h3>
                                <p className="text-xs text-gray-500">
                                    {getBillingInstructionsForRegion(getUserRegionCode(user, group)).offlineHelper}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card 
                        className="cursor-pointer hover:border-green-500 hover:shadow-md transition-all group"
                        onClick={() => setIsVoucherOpen(true)}
                    >
                        <CardContent className="p-6 flex flex-col items-center text-center gap-3">
                            <div className="w-12 h-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Ticket className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="font-bold">Redeem Voucher</h3>
                                <p className="text-xs text-gray-500">Enter a prepaid code</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* Invoice History */}
            <div className="space-y-4 pt-4">
                <h2 className="text-xl font-bold text-neutral-dark flex items-center gap-2">
                    <History className="w-5 h-5" /> Invoice History
                </h2>
                <DataTable 
                    data={invoices || []}
                    isLoading={invoicesLoading}
                    columns={[
                        { header: "Date", accessor: "created_date", render: (row) => format(new Date(row.created_date), 'MMM d, yyyy') },
                        { header: "Period", accessor: "period_start", render: (row) => row.period_start ? `${format(new Date(row.period_start), 'MMM yyyy')}` : '-' },
                        { header: "Amount", accessor: "amount_due", render: (row) => `$${row.amount_due}` },
                        { header: "Status", accessor: "status", render: (row) => <StatusBadge status={row.status} /> },
                        { header: "Reference", accessor: "id", render: (row) => <span className="text-xs font-mono text-gray-400">{row.id.substring(0,8)}</span> }
                    ]}
                    emptyMessage="No invoices found."
                />
            </div>

            {/* VOUCHER DIALOG */}
            <Dialog open={isVoucherOpen} onOpenChange={setIsVoucherOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Redeem Voucher</DialogTitle>
                        <DialogDescription>Enter the code provided by the sales team.</DialogDescription>
                    </DialogHeader>
                    <form onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.target);
                        voucherRedemptionMutation.mutate(fd.get('code'));
                    }} className="space-y-4 py-2">
                        <div className="space-y-2">
                            <Label>Voucher Code</Label>
                            <Input name="code" placeholder="VC-XXXX-XXXX" required className="uppercase font-mono tracking-wider" />
                        </div>
                        <DialogFooter>
                            <Button type="submit" disabled={voucherRedemptionMutation.isPending}>
                                {voucherRedemptionMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Redeem Code
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* OFFLINE INSTRUCTIONS DIALOG */}
            <Dialog open={isOfflineOpen} onOpenChange={setIsOfflineOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Offline Payment</DialogTitle>
                        <DialogDescription>Follow these steps to pay manually.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2 text-sm text-gray-700">
                        <div className="bg-slate-50 p-4 rounded-lg border">
                            <ol className="list-decimal ml-4 space-y-2">
                                <li>Send the subscription amount <strong>(${plan?.price_monthly})</strong> to VillageClaq using <strong>{getBillingInstructionsForRegion(getUserRegionCode(null, group)).methodsText}</strong>...
                                    <div className="bg-white p-3 rounded border border-slate-200 mt-2 space-y-1 text-xs">
                                        {getBillingInstructionsForRegion(getUserRegionCode(null, group)).details.map((line, i) => (
                                            <div key={i} dangerouslySetInnerHTML={{ __html: line }} />
                                        ))}
                                    </div>
                                </li>
                                <li>Contact our support team with your payment proof.</li>
                                <li>You will receive a <strong>Voucher Code</strong>.</li>
                                <li>Return here and click <strong>Redeem Voucher</strong> to activate your plan.</li>
                            </ol>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button onClick={() => setIsOfflineOpen(false)}>Got it</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}