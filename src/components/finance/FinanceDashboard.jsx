import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ResponsiveContainer, PieChart, Pie, Cell, Legend, Tooltip } from 'recharts';
import { Loader2 } from "lucide-react";
import { formatCurrency } from '@/components/utils/currencyUtils';

export default function FinanceDashboard({ groupId }) {
  const { data: group } = useQuery({
    queryKey: ['group', groupId],
    queryFn: () => base44.entities.Group.get(groupId),
  });

  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ['payments', groupId],
    queryFn: () => base44.entities.ContributionPayment.filter({ group_id: groupId }),
  });

  const { data: obligations, isLoading: obligationsLoading } = useQuery({
    queryKey: ['obligations', groupId],
    queryFn: () => base44.entities.ContributionObligation.filter({ group_id: groupId }),
  });

  const { data: members } = useQuery({
    queryKey: ['members-basic', groupId],
    queryFn: () => base44.entities.Membership.filter({ group_id: groupId }),
  });

  // Calculate Stats
  const stats = useMemo(() => {
    if (!payments || !obligations) return { collected: 0, expected: 0, outstanding: 0 };
    
    // Only count confirmed payments for totals
    const confirmedPayments = payments.filter(p => !p.confirmation_status || p.confirmation_status === 'confirmed');
    
    const collected = confirmedPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const expected = obligations.reduce((sum, o) => sum + (o.expected_amount || 0), 0);
    
    const outstanding = obligations
        .filter(o => o.status !== 'paid')
        .reduce((sum, o) => sum + (o.expected_amount || 0), 0); 
    
    return { collected, expected, outstanding };
  }, [payments, obligations]);

  // Chart Data - Aggregated by Contribution Type (need to join with types ideally, or just use IDs/Codes if available)
  // For now, mocking categories distribution or using random if types not available easily
  const pieData = [
    { name: 'Membership Fees', value: stats.collected * 0.4 }, // Mock split
    { name: 'Events', value: stats.collected * 0.3 },
    { name: 'Relief', value: stats.collected * 0.2 },
    { name: 'Other', value: stats.collected * 0.1 },
  ].filter(d => d.value > 0);

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#6366f1'];

  // Top Contributors
  const topContributors = useMemo(() => {
    if (!payments || !members) return [];
    const map = {};
    payments.forEach(p => {
        map[p.membership_id] = (map[p.membership_id] || 0) + p.amount;
    });
    return Object.entries(map)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([id, amount]) => {
            const member = members.find(m => m.id === id);
            return { 
                id, 
                name: member ? (member.full_name || `Member ${id.substr(0,4)}`) : 'Unknown',
                amount 
            };
        });
  }, [payments, members]);

  if (paymentsLoading || obligationsLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="space-y-6">
       <div className="grid sm:grid-cols-3 gap-6">
          <Card className="bg-emerald-50 border-emerald-100">
             <CardContent className="p-6">
                <p className="text-sm font-medium text-emerald-600 mb-1">Total Collected</p>
                <h3 className="text-3xl font-bold text-neutral-dark">{formatCurrency(stats.collected, group?.default_currency)}</h3>
             </CardContent>
          </Card>
          <Card className="bg-blue-50 border-blue-100">
             <CardContent className="p-6">
                <p className="text-sm font-medium text-blue-600 mb-1">Total Expected</p>
                <h3 className="text-3xl font-bold text-neutral-dark">{formatCurrency(stats.expected, group?.default_currency)}</h3>
             </CardContent>
          </Card>
          <Card className="bg-orange-50 border-orange-100">
             <CardContent className="p-6">
                <p className="text-sm font-medium text-orange-600 mb-1">Total Outstanding</p>
                <h3 className="text-3xl font-bold text-neutral-dark">{formatCurrency(stats.outstanding, group?.default_currency)}</h3>
             </CardContent>
          </Card>
       </div>

       <div className="grid md:grid-cols-2 gap-6">
          <Card>
             <CardHeader><CardTitle>Funds Distribution</CardTitle></CardHeader>
             <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                   <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} fill="#8884d8" paddingAngle={5} dataKey="value">
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatCurrency(value, group?.default_currency)} />
                      <Legend />
                   </PieChart>
                </ResponsiveContainer>
             </CardContent>
          </Card>

           <Card>
             <CardHeader><CardTitle>Top Contributors</CardTitle></CardHeader>
             <CardContent>
                <div className="space-y-4">
                   {topContributors.length === 0 ? (
                       <p className="text-gray-500 text-center py-4">No contributions recorded yet.</p>
                   ) : topContributors.map((c, i) => (
                      <div key={c.id} className="flex justify-between items-center border-b pb-3 last:border-0 last:pb-0">
                         <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center font-bold text-xs text-gray-600">{i + 1}</div>
                            <span className="font-medium text-gray-900">{c.name}</span>
                            </div>
                            <span className="font-bold text-emerald-600">{formatCurrency(c.amount, group?.default_currency)}</span>
                            </div>
                            ))}
                </div>
             </CardContent>
          </Card>
       </div>
    </div>
  );
}