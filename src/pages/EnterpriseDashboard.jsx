import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Users, Wallet, Globe, Plus, Settings, TrendingUp } from "lucide-react";
import CreateBranchDialog from "@/components/enterprise/CreateBranchDialog";
import BranchList from "@/components/enterprise/BranchList";
import OrgSettings from "@/components/enterprise/OrgSettings";
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function EnterpriseDashboard() {
    const navigate = useNavigate();
    const [isCreateBranchOpen, setIsCreateBranchOpen] = useState(false);

    // 1. Fetch User and Memberships to find Enterprise Context
    const { data: user } = useQuery({
        queryKey: ['me'],
        queryFn: () => base44.auth.me()
    });

    const { data: memberships } = useQuery({
        queryKey: ['my-memberships', user?.id],
        queryFn: () => base44.entities.Membership.filter({ user_id: user.id }),
        enabled: !!user
    });

    // Find the HQ membership / Org ID
    const enterpriseMembership = memberships?.find(m => m.is_enterprise_admin);
    
    // Fetch Group to get Org ID if not directly on membership (though step 4A logic puts it on group)
    const { data: hqGroup } = useQuery({
        queryKey: ['group', enterpriseMembership?.group_id],
        queryFn: () => base44.entities.Group.get(enterpriseMembership.group_id),
        enabled: !!enterpriseMembership?.group_id
    });

    const organizationId = hqGroup?.organization_id;

    // 2. Fetch Organization Details
    const { data: organization } = useQuery({
        queryKey: ['organization', organizationId],
        queryFn: () => base44.entities.Organization.get(organizationId),
        enabled: !!organizationId
    });

    // 3. Fetch All Branches
    const { data: branches, isLoading: isBranchesLoading } = useQuery({
        queryKey: ['enterprise-branches', organizationId],
        queryFn: () => base44.entities.Group.filter({ organization_id: organizationId }),
        enabled: !!organizationId
    });

    const [showOrgSettings, setShowOrgSettings] = useState(false);

    // 4. Calculate Stats (Mocked or Real if possible)
    // To get real member counts, we'd need to fetch memberships for all groups or have a backend aggregate.
    // For now, we'll just show branch count.
    const stats = {
        totalBranches: branches?.length || 0,
        activeBranches: branches?.filter(b => b.status === 'active').length || 0,
        totalMembers: "1,240", // Mock for demo until aggregation available
        totalContributions: "$45,200" // Mock
    };

    // Mock Chart Data derived from branches (simulated contributions)
    const chartData = branches?.map((b, i) => ({
        name: b.name.split(' ').slice(-1)[0] || b.name, // Short name
        contributions: Math.floor(Math.random() * 5000) + 1000 + (i * 500), // Random mock data
    })) || [];

    if (!enterpriseMembership || !hqGroup) {
         return (
             <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
                 <Building2 className="w-16 h-16 text-slate-300 mb-4" />
                 <h2 className="text-2xl font-bold text-neutral-dark">Enterprise Access Required</h2>
                 <p className="text-slate-500 mt-2 max-w-md">
                     You do not appear to have Enterprise Administrator privileges. 
                     Please contact your organization administrator or upgrade your group plan.
                 </p>
                 <Button className="mt-6" onClick={() => navigate('/Dashboard')}>Return to Dashboard</Button>
             </div>
         );
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <h1 className="text-3xl font-bold text-neutral-dark">{organization?.name || "Enterprise"}</h1>
                        <span className="bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded-full uppercase tracking-wider">Overview</span>
                    </div>
                    <p className="text-slate-500">Manage your headquarters and branch network.</p>
                </div>
                <div className="flex items-center gap-3">
                     <Button variant={showOrgSettings ? "secondary" : "outline"} onClick={() => setShowOrgSettings(!showOrgSettings)}>
                         <Settings className="w-4 h-4 mr-2" />
                         Manage Sharing & Access
                     </Button>
                     <Button onClick={() => setIsCreateBranchOpen(true)} className="bg-primary hover:bg-emerald-800">
                         <Plus className="w-4 h-4 mr-2" />
                         Create Branch
                     </Button>
                </div>
            </div>

            {showOrgSettings && (
                <div className="mb-8 animate-in fade-in slide-in-from-top-4">
                    <OrgSettings organizationId={organizationId} />
                </div>
            )}

            {/* Stats Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Total Branches" value={stats.totalBranches} icon={Globe} color="text-blue-600 bg-blue-50" />
                <StatCard title="Active Locations" value={stats.activeBranches} icon={Building2} color="text-emerald-600 bg-emerald-50" />
                <StatCard title="Total Members" value={stats.totalMembers} icon={Users} color="text-purple-600 bg-purple-50" />
                <StatCard title="YTD Contributions" value={stats.totalContributions} icon={Wallet} color="text-amber-600 bg-amber-50" />
            </div>

            {/* Chart Section */}
            <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h3 className="text-lg font-bold text-neutral-dark flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-emerald-600" />
                            Contributions by Branch
                        </h3>
                        <p className="text-sm text-slate-500">Monthly breakdown across locations</p>
                    </div>
                </div>
                <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} />
                            <Tooltip 
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                                cursor={{ fill: '#F3F4F6' }}
                            />
                            <Bar dataKey="contributions" fill="#0F766E" radius={[6, 6, 0, 0]} barSize={40} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Branches List */}
            <div>
                <h3 className="text-xl font-bold text-neutral-dark mb-4">Branch Network</h3>
                <BranchList branches={branches} isLoading={isBranchesLoading} />
            </div>

            <CreateBranchDialog 
                open={isCreateBranchOpen} 
                onOpenChange={setIsCreateBranchOpen}
                organizationId={organizationId}
                hqGroupId={hqGroup.id}
                subscriptionPlanId={organization?.subscription_plan_id}
            />
        </div>
    );
}

function StatCard({ title, value, icon: Icon, color }) {
    return (
        <Card>
            <CardContent className="p-6 flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
                    <div className="text-2xl font-bold text-neutral-dark">{value}</div>
                </div>
                <div className={`p-3 rounded-xl ${color}`}>
                    <Icon className="w-5 h-5" />
                </div>
            </CardContent>
        </Card>
    );
}