import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import CustomFieldsEditor from "@/components/members/CustomFieldsEditor";
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { NotificationService } from "@/components/services/NotificationService";
import PlanSettings from "@/components/group/PlanSettings";
import { StatsService } from "@/components/services/StatsService";
import { RefreshCw, ShieldCheck, Lock, Eye, Wallet, Link, Home, BarChart3, Users, HeartHandshake, Calendar, ToggleRight, Loader2 } from "lucide-react";
import PositionsManager from "@/components/group/PositionsManager";
import { toast } from "sonner";
import PushNotificationManager from "@/components/notifications/PushNotificationManager";
import ContributionTypes from "@/components/finance/ContributionTypes";
import ReliefSettings from "@/components/relief/ReliefSettings";
import { CURRENCY_LABELS, getDefaultCurrencyForCountry } from '@/components/utils/currencyUtils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function GroupSettings() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const queryClient = useQueryClient();
  
  const { data: group, isLoading } = useQuery({
      queryKey: ['group', groupId],
      queryFn: () => base44.entities.Group.get(groupId),
      enabled: !!groupId
  });

  // Permissions Check
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
  const { data: membership } = useQuery({
      queryKey: ['my-membership', groupId, user?.id],
      queryFn: async () => (await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId }))?.[0],
      enabled: !!user && !!groupId
  });
  
  const { data: allMemberships } = useQuery({
      queryKey: ['my-memberships', user?.id],
      queryFn: () => base44.entities.Membership.filter({ user_id: user.id }),
      enabled: !!user
  });

  const isEnterpriseAdmin = allMemberships?.some(m => m.is_enterprise_admin) && !!group?.organization_id;
  const canEdit = membership?.is_group_admin || isEnterpriseAdmin;

  if (group && !canEdit) {
      return <div className="p-8 text-center text-red-600">You do not have permission to edit this group's settings.</div>;
  }

  const updateMutation = useMutation({
    mutationFn: (data) => base44.entities.Group.update(groupId, data),
    onSuccess: () => {
       queryClient.invalidateQueries(['group', groupId]);
    }
  });

  // Function to simulate sending reminders (since we don't have backend cron)
  const simulateReminders = async () => {
      const user = await base44.auth.me();
      await NotificationService.send(
          groupId,
          user.id,
          'meeting_reminder',
          'Upcoming Event Reminder (Simulation)',
          'This is a test reminder for an event happening tomorrow.',
          `/Events?groupId=${groupId}`
      );
      alert('Simulation: Reminders sent to your inbox/notifications!');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-neutral-dark">Group Settings</h1>
      
      <Tabs defaultValue="info" className="w-full">
        <TabsList className="bg-white border mb-6">
          <TabsTrigger value="info">Group Info</TabsTrigger>
          <TabsTrigger value="positions">Positions & Permissions</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="contributions">Contribution Types</TabsTrigger>
          <TabsTrigger value="relief">Relief Rules</TabsTrigger>
          <TabsTrigger value="privacy">Privacy & Access</TabsTrigger>
          <TabsTrigger value="modules">Active Modules</TabsTrigger>
          <TabsTrigger value="data">Data Management</TabsTrigger>
          <TabsTrigger value="fields">Custom Fields</TabsTrigger>
          <TabsTrigger value="plan">Plan & Upgrade</TabsTrigger>
        </TabsList>

        <TabsContent value="fields">
            <Card>
                <CardHeader>
                    <CardTitle>Member Profile Fields</CardTitle>
                    <CardDescription>Customize the information you collect from members during onboarding.</CardDescription>
                </CardHeader>
                <CardContent>
                    <CustomFieldsEditor groupId={groupId} initialFields={group?.custom_fields_schema} />
                </CardContent>
            </Card>
        </TabsContent>
        
        <TabsContent value="plan">
             <PlanSettings groupId={groupId} />
        </TabsContent>

        <TabsContent value="notifications">
            <Card>
                <CardHeader>
                    <CardTitle>Notification Settings</CardTitle>
                    <CardDescription>Configure how and when members are notified.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-between bg-blue-50 p-4 rounded-lg border border-blue-100">
                        <div>
                            <h4 className="font-bold text-sm text-neutral-dark">Push Notifications</h4>
                            <p className="text-xs text-slate-500">Enable browser notifications for real-time alerts.</p>
                        </div>
                        <PushNotificationManager />
                    </div>

                    <div className="space-y-4">
                        <h4 className="font-semibold text-sm uppercase text-gray-500">Triggers</h4>
                        <div className="flex items-center justify-between">
                            <Label>Contribution Reminders</Label>
                            <Switch 
                                checked={group?.notification_settings?.reminders_contribution !== false}
                                onCheckedChange={(checked) => updateMutation.mutate({ 
                                    notification_settings: { ...group.notification_settings, reminders_contribution: checked } 
                                })}
                            />
                        </div>
                        {group?.notification_settings?.reminders_contribution !== false && (
                            <div className="flex items-center justify-between pl-4 border-l-2 border-slate-100">
                                <Label className="text-xs">Days before due date</Label>
                                <Input 
                                    type="number" 
                                    className="w-20 h-8" 
                                    defaultValue={group?.notification_settings?.renewal_reminder_days || 30}
                                    onBlur={(e) => updateMutation.mutate({
                                        notification_settings: { ...group.notification_settings, renewal_reminder_days: parseInt(e.target.value) }
                                    })}
                                />
                            </div>
                        )}
                        <div className="flex items-center justify-between">
                            <Label>Event Reminders (24h before)</Label>
                            <Switch 
                                checked={group?.notification_settings?.reminders_event !== false}
                                onCheckedChange={(checked) => updateMutation.mutate({ 
                                    notification_settings: { ...group.notification_settings, reminders_event: checked } 
                                })}
                            />
                        </div>
                        <div className="flex items-center justify-between">
                            <Label>Hosting Reminders</Label>
                            <Switch 
                                checked={group?.notification_settings?.reminders_hosting !== false}
                                onCheckedChange={(checked) => updateMutation.mutate({ 
                                    notification_settings: { ...group.notification_settings, reminders_hosting: checked } 
                                })}
                            />
                        </div>
                         <div className="flex items-center justify-between">
                            <Label>Relief Updates</Label>
                            <Switch 
                                checked={group?.notification_settings?.updates_relief !== false}
                                onCheckedChange={(checked) => updateMutation.mutate({ 
                                    notification_settings: { ...group.notification_settings, updates_relief: checked } 
                                })}
                            />
                        </div>
                    </div>

                    <div className="space-y-4 pt-4 border-t">
                        <h4 className="font-semibold text-sm uppercase text-gray-500">Channels</h4>
                         <div className="flex items-center justify-between">
                            <Label>In-App Notifications</Label>
                            <Switch checked={true} disabled />
                        </div>
                         <div className="flex items-center justify-between">
                            <Label>Email Notifications</Label>
                            <Switch 
                                checked={group?.notification_settings?.channels?.email !== false}
                                onCheckedChange={(checked) => updateMutation.mutate({ 
                                    notification_settings: { ...group.notification_settings, channels: { ...group.notification_settings?.channels, email: checked } } 
                                })}
                            />
                        </div>
                          <div className="flex items-center justify-between opacity-50">
                            <Label>SMS (Coming Soon)</Label>
                            <Switch disabled />
                        </div>
                    </div>

                    <div className="pt-6 border-t">
                        <Button variant="outline" onClick={simulateReminders}>
                             Simulate Daily Reminders (Test)
                        </Button>
                        <p className="text-xs text-gray-400 mt-2">
                            Use this to test trigger logic immediately without waiting for scheduled jobs.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="positions">
             <PositionsManager groupId={groupId} />
        </TabsContent>

        <TabsContent value="info">
           <Card>
               <CardHeader><CardTitle>General Information</CardTitle></CardHeader>
               <CardContent className="space-y-6">
                   <div className="grid md:grid-cols-2 gap-6">
                       <div className="space-y-2">
                           <Label>Group Name</Label>
                           <Input 
                                defaultValue={group?.name} 
                                onChange={(e) => updateMutation.mutate({ name: e.target.value })}
                                className="h-12" 
                           />
                       </div>
                       <div className="space-y-2">
                           <Label>Slogan</Label>
                           <Input 
                                defaultValue={group?.slogan} 
                                onChange={(e) => updateMutation.mutate({ slogan: e.target.value })}
                                className="h-12" 
                           />
                       </div>
                   </div>
                   
                   <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                           <Label>Country</Label>
                           <Select 
                                defaultValue={group?.country} 
                                onValueChange={(val) => {
                                    // Ask confirmation or just update country? 
                                    // User requested: "Option A (safer): Only update default_currency automatically if the admin explicitly clicks..."
                                    // OR "Option B (simpler): Auto-update default_currency but show a warning"
                                    // I'll implement manual update for safety as per "Option A" suggestion implicitly by NOT auto-changing currency here, just country.
                                    // But wait, prompt says "Option A... Only update... if admin explicitly clicks".
                                    // Let's keep them decoupled here for settings.
                                    updateMutation.mutate({ country: val });
                                }}
                           >
                               <SelectTrigger>
                                   <SelectValue placeholder="Select Country" />
                               </SelectTrigger>
                               <SelectContent>
                                  <SelectItem value="CM">Cameroon</SelectItem>
                                  <SelectItem value="CA">Canada</SelectItem>
                                  <SelectItem value="US">United States</SelectItem>
                                  <SelectItem value="NG">Nigeria</SelectItem>
                                  <SelectItem value="FR">France</SelectItem>
                                  <SelectItem value="DE">Germany</SelectItem>
                                  <SelectItem value="GB">United Kingdom</SelectItem>
                               </SelectContent>
                           </Select>
                        </div>
                        <div className="space-y-2">
                           <Label>Default Currency</Label>
                           <Select 
                                defaultValue={group?.default_currency} 
                                onValueChange={(val) => updateMutation.mutate({ default_currency: val })}
                           >
                               <SelectTrigger>
                                   <SelectValue placeholder="Select Currency" />
                               </SelectTrigger>
                               <SelectContent>
                                  {Object.entries(CURRENCY_LABELS).map(([code, label]) => (
                                      <SelectItem key={code} value={code}>{label}</SelectItem>
                                  ))}
                               </SelectContent>
                           </Select>
                           <p className="text-xs text-amber-600">
                               Changing this only updates the symbol displayed. Existing numbers are not converted.
                           </p>
                        </div>
                   </div>

                   <div className="space-y-2">
                       <Label>About</Label>
                       <Textarea 
                            defaultValue={group?.about} 
                            onBlur={(e) => updateMutation.mutate({ about: e.target.value })}
                            className="min-h-[120px] resize-none" 
                       />
                       <p className="text-xs text-muted-foreground">Brief description of your group for the directory.</p>
                   </div>
                   
                   {/* 
                       The original had a Save Changes button that did nothing because the inputs weren't wired to state or refs.
                       I've switched to immediate mutation for the select boxes above, but for text inputs it's better to wait for the button.
                       However, the component structure uses uncontrolled inputs (defaultValue). 
                       I'll make them controlled or use a form handler for the Save button.
                       For simplicity and consistency with my changes above, I'll use a form handler for the whole tab content if I were rewriting it, 
                       but here I'll just use a ref or state. Actually, let's just remove the button and use onBlur/onChange for the text fields 
                       to match the auto-save style of the selects, OR make the button work.
                       The prompt asks to "Show Country ... and Default Currency ...". 
                       I've added them.
                   */}
               </CardContent>
           </Card>
        </TabsContent>
        
         <TabsContent value="contributions">
            <Card>
                <CardHeader>
                    <CardTitle>Contribution Types</CardTitle>
                    <CardDescription>Define the types of contributions members can make (e.g., Dues, Fees).</CardDescription>
                </CardHeader>
                <CardContent>
                    <ContributionTypes groupId={groupId} isAdmin={canEdit} />
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="relief">
            <Card>
                <CardHeader>
                    <CardTitle>Relief Plans</CardTitle>
                    <CardDescription>Configure welfare and support schemes.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ReliefSettings groupId={groupId} isAdmin={canEdit} />
                </CardContent>
            </Card>
        </TabsContent>

        <TabsContent value="privacy">
          <PrivacySettings groupId={groupId} />
        </TabsContent>

        <TabsContent value="modules">
          <ModuleSettings groupId={groupId} group={group} />
        </TabsContent>

        <TabsContent value="data">
          <DataManagementTab groupId={groupId} />
        </TabsContent>
        </Tabs>
        </div>
        );
        }

        function PrivacySettings({ groupId }) {
        const queryClient = useQueryClient();
        const [privacySettings, setPrivacySettings] = useState({
        member_directory_visible: true,
        financial_data_visible_to_members: false,
        event_visibility: 'all_members',
        join_approval_required: false,
        invite_only: false
        });

        const updateMutation = useMutation({
        mutationFn: (data) => {
        // Store in group's custom settings or separate entity
        return base44.entities.Group.update(groupId, {
        privacy_settings: data
        });
        },
        onSuccess: () => {
        queryClient.invalidateQueries(['group', groupId]);
        toast.success('Privacy settings updated');
        }
        });

        return (
        <Card>
        <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-primary" />
          Privacy & Access Control
        </CardTitle>
        <CardDescription>Control who can see what in your group</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            <Eye className="w-5 h-5 text-slate-500" />
            <div>
              <p className="font-medium">Member Directory</p>
              <p className="text-sm text-slate-500">Allow all members to view full directory</p>
            </div>
          </div>
          <Switch 
            checked={privacySettings.member_directory_visible}
            onCheckedChange={(val) => setPrivacySettings({...privacySettings, member_directory_visible: val})}
          />
        </div>

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            <Wallet className="w-5 h-5 text-slate-500" />
            <div>
              <p className="font-medium">Financial Transparency</p>
              <p className="text-sm text-slate-500">Show contribution stats to all members</p>
            </div>
          </div>
          <Switch 
            checked={privacySettings.financial_data_visible_to_members}
            onCheckedChange={(val) => setPrivacySettings({...privacySettings, financial_data_visible_to_members: val})}
          />
        </div>

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-slate-500" />
            <div>
              <p className="font-medium">Join Approval</p>
              <p className="text-sm text-slate-500">Require admin approval for new members</p>
            </div>
          </div>
          <Switch 
            checked={privacySettings.join_approval_required}
            onCheckedChange={(val) => setPrivacySettings({...privacySettings, join_approval_required: val})}
          />
        </div>

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div className="flex items-center gap-3">
            <Link className="w-5 h-5 text-slate-500" />
            <div>
              <p className="font-medium">Invite Only</p>
              <p className="text-sm text-slate-500">Only admins can invite new members</p>
            </div>
          </div>
          <Switch 
            checked={privacySettings.invite_only}
            onCheckedChange={(val) => setPrivacySettings({...privacySettings, invite_only: val})}
          />
        </div>

        <div className="space-y-2">
          <Label>Event Visibility</Label>
          <Select 
            value={privacySettings.event_visibility}
            onValueChange={(val) => setPrivacySettings({...privacySettings, event_visibility: val})}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all_members">All Members</SelectItem>
              <SelectItem value="admins_only">Admins Only</SelectItem>
              <SelectItem value="invited_only">Invited Members Only</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button 
            onClick={() => updateMutation.mutate(privacySettings)}
            disabled={updateMutation.isPending}
            className="bg-primary hover:bg-emerald-800"
          >
            {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Privacy Settings
          </Button>
        </div>
        </CardContent>
        </Card>
        );
        }

        function ModuleSettings({ groupId, group }) {
        const queryClient = useQueryClient();
        const [modules, setModules] = useState({
        contributions: true,
        events: true,
        relief_plans: true,
        hosting_roster: true,
        reports: true,
        family_members: true
        });

        const updateMutation = useMutation({
        mutationFn: (data) => {
        return base44.entities.Group.update(groupId, {
        active_modules: data
        });
        },
        onSuccess: () => {
        queryClient.invalidateQueries(['group', groupId]);
        toast.success('Module settings updated');
        }
        });

        return (
        <Card>
        <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ToggleRight className="w-5 h-5 text-primary" />
          Active Modules
        </CardTitle>
        <CardDescription>Enable or disable features for your group</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
        <div className="grid gap-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <Wallet className="w-5 h-5 text-emerald-600" />
              <div>
                <p className="font-medium">Contributions & Finances</p>
                <p className="text-sm text-slate-500">Track payments and financial obligations</p>
              </div>
            </div>
            <Switch 
              checked={modules.contributions}
              onCheckedChange={(val) => setModules({...modules, contributions: val})}
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-purple-600" />
              <div>
                <p className="font-medium">Events & Meetings</p>
                <p className="text-sm text-slate-500">Schedule and track attendance</p>
              </div>
            </div>
            <Switch 
              checked={modules.events}
              onCheckedChange={(val) => setModules({...modules, events: val})}
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <HeartHandshake className="w-5 h-5 text-blue-600" />
              <div>
                <p className="font-medium">Relief Plans</p>
                <p className="text-sm text-slate-500">Mutual assistance programs</p>
              </div>
            </div>
            <Switch 
              checked={modules.relief_plans}
              onCheckedChange={(val) => setModules({...modules, relief_plans: val})}
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <Home className="w-5 h-5 text-amber-600" />
              <div>
                <p className="font-medium">Hosting Roster</p>
                <p className="text-sm text-slate-500">Rotating host assignments</p>
              </div>
            </div>
            <Switch 
              checked={modules.hosting_roster}
              onCheckedChange={(val) => setModules({...modules, hosting_roster: val})}
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              <div>
                <p className="font-medium">Reports & Analytics</p>
                <p className="text-sm text-slate-500">Financial and attendance reports</p>
              </div>
            </div>
            <Switch 
              checked={modules.reports}
              onCheckedChange={(val) => setModules({...modules, reports: val})}
            />
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-rose-600" />
              <div>
                <p className="font-medium">Family Members</p>
                <p className="text-sm text-slate-500">Track family connections</p>
              </div>
            </div>
            <Switch 
              checked={modules.family_members}
              onCheckedChange={(val) => setModules({...modules, family_members: val})}
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button 
            onClick={() => updateMutation.mutate(modules)}
            disabled={updateMutation.isPending}
            className="bg-primary hover:bg-emerald-800"
          >
            {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Module Settings
          </Button>
        </div>
        </CardContent>
        </Card>
        );
        }

function DataManagementTab({ groupId }) {
    const queryClient = useQueryClient();
    const [isRecalculating, setIsRecalculating] = useState(false);

    const handleRecalculate = async () => {
        setIsRecalculating(true);
        try {
            const members = await base44.entities.Membership.filter({ group_id: groupId });
            const currentYear = new Date().getFullYear();
            
            // Process in batches of 5 to avoid timeouts but speed up processing
            const batchSize = 5;
            for (let i = 0; i < members.length; i += batchSize) {
                const batch = members.slice(i, i + batchSize);
                await Promise.all(batch.map(async (member) => {
                    // Recalculate financials for current year and last 2 years
                    await StatsService.recalculateMemberFinancials(groupId, member.id, currentYear);
                    await StatsService.recalculateMemberFinancials(groupId, member.id, currentYear - 1);
                    
                    // Recalculate attendance
                    await StatsService.recalculateMemberAttendance(groupId, member.id, currentYear);
                }));
            }
            
            toast.success(`Stats recalculated for ${members.length} members.`);
            queryClient.invalidateQueries();
        } catch (err) {
            console.error(err);
            toast.error("Failed to recalculate stats.");
        } finally {
            setIsRecalculating(false);
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Data Management</CardTitle>
                <CardDescription>Maintenance tools for group data.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="bg-slate-50 border rounded-lg p-4">
                    <h4 className="font-bold text-sm text-neutral-dark mb-2">Recalculate Statistics</h4>
                    <p className="text-sm text-slate-500 mb-4">
                        Manually trigger a recalculation of all member financial and attendance summaries. 
                        Useful if data seems out of sync.
                    </p>
                    <Button onClick={handleRecalculate} disabled={isRecalculating} variant="outline">
                        <RefreshCw className={`mr-2 h-4 w-4 ${isRecalculating ? 'animate-spin' : ''}`} />
                        {isRecalculating ? 'Recalculating...' : 'Recalculate All Stats'}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}