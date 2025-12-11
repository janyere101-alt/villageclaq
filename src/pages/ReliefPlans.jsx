import React, { useState, useMemo } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Eye, Users } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export default function ReliefPlans() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const navigate = useNavigate();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  // Fetch Group to check Org context
  const { data: group } = useQuery({
      queryKey: ['group', groupId],
      queryFn: () => base44.entities.Group.get(groupId),
      enabled: !!groupId
  });

  const organizationId = group?.organization_id;

  // Fetch Sharing Settings
  const { data: sharingSettings } = useQuery({
      queryKey: ['org-sharing', organizationId],
      queryFn: async () => {
           const res = await base44.entities.OrgSharingSettings.filter({ organization_id: organizationId });
           return res?.[0];
      },
      enabled: !!organizationId
  });

  // Check Enterprise Admin
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
  const { data: membership } = useQuery({
      queryKey: ['my-membership', groupId, user?.id],
      queryFn: async () => (await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId }))?.[0],
      enabled: !!user && !!groupId
  });
  const isEnterpriseAdmin = membership?.is_enterprise_admin;
  const isHQ = group?.group_level === 'hq';

  const { data: plans, isLoading: plansLoading } = useQuery({
    queryKey: ['relief-plans', groupId, organizationId],
    queryFn: async () => {
        if (!groupId) return base44.entities.ReliefPlan.list();

        // 1. Fetch Local
        const local = await base44.entities.ReliefPlan.filter({ group_id: groupId });

        // 2. Fetch Shared
        let shared = [];
        if (organizationId && sharingSettings?.sharing_mode === 'shared_resources' && sharingSettings?.share_relief_plans) {
            try {
                 const orgPlans = await base44.entities.ReliefPlan.filter({ organization_id: organizationId });
                 shared = orgPlans.filter(p => p.scope_level === 'org');
            } catch (e) { console.error(e); }
        }
        return [...local, ...shared];
    },
    enabled: !!groupId && (organizationId ? !!sharingSettings : true)
  });

  const { data: enrollments } = useQuery({
      queryKey: ['all-enrollments', groupId],
      queryFn: () => base44.entities.ReliefEnrollment.filter({ group_id: groupId }),
      enabled: !!groupId
  });

  // Calculate enrolled count per plan
  const planCounts = useMemo(() => {
      const counts = {};
      enrollments?.forEach(e => {
          counts[e.relief_plan_id] = (counts[e.relief_plan_id] || 0) + 1;
      });
      return counts;
  }, [enrollments]);

  const createMutation = useMutation({
      mutationFn: (data) => base44.entities.ReliefPlan.create({ ...data, group_id: groupId, active: true }),
      onSuccess: () => {
          setIsDialogOpen(false);
          queryClient.invalidateQueries(['relief-plans']);
      }
  });

  const handleSubmit = (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const scope = formData.get('scope_level') || 'group';

      createMutation.mutate({
          name: formData.get('name'),
          plan_type: formData.get('plan_type'),
          description: formData.get('description'),
          contribution_amount: parseFloat(formData.get('contribution_amount') || 0),
          min_contribution_amount: formData.get('min_contribution_amount') ? parseFloat(formData.get('min_contribution_amount')) : null,
          max_contribution_amount: formData.get('max_contribution_amount') ? parseFloat(formData.get('max_contribution_amount')) : null,
          contribution_frequency: formData.get('contribution_frequency'),
          waiting_period_days: parseInt(formData.get('waiting_period_days') || 0),
          is_mandatory: formData.get('is_mandatory') === 'on',
          participant_scope: formData.get('participant_scope'),
          eligibility_contribution_rule: formData.get('eligibility_contribution_rule'),
          scope_level: scope,
          organization_id: scope === 'org' ? organizationId : null
      });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Relief Plans</h1>
          <p className="text-gray-500">Manage welfare and support schemes.</p>
        </div>
        {groupId && (
            <Button onClick={() => setIsDialogOpen(true)} className="bg-primary hover:bg-emerald-800">
            <Plus className="mr-2 h-4 w-4" /> Create Relief Plan
            </Button>
        )}
      </div>

      <DataTable 
        data={plans || []}
        isLoading={plansLoading}
        columns={[
          { header: "Name", accessor: "name", render: (row) => (
              <div>
                  <div className="font-semibold text-gray-900">{row.name}</div>
                  {row.scope_level === 'org' && <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">ORG SHARED</span>}
              </div>
          )},
          { header: "Type", accessor: "plan_type", render: (row) => <span className="capitalize">{row.plan_type?.replace(/_/g, ' ')}</span> },
          { header: "Contribution", accessor: "contribution_amount", render: (row) => `$${row.contribution_amount} / ${row.contribution_frequency}` },
          { header: "Waiting Period", accessor: "waiting_period_days", render: (row) => `${row.waiting_period_days} days` },
          { header: "Mandatory", accessor: "is_mandatory", render: (row) => row.is_mandatory ? "Yes" : "No" },
          { header: "Enrolled", accessor: "id", render: (row) => (
              <div className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-gray-400" />
                  <span>{planCounts[row.id] || 0}</span>
              </div>
          )},
          { header: "Status", accessor: "active", render: (row) => <StatusBadge status={row.active ? 'active' : 'inactive'} /> },
          { header: "", accessor: "actions", render: (row) => (
             <Button variant="ghost" size="sm" onClick={() => navigate(`/ReliefPlanDetail?id=${row.id}&groupId=${groupId || row.group_id}`)}>
               <Eye className="w-4 h-4 mr-1" /> Details
             </Button>
          )}
        ]}
        emptyMessage="No relief plans found. Create a plan to support your members."
        actionLabel="Create Relief Plan"
        onAction={() => setIsDialogOpen(true)}
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Create Relief Plan</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <Label>Plan Name</Label>
                    <Input name="name" required placeholder="e.g. Bereavement Support" />
                </div>
                <div className="space-y-2">
                    <Label>Type</Label>
                    <Select name="plan_type" defaultValue="death_support">
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="death_support">Death Support</SelectItem>
                            <SelectItem value="medical">Medical</SelectItem>
                            <SelectItem value="emergency">Emergency</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2 pt-2 border-t">
                    <Label>Who can join?</Label>
                    <div className="flex gap-4">
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input type="radio" name="participant_scope" value="members_only" defaultChecked />
                            Members Only
                        </label>
                        <label className="flex items-center gap-2 text-sm cursor-pointer">
                            <input type="radio" name="participant_scope" value="members_and_non_members" />
                            Members & Invited Non-Members
                        </label>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-2">
                    <div className="space-y-2">
                        <Label>Default Contribution</Label>
                        <Input name="contribution_amount" type="number" step="0.01" />
                    </div>
                    <div className="space-y-2">
                        <Label>Frequency</Label>
                        <Select name="contribution_frequency" defaultValue="per_event">
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="monthly">Monthly</SelectItem>
                                <SelectItem value="annual">Annual</SelectItem>
                                <SelectItem value="per_event">Per Event</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Min. Amount (Optional)</Label>
                        <Input name="min_contribution_amount" type="number" step="0.01" placeholder="Min" />
                    </div>
                    <div className="space-y-2">
                        <Label>Max. Amount (Optional)</Label>
                        <Input name="max_contribution_amount" type="number" step="0.01" placeholder="Max" />
                    </div>
                </div>

                <div className="space-y-2">
                    <Label>Waiting Period (Days)</Label>
                    <Input name="waiting_period_days" type="number" defaultValue="0" />
                    <p className="text-xs text-gray-500">e.g. 0 (Immediate), 30, 60, 90 days.</p>
                </div>
                 
                <div className="space-y-2">
                    <Label>Eligibility Rule (Public)</Label>
                    <Input name="eligibility_contribution_rule" placeholder="e.g. Must be up to date with contributions" />
                </div>

                 <div className="space-y-2">
                    <Label>Internal Description</Label>
                    <Textarea name="description" placeholder="Internal notes..." />
                </div>
                <div className="flex items-center gap-2 pt-2">
                    <input type="checkbox" name="is_mandatory" id="is_mandatory" className="rounded border-gray-300" />
                    <Label htmlFor="is_mandatory">Mandatory for all members</Label>
                </div>

                {isEnterpriseAdmin && isHQ && (
                    <div className="space-y-2 pt-2 border-t mt-2">
                        <Label>Scope (Enterprise)</Label>
                        <Select name="scope_level" defaultValue="group">
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="group">This Group Only</SelectItem>
                                <SelectItem value="org">Organization Wide (Shared)</SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500">
                            Org-wide plans are visible to branches if sharing is enabled.
                        </p>
                    </div>
                )}

                <DialogFooter className="mt-4">
                    <Button type="submit">Create Plan</Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}