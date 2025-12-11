import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";

export default function GroupPaymentSettings({ groupId, isAdmin }) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState({});

    // Fetch Settings
    const { data: settings, isLoading } = useQuery({
        queryKey: ['group-payment-settings', groupId],
        queryFn: async () => {
            const res = await base44.entities.GroupPaymentSettings.filter({ group_id: groupId });
            return res[0] || { group_id: groupId }; // Default to empty object with group_id if not found
        },
        enabled: !!groupId
    });

    useEffect(() => {
        if (settings) {
            setFormData(settings);
        }
    }, [settings]);

    const saveMutation = useMutation({
        mutationFn: (data) => {
            if (data.id) {
                return base44.entities.GroupPaymentSettings.update(data.id, data);
            } else {
                return base44.entities.GroupPaymentSettings.create(data);
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['group-payment-settings', groupId]);
            toast.success("Payment settings saved");
        },
        onError: () => {
            toast.error("Failed to save settings");
        }
    });

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = () => {
        // Validate
        const requiredInstructions = [
            { enable: 'enable_mobile_money_manual', field: 'mobile_money_instructions', label: 'Mobile Money Instructions' },
            { enable: 'enable_zelle', field: 'zelle_instructions', label: 'Zelle Instructions' },
            { enable: 'enable_cash_app', field: 'cash_app_instructions', label: 'Cash App Instructions' },
            { enable: 'enable_bank_transfer', field: 'bank_transfer_instructions', label: 'Bank Transfer Instructions' },
        ];

        for (const req of requiredInstructions) {
            if (formData[req.enable] && !formData[req.field]) {
                toast.error(`${req.label} are required when enabled.`);
                return;
            }
        }

        saveMutation.mutate(formData);
    };

    if (!isAdmin) return <div className="p-8 text-center text-gray-500">Only admins can manage payment settings.</div>;
    if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Payment Methods</CardTitle>
                <CardDescription>Configure allowed payment channels and instructions for members.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                
                {/* Stripe Card */}
                <div className="flex items-start justify-between p-4 border rounded-lg bg-slate-50">
                    <div>
                        <Label className="text-base font-semibold">Credit/Debit Card (Stripe)</Label>
                        <p className="text-sm text-gray-500">Allow members to pay via card securely through Stripe.</p>
                    </div>
                    <Switch 
                        checked={formData.enable_stripe_card || false}
                        onCheckedChange={(c) => handleChange('enable_stripe_card', c)}
                    />
                </div>

                {/* Mobile Money (Automated) */}
                <div className="space-y-4 p-4 border rounded-lg bg-indigo-50/50 border-indigo-100">
                    <div className="flex items-start justify-between">
                        <div>
                            <div className="flex items-center gap-2">
                                <Label className="text-base font-semibold text-indigo-900">Mobile Money (Automated)</Label>
                                <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">Integration</span>
                            </div>
                            <p className="text-sm text-indigo-600/80">Allow direct payments and automated payouts via API.</p>
                        </div>
                        <Switch 
                            checked={formData.enable_mobile_money_automated || false}
                            onCheckedChange={(c) => handleChange('enable_mobile_money_automated', c)}
                        />
                    </div>
                    {formData.enable_mobile_money_automated && (
                        <div className="ml-1 pl-4 border-l-2 border-indigo-200 space-y-4 pt-2">
                             <p className="text-xs text-indigo-500 mb-2">Configure your merchant details below. These are used to authenticate transactions.</p>
                             
                             <div className="grid md:grid-cols-2 gap-4">
                                 {/* MTN Config */}
                                 <div className="bg-white p-3 rounded border border-indigo-100">
                                     <div className="flex items-center justify-between mb-2">
                                         <span className="font-semibold text-sm">MTN Mobile Money</span>
                                         <Switch 
                                             checked={formData.mobile_money_config?.mtn_enabled || false}
                                             onCheckedChange={(c) => setFormData(prev => ({
                                                 ...prev,
                                                 mobile_money_config: { ...prev.mobile_money_config, mtn_enabled: c }
                                             }))}
                                         />
                                     </div>
                                     {formData.mobile_money_config?.mtn_enabled && (
                                         <Input 
                                             placeholder="Merchant ID / API User" 
                                             className="h-8 text-xs"
                                             value={formData.mobile_money_config?.mtn_merchant_id || ''}
                                             onChange={(e) => setFormData(prev => ({
                                                 ...prev,
                                                 mobile_money_config: { ...prev.mobile_money_config, mtn_merchant_id: e.target.value }
                                             }))}
                                         />
                                     )}
                                 </div>

                                 {/* Orange Config */}
                                 <div className="bg-white p-3 rounded border border-indigo-100">
                                     <div className="flex items-center justify-between mb-2">
                                         <span className="font-semibold text-sm">Orange Money</span>
                                         <Switch 
                                             checked={formData.mobile_money_config?.orange_enabled || false}
                                             onCheckedChange={(c) => setFormData(prev => ({
                                                 ...prev,
                                                 mobile_money_config: { ...prev.mobile_money_config, orange_enabled: c }
                                             }))}
                                         />
                                     </div>
                                     {formData.mobile_money_config?.orange_enabled && (
                                         <Input 
                                             placeholder="Merchant Key" 
                                             className="h-8 text-xs"
                                             value={formData.mobile_money_config?.orange_merchant_id || ''}
                                             onChange={(e) => setFormData(prev => ({
                                                 ...prev,
                                                 mobile_money_config: { ...prev.mobile_money_config, orange_merchant_id: e.target.value }
                                             }))}
                                         />
                                     )}
                                 </div>

                                 {/* M-Pesa Config */}
                                 <div className="bg-white p-3 rounded border border-indigo-100">
                                     <div className="flex items-center justify-between mb-2">
                                         <span className="font-semibold text-sm">M-Pesa</span>
                                         <Switch 
                                             checked={formData.mobile_money_config?.mpesa_enabled || false}
                                             onCheckedChange={(c) => setFormData(prev => ({
                                                 ...prev,
                                                 mobile_money_config: { ...prev.mobile_money_config, mpesa_enabled: c }
                                             }))}
                                         />
                                     </div>
                                     {formData.mobile_money_config?.mpesa_enabled && (
                                         <Input 
                                             placeholder="Paybill / Till Number" 
                                             className="h-8 text-xs"
                                             value={formData.mobile_money_config?.mpesa_paybill || ''}
                                             onChange={(e) => setFormData(prev => ({
                                                 ...prev,
                                                 mobile_money_config: { ...prev.mobile_money_config, mpesa_paybill: e.target.value }
                                             }))}
                                         />
                                     )}
                                 </div>
                             </div>
                        </div>
                    )}
                </div>

                {/* Mobile Money (Manual) */}
                <div className="space-y-4 p-4 border rounded-lg">
                    <div className="flex items-start justify-between">
                        <div>
                            <Label className="text-base font-semibold">Mobile Money (Manual)</Label>
                            <p className="text-sm text-gray-500">Members send MoMo manually and upload proof.</p>
                        </div>
                        <Switch 
                            checked={formData.enable_mobile_money_manual || false}
                            onCheckedChange={(c) => handleChange('enable_mobile_money_manual', c)}
                        />
                    </div>
                    {formData.enable_mobile_money_manual && (
                        <div className="ml-1 pl-4 border-l-2 border-slate-200">
                             <Label>Instructions</Label>
                             <Input 
                                placeholder="e.g. Send to MTN 677... Name: Union Treasury" 
                                value={formData.mobile_money_instructions || ''}
                                onChange={(e) => handleChange('mobile_money_instructions', e.target.value)}
                             />
                        </div>
                    )}
                </div>

                {/* Zelle */}
                <div className="space-y-4 p-4 border rounded-lg">
                    <div className="flex items-start justify-between">
                        <div>
                            <Label className="text-base font-semibold">Zelle</Label>
                            <p className="text-sm text-gray-500">US-based bank transfers.</p>
                        </div>
                        <Switch 
                            checked={formData.enable_zelle || false}
                            onCheckedChange={(c) => handleChange('enable_zelle', c)}
                        />
                    </div>
                    {formData.enable_zelle && (
                        <div className="ml-1 pl-4 border-l-2 border-slate-200">
                             <Label>Zelle Email/Phone</Label>
                             <Input 
                                placeholder="e.g. treasury@family.com" 
                                value={formData.zelle_instructions || ''}
                                onChange={(e) => handleChange('zelle_instructions', e.target.value)}
                             />
                        </div>
                    )}
                </div>

                {/* Cash App */}
                <div className="space-y-4 p-4 border rounded-lg">
                    <div className="flex items-start justify-between">
                        <div>
                            <Label className="text-base font-semibold">Cash App</Label>
                            <p className="text-sm text-gray-500">US-based peer payments.</p>
                        </div>
                        <Switch 
                            checked={formData.enable_cash_app || false}
                            onCheckedChange={(c) => handleChange('enable_cash_app', c)}
                        />
                    </div>
                    {formData.enable_cash_app && (
                        <div className="ml-1 pl-4 border-l-2 border-slate-200">
                             <Label>CashTag</Label>
                             <Input 
                                placeholder="e.g. $FamilyUnion" 
                                value={formData.cash_app_instructions || ''}
                                onChange={(e) => handleChange('cash_app_instructions', e.target.value)}
                             />
                        </div>
                    )}
                </div>

                {/* Bank Transfer */}
                <div className="space-y-4 p-4 border rounded-lg">
                    <div className="flex items-start justify-between">
                        <div>
                            <Label className="text-base font-semibold">Bank Transfer</Label>
                            <p className="text-sm text-gray-500">Direct deposit or wire transfer details.</p>
                        </div>
                        <Switch 
                            checked={formData.enable_bank_transfer || false}
                            onCheckedChange={(c) => handleChange('enable_bank_transfer', c)}
                        />
                    </div>
                    {formData.enable_bank_transfer && (
                        <div className="ml-1 pl-4 border-l-2 border-slate-200">
                             <Label>Bank Details</Label>
                             <Textarea 
                                placeholder="Bank Name, Account Number, Routing Number, etc." 
                                value={formData.bank_transfer_instructions || ''}
                                onChange={(e) => handleChange('bank_transfer_instructions', e.target.value)}
                             />
                        </div>
                    )}
                </div>

                {/* Cash */}
                <div className="flex items-start justify-between p-4 border rounded-lg bg-slate-50">
                    <div>
                        <Label className="text-base font-semibold">Cash</Label>
                        <p className="text-sm text-gray-500">Hand cash to treasurer during meetings.</p>
                    </div>
                    <Switch 
                        checked={formData.enable_cash !== false} // Default true
                        onCheckedChange={(c) => handleChange('enable_cash', c)}
                    />
                </div>

                <div className="pt-4 flex justify-end">
                    <Button onClick={handleSave} disabled={saveMutation.isPending} className="bg-primary hover:bg-emerald-800">
                        {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        <Save className="mr-2 h-4 w-4" /> Save Settings
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}