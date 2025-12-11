import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ArrowLeft, Save, Building2, Users, CreditCard } from "lucide-react";
import StatusBadge from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/use-toast";

export default function AdminGroupDetail() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);

  // Fetch Group
  const { data: group, isLoading } = useQuery({
    queryKey: ['group', id],
    queryFn: () => base44.entities.Group.get(id),
    enabled: !!id
  });

  // Fetch Group Subscription (mocked usually separate entity)
  const { data: subscriptions } = useQuery({
    queryKey: ['group-subs', id],
    queryFn: () => base44.entities.GroupSubscription.filter({ group_id: id }),
    enabled: !!id
  });
  
  const currentSub = subscriptions?.[0];

  // Update Mutation
  const updateGroupMutation = useMutation({
    mutationFn: (data) => base44.entities.Group.update(id, data),
    onSuccess: () => {
      setIsEditing(false);
      queryClient.invalidateQueries(['group', id]);
    }
  });

  if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;
  if (!group) return <div>Group not found</div>;

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => navigate('/AdminGroups')} className="pl-0 text-gray-500 hover:text-gray-900">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Groups
      </Button>

      <div className="flex justify-between items-start">
        <div className="flex items-center gap-4">
           <div className="w-16 h-16 bg-primary rounded-xl flex items-center justify-center text-white text-2xl font-bold shadow-md">
             {group.name.charAt(0)}
           </div>
           <div>
             <h1 className="text-3xl font-bold text-neutral-dark">{group.name}</h1>
             <div className="flex items-center gap-2 mt-1">
               <Badge variant="outline">{group.group_type}</Badge>
               <span className="text-gray-400">•</span>
               <span className="text-gray-500">{group.city}, {group.country}</span>
             </div>
           </div>
        </div>
        <div className="flex gap-2">
           <Button variant={group.status === 'active' ? 'destructive' : 'default'}>
             {group.status === 'active' ? 'Suspend Group' : 'Activate Group'}
           </Button>
        </div>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="bg-white border mb-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="subscription">Subscription</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
          <TabsTrigger value="export">Data Export</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Group Information</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setIsEditing(!isEditing)}>{isEditing ? 'Cancel' : 'Edit'}</Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label>Group Name</Label>
                    <Input disabled={!isEditing} defaultValue={group.name} />
                  </div>
                  <div className="space-y-1">
                    <Label>Slug</Label>
                    <Input disabled defaultValue={group.slug} />
                  </div>
                  <div className="space-y-1">
                    <Label>Email</Label>
                    <Input disabled={!isEditing} defaultValue={group.email || 'N/A'} />
                  </div>
                  <div className="space-y-1">
                    <Label>Phone</Label>
                    <Input disabled={!isEditing} defaultValue={group.phone || 'N/A'} />
                  </div>
                  <div className="col-span-2 space-y-1">
                     <Label>About</Label>
                     <Input disabled={!isEditing} defaultValue={group.about} />
                  </div>
                </div>
                {isEditing && (
                  <div className="flex justify-end pt-4">
                    <Button onClick={() => { /* Handle Save */ }}>
                      <Save className="mr-2 h-4 w-4" /> Save Changes
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Quick Stats</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                   <div className="flex justify-between items-center border-b pb-2">
                     <span className="text-gray-500 flex items-center gap-2"><Users className="w-4 h-4" /> Members</span>
                     <span className="font-bold">42</span>
                   </div>
                   <div className="flex justify-between items-center border-b pb-2">
                     <span className="text-gray-500 flex items-center gap-2"><CreditCard className="w-4 h-4" /> Contributions</span>
                     <span className="font-bold">$12,450</span>
                   </div>
                   <div className="flex justify-between items-center">
                     <span className="text-gray-500 flex items-center gap-2"><Building2 className="w-4 h-4" /> Created</span>
                     <span className="font-bold text-sm">Jan 12, 2024</span>
                   </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="subscription">
          <Card>
            <CardHeader>
              <CardTitle>Current Subscription</CardTitle>
              <CardDescription>Manage plan and billing details.</CardDescription>
            </CardHeader>
            <CardContent>
              {currentSub ? (
                 <div className="space-y-6">
                   <div className="bg-gray-50 p-6 rounded-lg flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-500 uppercase">Current Plan</p>
                        <h3 className="text-2xl font-bold text-primary mt-1">Standard Plan</h3>
                        <p className="text-sm text-gray-500 mt-1">Billed Annually • Next billing on Dec 15, 2024</p>
                      </div>
                      <StatusBadge status={currentSub.status} />
                   </div>
                   
                   <div className="grid md:grid-cols-2 gap-4">
                      <Button variant="outline">Change Plan</Button>
                      <Button variant="outline" className="text-red-600 hover:bg-red-50">Cancel Subscription</Button>
                   </div>
                 </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  No active subscription found.
                  <div className="mt-4">
                    <Button>Assign Plan</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="activity">
           <Card>
             <CardHeader><CardTitle>Activity Log</CardTitle></CardHeader>
             <CardContent>
               <div className="text-sm text-gray-500">Activity logs coming soon...</div>
             </CardContent>
           </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}