import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Edit2, Plus, Trash2, Save, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function AdminPlans() {
  const queryClient = useQueryClient();
  const [editingPlan, setEditingPlan] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Fetch Plans
  const { data: plans, isLoading } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: () => base44.entities.SubscriptionPlan.list(),
  });

  const saveMutation = useMutation({
    mutationFn: (data) => {
      if (data.id) return base44.entities.SubscriptionPlan.update(data.id, data);
      return base44.entities.SubscriptionPlan.create(data);
    },
    onSuccess: () => {
      setIsDialogOpen(false);
      setEditingPlan(null);
      queryClient.invalidateQueries(['admin-plans']);
    }
  });

  const handleEdit = (plan) => {
    setEditingPlan(plan);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setEditingPlan({
      code: 'NEW',
      name: '',
      description: '',
      max_members: 100,
      price_monthly: 0,
      price_annual: 0,
      includes_relief_plans: false,
      includes_offline_support: false,
      includes_multichannel_notifications: false,
      features_json: {}
    });
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Subscription Plans</h1>
          <p className="text-gray-500">Manage pricing tiers and feature gates.</p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Create New Plan
        </Button>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
        {plans?.map(plan => (
          <Card key={plan.id} className="relative group hover:shadow-lg transition-all">
            <CardHeader className="pb-4">
              <div className="flex justify-between items-start">
                 <Badge variant="secondary" className="mb-2">{plan.code}</Badge>
                 <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100" onClick={() => handleEdit(plan)}>
                   <Edit2 className="h-4 w-4 text-gray-500" />
                 </Button>
              </div>
              <CardTitle className="text-xl">{plan.name}</CardTitle>
              <div className="flex items-baseline gap-1 mt-2">
                <span className="text-2xl font-bold">${plan.price_monthly}</span>
                <span className="text-sm text-gray-500">/mo</span>
              </div>
              <div className="text-sm text-gray-500 mt-1">${plan.price_annual}/yr</div>
              </CardHeader>
              <CardContent className="space-y-4 text-sm border-t pt-4 bg-gray-50/50 rounded-b-xl">
              <p className="text-gray-600 h-10 line-clamp-2">{plan.description}</p>
              {plan.code === 'ENTERPRISE' && (
                  <div className="bg-purple-100 text-purple-700 px-2 py-1 rounded text-xs font-bold text-center mb-2">
                      Supports HQ + Branches
                  </div>
              )}
              <div className="space-y-2">
                <FeatureItem label="Max Members" value={plan.max_members} />
                 <FeatureItem label="Relief Plans" value={plan.includes_relief_plans} isBool />
                 <FeatureItem label="Offline Support" value={plan.includes_offline_support} isBool />
               </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <PlanDialog 
        open={isDialogOpen} 
        onOpenChange={setIsDialogOpen} 
        plan={editingPlan} 
        onSave={(data) => saveMutation.mutate(data)} 
        isLoading={saveMutation.isPending}
      />
    </div>
  );
}

function FeatureItem({ label, value, isBool }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-gray-500">{label}</span>
      <span className="font-medium">
        {isBool ? (value ? '✅' : '❌') : value}
      </span>
    </div>
  );
}

function Badge({ children, variant, className }) {
  // Inline simple badge to avoid import loops or missing components if not standard
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${className || 'bg-gray-100 text-gray-700'}`}>
      {children}
    </span>
  )
}

function PlanDialog({ open, onOpenChange, plan, onSave, isLoading }) {
  const [formData, setFormData] = useState(plan || {});

  // Update local state when plan changes
  React.useEffect(() => {
    if (plan) setFormData(plan);
  }, [plan]);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{plan?.id ? 'Edit Plan' : 'Create Plan'}</DialogTitle>
          <DialogDescription>Configure plan limits and pricing.</DialogDescription>
        </DialogHeader>
        
        <div className="grid grid-cols-2 gap-4 py-4">
          <div className="space-y-2">
            <Label>Plan Name</Label>
            <Input value={formData.name || ''} onChange={e => handleChange('name', e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Code</Label>
            <Input value={formData.code || ''} onChange={e => handleChange('code', e.target.value)} placeholder="e.g. STANDARD" />
          </div>
          <div className="col-span-2 space-y-2">
            <Label>Description</Label>
            <Textarea value={formData.description || ''} onChange={e => handleChange('description', e.target.value)} />
          </div>
          
          <div className="space-y-2">
            <Label>Monthly Price</Label>
            <Input type="number" value={formData.price_monthly || 0} onChange={e => handleChange('price_monthly', parseFloat(e.target.value))} />
          </div>
          <div className="space-y-2">
            <Label>Annual Price</Label>
            <Input type="number" value={formData.price_annual || 0} onChange={e => handleChange('price_annual', parseFloat(e.target.value))} />
          </div>
          
          <div className="space-y-2">
            <Label>Max Members</Label>
            <Input type="number" value={formData.max_members || 0} onChange={e => handleChange('max_members', parseInt(e.target.value))} />
          </div>

          <div className="space-y-2">
            <Label>Record Retention (Label)</Label>
            <Input value={formData.record_retention_label || ''} onChange={e => handleChange('record_retention_label', e.target.value)} placeholder="e.g. Records kept for 3 years" />
          </div>
          <div className="space-y-2">
            <Label>Retention Years</Label>
            <Input type="number" value={formData.record_retention_years || ''} onChange={e => handleChange('record_retention_years', parseInt(e.target.value))} placeholder="e.g. 3" />
          </div>

          <div className="col-span-2 grid grid-cols-2 gap-4 border-t pt-4 mt-2">
             <div className="space-y-2">
                <Label>Backup Label</Label>
                <Input value={formData.backup_label || ''} onChange={e => handleChange('backup_label', e.target.value)} placeholder="e.g. Daily backups" />
             </div>
             <div className="space-y-2">
                <Label>Export Label</Label>
                <Input value={formData.export_label || ''} onChange={e => handleChange('export_label', e.target.value)} placeholder="e.g. CSV export" />
             </div>
             <div className="space-y-2">
                <Label>Support Label</Label>
                <Input value={formData.support_label || ''} onChange={e => handleChange('support_label', e.target.value)} placeholder="e.g. Email support" />
             </div>
             <div className="space-y-2">
                <Label>Audit Log Label</Label>
                <Input value={formData.audit_log_label || ''} onChange={e => handleChange('audit_log_label', e.target.value)} placeholder="e.g. Activity log" />
             </div>
             <div className="space-y-2">
                <Label>Branch Limit Label</Label>
                <Input value={formData.branch_limit_label || ''} onChange={e => handleChange('branch_limit_label', e.target.value)} placeholder="e.g. Single group" />
             </div>
             <div className="space-y-2">
                <Label>Roles & Perms Label</Label>
                <Input value={formData.roles_permissions_label || ''} onChange={e => handleChange('roles_permissions_label', e.target.value)} placeholder="e.g. Basic roles" />
             </div>
             <div className="space-y-2">
                <Label>Notification Label</Label>
                <Input value={formData.notification_label || ''} onChange={e => handleChange('notification_label', e.target.value)} placeholder="e.g. Email & in-app" />
             </div>
          </div>
          
          <div className="col-span-2 space-y-3 pt-4">
            <h4 className="font-medium text-sm">Feature Flags</h4>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="relief" 
                checked={formData.includes_relief_plans || false}
                onCheckedChange={(checked) => handleChange('includes_relief_plans', checked)}
              />
              <Label htmlFor="relief">Includes Relief Plans</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="offline" 
                checked={formData.includes_offline_support || false}
                onCheckedChange={(checked) => handleChange('includes_offline_support', checked)}
              />
              <Label htmlFor="offline">Includes Offline Support</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="notif" 
                checked={formData.includes_multichannel_notifications || false}
                onCheckedChange={(checked) => handleChange('includes_multichannel_notifications', checked)}
              />
              <Label htmlFor="notif">Includes Multi-channel Notifications</Label>
            </div>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="branches" 
                checked={formData.supports_branches || false}
                onCheckedChange={(checked) => handleChange('supports_branches', checked)}
              />
              <Label htmlFor="branches">Supports Branches (Enterprise)</Label>
            </div>
             {formData.supports_branches && (
                <div className="pl-6 pt-2">
                   <Label className="text-xs">Max Branches</Label>
                   <Input 
                     type="number" 
                     className="h-8 w-24 mt-1" 
                     value={formData.max_branches || 0} 
                     onChange={e => handleChange('max_branches', parseInt(e.target.value))} 
                   />
                </div>
             )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => onSave(formData)} disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}