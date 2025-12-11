import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from '@/components/utils/currencyUtils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";

export default function IncomeStatement({ groupId, dateRange, currency = "USD" }) {
    const { data: payments, isLoading: pLoading } = useQuery({
        queryKey: ['income-statement-payments', groupId, dateRange],
        queryFn: () => base44.entities.ContributionPayment.filter({ group_id: groupId })
    });

    const { data: payouts, isLoading: rLoading } = useQuery({
        queryKey: ['income-statement-payouts', groupId, dateRange],
        queryFn: () => base44.entities.ReliefPayout.filter({ group_id: groupId })
    });

    const { data: contributionTypes } = useQuery({
        queryKey: ['income-types', groupId],
        queryFn: () => base44.entities.ContributionType.filter({ group_id: groupId })
    });

    const isLoading = pLoading || rLoading;

    const financials = React.useMemo(() => {
        if (!payments || !payouts) return null;

        const filteredPayments = payments.filter(p => {
            const d = new Date(p.payment_date);
            return (!dateRange.from || d >= dateRange.from) && (!dateRange.to || d <= dateRange.to);
        });

        const filteredPayouts = payouts.filter(p => {
            const d = new Date(p.payment_date);
            return (!dateRange.from || d >= dateRange.from) && (!dateRange.to || d <= dateRange.to);
        });

        // Revenue Breakdown
        const revenueByType = {};
        let totalRevenue = 0;
        filteredPayments.forEach(p => {
            const typeId = p.contribution_type_id || 'uncategorized';
            revenueByType[typeId] = (revenueByType[typeId] || 0) + p.amount;
            totalRevenue += p.amount;
        });

        // Expenses Breakdown
        let totalExpenses = 0;
        filteredPayouts.forEach(p => {
            totalExpenses += p.amount_paid;
        });

        return {
            revenueByType,
            totalRevenue,
            totalExpenses,
            netIncome: totalRevenue - totalExpenses
        };
    }, [payments, payouts, dateRange]);

    if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;
    if (!financials) return <div>No data available</div>;

    return (
        <Card className="shadow-sm">
            <CardHeader>
                <CardTitle>Income Statement</CardTitle>
                <p className="text-sm text-gray-500">
                    {dateRange.from ? dateRange.from.toLocaleDateString() : 'Start'} - {dateRange.to ? dateRange.to.toLocaleDateString() : 'End'}
                </p>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableBody>
                        <TableRow className="bg-slate-50 font-semibold">
                            <TableCell colSpan={2}>REVENUE</TableCell>
                        </TableRow>
                        {Object.entries(financials.revenueByType).map(([typeId, amount]) => {
                            const typeName = contributionTypes?.find(t => t.id === typeId)?.name || 'Uncategorized';
                            return (
                                <TableRow key={typeId}>
                                    <TableCell className="pl-8">{typeName}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(amount, currency)}</TableCell>
                                </TableRow>
                            );
                        })}
                        <TableRow className="font-bold border-t-2 border-slate-200">
                            <TableCell>Total Revenue</TableCell>
                            <TableCell className="text-right">{formatCurrency(financials.totalRevenue, currency)}</TableCell>
                        </TableRow>

                        <TableRow className="h-4"></TableRow>

                        <TableRow className="bg-slate-50 font-semibold">
                            <TableCell colSpan={2}>EXPENSES</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell className="pl-8">Relief Payouts</TableCell>
                            <TableCell className="text-right">{formatCurrency(financials.totalExpenses, currency)}</TableCell>
                        </TableRow>
                        <TableRow className="font-bold border-t-2 border-slate-200">
                            <TableCell>Total Expenses</TableCell>
                            <TableCell className="text-right">{formatCurrency(financials.totalExpenses, currency)}</TableCell>
                        </TableRow>

                        <TableRow className="h-4"></TableRow>

                        <TableRow className="bg-slate-100 text-lg font-bold border-t-2 border-black">
                            <TableCell>NET INCOME</TableCell>
                            <TableCell className={`text-right ${financials.netIncome >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                                {formatCurrency(financials.netIncome, currency)}
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}