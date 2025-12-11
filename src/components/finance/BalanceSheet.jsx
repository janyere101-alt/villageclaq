import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from '@/components/utils/currencyUtils';
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";

export default function BalanceSheet({ groupId, asOfDate, currency = "USD" }) {
    // Fetch ALL time history up to asOfDate
    const { data: payments, isLoading: pLoading } = useQuery({
        queryKey: ['bs-payments', groupId],
        queryFn: () => base44.entities.ContributionPayment.filter({ group_id: groupId })
    });

    const { data: payouts, isLoading: rLoading } = useQuery({
        queryKey: ['bs-payouts', groupId],
        queryFn: () => base44.entities.ReliefPayout.filter({ group_id: groupId })
    });

    const isLoading = pLoading || rLoading;

    const financials = React.useMemo(() => {
        if (!payments || !payouts) return null;

        // Filter up to asOfDate
        const cutoff = asOfDate || new Date();
        
        const totalCollected = payments
            .filter(p => new Date(p.payment_date) <= cutoff)
            .reduce((sum, p) => sum + p.amount, 0);

        const totalPaidOut = payouts
            .filter(p => new Date(p.payment_date) <= cutoff)
            .reduce((sum, p) => sum + p.amount_paid, 0);

        const cashOnHand = totalCollected - totalPaidOut;
        
        // Simplified: Equity = Retained Earnings
        const retainedEarnings = cashOnHand; 

        return {
            assets: { cash: cashOnHand },
            liabilities: { total: 0 },
            equity: { retainedEarnings }
        };
    }, [payments, payouts, asOfDate]);

    if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>;
    if (!financials) return <div>No data available</div>;

    return (
        <Card className="shadow-sm border-t-4 border-t-blue-600">
            <CardHeader>
                <CardTitle>Balance Sheet</CardTitle>
                <p className="text-sm text-gray-500">As of {asOfDate ? asOfDate.toLocaleDateString() : 'Today'}</p>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableBody>
                        {/* ASSETS */}
                        <TableRow className="bg-slate-50 font-bold text-blue-800">
                            <TableCell colSpan={2}>ASSETS</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell className="pl-8 font-medium">Current Assets</TableCell>
                            <TableCell></TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell className="pl-12">Cash & Bank Balance</TableCell>
                            <TableCell className="text-right">{formatCurrency(financials.assets.cash, currency)}</TableCell>
                        </TableRow>
                        <TableRow className="font-bold border-t border-slate-300">
                            <TableCell className="pl-8">Total Assets</TableCell>
                            <TableCell className="text-right">{formatCurrency(financials.assets.cash, currency)}</TableCell>
                        </TableRow>

                        <TableRow className="h-4"></TableRow>

                        {/* LIABILITIES */}
                        <TableRow className="bg-slate-50 font-bold text-blue-800">
                            <TableCell colSpan={2}>LIABILITIES</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell className="pl-8">Current Liabilities</TableCell>
                            <TableCell className="text-right">{formatCurrency(0, currency)}</TableCell>
                        </TableRow>
                        <TableRow className="font-bold border-t border-slate-300">
                            <TableCell className="pl-8">Total Liabilities</TableCell>
                            <TableCell className="text-right">{formatCurrency(0, currency)}</TableCell>
                        </TableRow>

                        <TableRow className="h-4"></TableRow>

                        {/* EQUITY */}
                        <TableRow className="bg-slate-50 font-bold text-blue-800">
                            <TableCell colSpan={2}>EQUITY</TableCell>
                        </TableRow>
                        <TableRow>
                            <TableCell className="pl-8">Retained Earnings</TableCell>
                            <TableCell className="text-right">{formatCurrency(financials.equity.retainedEarnings, currency)}</TableCell>
                        </TableRow>
                        <TableRow className="font-bold border-t border-slate-300">
                            <TableCell className="pl-8">Total Equity</TableCell>
                            <TableCell className="text-right">{formatCurrency(financials.equity.retainedEarnings, currency)}</TableCell>
                        </TableRow>

                        <TableRow className="h-4"></TableRow>

                        <TableRow className="bg-slate-100 text-lg font-bold border-t-2 border-black">
                            <TableCell>TOTAL LIABILITIES & EQUITY</TableCell>
                            <TableCell className="text-right">
                                {formatCurrency(financials.liabilities.total + financials.equity.retainedEarnings, currency)}
                            </TableCell>
                        </TableRow>
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    );
}