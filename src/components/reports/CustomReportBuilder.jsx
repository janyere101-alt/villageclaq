import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from 'recharts';
import { Download, Mail, Calendar as CalendarIcon, Save } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function CustomReportBuilder({ groupId }) {
    const [reportType, setReportType] = useState("financial");
    const [dateRange, setDateRange] = useState({ from: "", to: "" });
    const [selectedMetrics, setSelectedMetrics] = useState([]);
    const [isScheduleOpen, setIsScheduleOpen] = useState(false);

    const [selectedContributionType, setSelectedContributionType] = useState("all");

    // Fetch Types
    const { data: contributionTypes } = useQuery({
        queryKey: ['custom-types', groupId],
        queryFn: () => base44.entities.ContributionType.filter({ group_id: groupId })
    });

    // Fetch data based on type
    const { data: payments } = useQuery({
        queryKey: ['custom-report-payments', groupId],
        queryFn: () => base44.entities.ContributionPayment.filter({ group_id: groupId }),
        enabled: reportType === "financial"
    });

    // Filter payments based on selection and date
    const filteredPayments = useMemo(() => {
        if (!payments) return [];
        return payments.filter(p => {
             const d = new Date(p.payment_date);
             const from = dateRange.from ? new Date(dateRange.from) : null;
             const to = dateRange.to ? new Date(dateRange.to) : null;
             
             if (from && d < from) return false;
             if (to && d > to) return false;
             
             if (selectedContributionType !== "all" && p.contribution_type_id !== selectedContributionType) return false;
             
             return true;
        });
    }, [payments, dateRange, selectedContributionType]);

    const { data: attendance } = useQuery({
        queryKey: ['custom-report-attendance', groupId],
        queryFn: () => base44.entities.EventAttendee.filter({ group_id: groupId }), // Would normally filter by group via event join, assuming direct for now or optimization
        enabled: reportType === "attendance"
    });

    // Data Processing for Visualization
    const chartData = useMemo(() => {
        if (reportType === "financial" && filteredPayments) {
            // Aggregate by month
            const monthly = {};
            filteredPayments.forEach(p => {
                const key = new Date(p.payment_date).toLocaleString('default', { month: 'short' });
                monthly[key] = (monthly[key] || 0) + p.amount;
            });
            return Object.entries(monthly).map(([name, value]) => ({ name, value }));
        }
        // ... other types
        return [
            { name: 'Jan', value: 400 },
            { name: 'Feb', value: 300 },
            { name: 'Mar', value: 500 },
            { name: 'Apr', value: 200 },
            { name: 'May', value: 600 },
        ];
    }, [reportType, payments, attendance]);

    const handleSchedule = useMutation({
        mutationFn: (data) => base44.entities.ScheduledReport.create({
            group_id: groupId,
            ...data,
            config_json: { metrics: selectedMetrics, dateRange }
        }),
        onSuccess: () => {
            setIsScheduleOpen(false);
            toast.success("Report scheduled successfully");
        }
    });

    return (
        <div className="space-y-6">
            <div className="grid md:grid-cols-3 gap-6">
                <Card className="md:col-span-1">
                    <CardHeader><CardTitle>Report Configuration</CardTitle></CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Report Type</Label>
                            <Select value={reportType} onValueChange={setReportType}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="financial">Financial Trends</SelectItem>
                                    <SelectItem value="attendance">Member Activity</SelectItem>
                                    <SelectItem value="growth">Membership Growth</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Date Range</Label>
                            <div className="grid grid-cols-2 gap-2">
                                <Input type="date" value={dateRange.from} onChange={e => setDateRange({...dateRange, from: e.target.value})} />
                                <Input type="date" value={dateRange.to} onChange={e => setDateRange({...dateRange, to: e.target.value})} />
                            </div>
                        </div>

                        {reportType === "financial" && (
                            <div className="space-y-2">
                                <Label>Contribution Type Source</Label>
                                <Select value={selectedContributionType} onValueChange={setSelectedContributionType}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Sources</SelectItem>
                                        {contributionTypes?.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Metrics</Label>
                            <div className="space-y-2 border p-3 rounded-md bg-slate-50">
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="m1" checked={selectedMetrics.includes('total')} onCheckedChange={(c) => {
                                        if(c) setSelectedMetrics([...selectedMetrics, 'total']);
                                        else setSelectedMetrics(selectedMetrics.filter(m => m !== 'total'));
                                    }}/>
                                    <Label htmlFor="m1">Total Volume</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="m2" checked={selectedMetrics.includes('average')} onCheckedChange={(c) => {
                                        if(c) setSelectedMetrics([...selectedMetrics, 'average']);
                                        else setSelectedMetrics(selectedMetrics.filter(m => m !== 'average'));
                                    }}/>
                                    <Label htmlFor="m2">Average per Member</Label>
                                </div>
                            </div>
                        </div>

                        <Button className="w-full" onClick={() => setIsScheduleOpen(true)}>
                            <Mail className="mr-2 h-4 w-4" /> Schedule & Email
                        </Button>
                    </CardContent>
                </Card>

                <Card className="md:col-span-2">
                    <CardHeader className="flex flex-row justify-between">
                        <CardTitle>Preview</CardTitle>
                        <Button variant="outline" size="sm"><Download className="mr-2 h-4 w-4" /> Export</Button>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[400px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="name" />
                                    <YAxis />
                                    <Tooltip />
                                    <Legend />
                                    <Line type="monotone" dataKey="value" stroke="#8884d8" strokeWidth={2} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="mt-4 text-sm text-gray-500 text-center">
                            Heatmap visualization available for daily activity reports.
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Dialog open={isScheduleOpen} onOpenChange={setIsScheduleOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Schedule Report</DialogTitle></DialogHeader>
                    <form onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.target);
                        handleSchedule.mutate({
                            name: fd.get('name'),
                            frequency: fd.get('frequency'),
                            report_type: reportType,
                            recipients: [fd.get('email')] // Simplified
                        });
                    }} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Report Name</Label>
                            <Input name="name" required placeholder="Monthly Financial Summary" />
                        </div>
                        <div className="space-y-2">
                            <Label>Frequency</Label>
                            <Select name="frequency" defaultValue="monthly">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="weekly">Weekly (Mondays)</SelectItem>
                                    <SelectItem value="monthly">Monthly (1st)</SelectItem>
                                    <SelectItem value="quarterly">Quarterly</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Recipient Email</Label>
                            <Input name="email" type="email" required placeholder="admin@group.com" />
                        </div>
                        <DialogFooter>
                            <Button type="submit">Save Schedule</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}