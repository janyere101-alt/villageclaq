import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckCircle, AlertTriangle, ArrowRight } from "lucide-react";
import { addDays, format } from "date-fns";
import { toast } from "sonner";

export default function JoinReliefPlan() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const navigate = useNavigate();
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [statusData, setStatusData] = useState(null);

    // 1. Fetch Invite & Plan Data
    const { data: inviteData, isLoading, error } = useQuery({
        queryKey: ['join-relief-plan', token],
        queryFn: async () => {
            if (!token) throw new Error("No token provided");
            const invites = await base44.entities.ReliefPlanInvite.filter({ token });
            const invite = invites?.[0];
            
            if (!invite) throw new Error("Invalid or expired invite link");
            if (invite.expires_at && new Date(invite.expires_at) < new Date()) throw new Error("Invite link expired");
            if (invite.max_uses > 0 && invite.uses_count >= invite.max_uses) throw new Error("Invite usage limit reached");

            const plan = await base44.entities.ReliefPlan.get(invite.relief_plan_id);
            const group = await base44.entities.Group.get(invite.group_id);

            return { invite, plan, group };
        },
        enabled: !!token,
        retry: false
    });

    const joinMutation = useMutation({
        mutationFn: async (formData) => {
            // 1. Create External Participant
            const participant = await base44.entities.ReliefExternalParticipant.create({
                group_id: inviteData.group.id,
                full_name: formData.get('full_name'),
                phone: formData.get('phone'),
                email: formData.get('email'),
                id_number: formData.get('id_number'),
                notes: `Joined via link. Relation: ${formData.get('connection_note')}`,
                created_at: new Date().toISOString()
            });

            // 2. Create Enrollment
            const enrolledAt = new Date();
            const waitingDays = inviteData.plan.waiting_period_days || 0;
            const eligibleFrom = addDays(enrolledAt, waitingDays);
            
            const enrollment = await base44.entities.ReliefEnrollment.create({
                group_id: inviteData.group.id,
                relief_plan_id: inviteData.plan.id,
                participant_kind: 'external',
                external_participant_id: participant.id,
                enrollment_type: 'external_link',
                enrolled_at: enrolledAt.toISOString(),
                eligible_from_date: eligibleFrom.toISOString(),
                status: waitingDays === 0 ? 'eligible' : 'pending',
                status_reason: waitingDays > 0 ? `Waiting period of ${waitingDays} days` : 'Auto-approved'
            });

            // 3. Update Invite Count
            await base44.entities.ReliefPlanInvite.update(inviteData.invite.id, {
                uses_count: (inviteData.invite.uses_count || 0) + 1
            });

            return { participant, enrollment, eligibleFrom };
        },
        onSuccess: (data) => {
            setStatusData(data);
            setIsSubmitted(true);
        },
        onError: () => toast.error("Failed to submit request. Please try again.")
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        joinMutation.mutate(formData);
    };

    if (isLoading) return <div className="flex justify-center items-center min-h-screen">Loading...</div>;
    
    if (error) return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 text-center">
            <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
            <h2 className="text-xl font-bold text-gray-900">Link Invalid or Expired</h2>
            <p className="text-gray-500 mt-2">{error.message}</p>
        </div>
    );

    if (isSubmitted) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-gray-50">
                <Card className="max-w-md w-full text-center">
                    <CardHeader>
                        <div className="mx-auto bg-green-100 p-3 rounded-full w-fit mb-4">
                            <CheckCircle className="w-8 h-8 text-green-600" />
                        </div>
                        <CardTitle>Request Submitted!</CardTitle>
                        <CardDescription>
                            Thank you for joining {inviteData.plan.name}.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="bg-slate-50 p-4 rounded-lg text-sm text-left space-y-2">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Status:</span>
                                <span className="font-semibold text-amber-600">
                                    {statusData.enrollment.status === 'pending' ? 'Pending (Waiting Period)' : 'Eligible'}
                                </span>
                            </div>
                            {statusData.enrollment.status === 'pending' && (
                                <div className="flex justify-between">
                                    <span className="text-gray-500">Eligible From:</span>
                                    <span className="font-medium">{format(new Date(statusData.eligibleFrom), 'MMM d, yyyy')}</span>
                                </div>
                            )}
                        </div>
                        <p className="text-sm text-gray-500">
                            The group admins have been notified of your enrollment.
                        </p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl mx-auto">
                <div className="text-center mb-8">
                    <h2 className="text-3xl font-extrabold text-gray-900">{inviteData.group.name}</h2>
                    <p className="mt-2 text-lg text-gray-600">Invites you to join</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl text-emerald-700">{inviteData.plan.name}</CardTitle>
                        <CardDescription className="text-base mt-2">
                            {inviteData.plan.description}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        {/* Plan Details */}
                        <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-100 space-y-2 text-sm">
                            <div className="flex justify-between">
                                <span className="font-medium text-emerald-800">Contribution:</span>
                                <span className="font-bold text-emerald-900">
                                    ${inviteData.plan.contribution_amount} / {inviteData.plan.contribution_frequency}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="font-medium text-emerald-800">Waiting Period:</span>
                                <span className="font-bold text-emerald-900">
                                    {inviteData.plan.waiting_period_days === 0 ? 'None (Eligible Immediately)' : `${inviteData.plan.waiting_period_days} Days`}
                                </span>
                            </div>
                            {inviteData.plan.eligibility_contribution_rule && (
                                <div className="pt-2 border-t border-emerald-200 mt-2">
                                    <span className="block font-medium text-emerald-800 mb-1">Eligibility Rule:</span>
                                    <p className="text-emerald-700 italic">{inviteData.plan.eligibility_contribution_rule}</p>
                                </div>
                            )}
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label>Full Name <span className="text-red-500">*</span></Label>
                                <Input name="full_name" required placeholder="Your full legal name" />
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Phone Number <span className="text-red-500">*</span></Label>
                                    <Input name="phone" required placeholder="+1 234..." />
                                </div>
                                <div className="space-y-2">
                                    <Label>Email (Optional)</Label>
                                    <Input name="email" type="email" placeholder="you@example.com" />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>ID Number (Optional)</Label>
                                <Input name="id_number" placeholder="National ID / Passport" />
                            </div>

                            <div className="space-y-2">
                                <Label>How are you connected to this group? <span className="text-red-500">*</span></Label>
                                <Textarea name="connection_note" required placeholder="e.g. Spouse of Member John Doe" />
                            </div>

                            <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700" disabled={joinMutation.isPending}>
                                {joinMutation.isPending ? 'Submitting...' : 'Join Plan'} <ArrowRight className="ml-2 w-4 h-4" />
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}