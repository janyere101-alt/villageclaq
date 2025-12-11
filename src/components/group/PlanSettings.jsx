
import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, Building2 } from "lucide-react";

export default function PlanSettings({ groupId }) {
    const queryClient = useQueryClient();
    const { data: group } = useQuery({
        queryKey: ['group', groupId],
        queryFn: () => base44.entities.Group.get(groupId),
        enabled: !!groupId
    });

    const { data: subscription } = useQuery({
        queryKey: ['group-subscription', groupId],
        queryFn: async () => {
             const subs = await base44.entities.GroupSubscription.filter({ group_id: groupId });
             return subs?.[0];
        },
        enabled: !!groupId
    });

    const { data: plans } = useQuery({
        queryKey: ['plans'],
        queryFn: () => base44.entities.SubscriptionPlan.list()
    });

    const currentPlan = plans?.find(p => p.id === subscription?.subscription_plan_id);
    const enterprisePlan = plans?.find(p => p.code === 'ENTERPRISE' || p.supports_branches);
    
    // Sort plans for display if needed
    const sortedPlans = plans?.sort((a, b) => {
        const order = { 'FREE': 1, 'STANDARD': 2, 'PREMIUM': 3, 'ENTERPRISE': 4 };
        return (order[a.code] || 99) - (order[b.code] || 99);
    });

    const upgradeMutation = useMutation({
        mutationFn: async () => {
            if (!enterprisePlan) throw new Error("No Enterprise plan configured");

            // 1. Create Organization
            const org = await base44.entities.Organization.create({
                name: group.name + " Org",
                slug: group.slug + "-org",
                default_country: group.country,
                default_currency: group.default_currency,
                hq_group_id: group.id,
                billing_group_id: group.id,
                subscription_plan_id: enterprisePlan.id,
                status: 'active'
            });

            // 2. Create Sharing Settings
            await base44.entities.OrgSharingSettings.create({
                organization_id: org.id,
                sharing_mode: "summary_only"
            });

            // 3. Update Group to HQ
            await base44.entities.Group.update(groupId, {
                group_level: 'hq',
                organization_id: org.id
            });

            // 4. Update Current User Membership
            const user = await base44.auth.me();
            const memberships = await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId });
            if (memberships.length > 0) {
                await base44.entities.Membership.update(memberships[0].id, {
                    is_enterprise_admin: true,
                    role_name: 'Enterprise Admin'
                });
            }

            // 5. Update Subscription
            if (subscription) {
                await base44.entities.GroupSubscription.update(subscription.id, {
                    subscription_plan_id: enterprisePlan.id
                });
            } else {
                 await base44.entities.GroupSubscription.create({
                    group_id: group.id,
                    subscription_plan_id: enterprisePlan.id,
                    billing_cycle: 'annual',
                    start_date: new Date().toISOString(),
                    status: 'active',
                    payment_provider_customer_id: 'upgraded_' + Date.now()
                });
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries();
            // Force reload to refresh layout context
            window.location.reload();
        }
    });

    if (!group) return <div>Loading...</div>;

    const isEnterprise = group.group_level === 'hq' || group.organization_id;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Current Plan</CardTitle>
                <CardDescription>Manage your subscription and billing.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-100">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-bold text-lg text-neutral-dark">{currentPlan?.name || "Free Starter"}</h3>
                            <Badge variant={isEnterprise ? "default" : "secondary"}>
                                {isEnterprise ? "Enterprise HQ" : "Standard Group"}
                            </Badge>
                        </div>
                        <p className="text-sm text-slate-500">
                            {subscription?.billing_cycle === 'annual' ? 'Billed annually' : 'Billed monthly'}
                            {currentPlan?.code === 'ENTERPRISE' && (
                                <span className="ml-2 text-xs bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full">
                                    HQ + Branches Enabled
                                </span>
                            )}
                        </p>
                        {currentPlan?.code === 'ENTERPRISE' && (
                           <div className="mt-2 text-xs text-slate-500">
                               Supports up to {currentPlan.max_branches} branches and {currentPlan.max_members} members.
                           </div>
                        )}
                    </div>
                    {isEnterprise ? (
                        <div className="flex items-center gap-2 text-emerald-600 font-medium">
                            <CheckCircle2 className="w-5 h-5" />
                            Active
                        </div>
                    ) : (
                        <div className="text-sm text-slate-500">
                            Current Plan
                        </div>
                    )}
                </div>

                {!isEnterprise && enterprisePlan && (
                    <div className="border rounded-xl p-6 bg-gradient-to-br from-indigo-50 to-white border-indigo-100">
                        <div className="flex gap-4">
                            <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center text-indigo-600 shrink-0">
                                <Building2 className="w-6 h-6" />
                            </div>
                            <div>
                                <h4 className="text-lg font-bold text-indigo-900 mb-2">Upgrade to Enterprise</h4>
                                <p className="text-indigo-700/80 text-sm mb-4 leading-relaxed">
                                    Manage multiple branches from one HQ. Create a network of groups with centralized reporting and shared settings.
                                </p>
                                <ul className="space-y-2 mb-6">
                                    <li className="flex items-center gap-2 text-sm text-indigo-800">
                                        <CheckCircle2 className="w-4 h-4 text-indigo-500" />
                                        Create unlimited branches
                                    </li>
                                    <li className="flex items-center gap-2 text-sm text-indigo-800">
                                        <CheckCircle2 className="w-4 h-4 text-indigo-500" />
                                        Centralized HQ Dashboard
                                    </li>
                                    <li className="flex items-center gap-2 text-sm text-indigo-800">
                                        <CheckCircle2 className="w-4 h-4 text-indigo-500" />
                                        Unified Reporting
                                    </li>
                                </ul>
                                <Button 
                                    onClick={() => upgradeMutation.mutate()} 
                                    disabled={upgradeMutation.isPending}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white w-full sm:w-auto"
                                >
                                    {upgradeMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    Upgrade to {enterprisePlan.name}
                                </Button>
                                <p className="text-xs text-center mt-2 text-indigo-700/60">
                                    {enterprisePlan.price_monthly 
                                        ? `From $${enterprisePlan.price_monthly}/mo` 
                                        : "Contact sales for pricing"}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
                
                {isEnterprise && (
                     <div className="p-4 bg-emerald-50 text-emerald-800 rounded-lg text-sm">
                         This group is the Headquarters for your Enterprise Organization. You can create branches from the HQ Dashboard.
                     </div>
                )}
            </CardContent>
        </Card>
    );
}
