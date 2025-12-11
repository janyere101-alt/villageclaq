import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { 
  Users, 
  Building2, 
  CreditCard, 
  Activity, 
  BarChart3,
  MoreVertical,
  ShieldAlert,
  Plus,
  Filter,
  Calendar as CalendarIcon,
  Download,
  Bell
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { format } from 'date-fns';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState("this_year");
  const [planFilter, setPlanFilter] = useState("all");

  // --- Data Fetching ---
  
  const { data: groups, isLoading: isGroupsLoading } = useQuery({
    queryKey: ['admin-groups-all'],
    queryFn: () => base44.entities.Group.list(),
  });

  const { data: users, isLoading: isUsersLoading } = useQuery({
    queryKey: ['admin-users-all'],
    queryFn: () => base44.entities.User.list(),
  });

  // --- Derived Stats & Mocks ---

  const totalGroups = groups?.length || 0;
  const activeGroups = groups?.filter(g => g.status === 'active').length || 0;
  const totalUsers = users?.length || 0;

  const handleRunNotifications = async () => {
       try {
           const res = await base44.functions.invoke('checkScheduledNotifications');
           if (res.data.success) {
                toast.success(`Notifications sent: Reminders=${res.data.reminders_sent}, Overdue=${res.data.overdue_alerts_sent}`);
           } else {
                toast.error("Failed: " + res.data.error);
           }
       } catch (e) {
           toast.error("Failed to run notifications: " + e.message);
       }
  };
  
  // Mock Data for Charts (since we don't have aggregated backend endpoints yet)
  const contributionData = [
    { name: 'Jan', value: 12500 },
    { name: 'Feb', value: 18000 },
    { name: 'Mar', value: 15000 },
    { name: 'Apr', value: 22000 },
    { name: 'May', value: 28000 },
    { name: 'Jun', value: 26000 },
    { name: 'Jul', value: 32000 },
    { name: 'Aug', value: 38000 },
    { name: 'Sep', value: 45000 },
    { name: 'Oct', value: 42000 },
    { name: 'Nov', value: 55000 },
    { name: 'Dec', value: 62000 },
  ];

  const planData = [
    { name: 'Free', value: 45 },
    { name: 'Standard', value: 30 },
    { name: 'Premium', value: 15 },
    { name: 'Enterprise', value: 5 },
  ];
  const PLAN_COLORS = ['#94a3b8', '#0f766e', '#f59e0b', '#4f46e5'];

  // Recent Groups (Sort by created_date desc)
  const recentGroups = groups 
    ? [...groups].sort((a, b) => new Date(b.created_date) - new Date(a.created_date)).slice(0, 5) 
    : [];

  // Groups to Watch (Mock logic: trial, inactive, etc.)
  const groupsToWatch = groups
    ? [...groups].filter(g => g.status !== 'active' || Math.random() > 0.7).slice(0, 5) // Mock filter
    : [];

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      
      {/* 1. Page Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-neutral-dark mb-1">Platform Dashboard</h2>
          <p className="text-slate-500">Overview of all groups using VillageClaq.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
           <Button variant="outline" className="rounded-full border-slate-200 text-slate-600 hover:text-primary hover:border-primary/50" onClick={handleRunNotifications}>
             <Bell className="mr-2 h-4 w-4" />
             Run Notifications
           </Button>
           <Button variant="outline" className="rounded-full border-slate-200 text-slate-600 hover:text-primary hover:border-primary/50" onClick={() => navigate('/AdminReports')}>
             <Download className="mr-2 h-4 w-4" />
             Download Report
           </Button>
           <Button variant="outline" className="rounded-full border-slate-200 text-slate-600 hover:text-primary hover:border-primary/50" onClick={() => navigate('/AdminPlans')}>
             <CreditCard className="mr-2 h-4 w-4" />
             Manage Plans
           </Button>
           <Button variant="outline" className="rounded-full border-slate-200 text-slate-600 hover:text-primary hover:border-primary/50" onClick={() => navigate('/AdminGroups')}>
             <Building2 className="mr-2 h-4 w-4" />
             View All Groups
           </Button>
           <Button className="bg-primary hover:bg-teal-800 text-white font-semibold shadow-md shadow-teal-900/10 rounded-full px-6" onClick={() => navigate('/CreateGroup')}>
             <Plus className="mr-2 h-4 w-4" />
             Create Group
           </Button>
        </div>
      </div>

      {/* 2. Top Metrics Row */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard 
          title="Total Groups" 
          value={totalGroups} 
          subtext="All organizations"
          icon={Building2} 
        />
        <StatCard 
          title="Total Members" 
          value={totalUsers} 
          subtext="Across platform"
          icon={Users} 
        />
        <StatCard 
          title="Active Groups" 
          value={activeGroups} 
          subtext="Groups with recent activity"
          icon={Activity} 
          trend="+12%"
        />
        <StatCard 
          title="Total Contributions" 
          value="$1.2M" 
          subtext="Recorded YTD"
          icon={CreditCard} 
          trend="+8%"
        />
        <StatCard 
          title="Total Relief" 
          value="$45k" 
          subtext="Paid YTD"
          icon={ShieldAlert} 
        />
      </div>

      {/* 3. Filters Bar */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500 mr-2">
           <Filter className="w-4 h-4" />
           <span>Filters:</span>
        </div>
        
        <Select value={timeRange} onValueChange={setTimeRange}>
          <SelectTrigger className="w-[180px] bg-slate-50 border-slate-200 rounded-lg">
            <SelectValue placeholder="Time Range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="30_days">Last 30 days</SelectItem>
            <SelectItem value="90_days">Last 90 days</SelectItem>
            <SelectItem value="this_year">This year</SelectItem>
            <SelectItem value="custom">Custom range</SelectItem>
          </SelectContent>
        </Select>

        <Select value={planFilter} onValueChange={setPlanFilter}>
          <SelectTrigger className="w-[180px] bg-slate-50 border-slate-200 rounded-lg">
            <SelectValue placeholder="Subscription Plan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All plans</SelectItem>
            <SelectItem value="free">Free</SelectItem>
            <SelectItem value="standard">Standard</SelectItem>
            <SelectItem value="premium">Premium</SelectItem>
            <SelectItem value="enterprise">Enterprise</SelectItem>
          </SelectContent>
        </Select>

        <Select defaultValue="all_regions">
          <SelectTrigger className="w-[180px] bg-slate-50 border-slate-200 rounded-lg">
            <SelectValue placeholder="Region" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all_regions">All regions</SelectItem>
            <SelectItem value="cameroon">Cameroon</SelectItem>
            <SelectItem value="nigeria">Nigeria</SelectItem>
            <SelectItem value="usa">USA</SelectItem>
            <SelectItem value="uk">UK</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* 4. Main Analytics Area */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Panel A - Contributions */}
        <Card className="shadow-card border-slate-100 rounded-xl overflow-hidden">
          <CardHeader>
            <CardTitle>Contributions Volume</CardTitle>
            <p className="text-sm text-slate-500">Filtered by time range and plan above.</p>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={contributionData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0f766e" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#0f766e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} tickFormatter={(value) => `$${value/1000}k`} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                    cursor={{ stroke: '#0f766e', strokeWidth: 1, strokeDasharray: '4 4' }}
                  />
                  <Area type="monotone" dataKey="value" stroke="#0f766e" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Panel B - Groups by Plan */}
        <Card className="shadow-card border-slate-100 rounded-xl overflow-hidden">
          <CardHeader>
            <CardTitle>Groups by Plan</CardTitle>
            <p className="text-sm text-slate-500">Distribution of active subscriptions.</p>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={planData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {planData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PLAN_COLORS[index % PLAN_COLORS.length]} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 5. Lower Section - Tables */}
      <div className="grid lg:grid-cols-2 gap-8">
        
        {/* Recently Created Groups */}
        <Card className="shadow-card border-slate-100 rounded-xl overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recently Created Groups</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="border-b border-slate-100 hover:bg-slate-50">
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500">Group Name</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500">Plan</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500">Location</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 text-right">Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentGroups.length > 0 ? (
                  recentGroups.map((group) => (
                    <TableRow 
                      key={group.id} 
                      className="cursor-pointer hover:bg-slate-50/50 border-b border-slate-50 last:border-0"
                      onClick={() => navigate(`/AdminGroupDetail?groupId=${group.id}`)}
                    >
                      <TableCell className="font-medium text-neutral-dark">
                        {group.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-slate-100 text-slate-600 font-normal">Standard</Badge>
                      </TableCell>
                      <TableCell className="text-slate-500 text-sm">
                        {group.city || group.country ? `${group.city || ''}, ${group.country || ''}` : '-'}
                      </TableCell>
                      <TableCell className="text-right text-slate-400 text-sm">
                        {group.created_date ? format(new Date(group.created_date), 'MMM d, yyyy') : '-'}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-slate-400">
                      No groups found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <div className="p-4 border-t border-slate-50 bg-slate-50/30">
               <Button variant="link" className="p-0 h-auto text-primary hover:text-teal-800 font-medium text-sm" onClick={() => navigate('/AdminGroups')}>
                 View all groups &rarr;
               </Button>
            </div>
          </CardContent>
        </Card>

        {/* Groups to Watch */}
        <Card className="shadow-card border-slate-100 rounded-xl overflow-hidden">
          <CardHeader>
            <CardTitle>Groups to Watch</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow className="border-b border-slate-100 hover:bg-slate-50">
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500">Group Name</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500">Status</TableHead>
                  <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500">Last Activity</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {groupsToWatch.length > 0 ? (
                  groupsToWatch.map((group) => (
                    <TableRow key={group.id} className="hover:bg-slate-50/50 border-b border-slate-50 last:border-0">
                      <TableCell className="font-medium text-neutral-dark">
                        {group.name}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={
                            group.status === 'active' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                            group.status === 'trial_expired' ? 'bg-red-50 text-red-700 border-red-200' :
                            'bg-slate-100 text-slate-600 border-slate-200'
                          }
                        >
                          {group.status === 'active' ? 'At Risk' : group.status.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-slate-500 text-sm">
                         2 days ago
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4 text-slate-400" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigate(`/AdminGroupDetail?groupId=${group.id}`)}>
                              View group
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate(`/AdminPlans?groupId=${group.id}`)}>
                              Change plan
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-slate-400">
                      No groups to watch.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, subtext, trend }) {
  return (
    <Card className="shadow-card border-slate-100 rounded-xl overflow-hidden hover:shadow-lg transition-all duration-300">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div>
             <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
             <div className="text-3xl font-bold text-neutral-dark tracking-tight">{value}</div>
          </div>
          <div className="p-2.5 bg-slate-50 text-primary rounded-lg">
            <Icon className="w-5 h-5" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {trend && (
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center">
              {trend}
            </span>
          )}
          {subtext && <p className="text-xs text-muted-foreground">{subtext}</p>}
        </div>
      </CardContent>
    </Card>
  );
}