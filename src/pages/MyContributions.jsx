import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, CreditCard, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import { format } from "date-fns";
import PaymentModal from "@/components/finance/PaymentModal";

export default function MyContributions() {
  const [searchParams] = useSearchParams();
  const [isPayOpen, setIsPayOpen] = useState(false);
  const groupId = searchParams.get('groupId');
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });

  const { data: membership, isLoading: isMembershipLoading } = useQuery({
    queryKey: ['my-membership', groupId, user?.id],
    queryFn: async () => {
        if (!user || !groupId) return null;
        const ms = await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId });
        return ms?.[0] || null;
    },
    enabled: !!user && !!groupId
  });

  const { data: obligations, isLoading: isLoadingObligations } = useQuery({
    queryKey: ['my-obligations', membership?.id],
    queryFn: async () => {
       if (!membership) return [];
       // Fetch obligations and expand contribution type info manually since no joins
       const obs = await base44.entities.ContributionObligation.filter({ membership_id: membership.id });
       const expanded = await Promise.all(obs.map(async (o) => {
           const type = await base44.entities.ContributionType.get(o.contribution_type_id);
           return { ...o, contribution_type: type };
       }));
       return expanded.sort((a,b) => new Date(b.due_date) - new Date(a.due_date));
    },
    enabled: !!membership
  });

  const { data: payments, isLoading: isLoadingPayments } = useQuery({
    queryKey: ['my-payments', membership?.id],
    queryFn: () => base44.entities.ContributionPayment.filter({ membership_id: membership.id }),
    enabled: !!membership
  });

  // Calculate stats
  const totalExpected = obligations?.reduce((sum, o) => sum + (o.expected_amount || 0), 0) || 0;
  // Only count confirmed payments for totals (legacy records without status are considered confirmed)
  const totalPaid = payments?.reduce((sum, p) => {
      const isConfirmed = !p.confirmation_status || p.confirmation_status === 'confirmed';
      return isConfirmed ? sum + (p.amount || 0) : sum;
  }, 0) || 0;
  
  const outstanding = totalExpected - totalPaid;

  if (!groupId) return <div className="p-8 text-center">Please select a group to view contributions.</div>;
  if (isMembershipLoading) return <div className="p-8 flex justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div></div>;
  if (!membership) return <div className="p-8 text-center">Membership not found for this group.</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">My Contributions</h1>
          <p className="text-gray-500">Track your financial history and dues.</p>
        </div>
        <div className="flex gap-4 items-center">
            <Button onClick={() => setIsPayOpen(true)} className="bg-primary hover:bg-teal-800 shadow-lg">Pay Contribution</Button>
             <Card className="p-4 bg-emerald-50 border-emerald-100 min-w-[150px]">
                 <p className="text-xs text-emerald-600 font-bold uppercase">Paid YTD</p>
                 <p className="text-2xl font-bold text-emerald-800">${totalPaid.toLocaleString()}</p>
             </Card>
             <Card className="p-4 bg-orange-50 border-orange-100 min-w-[150px]">
                 <p className="text-xs text-orange-600 font-bold uppercase">Outstanding</p>
                 <p className="text-2xl font-bold text-orange-800">${outstanding > 0 ? outstanding.toLocaleString() : '0'}</p>
             </Card>
        </div>
      </div>

      <Tabs defaultValue="obligations" className="w-full">
        <TabsList className="bg-white border mb-6">
          <TabsTrigger value="obligations">Obligations</TabsTrigger>
          <TabsTrigger value="payments">Payment History</TabsTrigger>
        </TabsList>

        <TabsContent value="obligations">
          <DataTable 
            data={obligations || []}
            isLoading={isLoadingObligations}
            columns={[
              { header: "Type", accessor: "contribution_type", render: (row) => <span className="font-medium">{row.contribution_type?.name || 'Unknown'}</span> },
              { header: "Period", accessor: "period" },
              { header: "Amount", accessor: "expected_amount", render: (row) => `$${row.expected_amount}` },
              { header: "Due Date", accessor: "due_date", render: (row) => row.due_date ? format(new Date(row.due_date), 'MMM d, yyyy') : '-' },
              { header: "Status", accessor: "status", render: (row) => <StatusBadge status={row.status} /> },
            ]}
          />
        </TabsContent>

        <TabsContent value="payments">
          <DataTable 
            data={payments || []}
            isLoading={isLoadingPayments}
            columns={[
              { header: "Date", accessor: "payment_date", render: (row) => format(new Date(row.payment_date), 'MMM d, yyyy') },
              { header: "Amount", accessor: "amount", render: (row) => <span className="font-bold text-emerald-600">${row.amount}</span> },
              { header: "Method", accessor: "payment_method", render: (row) => <span className="capitalize">{row.payment_method?.replace('_', ' ')}</span> },
              { header: "Reference", accessor: "reference" },
              { header: "Status", accessor: "confirmation_status", render: (row) => {
                  const status = row.confirmation_status || 'confirmed';
                  const colors = { confirmed: 'bg-green-100 text-green-800', pending: 'bg-yellow-100 text-yellow-800', rejected: 'bg-red-100 text-red-800' };
                  return <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${colors[status] || 'bg-gray-100'}`}>{status}</span>;
              }},
            ]}
          />
        </TabsContent>
      </Tabs>

      <PaymentModal 
        groupId={groupId} 
        open={isPayOpen} 
        onOpenChange={setIsPayOpen}
        onSuccess={() => { /* maybe refresh queries */ }}
      />
    </div>
  );
}