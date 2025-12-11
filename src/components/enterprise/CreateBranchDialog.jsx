import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Loader2 } from "lucide-react";

export default function CreateBranchDialog({ open, onOpenChange, organizationId, hqGroupId, subscriptionPlanId }) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState({
        name: '',
        country: '',
        region: '',
        city: '',
        email: '',
        phone: '',
        default_currency: 'XAF',
        timezone: 'UTC'
    });

    const createBranchMutation = useMutation({
        mutationFn: async (data) => {
            // 1. Create Branch Group
            const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
            const branch = await base44.entities.Group.create({
                ...data,
                slug: `${slug}-${Date.now()}`, // Ensure uniqueness
                group_type: 'Other', // Or inherit from HQ?
                group_level: 'branch',
                organization_id: organizationId,
                parent_group_id: hqGroupId,
                status: 'active'
            });

            // 2. Create Default Subscription (inherit from Org/HQ)
            if (subscriptionPlanId) {
                await base44.entities.GroupSubscription.create({
                    group_id: branch.id,
                    subscription_plan_id: subscriptionPlanId,
                    billing_cycle: 'annual', // Default
                    start_date: new Date().toISOString(),
                    status: 'active',
                    payment_provider_customer_id: 'branch_' + branch.id
                });
            }
            
            // 3. (Optional) We could add the current user as admin of the branch, 
            // but Enterprise Admins already have implicit access. 
            // Let's add them as explicit admin for clarity in member lists.
            const user = await base44.auth.me();
            await base44.entities.Membership.create({
                user_id: user.id,
                group_id: branch.id,
                role_name: 'Branch Admin',
                is_group_admin: true,
                is_branch_admin: true,
                membership_status: 'active',
                join_date: new Date().toISOString().split('T')[0]
            });

            return branch;
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['enterprise-branches']);
            queryClient.invalidateQueries(['my-groups']); // Refresh sidebar/nav
            onOpenChange(false);
            setFormData({
                name: '', country: '', region: '', city: '', email: '', phone: '', default_currency: 'XAF', timezone: 'UTC'
            });
        }
    });

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Create New Branch</DialogTitle>
                    <DialogDescription>
                        Add a new location to your organization.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Branch Name</Label>
                        <Input id="name" value={formData.name} onChange={(e) => handleChange('name', e.target.value)} placeholder="e.g. VillageClaq Douala" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="country">Country</Label>
                            <Input id="country" value={formData.country} onChange={(e) => handleChange('country', e.target.value)} placeholder="Cameroon" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="region">Region/State</Label>
                            <Input id="region" value={formData.region} onChange={(e) => handleChange('region', e.target.value)} placeholder="Littoral" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="city">City</Label>
                        <Input id="city" value={formData.city} onChange={(e) => handleChange('city', e.target.value)} placeholder="Douala" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                             <Label>Currency</Label>
                             <Select value={formData.default_currency} onValueChange={(val) => handleChange('default_currency', val)}>
                                <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="XAF">XAF</SelectItem>
                                    <SelectItem value="USD">USD</SelectItem>
                                    <SelectItem value="EUR">EUR</SelectItem>
                                    <SelectItem value="NGN">NGN</SelectItem>
                                </SelectContent>
                             </Select>
                        </div>
                         <div className="space-y-2">
                             <Label>Timezone</Label>
                             <Select value={formData.timezone} onValueChange={(val) => handleChange('timezone', val)}>
                                <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="UTC">UTC</SelectItem>
                                    <SelectItem value="Africa/Douala">Africa/Douala</SelectItem>
                                    <SelectItem value="America/New_York">America/New_York</SelectItem>
                                    <SelectItem value="Europe/Paris">Europe/Paris</SelectItem>
                                </SelectContent>
                             </Select>
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                    <Button onClick={() => createBranchMutation.mutate(formData)} disabled={createBranchMutation.isPending || !formData.name}>
                        {createBranchMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Create Branch
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}