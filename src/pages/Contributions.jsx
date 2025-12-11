import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileDown } from "lucide-react";
import { toast } from "sonner";

import FinanceDashboard from '@/components/finance/FinanceDashboard';
import ContributionTypes from '@/components/finance/ContributionTypes';
import ObligationsList from '@/components/finance/ObligationsList';
import PaymentsList from '@/components/finance/PaymentsList';
import GroupPaymentSettings from '@/components/finance/GroupPaymentSettings';

export default function Contributions() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');

  // Check Permissions
  const { data: currentUser } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
  const { data: myMembership } = useQuery({
      queryKey: ['my-membership', groupId, currentUser?.id],
      queryFn: async () => {
          if (!currentUser || !groupId) return null;
          const mems = await base44.entities.Membership.filter({ user_id: currentUser.id, group_id: groupId });
          return mems[0];
      },
      enabled: !!currentUser && !!groupId
  });

  // Enterprise Check
  const { data: group } = useQuery({
      queryKey: ['group', groupId],
      queryFn: () => base44.entities.Group.get(groupId),
      enabled: !!groupId
  });
  const { data: allMemberships } = useQuery({
      queryKey: ['my-memberships', currentUser?.id],
      queryFn: () => base44.entities.Membership.filter({ user_id: currentUser.id }),
      enabled: !!currentUser
  });

  const isEnterpriseAdmin = allMemberships?.some(m => m.is_enterprise_admin) && !!group?.organization_id;
  const isAdmin = myMembership?.is_group_admin || myMembership?.is_group_staff || isEnterpriseAdmin;

  if (!groupId) return <div className="p-8">Please select a group first.</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Contributions & Finance</h1>
          <p className="text-gray-500">Manage fees, track payments, and monitor financial health.</p>
        </div>
        <Button variant="outline" onClick={() => window.location.href = `/Reports?groupId=${groupId}&tab=contribution`}>
           <FileDown className="mr-2 h-4 w-4" /> Reports
        </Button>
      </div>

      <Tabs defaultValue="dashboard" className="w-full">
        <TabsList className="bg-white border mb-6 w-full sm:w-auto overflow-x-auto justify-start">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="types">Contribution Types</TabsTrigger>
          <TabsTrigger value="obligations">Obligations</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
          {isAdmin && <TabsTrigger value="settings">Settings</TabsTrigger>}
        </TabsList>

        <TabsContent value="dashboard" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
           <FinanceDashboard groupId={groupId} />
        </TabsContent>

        <TabsContent value="types" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
           <ContributionTypes groupId={groupId} isAdmin={isAdmin} />
        </TabsContent>

        <TabsContent value="obligations" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
           <ObligationsList groupId={groupId} isAdmin={isAdmin} />
        </TabsContent>

        <TabsContent value="payments" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
           <PaymentsList groupId={groupId} isAdmin={isAdmin} />
        </TabsContent>

        {isAdmin && (
            <TabsContent value="settings" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <GroupPaymentSettings groupId={groupId} isAdmin={isAdmin} />
            </TabsContent>
        )}
      </Tabs>
    </div>
  );
}