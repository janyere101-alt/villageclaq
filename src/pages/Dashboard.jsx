import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Wallet, 
  Settings, 
  BellRing,
  MoreVertical,
  ChevronDown,
  Plus,
  ArrowUpRight,
  UserCheck,
  UserX,
  Calendar,
  LayoutDashboard
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import EmptyState from "@/components/ui/EmptyState";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useNavigate } from 'react-router-dom';
import StatusBadge from '@/components/ui/StatusBadge';
import DataTable from '@/components/ui/DataTable';
import MemberDashboard from '@/components/dashboard/MemberDashboard';
import { formatCurrency } from '@/components/utils/currencyUtils';

import { useSearchParams } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlGroupId = searchParams.get('groupId');
  const [selectedGroupId, setSelectedGroupId] = useState(urlGroupId || null);

  // --- Data Fetching ---

  const { data: user } = useQuery({
    queryKey: ['me'],
    queryFn: () => base44.auth.me(),
  });

  const { data: memberships, isLoading: isMembershipsLoading } = useQuery({
    queryKey: ['my-memberships', user?.id],
    queryFn: async () => {
       if (!user?.id) return [];
       return await base44.entities.Membership.filter({ user_id: user.id });
    },
    enabled: !!user?.id,
  });

  const { data: groups, isLoading: isGroupsLoading } = useQuery({
    queryKey: ['my-groups', memberships],
    queryFn: async () => {
      if (!memberships || memberships.length === 0) return [];
      const groupPromises = memberships.map(async (m) => {
        try {
          return await base44.entities.Group.get(m.group_id);
        } catch (error) {
          console.warn(`Failed to fetch group ${m.group_id}:`, error);
          return null;
        }
      });
      const groupsData = await Promise.all(groupPromises);
      return groupsData.filter(g => !!g); 
    },
    enabled: !!memberships && memberships.length > 0,
  });

  // Default Group Selection
  useEffect(() => {
    if (groups && groups.length > 0) {
      if (!selectedGroupId) {
        // If user has multiple groups and no selection, redirect to selector
        if (groups.length > 1 && !urlGroupId) {
           navigate('/SelectGroup');
           return;
        }
        setSelectedGroupId(groups[0]?.id);
      }
    }
  }, [groups, selectedGroupId, navigate, urlGroupId]);

  // Mock Members Data for the Table
  const { data: members, isLoading: isMembersLoading } = useQuery({
    queryKey: ['group-members', selectedGroupId],
    queryFn: async () => {
       if (!selectedGroupId) return [];
       // In real app, fetch members of this group
       // For demo, returning mock data mixed with real query structure
       return [
         { id: 1, name: 'John Doe', role: 'President', status: 'active', join_date: '2023-01-15' },
         { id: 2, name: 'Jane Smith', role: 'Treasurer', status: 'active', join_date: '2023-02-01' },
         { id: 3, name: 'Robert Johnson', role: 'Member', status: 'partially_active', join_date: '2023-03-10' },
         { id: 4, name: 'Emily Davis', role: 'Member', status: 'inactive', join_date: '2023-04-05' },
         { id: 5, name: 'Michael Brown', role: 'Secretary', status: 'active', join_date: '2023-01-20' },
       ];
    },
    enabled: !!selectedGroupId
  });

  const chartData = [
    { name: 'Jan', attendance: 85, contribution: 4000 },
    { name: 'Feb', attendance: 88, contribution: 3000 },
    { name: 'Mar', attendance: 92, contribution: 5000 },
    { name: 'Apr', attendance: 90, contribution: 4500 },
    { name: 'May', attendance: 85, contribution: 4800 },
    { name: 'Jun', attendance: 95, contribution: 6000 },
  ];

  const currentGroup = groups?.find(g => g?.id === selectedGroupId);
  const currentMembership = memberships?.find(m => m?.group_id === selectedGroupId);
  const isLoading = isMembershipsLoading || isGroupsLoading;

  // Organization Context
  const { data: organization } = useQuery({
      queryKey: ['organization', currentGroup?.organization_id],
      queryFn: () => base44.entities.Organization.get(currentGroup.organization_id),
      enabled: !!currentGroup?.organization_id
  });
  
  // Permissions Check (including Enterprise Admin)
  const isEnterpriseAdmin = memberships?.some(m => m.is_enterprise_admin);
  const isEnterpriseContext = isEnterpriseAdmin && organization; 
  // Note: ideally we check if user.ent_membership.group_id == organization.hq_group_id, 
  // but simpler logic for now: if user IS an Enterprise Admin and we are IN an Organization, grant access.
  
  const isGroupAdmin = currentMembership?.is_group_admin || currentMembership?.is_group_staff || isEnterpriseContext;

  if (isLoading) {
    return <div className="p-8 flex items-center justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div></div>;
  }

  // --- Render ---

  if (!groups || groups.length === 0) {
    return (
      <EmptyState
        icon={LayoutDashboard}
        title="Welcome to VillageClaq"
        description="You aren't a member of any community groups yet. Create your first group to get started."
        actionLabel="Create New Group"
        onAction={() => navigate('/CreateGroup')}
        className="min-h-[60vh] bg-white rounded-2xl shadow-sm border border-gray-100"
      />
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
           <div className="flex items-center gap-3 mb-2">
               <h2 className="text-2xl md:text-3xl font-bold text-neutral-dark">Group Dashboard</h2>
               {organization && currentGroup && (
                   <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full border border-slate-200">
                       <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                           {currentGroup.group_level === 'hq' ? 'Headquarters' : 'Branch'}
                       </span>
                       <span className="text-xs text-slate-300">|</span>
                       <span className="text-xs font-bold text-slate-700">{organization.name}</span>
                   </div>
               )}
           </div>
           <p className="text-slate-500">Overview of members, contributions, attendance and relief.</p>
        </div>
        <div className="flex items-center gap-3">
            {currentMembership?.is_group_admin && (
               <Button variant="outline" onClick={() => navigate(`/GroupSettings?groupId=${selectedGroupId}`)} className="h-11 border-slate-200 text-slate-700 hover:border-primary/50 hover:bg-primary-soft">
                 <Settings className="mr-2 h-4 w-4" />
                 Settings
               </Button>
            )}
            <div className="flex bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
               <Button onClick={() => navigate(`/Contributions?groupId=${selectedGroupId}&action=record`)} variant="ghost" className="h-9 px-3 text-slate-600 hover:text-primary">
                  <Wallet className="w-4 h-4 mr-2" /> Pay
               </Button>
               <div className="w-px bg-slate-200 my-1"></div>
               <Button onClick={() => navigate(`/Members?groupId=${selectedGroupId}&action=add`)} variant="ghost" className="h-9 px-3 text-slate-600 hover:text-primary">
                  <Users className="w-4 h-4 mr-2" /> Add
               </Button>
            </div>
        </div>
      </div>

      {/* Stats Cards & Charts based on Role */}
      {isGroupAdmin ? (
        <div className="space-y-8">
           {/* Quick Actions */}
           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button onClick={() => navigate(`/Members?groupId=${selectedGroupId}&action=add`)} className="h-14 bg-white border border-slate-200 hover:border-primary hover:shadow-md text-slate-700 hover:text-primary justify-start px-6 shadow-sm rounded-xl transition-all group">
                 <div className="bg-primary/10 p-2 rounded-lg mr-3 text-primary group-hover:bg-primary group-hover:text-white transition-colors"><Plus className="w-5 h-5"/></div>
                 <div className="text-left">
                    <div className="font-semibold text-sm">Add Member</div>
                    <div className="text-[10px] text-slate-400 font-normal">Update directory</div>
                 </div>
              </Button>
              <Button onClick={() => navigate(`/Contributions?groupId=${selectedGroupId}&action=record`)} className="h-14 bg-white border border-slate-200 hover:border-emerald-500 hover:shadow-md text-slate-700 hover:text-emerald-600 justify-start px-6 shadow-sm rounded-xl transition-all group">
                 <div className="bg-emerald-100 p-2 rounded-lg mr-3 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors"><Wallet className="w-5 h-5"/></div>
                 <div className="text-left">
                    <div className="font-semibold text-sm">Record Payment</div>
                    <div className="text-[10px] text-slate-400 font-normal">Log contribution</div>
                 </div>
              </Button>
              <Button onClick={() => navigate(`/Events?groupId=${selectedGroupId}&action=create`)} className="h-14 bg-white border border-slate-200 hover:border-purple-500 hover:shadow-md text-slate-700 hover:text-purple-600 justify-start px-6 shadow-sm rounded-xl transition-all group">
                 <div className="bg-purple-100 p-2 rounded-lg mr-3 text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors"><Calendar className="w-5 h-5"/></div>
                 <div className="text-left">
                    <div className="font-semibold text-sm">Create Event</div>
                    <div className="text-[10px] text-slate-400 font-normal">Schedule meeting</div>
                 </div>
              </Button>
              <Button onClick={() => navigate(`/ReliefPlans?groupId=${selectedGroupId}&action=create`)} className="h-14 bg-white border border-slate-200 hover:border-blue-500 hover:shadow-md text-slate-700 hover:text-blue-600 justify-start px-6 shadow-sm rounded-xl transition-all group">
                 <div className="bg-blue-100 p-2 rounded-lg mr-3 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors"><HeartHandshake className="w-5 h-5"/></div>
                 <div className="text-left">
                    <div className="font-semibold text-sm">New Relief Plan</div>
                    <div className="text-[10px] text-slate-400 font-normal">Setup assistance</div>
                 </div>
              </Button>
           </div>

           {/* Health Indicators Grid */}
           <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <StatsCard 
                title="Total Members" 
                value={members?.length || 0} 
                icon={Users} 
                color="bg-primary/10 text-primary" 
            />
            <StatsCard 
                title="Active Members" 
                value={members?.filter(m => m.status === 'active').length || 0} 
                subtext={`${members?.filter(m => m.status !== 'active').length || 0} inactive`}
                icon={UserCheck} 
                color="bg-emerald-50 text-emerald-600" 
            />
            <StatsCard 
                title="Contributions" 
                value={formatCurrency(4500, currentGroup?.default_currency)} 
                subtext="Collected this month" 
                trend="+12%"
                icon={Wallet} 
                color="bg-blue-50 text-blue-600" 
            />
            <StatsCard 
                title="Outstanding Dues" 
                value={formatCurrency(1200, currentGroup?.default_currency)} 
                subtext="Total unpaid" 
                icon={BellRing} 
                color="bg-amber-50 text-amber-600" 
            />
            <StatsCard 
                title="Upcoming Events" 
                value="3" 
                subtext="Next 30 days" 
                icon={Calendar} 
                color="bg-purple-50 text-purple-600" 
            />
            <StatsCard 
                title="Relief Payouts" 
                value={formatCurrency(500, currentGroup?.default_currency)} 
                subtext="This year" 
                icon={HeartHandshake} 
                color="bg-rose-50 text-rose-600" 
            />
           </div>

           {/* Charts Section */}
           <div className="grid lg:grid-cols-2 gap-8">
             <div className="bg-white p-6 rounded-xl shadow-card border border-slate-100">
               <div className="flex items-center justify-between mb-6">
                 <div>
                    <h3 className="text-lg font-bold text-neutral-dark">Contributions</h3>
                    <p className="text-sm text-muted-foreground">Collected per month (Last 6 Months)</p>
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
                      <Bar dataKey="contribution" fill="#0F766E" radius={[6, 6, 0, 0]} barSize={32} />
                    </BarChart>
                 </ResponsiveContainer>
               </div>
             </div>
             <div className="bg-white p-6 rounded-xl shadow-card border border-slate-100">
               <div className="flex items-center justify-between mb-6">
                 <div>
                    <h3 className="text-lg font-bold text-neutral-dark">Attendance Rate</h3>
                    <p className="text-sm text-muted-foreground">Participation in last 6 meetings</p>
                 </div>
               </div>
               <div className="h-[300px]">
                 <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#6B7280', fontSize: 12}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                      />
                      <Line type="monotone" dataKey="attendance" stroke="#F59E0B" strokeWidth={3} dot={{ r: 4, fill: "#F59E0B", strokeWidth: 2, stroke: "#fff" }} activeDot={{ r: 6, fill: "#F59E0B" }} />
                    </LineChart>
                 </ResponsiveContainer>
               </div>
             </div>
           </div>

           {/* Recent Activity Section */}
           <div className="bg-white rounded-xl shadow-card border border-slate-100 p-6">
             <div className="flex items-center justify-between mb-6">
               <h3 className="text-lg font-bold text-neutral-dark">Recent Activity</h3>
             </div>
             
             <div className="space-y-4">
                 {[
                    { action: "New member added", subject: "Sarah Jones", time: "2 hours ago", type: "member" },
                    { action: "Payment recorded", subject: `${formatCurrency(50, currentGroup?.default_currency)} from Mike T.`, time: "4 hours ago", type: "contribution" },
                    { action: "Event scheduled", subject: "Monthly Meeting", time: "Yesterday", type: "event" },
                    { action: "Relief claim", subject: "Medical Assistance", time: "2 days ago", type: "relief" }
                 ].map((activity, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                       <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              activity.type === 'member' ? 'bg-blue-50 text-blue-600' :
                              activity.type === 'contribution' ? 'bg-emerald-50 text-emerald-600' :
                              activity.type === 'event' ? 'bg-purple-50 text-purple-600' : 'bg-amber-50 text-amber-600'
                          }`}>
                              {activity.type === 'member' && <Users className="w-4 h-4" />}
                              {activity.type === 'contribution' && <Wallet className="w-4 h-4" />}
                              {activity.type === 'event' && <Calendar className="w-4 h-4" />}
                              {activity.type === 'relief' && <HeartHandshake className="w-4 h-4" />}
                          </div>
                          <div>
                             <p className="text-sm font-medium text-neutral-dark">{activity.action}</p>
                             <p className="text-xs text-slate-500">{activity.subject}</p>
                          </div>
                       </div>
                       <span className="text-xs text-slate-400 font-medium">{activity.time}</span>
                    </div>
                 ))}
             </div>
           </div>

           {/* Admin Content: Recent Members Table */}
           <div className="space-y-6">
             <div className="flex items-center justify-between">
               <h3 className="text-lg font-bold text-neutral-dark">Recent Members</h3>
               <Button variant="link" className="text-primary hover:text-emerald-700">View All Members</Button>
             </div>

             <DataTable 
               data={members || []}
               isLoading={isMembersLoading}
               columns={[
                 { header: "Name", accessor: "name", render: (row) => <span className="font-medium text-gray-900">{row.name}</span> },
                 { header: "Role", accessor: "role", render: (row) => <span className="text-gray-600">{row.role}</span> },
                 { header: "Joined", accessor: "join_date", render: (row) => <span className="text-gray-500 text-sm">{row.join_date}</span> },
                 { header: "Status", accessor: "status", render: (row) => <StatusBadge status={row.status} /> },
                 { header: "", accessor: "actions", render: () => <Button variant="ghost" size="icon" className="h-8 w-8"><MoreVertical className="h-4 w-4 text-gray-400" /></Button> }
               ]}
               filters={[
                 { key: 'status', label: 'Status', options: [{label: 'Active', value: 'active'}, {label: 'Inactive', value: 'inactive'}] }
               ]}
               searchPlaceholder="Search members..."
               actionLabel="Add Member"
               onAction={() => {}}
             />
           </div>
        </div>
      ) : (
        <MemberDashboard groupId={selectedGroupId} membership={currentMembership} />
      )}


    </div>
  );
}

function StatsCard({ title, value, icon: Icon, subtext, trend, color, onClick }) {
  return (
    <div 
      className={`bg-white rounded-xl p-6 border border-slate-100 shadow-card transition-all hover:translate-y-[-2px] ${onClick ? 'cursor-pointer hover:shadow-lg' : ''}`}
      onClick={onClick}
    >
      <div className="flex justify-between items-start mb-4">
        <div>
           <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
           <div className="text-3xl font-bold text-neutral-dark tracking-tight">{value}</div>
        </div>
        <div className={`p-2.5 rounded-lg ${color} bg-opacity-10`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <div className="flex items-center gap-2">
        {trend && (
          <span className="flex items-center text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
            <ArrowUpRight className="w-3 h-3 mr-1" />
            {trend}
          </span>
        )}
        {subtext && <p className="text-xs text-muted-foreground font-medium">{subtext}</p>}
      </div>
    </div>
  );
}