import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Loader2, CreditCard, Banknote, Smartphone, DollarSign, Building } from "lucide-react";
import { toast } from "sonner";
import { useOfflineMutation } from '@/components/hooks/useOfflineMutation';
import { getUserRegionCode, getPaymentMethodsForRegion } from '@/components/utils/regionUtils';

export default function PaymentModal({ groupId, open, onOpenChange, onSuccess, prefilledAmount }) {
    const [step, setStep] = useState(1);
    const [selectedChannel, setSelectedChannel] = useState(null);
    const queryClient = useQueryClient();

    // Fetch Contribution Types
    const { data: contributionTypes } = useQuery({
        queryKey: ['contribution-types', groupId],
        queryFn: () => base44.entities.ContributionType.filter({ group_id: groupId }),
        enabled: open && !!groupId
    });

    // Fetch Group Settings
    const { data: settings } = useQuery({
        queryKey: ['group-payment-settings', groupId],
        queryFn: async () => {
            const res = await base44.entities.GroupPaymentSettings.filter({ group_id: groupId });
            return res[0] || { enable_cash: true };
        },
        enabled: open && !!groupId
    });

    const { data: group } = useQuery({
        queryKey: ['group', groupId],
        queryFn: () => base44.entities.Group.get(groupId),
        enabled: open && !!groupId
    });
    
    const [user, setUser] = useState(null);
    React.useEffect(() => { base44.auth.me().then(setUser); }, []);

    // Fetch Contribution Types (for dropdown if needed)
    // Actually typically passed or user selects. 
    // Assuming context is general payment or specific obligation. 
    // For now, simple amount/ref.

    const mutation = useOfflineMutation({
        entity: 'ContributionPayment',
        action: 'create',
        queryKeyToInvalidate: ['my-payments', 'payments'],
        onSuccess: () => {
            toast.success("Payment submitted for confirmation");
            setStep(3); // Success step
            setTimeout(() => {
                onOpenChange(false);
                setStep(1);
                setSelectedChannel(null);
                onSuccess && onSuccess();
            }, 2000);
        }
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        
        const user = await base44.auth.me();
        const membership = (await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId }))?.[0];

        if (!membership) {
            toast.error("Membership not found");
            return;
        }

        const data = {
            group_id: groupId,
            membership_id: membership.id,
            amount: parseFloat(formData.get('amount')),
            payment_date: formData.get('payment_date'),
            payment_channel: selectedChannel,
            payment_method: mapChannelToMethod(selectedChannel),
            external_reference: formData.get('reference'),
            paid_by_user_id: user.id,
            confirmation_status: 'pending',
            contribution_type_id: formData.get('contribution_type_id') || null,
        };

        // If 'stripe_card', handle differently (simulation)
        if (selectedChannel === 'stripe_card') {
            // Simulate Stripe success
            data.confirmation_status = 'confirmed';
            data.external_reference = 'pi_simulated_' + Date.now();
        }

        if (selectedChannel === 'mobile_money_automated') {
            // Simulate MoMo API call
            data.confirmation_status = 'processing'; // It's async usually
            data.mobile_money_details = {
                provider: formData.get('momo_provider'),
                phone_number: formData.get('momo_phone'),
                transaction_id: 'req_' + Math.floor(Math.random() * 1000000)
            };
            // Simulate success callback after delay (in a real app, this would be a webhook)
            setTimeout(() => {
                 toast.info("Simulating Mobile Money Callback: Payment Confirmed");
                 // In a real app, the backend would update this. 
                 // Here we just let the initial creation happen as 'processing'
            }, 3000);
        }

        mutation.mutate(data);
    };

    const mapChannelToMethod = (channel) => {
        const map = {
            'stripe_card': 'card',
            'mobile_money_manual': 'mobile_money',
            'zelle': 'bank_transfer',
            'cash_app': 'mobile_money',
            'bank_transfer': 'bank_transfer',
            'cash': 'cash',
        };
        return map[channel] || 'other';
    };

    const renderChannelOption = (id, label, icon, enabled) => {
        if (!enabled) return null;
        const Icon = icon;
        return (
            <div 
                key={id}
                onClick={() => setSelectedChannel(id)}
                className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${selectedChannel === id ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-gray-50'}`}
            >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center mr-4 ${selectedChannel === id ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500'}`}>
                    <Icon className="w-5 h-5" />
                </div>
                <span className="font-medium">{label}</span>
            </div>
        );
    };

    // Define options map
    const optionsMap = {
        stripe_card: { label: 'Card payment (online)', icon: CreditCard, enabled: settings?.enable_stripe_card },
        mobile_money_automated: { label: 'Mobile Money (Auto)', icon: Smartphone, enabled: settings?.enable_mobile_money_automated },
        mobile_money_manual: { label: 'Mobile Money (MTN / Orange)', icon: Smartphone, enabled: settings?.enable_mobile_money_manual },
        zelle: { label: 'Zelle', icon: DollarSign, enabled: settings?.enable_zelle },
        cash_app: { label: 'Cash App', icon: DollarSign, enabled: settings?.enable_cash_app },
        bank_transfer: { label: 'Bank transfer', icon: Building, enabled: settings?.enable_bank_transfer },
        cash: { label: 'Cash (in person)', icon: Banknote, enabled: settings?.enable_cash !== false },
    };

    // Categorize options based on region
    const regionCode = getUserRegionCode(user, group);
    const recommendedKeys = getPaymentMethodsForRegion(regionCode, 'contribution');
    
    const availableOptions = Object.entries(optionsMap)
        .filter(([key, opt]) => opt && opt.enabled)
        .map(([key, opt]) => ({ key, ...opt }));

    const recommendedOptions = availableOptions.filter(opt => recommendedKeys.includes(opt.key));
    const otherOptions = availableOptions.filter(opt => !recommendedKeys.includes(opt.key));

    // Sort recommended by their order in the profile
    recommendedOptions.sort((a, b) => recommendedKeys.indexOf(a.key) - recommendedKeys.indexOf(b.key));

    if (step === 3) {
        return (
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="sm:max-w-md text-center">
                    <div className="py-6">
                        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4 text-emerald-600">
                            <Banknote className="w-8 h-8" />
                        </div>
                        <h2 className="text-xl font-bold mb-2">Payment Submitted!</h2>
                        <p className="text-gray-500">Your treasurer will verify the payment shortly.</p>
                    </div>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{step === 1 ? "Select Payment Method" : "Enter Payment Details"}</DialogTitle>
                    <DialogDescription>
                        {step === 1 ? "Choose how you would like to pay." : `Paying via ${selectedChannel?.replace(/_/g, ' ')}`}
                    </DialogDescription>
                </DialogHeader>

                {step === 1 && (
                    <div className="space-y-5 py-2">
                        {availableOptions.length === 0 && (
                             <p className="text-center text-gray-500 py-4">No payment methods configured for this group.</p>
                        )}

                        {recommendedOptions.length > 0 && (
                            <div className="space-y-2">
                                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider ml-1">Recommended for your location</h3>
                                <div className="space-y-2">
                                    {recommendedOptions.map(opt => renderChannelOption(opt.key, opt.label, opt.icon, true))}
                                </div>
                            </div>
                        )}

                        {otherOptions.length > 0 && (
                            <div className="space-y-2">
                                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider ml-1">Other methods this group accepts</h3>
                                <div className="space-y-2">
                                    {otherOptions.map(opt => renderChannelOption(opt.key, opt.label, opt.icon, true))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {step === 2 && (
                    <form onSubmit={handleSubmit} className="space-y-4 py-4">
                        {/* Instructions */}
                        {selectedChannel === 'mobile_money_manual' && settings?.mobile_money_instructions && (
                            <div className="p-3 bg-blue-50 text-blue-800 text-sm rounded-lg">
                                <strong>Instructions:</strong> {settings.mobile_money_instructions}
                            </div>
                        )}
                        {selectedChannel === 'zelle' && settings?.zelle_instructions && (
                            <div className="p-3 bg-purple-50 text-purple-800 text-sm rounded-lg">
                                <strong>Instructions:</strong> {settings.zelle_instructions}
                            </div>
                        )}
                        {selectedChannel === 'cash_app' && settings?.cash_app_instructions && (
                            <div className="p-3 bg-emerald-50 text-emerald-800 text-sm rounded-lg">
                                <strong>Instructions:</strong> {settings.cash_app_instructions}
                            </div>
                        )}
                         {selectedChannel === 'bank_transfer' && settings?.bank_transfer_instructions && (
                            <div className="p-3 bg-gray-50 text-gray-800 text-sm rounded-lg whitespace-pre-wrap">
                                <strong>Bank Details:</strong> {settings.bank_transfer_instructions}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Contribution Type</Label>
                            <Select name="contribution_type_id" required>
                                <SelectTrigger><SelectValue placeholder="Select what you are paying for" /></SelectTrigger>
                                <SelectContent>
                                    {contributionTypes?.map(type => (
                                        <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                                    ))}
                                    <SelectItem value="other">Other / Unallocated</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Amount</Label>
                            <Input name="amount" type="number" step="0.01" defaultValue={prefilledAmount} required />
                        </div>
                        <div className="space-y-2">
                            <Label>Date Paid</Label>
                            <Input name="payment_date" type="date" defaultValue={new Date().toISOString().split('T')[0]} required />
                        </div>
                        
                        {selectedChannel === 'mobile_money_automated' && (
                            <div className="space-y-4 p-4 bg-indigo-50 rounded-lg border border-indigo-100">
                                <Label className="text-indigo-800 font-semibold">Mobile Money Details</Label>
                                <div className="space-y-2">
                                    <Label>Provider</Label>
                                    <Select name="momo_provider" required>
                                        <SelectTrigger><SelectValue placeholder="Select Provider" /></SelectTrigger>
                                        <SelectContent>
                                            {settings?.mobile_money_config?.mtn_enabled && <SelectItem value="mtn">MTN Mobile Money</SelectItem>}
                                            {settings?.mobile_money_config?.orange_enabled && <SelectItem value="orange">Orange Money</SelectItem>}
                                            {settings?.mobile_money_config?.mpesa_enabled && <SelectItem value="mpesa">M-Pesa</SelectItem>}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Phone Number</Label>
                                    <Input name="momo_phone" placeholder="e.g. 237 6..." required />
                                    <p className="text-xs text-indigo-500">You will receive a prompt on this phone to approve the payment.</p>
                                </div>
                            </div>
                        )}

                        {selectedChannel !== 'stripe_card' && selectedChannel !== 'mobile_money_automated' && (
                             <div className="space-y-2">
                                <Label>Reference / Transaction ID</Label>
                                <Input name="reference" placeholder="e.g. MoMo ID, Screenshot info..." required={selectedChannel !== 'cash'} />
                            </div>
                        )}
                        
                        <DialogFooter className="mt-6">
                            <Button variant="outline" type="button" onClick={() => { setStep(1); setSelectedChannel(null); }}>Back</Button>
                            <Button type="submit" disabled={mutation.isPending}>
                                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {selectedChannel === 'stripe_card' ? 'Pay Now' : 'Submit for Confirmation'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}

                {step === 1 && (
                    <DialogFooter>
                         <Button onClick={() => setStep(2)} disabled={!selectedChannel} className="w-full">Next</Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}