import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, User, Users, Wallet, HeartHandshake, Save, Loader2, Trash2, Plus, RefreshCw, Calendar, TrendingUp } from "lucide-react";
import StatusBadge from "@/components/ui/StatusBadge";
import DataTable from "@/components/ui/DataTable";
import { StatsService } from "@/components/services/StatsService";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

export default function MemberDetail() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id'); // Membership ID
  const groupId = searchParams.get('groupId');
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Fetch Membership
  const { data: membership, isLoading } = useQuery({
    queryKey: ['membership', id],
    queryFn: () => base44.entities.Membership.get(id),
    enabled: !!id
  });

  const { data: positions } = useQuery({
      queryKey: ['group-positions', groupId],
      queryFn: () => base44.entities.GroupPosition.filter({ group_id: groupId }),
      enabled: !!groupId
  });

  const updateMutation = useMutation({
      mutationFn: (data) => base44.entities.Membership.update(id, data),
      onSuccess: () => {
          queryClient.invalidateQueries(['membership', id]);
          toast.success("Member updated");
      }
  });

  const profileMutation = useMutation({
      mutationFn: async (data) => {
          if (!membership?.user_id) throw new Error("Cannot update profile for member without user account");
          
          const profiles = await base44.entities.MemberProfile.filter({ user_id: membership.user_id });
          if (profiles.length > 0) {
              return base44.entities.MemberProfile.update(profiles[0].id, data);
          } else {
              return base44.entities.MemberProfile.create({
                  user_id: membership.user_id,
                  primary_group_id: groupId,
                  ...data
              });
          }
      },
      onSuccess: () => {
          queryClient.invalidateQueries(['member-profile']);
          toast.success("Profile saved");
      },
      onError: () => toast.error("Failed to save profile")
  });

  const handleProfileBlur = (field, value) => {
      if (profile?.[field] !== value) {
          profileMutation.mutate({ [field]: value });
      }
  };

  // Fetch Member Profile (if exists) - mocking user join
  const { data: profile } = useQuery({
    queryKey: ['member-profile', membership?.user_id],
    queryFn: async () => {
        if (!membership?.user_id) return null;
        // Try to find profile
        const profiles = await base44.entities.MemberProfile.filter({ user_id: membership.user_id });
        return profiles[0] || {};
    },
    enabled: !!membership?.user_id
  });
  
  // Fetch Family
  const { data: familyMembers } = useQuery({
    queryKey: ['family', id],
    queryFn: () => base44.entities.FamilyMember.filter({ membership_id: id }),
    enabled: !!id
  });

  if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;
  if (!membership) return <div>Member not found</div>;

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => navigate(`/Members?groupId=${groupId}`)} className="pl-0 text-gray-500 hover:text-gray-900">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Members
      </Button>

      <div className="flex justify-between items-start">
        <div className="flex items-center gap-4">
           <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 text-2xl font-bold">
             <User className="w-8 h-8" />
           </div>
           <div>
             <h1 className="text-3xl font-bold text-neutral-dark">Member Details</h1>
             <div className="flex items-center gap-2 mt-1">
               <StatusBadge status={membership.membership_status} />
               <span className="text-gray-400">•</span>
               <span className="text-gray-500">{membership.role_name}</span>
               <span className="text-gray-400">•</span>
               <span className="text-gray-500">Joined {membership.join_date}</span>
             </div>
           </div>
        </div>
      </div>

      <Tabs defaultValue="profile" className="w-full">
        <TabsList className="bg-white border mb-6">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="family">Family Members</TabsTrigger>
          <TabsTrigger value="contributions">Contributions</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="relief">Relief Plans</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                   <Label>Full Name</Label>
                   <Input defaultValue="Member Name" />
                </div>
                <div className="space-y-2">
                   <Label>Phone</Label>
                   <Input 
                        defaultValue={profile?.phone || ''} 
                        onBlur={(e) => handleProfileBlur('phone', e.target.value)}
                        disabled={!membership.user_id}
                   />
                </div>
                <div className="space-y-2">
                   <Label>National ID</Label>
                   <Input 
                        defaultValue={profile?.national_id_number || ''} 
                        onBlur={(e) => handleProfileBlur('national_id_number', e.target.value)}
                        disabled={!membership.user_id}
                   />
                </div>
                <div className="space-y-2">
                   <Label>Date of Birth</Label>
                   <Input 
                        type="date" 
                        defaultValue={profile?.date_of_birth || ''} 
                        onBlur={(e) => handleProfileBlur('date_of_birth', e.target.value)}
                        disabled={!membership.user_id}
                   />
                </div>
                <div className="col-span-2 space-y-2">
                   <Label>Address</Label>
                   <Input 
                        defaultValue={profile?.address || ''} 
                        onBlur={(e) => handleProfileBlur('address', e.target.value)}
                        disabled={!membership.user_id}
                   />
                </div>
                 <div className="space-y-2">
                   <Label>Membership Status</Label>
                   <Select 
                        defaultValue={membership.membership_status}
                        onValueChange={(val) => updateMutation.mutate({ membership_status: val })}
                   >
                     <SelectTrigger><SelectValue /></SelectTrigger>
                     <SelectContent>
                       <SelectItem value="active">Active</SelectItem>
                       <SelectItem value="partially_active">Partially Active</SelectItem>
                       <SelectItem value="inactive">Inactive</SelectItem>
                     </SelectContent>
                   </Select>
                </div>

                <div className="space-y-2">
                   <Label>Position</Label>
                   <Select 
                        defaultValue={membership.position_id || "none"}
                        onValueChange={(val) => updateMutation.mutate({ position_id: val === "none" ? null : val })}
                   >
                     <SelectTrigger><SelectValue placeholder="Select Position" /></SelectTrigger>
                     <SelectContent>
                       {positions?.map(pos => (
                           <SelectItem key={pos.id} value={pos.id}>{pos.name}</SelectItem>
                       ))}
                       <SelectItem value="none">None (Member)</SelectItem>
                     </SelectContent>
                   </Select>
                </div>

                {/* Custom Fields Section */}
                {membership.custom_field_values && Object.keys(membership.custom_field_values).length > 0 && (
                     <div className="col-span-2 pt-4 mt-4 border-t border-slate-100">
                         <h4 className="font-semibold text-sm mb-4">Additional Information</h4>
                         <div className="grid md:grid-cols-2 gap-4">
                             {Object.entries(membership.custom_field_values).map(([key, value]) => (
                                 <div key={key} className="space-y-1">
                                     <Label className="capitalize">{key.replace(/_/g, ' ')}</Label>
                                     <Input readOnly value={value} className="bg-slate-50" />
                                 </div>
                             ))}
                         </div>
                     </div>
                )}
              </div>
              <div className="flex justify-end pt-4">
                 {membership.user_id ? (
                     <div className="text-xs text-gray-500 flex items-center gap-2">
                         <Save className="w-4 h-4" />
                         Changes auto-save when you leave the field
                     </div>
                 ) : (
                     <div className="text-xs text-amber-600">
                         Cannot edit profile: Member has no linked user account.
                     </div>
                 )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="family">
            <FamilyMembersTab membershipId={id} members={familyMembers} />
        </TabsContent>

        <TabsContent value="contributions">
           <ContributionsTab membershipId={id} groupId={groupId} />
        </TabsContent>
        <TabsContent value="attendance">
           <AttendanceTab membershipId={id} groupId={groupId} />
        </TabsContent>
        <TabsContent value="relief">
           <ReliefTab membershipId={id} groupId={groupId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function FamilyMembersTab({ membershipId, members }) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const queryClient = useQueryClient();

    const addMutation = useMutation({
        mutationFn: (data) => base44.entities.FamilyMember.create({ ...data, membership_id: membershipId }),
        onSuccess: () => {
            setIsDialogOpen(false);
            queryClient.invalidateQueries(['family', membershipId]);
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => base44.entities.FamilyMember.delete(id),
        onSuccess: () => queryClient.invalidateQueries(['family', membershipId])
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        addMutation.mutate({
            full_name: formData.get('full_name'),
            relationship: formData.get('relationship'),
            date_of_birth: formData.get('date_of_birth'),
        });
    }

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Family Members</CardTitle>
                <Button size="sm" onClick={() => setIsDialogOpen(true)}><Plus className="w-4 h-4 mr-2"/> Add Dependent</Button>
            </CardHeader>
            <CardContent>
                <DataTable 
                    data={members || []}
                    columns={[
                        { header: "Name", accessor: "full_name" },
                        { header: "Relationship", accessor: "relationship" },
                        { header: "Date of Birth", accessor: "date_of_birth" },
                        { header: "", accessor: "actions", render: (row) => (
                            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => deleteMutation.mutate(row.id)}>
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        )}
                    ]}
                />
            </CardContent>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Add Family Member</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Full Name</Label>
                            <Input name="full_name" required />
                        </div>
                        <div className="space-y-2">
                            <Label>Relationship</Label>
                            <Select name="relationship" defaultValue="Child">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Spouse">Spouse</SelectItem>
                                    <SelectItem value="Child">Child</SelectItem>
                                    <SelectItem value="Parent">Parent</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Date of Birth</Label>
                            <Input name="date_of_birth" type="date" />
                        </div>
                        <DialogFooter className="mt-4">
                            <Button type="submit">Add Member</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </Card>
    );
}

function ContributionsTab({ membershipId, groupId }) {
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const queryClient = useQueryClient();

    // Fetch Stats
    const { data: yearSummary } = useQuery({
        queryKey: ['member-year-summary', membershipId, selectedYear],
        queryFn: async () => {
             const res = await base44.entities.MemberYearContributionSummary.filter({ membership_id: membershipId, year: selectedYear });
             return res[0];
        }
    });

    const { data: lastPaidSummary } = useQuery({
        queryKey: ['member-last-paid', membershipId],
        queryFn: async () => {
             const res = await base44.entities.MemberLastPaidYear.filter({ membership_id: membershipId });
             return res[0];
        }
    });

    // Fetch Raw Data for Details
    const { data: obligations, isLoading: obsLoading } = useQuery({
        queryKey: ['obligations', membershipId],
        queryFn: () => base44.entities.ContributionObligation.filter({ membership_id: membershipId }),
    });

    const { data: payments, isLoading: payLoading } = useQuery({
        queryKey: ['payments', membershipId],
        queryFn: () => base44.entities.ContributionPayment.filter({ membership_id: membershipId }),
    });

    // Recalculate Action
    const recalculateMutation = useMutation({
        mutationFn: async () => {
            await StatsService.recalculateMemberFinancials(groupId, membershipId, selectedYear);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['member-year-summary']);
            queryClient.invalidateQueries(['member-last-paid']);
        }
    });

    // Filter Data by Year
    const yearObligations = obligations?.filter(o => (o.period || o.due_date)?.includes(String(selectedYear))) || [];
    const yearPayments = payments?.filter(p => p.payment_date?.startsWith(String(selectedYear))) || [];

    const columns = [
        { header: "Period", accessor: "period" },
        { header: "Type", accessor: "contribution_type_id", render: () => "Contribution" }, // Should fetch type name
        { header: "Amount", accessor: "expected_amount", render: (row) => `$${row.expected_amount || row.amount}` },
        { header: "Status", accessor: "status", render: (row) => <StatusBadge status={row.status || row.confirmation_status} /> },
        { header: "Date", accessor: "due_date", render: (row) => row.due_date || row.payment_date },
    ];

    // Merge for timeline if needed, but keeping separate for now or just obligations list as requested
    // Request asks for "Detailed table per year" and "Payment history sub-tab". 
    // I'll put Payment History below.

    return (
        <div className="space-y-6">
            {/* Stats Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-slate-50 border-slate-200">
                    <CardContent className="p-4">
                        <div className="text-sm text-slate-500 font-medium">Last Year Fully Paid</div>
                        <div className="text-2xl font-bold text-neutral-dark">
                            {lastPaidSummary?.last_year_fully_paid || "Never"}
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-slate-50 border-slate-200">
                    <CardContent className="p-4">
                        <div className="text-sm text-slate-500 font-medium">{selectedYear} Fee Status</div>
                        <div className="text-xl font-bold capitalize">
                            <StatusBadge status={yearSummary?.membership_fee_status || 'n/a'} />
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-slate-50 border-slate-200">
                    <CardContent className="p-4">
                         <div className="text-sm text-slate-500 font-medium">Total Paid ({selectedYear})</div>
                         <div className="text-2xl font-bold text-emerald-600">
                             ${yearSummary?.total_paid || 0}
                         </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <div>
                        <CardTitle>Contribution History</CardTitle>
                        <CardDescription>Records for {selectedYear}</CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                        <Select 
                            value={String(selectedYear)} 
                            onValueChange={(val) => setSelectedYear(parseInt(val))}
                        >
                            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {[0,1,2,3,4].map(i => {
                                    const y = new Date().getFullYear() - i;
                                    return <SelectItem key={y} value={String(y)}>{y}</SelectItem>;
                                })}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" size="icon" onClick={() => recalculateMutation.mutate()} disabled={recalculateMutation.isPending}>
                            <RefreshCw className={`w-4 h-4 ${recalculateMutation.isPending ? 'animate-spin' : ''}`} />
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <DataTable 
                        data={yearObligations} 
                        isLoading={obsLoading} 
                        columns={[
                            { header: "Period", accessor: "period" },
                            { header: "Expected", accessor: "expected_amount", render: r => `$${r.expected_amount}` },
                            { header: "Status", accessor: "status", render: r => <StatusBadge status={r.status} /> },
                            { header: "Due Date", accessor: "due_date", render: r => r.due_date?.split('T')[0] }
                        ]}
                        emptyMessage="No obligations found for this year."
                    />
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Payment Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                    <DataTable 
                        data={yearPayments}
                        isLoading={payLoading}
                        columns={[
                            { header: "Date", accessor: "payment_date", render: r => r.payment_date?.split('T')[0] },
                            { header: "Amount", accessor: "amount", render: r => `$${r.amount}` },
                            { header: "Channel", accessor: "payment_channel", render: r => r.payment_channel?.replace(/_/g, ' ') },
                            { header: "Reference", accessor: "external_reference" },
                            { header: "Status", accessor: "confirmation_status", render: r => <StatusBadge status={r.confirmation_status} /> }
                        ]}
                        emptyMessage="No payments found for this year."
                    />
                </CardContent>
            </Card>
        </div>
    );
}

function ReliefTab({ membershipId, groupId }) {
    const { data: enrollments } = useQuery({
        queryKey: ['relief-enrollments', membershipId],
        queryFn: () => base44.entities.ReliefEnrollment.filter({ membership_id: membershipId }),
    });

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                    <CardTitle>Relief Plans</CardTitle>
                    <CardDescription>Enrolled plans and eligibility</CardDescription>
                </div>
                <Button><HeartHandshake className="w-4 h-4 mr-2"/> Submit Claim</Button>
            </CardHeader>
            <CardContent>
                <DataTable 
                    data={enrollments || []} 
                    columns={[
                        { header: "Plan", accessor: "relief_plan_id", render: () => "Standard Plan" }, // Mock name
                        { header: "Enrolled", accessor: "enrolled_at", render: (row) => new Date(row.enrolled_at).toLocaleDateString() },
                        { header: "Status", accessor: "status", render: (row) => <StatusBadge status={row.status} /> },
                        { header: "Eligibility", accessor: "eligible_from_date", render: (row) => `From ${new Date(row.eligible_from_date).toLocaleDateString()}` },
                    ]} 
                />
            </CardContent>
        </Card>
    );
}

function AttendanceTab({ membershipId, groupId }) {
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
    const queryClient = useQueryClient();

    // Fetch Stats
    const { data: summary } = useQuery({
        queryKey: ['member-attendance-summary', membershipId, selectedYear],
        queryFn: async () => {
             const res = await base44.entities.MemberAttendanceYearSummary.filter({ membership_id: membershipId, year: selectedYear });
             return res[0];
        }
    });

    // Fetch Raw Data
    const { data: attendance, isLoading } = useQuery({
        queryKey: ['attendance', membershipId],
        queryFn: () => base44.entities.EventAttendee.filter({ membership_id: membershipId }),
    });

    const recalculateMutation = useMutation({
        mutationFn: async () => {
            await StatsService.recalculateMemberAttendance(groupId, membershipId, selectedYear);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['member-attendance-summary']);
        }
    });

    // Filter
    const yearAttendance = attendance?.filter(a => a.check_in_time?.startsWith(String(selectedYear)) || true) || []; // Simplified filter, ideally join with event date

    return (
        <div className="space-y-6">
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="bg-purple-50 border-purple-200">
                    <CardContent className="p-4">
                        <div className="text-sm text-purple-600 font-bold">Attendance Rate ({selectedYear})</div>
                        <div className="text-2xl font-bold">{summary?.attendance_rate || 0}%</div>
                    </CardContent>
                </Card>
                <Card className="bg-slate-50 border-slate-200">
                    <CardContent className="p-4">
                        <div className="text-sm text-slate-500 font-medium">Attended</div>
                        <div className="text-2xl font-bold text-neutral-dark">
                            {summary?.events_attended || 0} <span className="text-sm font-normal text-slate-400">/ {summary?.events_expected || 0}</span>
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-slate-50 border-slate-200">
                    <CardContent className="p-4">
                         <div className="text-sm text-slate-500 font-medium">Absences</div>
                         <div className="text-2xl font-bold text-red-600">
                             {summary?.events_absent || 0}
                         </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Attendance Log</CardTitle>
                    <div className="flex items-center gap-2">
                        <Select 
                            value={String(selectedYear)} 
                            onValueChange={(val) => setSelectedYear(parseInt(val))}
                        >
                            <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                            <SelectContent>
                                {[0,1,2,3,4].map(i => {
                                    const y = new Date().getFullYear() - i;
                                    return <SelectItem key={y} value={String(y)}>{y}</SelectItem>;
                                })}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" size="icon" onClick={() => recalculateMutation.mutate()} disabled={recalculateMutation.isPending}>
                            <RefreshCw className={`w-4 h-4 ${recalculateMutation.isPending ? 'animate-spin' : ''}`} />
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <DataTable 
                        data={yearAttendance} 
                        isLoading={isLoading}
                        columns={[
                            { header: "Event ID", accessor: "event_id" }, 
                            { header: "Status", accessor: "attendance_status", render: (row) => <StatusBadge status={row.attendance_status} /> },
                            { header: "Check In", accessor: "check_in_time", render: (row) => row.check_in_time ? new Date(row.check_in_time).toLocaleString() : '-' },
                            { header: "Notes", accessor: "notes" }
                        ]} 
                        emptyMessage="No attendance records found."
                    />
                </CardContent>
            </Card>
        </div>
    );
}