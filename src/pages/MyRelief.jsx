import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Umbrella, AlertTriangle, FileText, CheckCircle } from "lucide-react";
import StatusBadge from "@/components/ui/StatusBadge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { toast } from "sonner";

export default function MyRelief() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });

  // 1. Get My Membership
  const { data: membership, isLoading: isMembershipLoading } = useQuery({
    queryKey: ['my-membership', groupId, user?.id],
    queryFn: async () => {
        if (!user || !groupId) return null;
        const ms = await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId });
        return ms?.[0] || null;
    },
    enabled: !!user && !!groupId
  });

  // 2. Get My Enrollments
  // 2. Get All Plans & Enrollments
  const { data: allPlans, isLoading: isPlansLoading } = useQuery({
      queryKey: ['all-relief-plans', groupId],
      queryFn: () => base44.entities.ReliefPlan.filter({ group_id: groupId, active: true }),
      enabled: !!groupId
  });

  const { data: enrollments } = useQuery({
    queryKey: ['my-enrollments', membership?.id],
    queryFn: () => base44.entities.ReliefEnrollment.filter({ membership_id: membership.id }),
    enabled: !!membership
  });

  const enrolledPlanIds = new Set(enrollments?.map(e => e.relief_plan_id));

  const enrollmentMutation = useMutation({
      mutationFn: (planId) => base44.entities.ReliefEnrollment.create({
          group_id: groupId,
          relief_plan_id: planId,
          membership_id: membership.id,
          enrollment_type: 'manual',
          status: 'pending', // Default to pending for manual request
          enrolled_at: new Date().toISOString(),
          eligible_from_date: new Date().toISOString() // Placeholder, admin sets/calculates
      }),
      onSuccess: () => queryClient.invalidateQueries(['my-enrollments'])
  });

  // 3. Get My Claims
  const { data: claims } = useQuery({
    queryKey: ['my-claims', membership?.id],
    queryFn: () => base44.entities.ReliefClaim.filter({ membership_id: membership?.id }),
    enabled: !!membership
  });

  const submitClaimMutation = useMutation({
    mutationFn: (data) => base44.entities.ReliefClaim.create({
        ...data,
        group_id: groupId,
        membership_id: membership.id,
        status: 'submitted',
        submitted_at: new Date().toISOString()
    }),
    onSuccess: () => {
        setIsSubmitOpen(false);
        queryClient.invalidateQueries(['my-claims']);
    }
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    submitClaimMutation.mutate({
        relief_plan_id: formData.get('relief_plan_id'),
        event_date: formData.get('event_date'),
        amount_requested: parseFloat(formData.get('amount_requested')),
        description: formData.get('description'),
    });
  };

  if (!groupId) {
      return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
              <h2 className="text-xl font-bold text-gray-800 mb-2">No Group Selected</h2>
              <p className="text-gray-500 mb-4">Please select a group from the dashboard to view relief details.</p>
              <Button onClick={() => window.location.href = '/Dashboard'}>Go to Dashboard</Button>
          </div>
      );
  }

  if (isMembershipLoading) {
      return <div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div></div>;
  }

  if (!membership) {
      return (
          <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
              <h2 className="text-xl font-bold text-gray-800 mb-2">Membership Not Found</h2>
              <p className="text-gray-500 mb-4">You do not appear to be a member of this group.</p>
              <Button onClick={() => window.location.href = '/Dashboard'}>Return to Dashboard</Button>
          </div>
      );
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Relief & Welfare</h1>
          <p className="text-gray-500">Your coverage and assistance claims.</p>
        </div>
        <Button onClick={() => setIsSubmitOpen(true)} className="bg-primary hover:bg-emerald-800">
           <Plus className="mr-2 h-4 w-4" /> Submit Claim
        </Button>
        </div>

        <Tabs defaultValue="coverage">
          <TabsList className="bg-white border mb-6">
              <TabsTrigger value="coverage">My Coverage</TabsTrigger>
              <TabsTrigger value="available">Available Plans</TabsTrigger>
              <TabsTrigger value="claims">My Claims</TabsTrigger>
          </TabsList>

          <TabsContent value="coverage">
               <div className="grid md:grid-cols-2 gap-4">
                   {enrollments?.length === 0 && <p className="text-gray-500 italic col-span-2 text-center py-8">You are not enrolled in any relief plans.</p>}
                   {enrollments?.map(enr => {
                       const plan = allPlans?.find(p => p.id === enr.relief_plan_id);
                       return (
                           <Card key={enr.id} className="border-l-4 border-l-emerald-500">
                               <CardContent className="p-4">
                                   <div className="flex justify-between items-start mb-2">
                                       <h4 className="font-bold">{plan?.name}</h4>
                                       <StatusBadge status={enr.status} />
                                   </div>
                                   <p className="text-sm text-gray-500">{plan?.description}</p>
                                   <div className="mt-3 text-xs text-gray-400">
                                       Eligible from: {enr.eligible_from_date ? format(new Date(enr.eligible_from_date), 'MMM d, yyyy') : '-'}
                                   </div>
                               </CardContent>
                           </Card>
                       );
                   })}
               </div>
          </TabsContent>

          <TabsContent value="available">
               <div className="grid md:grid-cols-2 gap-4">
                   {allPlans?.filter(p => !enrolledPlanIds.has(p.id)).map(plan => (
                       <Card key={plan.id}>
                           <CardHeader>
                               <CardTitle className="text-lg">{plan.name}</CardTitle>
                               <CardDescription>${plan.contribution_amount} / {plan.contribution_frequency}</CardDescription>
                           </CardHeader>
                           <CardContent>
                               <p className="text-sm text-gray-600 mb-4">{plan.description}</p>
                               <Button size="sm" variant="outline" onClick={() => enrollmentMutation.mutate(plan.id)} disabled={enrollmentMutation.isPending}>
                                   Request Enrollment
                               </Button>
                           </CardContent>
                       </Card>
                   ))}
                   {allPlans?.filter(p => !enrolledPlanIds.has(p.id)).length === 0 && (
                       <p className="text-gray-500 italic col-span-2 text-center py-8">No other plans available.</p>
                   )}
               </div>
          </TabsContent>

          <TabsContent value="claims">
               <div className="space-y-4">
                   {claims?.length === 0 && <p className="text-gray-500 italic text-center py-8">No claims submitted.</p>}
                   {claims?.map(claim => (
                       <Card key={claim.id}>
                           <CardContent className="p-4">
                               <div className="flex justify-between items-start mb-2">
                                   <div className="flex flex-col">
                                       <span className="font-bold text-gray-800">Claim #{claim.id.substr(0,6)}</span>
                                       <span className="text-xs text-gray-500">{format(new Date(claim.submitted_at || new Date()), 'MMM d, yyyy')}</span>
                                   </div>
                                   <StatusBadge status={claim.status} />
                               </div>
                               <p className="text-sm mb-2">{claim.description}</p>
                               <p className="font-medium text-emerald-600">${claim.amount_requested}</p>
                           </CardContent>
                       </Card>
                   ))}
               </div>
          </TabsContent>
        </Tabs>

        {/* Keep Dialog as is */}
        <div className="hidden">
          {/* Placeholder to keep div structure valid if I accidentally removed the closing div in find_replace context logic, 
              but in find_replace I am replacing the upper part. 
              Wait, the find block included the 'div class="grid...' which I replaced with Tabs. 
              So I removed the old grid. I need to check if I broke the Dialog.
              The Dialog was AFTER the grid in original file.
              My replace block ENDS before the Dialog logic in original file?
              Original file:
              ...
              <div className="grid md:grid-cols-2 gap-6">
                ...
              </div>
              <Dialog ...>

              My replace block replaces the <div className="grid..."> ... </div> with <Tabs> ... </Tabs>
              So Dialog remains.
          */}
        </div>

      {/* End of content */}

      <Dialog open={isSubmitOpen} onOpenChange={setIsSubmitOpen}>
        <DialogContent>
            <DialogHeader><DialogTitle>Submit Relief Claim</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                    <Label>Select Plan</Label>
                    <Select name="relief_plan_id" required>
                        <SelectTrigger><SelectValue placeholder="Select plan" /></SelectTrigger>
                        <SelectContent>
                             {enrollments?.map(e => {
                 const plan = allPlans?.find(p => p.id === e.relief_plan_id);
                 return <SelectItem key={plan?.id} value={plan?.id}>{plan?.name}</SelectItem>
             })}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Event Date</Label>
                    <Input name="event_date" type="date" required />
                </div>
                <div className="space-y-2">
                    <Label>Amount Requested</Label>
                    <Input name="amount_requested" type="number" step="0.01" required />
                </div>
                <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea name="description" placeholder="Describe the incident..." required />
                </div>
                <div className="space-y-2">
                     <Label>Supporting Documents (Receipts/Proof)</Label>
                     <div className="flex flex-col gap-2">
                        <Input 
                            type="file" 
                            accept="image/*,.pdf"
                            onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                    try {
                                        const res = await base44.integrations.Core.UploadFile({ file });
                                        if (res?.file_url) {
                                            // Append URL to description or a hidden field in a real app
                                            // For this demo we'll append to description
                                            const descEl = document.querySelector('[name="description"]');
                                            if (descEl) descEl.value += `\n\nAttachment: ${res.file_url}`;
                                            toast.success("File uploaded!");
                                        }
                                    } catch (err) {
                                        toast.error("Upload failed");
                                    }
                                }
                            }}
                        />
                        <p className="text-xs text-gray-500">Upload photos or PDFs. URL will be appended to description.</p>
                     </div>
                </div>
                <DialogFooter className="mt-4">
                    <Button type="submit">Submit Claim</Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}