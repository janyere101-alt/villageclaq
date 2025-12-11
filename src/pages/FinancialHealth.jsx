import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, FileDown, RefreshCw, Filter, TrendingUp, Calendar as CalendarIcon } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import { exportToCSV, exportToPDF } from "@/components/utils/exportUtils";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { formatCurrency } from '@/components/utils/currencyUtils';
// DateRangePicker import removed as we use simple Input type="date"
import { Input } from "@/components/ui/input";
import IncomeStatement from "@/components/finance/IncomeStatement";
import BalanceSheet from "@/components/finance/BalanceSheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function FinancialHealth() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const navigate = useNavigate();
  
  const [dateRange, setDateRange] = useState({
      from: new Date(new Date().getFullYear(), 0, 1), // Jan 1st
      to: new Date()
  });
  const [selectedType, setSelectedType] = useState("all");
  const [selectedMember, setSelectedMember] = useState("all");

  const { data: group } = useQuery({
      queryKey: ['group', groupId],
      queryFn: () => base44.entities.Group.get(groupId),
  });

  // Fetch Payments
  const { data: payments, isLoading: paymentsLoading } = useQuery({
    queryKey: ['finance-payments', groupId],
    queryFn: () => base44.entities.ContributionPayment.filter({ group_id: groupId }),
    enabled: !!groupId
  });

  // Fetch Members for filter
  const { data: members } = useQuery({
      queryKey: ['finance-members', groupId],
      queryFn: () => base44.entities.Membership.filter({ group_id: groupId }),
      enabled: !!groupId
  });

  // Fetch Types for filter
  const { data: contributionTypes } = useQuery({
      queryKey: ['finance-types', groupId],
      queryFn: () => base44.entities.ContributionType.filter({ group_id: groupId }),
      enabled: !!groupId
  });

  // Filter Logic
  const filteredPayments = React.useMemo(() => {
      if (!payments) return [];
      return payments.filter(p => {
          const paymentDate = new Date(p.payment_date);
          const inDateRange = (!dateRange.from || paymentDate >= dateRange.from) && 
                              (!dateRange.to || paymentDate <= dateRange.to);
          const typeMatch = selectedType === "all" || p.contribution_type_id === selectedType;
          const memberMatch = selectedMember === "all" || p.membership_id === selectedMember;
          
          return inDateRange && typeMatch && memberMatch;
      }).sort((a, b) => new Date(b.payment_date) - new Date(a.payment_date));
  }, [payments, dateRange, selectedType, selectedMember]);

  // Chart Data: Monthly Income
  const chartData = React.useMemo(() => {
      const monthly = {};
      filteredPayments.forEach(p => {
          const month = new Date(p.payment_date).toLocaleString('default', { month: 'short', year: '2-digit' });
          monthly[month] = (monthly[month] || 0) + p.amount;
      });
      return Object.entries(monthly).map(([name, amount]) => ({ name, amount }));
  }, [filteredPayments]);

  const totalIncome = filteredPayments.reduce((sum, p) => sum + p.amount, 0);

  const handleExport = (formatType) => {
      const data = filteredPayments.map(p => {
          const m = members?.find(mem => mem.id === p.membership_id);
          const t = contributionTypes?.find(typ => typ.id === p.contribution_type_id);
          return {
              Date: new Date(p.payment_date).toLocaleDateString(),
              Member: m?.role_name === 'President' ? 'Admin User' : `Member ${p.membership_id.substr(0,4)}`, 
              Type: t?.name || 'Unknown',
              Amount: p.amount,
              Currency: group?.default_currency || 'USD',
              Method: p.payment_method
          };
      });

      if (formatType === 'pdf') {
          exportToPDF("Financial Report", [
              { header: 'Date', dataKey: 'Date' },
              { header: 'Member', dataKey: 'Member' },
              { header: 'Type', dataKey: 'Type' },
              { header: 'Amount', dataKey: 'Amount' },
              { header: 'Method', dataKey: 'Method' },
          ], data, `Finance_Report_${groupId}`);
      } else {
          exportToCSV(data, `Finance_Report_${groupId}`);
      }
  };

  return (
    <div className="space-y-6">
       <div className="flex items-center gap-4">
           <Button variant="ghost" onClick={() => navigate(`/Reports?groupId=${groupId}`)} className="pl-0">
               <ArrowLeft className="mr-2 h-4 w-4" /> Back to Reports
           </Button>
           <h1 className="text-2xl font-bold text-neutral-dark">Financial Reports</h1>
       </div>

       {/* Filters */}
       <div className="bg-white p-4 rounded-xl border border-slate-100 grid gap-4 md:grid-cols-4 items-end">
           <div className="space-y-2">
               <label className="text-xs font-medium text-slate-500">From Date</label>
               <Input 
                   type="date" 
                   value={dateRange.from ? dateRange.from.toISOString().split('T')[0] : ''}
                   onChange={(e) => setDateRange(prev => ({ ...prev, from: e.target.value ? new Date(e.target.value) : null }))}
               />
           </div>
           <div className="space-y-2">
               <label className="text-xs font-medium text-slate-500">To Date</label>
               <Input 
                   type="date" 
                   value={dateRange.to ? dateRange.to.toISOString().split('T')[0] : ''}
                   onChange={(e) => setDateRange(prev => ({ ...prev, to: e.target.value ? new Date(e.target.value) : null }))}
               />
           </div>
           <div className="space-y-2">
               <label className="text-xs font-medium text-slate-500">Contribution Type</label>
               <Select value={selectedType} onValueChange={setSelectedType}>
                   <SelectTrigger><SelectValue placeholder="All Types" /></SelectTrigger>
                   <SelectContent>
                       <SelectItem value="all">All Types</SelectItem>
                       {contributionTypes?.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                   </SelectContent>
               </Select>
           </div>
           <div className="space-y-2">
               <label className="text-xs font-medium text-slate-500">Member</label>
               <Select value={selectedMember} onValueChange={setSelectedMember}>
                   <SelectTrigger><SelectValue placeholder="All Members" /></SelectTrigger>
                   <SelectContent>
                       <SelectItem value="all">All Members</SelectItem>
                       {members?.map(m => <SelectItem key={m.id} value={m.id}>{m.role_name === 'President' ? 'Admin' : `Member ${m.id.substr(0,4)}`}</SelectItem>)}
                   </SelectContent>
               </Select>
           </div>
       </div>

       {/* Overview Card */}
       <Tabs defaultValue="overview">
           <TabsList className="mb-4">
               <TabsTrigger value="overview">Overview</TabsTrigger>
               <TabsTrigger value="statements">Financial Statements</TabsTrigger>
           </TabsList>
           
           <TabsContent value="overview" className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                    <Card className="bg-emerald-50 border-emerald-100">
                        <CardContent className="p-6 flex items-center gap-4">
                            <div className="p-3 bg-emerald-100 text-emerald-600 rounded-full">
                                <TrendingUp className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-emerald-800">Total Income (Selected Period)</p>
                                <h2 className="text-3xl font-bold text-neutral-dark">
                                    {formatCurrency(totalIncome, group?.default_currency)}
                                </h2>
                            </div>
                        </CardContent>
                    </Card>
                    
                    <Card>
                        <CardHeader className="pb-2"><CardTitle>Income Trend</CardTitle></CardHeader>
                        <CardContent className="h-[120px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData}>
                                    <XAxis dataKey="name" hide />
                                    <Tooltip formatter={(val) => formatCurrency(val, group?.default_currency)} />
                                    <Line type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} dot={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </div>

                {/* Visualization */}
                <Card>
                    <CardHeader><CardTitle>Financial Overview</CardTitle></CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" />
                                <YAxis />
                                <Tooltip formatter={(val) => formatCurrency(val, group?.default_currency)} />
                                <Legend />
                                <Bar dataKey="amount" fill="#3b82f6" name="Income" radius={[4,4,0,0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
           </TabsContent>

           <TabsContent value="statements" className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                    <IncomeStatement groupId={groupId} dateRange={dateRange} currency={group?.default_currency} />
                    <BalanceSheet groupId={groupId} asOfDate={dateRange.to} currency={group?.default_currency} />
                </div>
           </TabsContent>
       </Tabs>

       {/* Transaction History */}
       <Card>
           <CardHeader>
               <div className="flex justify-between items-center">
                   <CardTitle>Transaction History</CardTitle>
                   <div className="flex gap-2">
                       <Button variant="outline" size="sm" onClick={() => handleExport('csv')}><FileDown className="w-4 h-4 mr-2"/> CSV</Button>
                       <Button variant="outline" size="sm" onClick={() => handleExport('pdf')}><FileDown className="w-4 h-4 mr-2"/> PDF</Button>
                   </div>
               </div>
           </CardHeader>
           <CardContent>
               <DataTable 
                   data={filteredPayments}
                   isLoading={paymentsLoading}
                   columns={[
                       { header: "Date", accessor: "payment_date", render: r => new Date(r.payment_date).toLocaleDateString() },
                       { header: "Member", accessor: "membership_id", render: r => {
                           const m = members?.find(mem => mem.id === r.membership_id);
                           return m?.role_name === 'President' ? 'Admin User' : `Member ${r.membership_id.substr(0,4)}`;
                       }},
                       { header: "Type", accessor: "contribution_type_id", render: r => contributionTypes?.find(t => t.id === r.contribution_type_id)?.name || 'Unknown' },
                       { header: "Amount", accessor: "amount", render: r => formatCurrency(r.amount, group?.default_currency) },
                       { header: "Method", accessor: "payment_method", render: r => <span className="capitalize">{r.payment_method}</span> },
                       { header: "Status", accessor: "confirmation_status", render: r => <StatusBadge status={r.confirmation_status || 'pending'} /> }
                   ]}
                   emptyMessage="No transactions found for the selected criteria."
               />
           </CardContent>
       </Card>
    </div>
  );
}