import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { Users, TrendingUp, DollarSign, Calendar, ArrowUpRight, ArrowDownRight, Activity } from "lucide-react";
import { formatCurrency } from '@/components/utils/currencyUtils';

export default function Analytics() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedPeriod, setSelectedPeriod] = useState('year'); // year, quarter, month

  // Fetch all necessary data
  const { data: group } = useQuery({
    queryKey: ['group', groupId],
    queryFn: () => base44.entities.Group.get(groupId),
    enabled: !!groupId
  });

  const { data: members } = useQuery({
    queryKey: ['members', groupId],
    queryFn: () => base44.entities.Membership.filter({ group_id: groupId }),
    enabled: !!groupId
  });

  const { data: payments } = useQuery({
    queryKey: ['payments', groupId, selectedYear],
    queryFn: () => base44.entities.ContributionPayment.filter({ group_id: groupId }),
    enabled: !!groupId
  });

  const { data: events } = useQuery({
    queryKey: ['events', groupId, selectedYear],
    queryFn: () => base44.entities.Event.filter({ group_id: groupId }),
    enabled: !!groupId
  });

  const { data: attendance } = useQuery({
    queryKey: ['attendance', groupId, selectedYear],
    queryFn: () => base44.entities.EventAttendee.filter({ group_id: groupId }),
    enabled: !!groupId
  });

  // Calculate key metrics
  const metrics = useMemo(() => {
    if (!members || !payments || !events || !attendance) return null;

    const activeMembers = members.filter(m => m.membership_status === 'active').length;
    const totalMembers = members.length;
    const memberGrowth = ((activeMembers / (totalMembers || 1)) * 100).toFixed(1);

    const currentYearPayments = payments.filter(p => {
      const year = new Date(p.payment_date).getFullYear();
      return year === selectedYear;
    });
    const totalRevenue = currentYearPayments.reduce((sum, p) => sum + p.amount, 0);
    const avgContribution = totalRevenue / (activeMembers || 1);

    const upcomingEvents = events.filter(e => new Date(e.start_datetime) > new Date()).length;
    const pastEvents = events.filter(e => new Date(e.start_datetime) <= new Date()).length;
    const avgAttendanceRate = attendance.length > 0 
      ? (attendance.filter(a => ['present', 'rsvp_yes'].includes(a.attendance_status)).length / attendance.length * 100).toFixed(1)
      : 0;

    return {
      activeMembers,
      memberGrowth,
      totalRevenue,
      avgContribution,
      upcomingEvents,
      pastEvents,
      avgAttendanceRate
    };
  }, [members, payments, events, attendance, selectedYear]);

  // Monthly revenue trend
  const revenueByMonth = useMemo(() => {
    if (!payments) return [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const data = months.map((name, idx) => ({ name, amount: 0 }));
    
    payments.forEach(p => {
      const date = new Date(p.payment_date);
      if (date.getFullYear() === selectedYear) {
        data[date.getMonth()].amount += p.amount;
      }
    });
    
    return data;
  }, [payments, selectedYear]);

  // Member status distribution
  const memberStatusData = useMemo(() => {
    if (!members) return [];
    const statusCounts = members.reduce((acc, m) => {
      acc[m.membership_status] = (acc[m.membership_status] || 0) + 1;
      return acc;
    }, {});
    
    return Object.entries(statusCounts).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1).replace('_', ' '),
      value
    }));
  }, [members]);

  // Event attendance trend
  const attendanceTrend = useMemo(() => {
    if (!events || !attendance) return [];
    
    return events.slice(0, 6).map(event => {
      const eventAttendees = attendance.filter(a => a.event_id === event.id);
      const presentCount = eventAttendees.filter(a => ['present', 'rsvp_yes'].includes(a.attendance_status)).length;
      const rate = eventAttendees.length > 0 ? (presentCount / eventAttendees.length * 100) : 0;
      
      return {
        name: event.title.substring(0, 15) + '...',
        rate: Math.round(rate)
      };
    });
  }, [events, attendance]);

  const COLORS = ['#0F766E', '#F59E0B', '#EF4444', '#8B5CF6'];

  if (!groupId) {
    return <div className="p-8">Please select a group first.</div>;
  }

  if (!metrics) {
    return <div className="p-8 flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Analytics Dashboard</h1>
          <p className="text-slate-500 mt-1">Comprehensive insights into group performance</p>
        </div>
        <Select value={String(selectedYear)} onValueChange={(val) => setSelectedYear(parseInt(val))}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[0,1,2,3].map(i => {
              const y = new Date().getFullYear() - i;
              return <SelectItem key={y} value={String(y)}>{y}</SelectItem>;
            })}
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard 
          title="Active Members"
          value={metrics.activeMembers}
          change={`${metrics.memberGrowth}%`}
          icon={Users}
          color="bg-blue-500"
          trend="up"
        />
        <MetricCard 
          title="Total Revenue"
          value={formatCurrency(metrics.totalRevenue, group?.default_currency)}
          icon={DollarSign}
          color="bg-emerald-500"
          trend="up"
        />
        <MetricCard 
          title="Avg Contribution"
          value={formatCurrency(metrics.avgContribution, group?.default_currency)}
          icon={TrendingUp}
          color="bg-purple-500"
        />
        <MetricCard 
          title="Avg Attendance"
          value={`${metrics.avgAttendanceRate}%`}
          icon={Activity}
          color="bg-amber-500"
          trend={metrics.avgAttendanceRate > 75 ? 'up' : 'down'}
        />
      </div>

      {/* Charts */}
      <Tabs defaultValue="revenue" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="revenue">Revenue</TabsTrigger>
          <TabsTrigger value="members">Members</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
        </TabsList>

        <TabsContent value="revenue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Monthly Revenue Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueByMonth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatCurrency(value, group?.default_currency)} />
                    <Bar dataKey="amount" fill="#0F766E" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="members" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Member Status Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={memberStatusData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {memberStatusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Growth Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                  <div>
                    <p className="text-sm text-slate-600">Total Members</p>
                    <p className="text-2xl font-bold text-neutral-dark">{members?.length || 0}</p>
                  </div>
                  <Users className="w-8 h-8 text-blue-500" />
                </div>
                <div className="flex justify-between items-center p-4 bg-emerald-50 rounded-lg">
                  <div>
                    <p className="text-sm text-slate-600">Active Members</p>
                    <p className="text-2xl font-bold text-neutral-dark">{metrics.activeMembers}</p>
                  </div>
                  <Activity className="w-8 h-8 text-emerald-500" />
                </div>
                <div className="flex justify-between items-center p-4 bg-amber-50 rounded-lg">
                  <div>
                    <p className="text-sm text-slate-600">Engagement Rate</p>
                    <p className="text-2xl font-bold text-neutral-dark">{metrics.memberGrowth}%</p>
                  </div>
                  <TrendingUp className="w-8 h-8 text-amber-500" />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="attendance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Event Attendance Rates</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[400px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={attendanceTrend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip formatter={(value) => `${value}%`} />
                    <Line type="monotone" dataKey="rate" stroke="#F59E0B" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="grid md:grid-cols-3 gap-4">
          <Button variant="outline" onClick={() => navigate(`/Reports?groupId=${groupId}`)} className="h-auto py-4 flex-col gap-2">
            <Calendar className="w-5 h-5" />
            <span>View Detailed Reports</span>
          </Button>
          <Button variant="outline" onClick={() => navigate(`/AttendanceAnalytics?groupId=${groupId}`)} className="h-auto py-4 flex-col gap-2">
            <Activity className="w-5 h-5" />
            <span>Attendance Analytics</span>
          </Button>
          <Button variant="outline" onClick={() => navigate(`/FinancialHealth?groupId=${groupId}`)} className="h-auto py-4 flex-col gap-2">
            <DollarSign className="w-5 h-5" />
            <span>Financial Health</span>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ title, value, change, icon: Icon, color, trend }) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-sm text-slate-500 font-medium">{title}</p>
            <h3 className="text-2xl font-bold text-neutral-dark mt-1">{value}</h3>
          </div>
          <div className={`p-2 rounded-lg ${color} bg-opacity-10`}>
            <Icon className={`w-5 h-5 ${color.replace('bg-', 'text-')}`} />
          </div>
        </div>
        {change && (
          <div className="flex items-center gap-1">
            {trend === 'up' ? (
              <ArrowUpRight className="w-4 h-4 text-emerald-500" />
            ) : (
              <ArrowDownRight className="w-4 h-4 text-red-500" />
            )}
            <span className={`text-sm font-medium ${trend === 'up' ? 'text-emerald-600' : 'text-red-600'}`}>
              {change}
            </span>
            <span className="text-sm text-slate-500">vs last period</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}