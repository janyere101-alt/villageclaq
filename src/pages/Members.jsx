import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import NotificationService from '@/components/services/NotificationService';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  FileDown, 
  FileUp,
  UserPlus,
  Upload,
  Phone,
  Mail,
  Calendar,
  Link as LinkIcon
} from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import SyncIndicator from "@/components/ui/SyncIndicator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { exportToCSV } from "@/components/utils/exportUtils";
import { format } from 'date-fns';
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import BulkImportMembersDialog from "@/components/members/BulkImportMembersDialog";
import InviteMemberDialog from "@/components/members/InviteMemberDialog";
import MemberSegmentation from "@/components/members/MemberSegmentation";

export default function Members() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const navigate = useNavigate();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const [segmentCriteria, setSegmentCriteria] = useState(null);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [isBulkActionOpen, setIsBulkActionOpen] = useState(false);

  // Check Permissions
  const { data: currentUser } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
  const { data: myMembership } = useQuery({
      queryKey: ['my-membership', groupId, currentUser?.id],
      queryFn: async () => {
          if (!currentUser || !groupId) return null;
          const mems = await base44.entities.Membership.filter({ user_id: currentUser.id, group_id: groupId });
          return mems[0];
      },
      enabled: !!currentUser && !!groupId
  });

  // Enterprise Check logic handled later for visibility, but needed for 'isAdmin' (Add Member button)
  const { data: allMemberships } = useQuery({
      queryKey: ['my-memberships', currentUser?.id],
      queryFn: () => base44.entities.Membership.filter({ user_id: currentUser.id }),
      enabled: !!currentUser
  });
  
  // Note: group is fetched later in this file, ideally hoist it or refactor. 
  // Since we have 'group' fetch in line ~175 (from previous edit), we can reuse it if we move it up or wait.
  // BUT the 'isAdmin' var is defined early.
  // I will rely on 'myMembership.is_enterprise_admin' which we assumed in layout, 
  // OR fetch group here to be sure.
  const { data: groupObj } = useQuery({
      queryKey: ['group', groupId],
      queryFn: () => base44.entities.Group.get(groupId),
      enabled: !!groupId
  });

  const isEnterpriseAdminAuth = allMemberships?.some(m => m.is_enterprise_admin) && !!groupObj?.organization_id;
  const isAdmin = myMembership?.is_group_admin || myMembership?.is_group_staff || isEnterpriseAdminAuth;

  // Fetch Members
  // Fetch Group and Settings for visibility check
  const { data: group } = useQuery({
      queryKey: ['group', groupId],
      queryFn: () => base44.entities.Group.get(groupId),
      enabled: !!groupId
  });
  
  const organizationId = group?.organization_id;
  
  const { data: sharingSettings } = useQuery({
      queryKey: ['org-sharing', organizationId],
      queryFn: async () => {
           const res = await base44.entities.OrgSharingSettings.filter({ organization_id: organizationId });
           return res?.[0];
      },
      enabled: !!organizationId
  });

  // Permissions check for Enterprise Admin visibility
  const isEnterpriseAdmin = myMembership?.is_enterprise_admin;
  const isHQ = group?.group_level === 'hq';
  // If I'm an Enterprise Admin visiting a BRANCH, I am subject to sharing rules unless I have explicit override.
  // The prompt says: "HQ: Can view aggregate metrics... Cannot see individual member details... (only counts & totals)"
  // when sharing_mode = 'summary_only'.
  
  const canViewMembers = React.useMemo(() => {
      if (!group) return true;
      // Normal member of the group? Always can view (based on group roles, assumed yes for directory).
      if (myMembership && !myMembership.is_enterprise_admin && myMembership.group_id === groupId) return true;
      
      // If I am Enterprise Admin visiting a branch:
      if (isEnterpriseAdmin && !isHQ) {
           if (!sharingSettings) return true; // Default permissive or not setup yet? Or restrictive? Prompt says "summary_only" is restrictive.
           if (sharingSettings.sharing_mode === 'none') return false; 
           if (sharingSettings.sharing_mode === 'summary_only') return false;
           if (sharingSettings.sharing_mode === 'shared_resources') {
                return sharingSettings.share_member_directory_summary || sharingSettings.share_full_member_directory;
           }
      }
      return true; // Fallback
  }, [group, myMembership, isEnterpriseAdmin, isHQ, sharingSettings]);

  // Fetch Positions
  const { data: positions } = useQuery({
      queryKey: ['group-positions', groupId],
      queryFn: () => base44.entities.GroupPosition.filter({ group_id: groupId }),
      enabled: !!groupId
  });

  const { data: members, isLoading } = useQuery({
    queryKey: ['group-members', groupId],
    queryFn: async () => {
      if (!groupId) return [];
      if (!canViewMembers) return []; // Don't fetch if not allowed

      const memberships = await base44.entities.Membership.filter({ group_id: groupId });
      
      // Fetch stats
      const currentYear = new Date().getFullYear();
      const yearStats = await base44.entities.MemberYearContributionSummary.filter({ group_id: groupId, year: currentYear });
      const lifetimeStats = await base44.entities.MemberLastPaidYear.filter({ group_id: groupId });

      return memberships.map(m => {
          const yStat = yearStats.find(s => s.membership_id === m.id);
          const lStat = lifetimeStats.find(s => s.membership_id === m.id);
          
          return {
              ...m,
              full_name: m.role_name === 'President' ? 'Admin User' : `Member ${m.id.substr(0,4)}`, 
              phone: '+123456789',
              national_id: 'ID-12345',
              balance: yStat?.total_outstanding || 0,
              fee_status: yStat?.membership_fee_status || 'n/a',
              last_fully_paid: lStat?.last_year_fully_paid || null
          };
      });
    },
    enabled: !!groupId && canViewMembers !== undefined
  });

  const filteredMembers = React.useMemo(() => {
    if (!members) return [];
    return members.filter(m => {
        // Date Range
        if (dateRange.start && new Date(m.join_date) < new Date(dateRange.start)) return false;
        if (dateRange.end && new Date(m.join_date) > new Date(dateRange.end)) return false;
        
        // Segment Criteria
        if (segmentCriteria) {
            if (segmentCriteria.status && segmentCriteria.status !== 'all' && m.membership_status !== segmentCriteria.status) return false;
            if (segmentCriteria.min_balance && m.balance < parseFloat(segmentCriteria.min_balance)) return false;
            if (segmentCriteria.joined_after && new Date(m.join_date) < new Date(segmentCriteria.joined_after)) return false;
            // Add more criteria checks as needed
        }
        
        return true;
    });
  }, [members, dateRange, segmentCriteria]);

  const handleSelectAll = () => {
    if (selectedMembers.length === filteredMembers.length) {
      setSelectedMembers([]);
    } else {
      setSelectedMembers(filteredMembers.map(m => m.id));
    }
  };

  const handleSelectMember = (memberId) => {
    if (selectedMembers.includes(memberId)) {
      setSelectedMembers(selectedMembers.filter(id => id !== memberId));
    } else {
      setSelectedMembers([...selectedMembers, memberId]);
    }
  };

  const columns = [
    ...(isAdmin ? [{ 
      header: () => (
        <input 
          type="checkbox" 
          checked={selectedMembers.length === filteredMembers.length && filteredMembers.length > 0}
          onChange={handleSelectAll}
          className="rounded border-gray-300"
        />
      ), 
      accessor: "select", 
      render: (row) => (
        <input 
          type="checkbox" 
          checked={selectedMembers.includes(row.id)}
          onChange={() => handleSelectMember(row.id)}
          className="rounded border-gray-300"
        />
      )
    }] : []),
    { header: "Name", accessor: "full_name", render: (row) => (
        <div className="flex items-start gap-2">
            <div className="flex flex-col">
                <span className="font-medium text-gray-900">{row.full_name}</span>
                <span className="text-xs text-gray-500">{row.email || 'user@example.com'}</span>
            </div>
            <SyncIndicator isOffline={row.is_offline_capture} status={row.sync_status} error={row.sync_error_message} />
        </div>
    )},
    { header: "Phone", accessor: "phone", render: (row) => <span className="text-sm text-gray-600 font-mono">{row.phone}</span> },
    { header: "Position", accessor: "position_id", render: (row) => {
        const pos = positions?.find(p => p.id === row.position_id);
        return pos ? <Badge variant="outline">{pos.name}</Badge> : <span className="text-gray-500 text-sm">{row.role_name}</span>
    }},
    { header: "Status", accessor: "membership_status", render: (row) => <StatusBadge status={row.membership_status} /> },
    { header: "Joined", accessor: "join_date", render: (row) => <span className="text-gray-500 text-sm">{row.join_date}</span> },
    { header: "Balance", accessor: "balance", render: (row) => <span className={row.balance > 0 ? "text-red-600 font-bold" : "text-green-600 font-medium"}>${row.balance.toFixed(2)}</span> },
    { header: "Fee Status", accessor: "fee_status", render: (row) => <StatusBadge status={row.fee_status} /> },
    { header: "Last Paid", accessor: "last_fully_paid", render: (row) => <span className="text-gray-500 text-sm">{row.last_fully_paid || '-'}</span> },
    { header: "", accessor: "actions", render: (row) => (
        <Button variant="ghost" size="sm" onClick={() => navigate(`/MemberDetail?id=${row.id}&groupId=${groupId}`)}>
            View
        </Button>
    )}
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Members</h1>
          <p className="text-gray-500">Manage your community membership.</p>
          {selectedMembers.length > 0 && (
            <p className="text-sm text-primary font-medium mt-1">
              {selectedMembers.length} member{selectedMembers.length > 1 ? 's' : ''} selected
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {isAdmin && selectedMembers.length > 0 && (
            <Button variant="outline" onClick={() => setIsBulkActionOpen(true)} className="border-primary text-primary">
              Bulk Actions ({selectedMembers.length})
            </Button>
          )}
          {isAdmin && (
            <>
              <Button variant="outline" onClick={() => exportToCSV(filteredMembers, 'Members_List')}>
                <FileDown className="mr-2 h-4 w-4" /> Export CSV
              </Button>
              <Button variant="outline" onClick={() => setIsBulkImportOpen(true)}>
                <Upload className="mr-2 h-4 w-4" /> Bulk Import
              </Button>
              <Button onClick={() => setIsInviteDialogOpen(true)} variant="outline" className="border-primary/50 text-primary hover:bg-primary-soft">
                <Mail className="mr-2 h-4 w-4" /> Invite
              </Button>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <UserPlus className="mr-2 h-4 w-4" /> Add Manually
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-card space-y-4">
          <MemberSegmentation groupId={groupId} onFilterApply={setSegmentCriteria} />
          
          <div className="flex flex-wrap gap-4 items-end pt-2 border-t border-slate-50">
             <div className="space-y-1">
                <Label className="text-xs text-gray-500">Joined After</Label>
                <Input type="date" className="h-9 w-40" value={dateRange.start} onChange={e => setDateRange({...dateRange, start: e.target.value})} />
             </div>
             <div className="space-y-1">
                <Label className="text-xs text-gray-500">Joined Before</Label>
                <Input type="date" className="h-9 w-40" value={dateRange.end} onChange={e => setDateRange({...dateRange, end: e.target.value})} />
             </div>
             <Button variant="ghost" size="sm" onClick={() => { setDateRange({start: '', end: ''}); setSegmentCriteria(null); }} className="h-9 text-gray-500">Clear All</Button>
          </div>
      </div>

      {!canViewMembers ? (
          <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-xl">
               <h3 className="text-lg font-bold text-neutral-dark mb-2">Restricted Access</h3>
               <p className="text-slate-500">
                   Member directory is not shared with HQ in the current configuration. 
                   <br/>Update Organization Sharing Settings to "Shared Resources" to view details.
               </p>
          </div>
      ) : (
          <DataTable 
            data={filteredMembers}
            isLoading={isLoading}
            columns={columns}
            filters={[
              { key: 'membership_status', label: 'Status', options: [{label: 'Active', value: 'active'}, {label: 'Partially Active', value: 'partially_active'}, {label: 'Inactive', value: 'inactive'}] },
              { key: 'role_name', label: 'Role', options: [{label: 'Member', value: 'Member'}, {label: 'President', value: 'President'}, {label: 'Treasurer', value: 'Treasurer'}, {label: 'Secretary', value: 'Secretary'}, {label: 'Staff', value: 'Staff'}] },
              { key: 'fee_status', label: 'Fee Status', options: [{label: 'Fully Paid', value: 'fully_paid'}, {label: 'Partially Paid', value: 'partially_paid'}, {label: 'Unpaid', value: 'unpaid'}] }
            ]}
            searchPlaceholder="Search by name, phone or ID..."
            emptyMessage="No members found. Add your first member to get started."
            actionLabel={isAdmin ? "Add Member" : null}
            onAction={isAdmin ? () => setIsAddDialogOpen(true) : undefined}
          />
      )}

      <AddMemberDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} groupId={groupId} />
      <InviteMemberDialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen} groupId={groupId} />
      <BulkImportMembersDialog open={isBulkImportOpen} onOpenChange={setIsBulkImportOpen} groupId={groupId} />
      <BulkActionsDialog 
        open={isBulkActionOpen} 
        onOpenChange={setIsBulkActionOpen} 
        selectedMembers={selectedMembers}
        members={members}
        groupId={groupId}
        positions={positions}
        onComplete={() => {
          setSelectedMembers([]);
          setIsBulkActionOpen(false);
        }}
      />
    </div>
  );
}

function BulkActionsDialog({ open, onOpenChange, selectedMembers, members, groupId, positions, onComplete }) {
  const [action, setAction] = useState('assign_role');
  const [selectedPosition, setSelectedPosition] = useState('');
  const [newStatus, setNewStatus] = useState('active');
  const queryClient = useQueryClient();

  const bulkUpdateMutation = useMutation({
    mutationFn: async (updates) => {
      const promises = updates.map(update => 
        base44.entities.Membership.update(update.id, update.data)
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['group-members', groupId]);
      toast.success(`Updated ${selectedMembers.length} members successfully`);
      onComplete();
    },
    onError: () => {
      toast.error('Failed to update members');
    }
  });

  const handleBulkAction = () => {
    const selectedMemberObjects = members.filter(m => selectedMembers.includes(m.id));
    
    if (action === 'assign_role' && selectedPosition) {
      const updates = selectedMemberObjects.map(m => ({
        id: m.id,
        data: { position_id: selectedPosition }
      }));
      bulkUpdateMutation.mutate(updates);
    } else if (action === 'change_status') {
      const updates = selectedMemberObjects.map(m => ({
        id: m.id,
        data: { membership_status: newStatus }
      }));
      bulkUpdateMutation.mutate(updates);
    } else if (action === 'deactivate') {
      const updates = selectedMemberObjects.map(m => ({
        id: m.id,
        data: { membership_status: 'inactive' }
      }));
      bulkUpdateMutation.mutate(updates);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Bulk Actions</DialogTitle>
          <DialogDescription>
            Apply actions to {selectedMembers.length} selected member{selectedMembers.length > 1 ? 's' : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Select Action</Label>
            <Select value={action} onValueChange={setAction}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="assign_role">Assign Position/Role</SelectItem>
                <SelectItem value="change_status">Change Status</SelectItem>
                <SelectItem value="deactivate">Deactivate Members</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {action === 'assign_role' && (
            <div className="space-y-2">
              <Label>Select Position</Label>
              <Select value={selectedPosition} onValueChange={setSelectedPosition}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose position" />
                </SelectTrigger>
                <SelectContent>
                  {positions?.map(pos => (
                    <SelectItem key={pos.id} value={pos.id}>{pos.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {action === 'change_status' && (
            <div className="space-y-2">
              <Label>New Status</Label>
              <Select value={newStatus} onValueChange={setNewStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="partially_active">Partially Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {action === 'deactivate' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800">
                This will set all selected members to <strong>Inactive</strong> status.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleBulkAction}
            disabled={bulkUpdateMutation.isPending || (action === 'assign_role' && !selectedPosition)}
          >
            {bulkUpdateMutation.isPending ? 'Processing...' : 'Apply Action'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddMemberDialog({ open, onOpenChange, groupId }) {
    const [inviteLink, setInviteLink] = useState(false);
    const [loading, setLoading] = useState(false);
    const queryClient = useQueryClient();

    const { data: positions } = useQuery({
        queryKey: ['group-positions', groupId],
        queryFn: () => base44.entities.GroupPosition.filter({ group_id: groupId }),
        enabled: !!groupId
    });
    
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const formData = new FormData(e.target);
            // Create user placeholder (mocked logic for now as per original file structure)
            // Real implementation would invite user or create profile
            // Here we just mock the success of the dialog logic or implement minimal
            // Since original was a mock, I'll keep it simple but "pretend" to use the position
            console.log("Adding member with position:", formData.get('position_id'));
            
            await new Promise(resolve => setTimeout(resolve, 1000));
            toast.success("Member added (simulated)");
            onOpenChange(false);
        } catch (err) {
            toast.error("Failed to add member");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Add New Member</DialogTitle>
                    <DialogDescription>Enter member details to add them to the group.</DialogDescription>
                </DialogHeader>
                
                <form onSubmit={handleSubmit} className="space-y-6 py-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Full Name</Label>
                            <Input required placeholder="Jane Doe" />
                        </div>
                        <div className="space-y-2">
                            <Label>Email</Label>
                            <Input type="email" placeholder="jane@example.com" />
                        </div>
                        <div className="space-y-2">
                            <Label>Phone Number</Label>
                            <Input placeholder="+1 234 567 8900" />
                        </div>
                        <div className="space-y-2">
                            <Label>National ID</Label>
                            <Input placeholder="ID-XXXXXX" />
                        </div>
                        <div className="space-y-2">
                            <Label>Date of Birth</Label>
                            <Input type="date" />
                        </div>
                        <div className="space-y-2">
                            <Label>Gender</Label>
                            <Select>
                                <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Male">Male</SelectItem>
                                    <SelectItem value="Female">Female</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="col-span-2 space-y-2">
                            <Label>Address</Label>
                            <Input placeholder="123 Village St, City" />
                        </div>
                        <div className="space-y-2">
                            <Label>Position</Label>
                            <Select name="position_id">
                                <SelectTrigger><SelectValue placeholder="Select position" /></SelectTrigger>
                                <SelectContent>
                                    {positions?.map(pos => (
                                        <SelectItem key={pos.id} value={pos.id}>{pos.name}</SelectItem>
                                    ))}
                                    <SelectItem value={null}>None (Member)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Membership Status</Label>
                            <Select defaultValue="active">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="partially_active">Partially Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="col-span-2 space-y-2">
                            <Label>Notes</Label>
                            <Input placeholder="Additional notes..." />
                        </div>
                    </div>

                    <div className="flex items-center space-x-2 bg-gray-50 p-4 rounded-lg border">
                        <Switch id="invite-mode" checked={inviteLink} onCheckedChange={setInviteLink} />
                        <div className="flex-1">
                            <Label htmlFor="invite-mode" className="font-medium">Generate Invitation Link</Label>
                            <p className="text-xs text-gray-500">If enabled, an invite link will be generated after saving.</p>
                        </div>
                        <LinkIcon className={`w-5 h-5 ${inviteLink ? 'text-primary' : 'text-gray-300'}`} />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
                        <Button type="submit" disabled={loading}>{loading ? 'Saving...' : (inviteLink ? 'Save & Generate Link' : 'Add Member')}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}