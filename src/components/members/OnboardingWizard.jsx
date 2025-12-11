import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, User, FileText, HeartPulse } from "lucide-react";
import { useNavigate } from 'react-router-dom';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function OnboardingWizard({ groupId, group, membership }) {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);

    // Form States
    const [profileData, setProfileData] = useState({});
    const [customData, setCustomData] = useState(membership?.custom_field_values || {});
    const [emergencyData, setEmergencyData] = useState({});

    const steps = [
        { id: 1, title: "Profile Details", icon: User },
        { id: 2, title: "Additional Info", icon: FileText },
        { id: 3, title: "Emergency Contact", icon: HeartPulse },
        { id: 4, title: "Complete", icon: CheckCircle2 }
    ];

    const handleNext = () => setStep(step + 1);
    const handleBack = () => setStep(step - 1);

    const completeOnboarding = useMutation({
        mutationFn: async () => {
            // 1. Update MemberProfile (or create if missing)
            // Ideally check existence, but updateMe updates user, we need member profile entity.
            // Assuming we have a way to create/update MemberProfile linked to user.
            
            const user = await base44.auth.me();
            const existingProfile = await base44.entities.MemberProfile.filter({ user_id: user.id });
            
            if (existingProfile.length > 0) {
                await base44.entities.MemberProfile.update(existingProfile[0].id, {
                    ...profileData,
                    ...emergencyData,
                    primary_group_id: groupId
                });
            } else {
                await base44.entities.MemberProfile.create({
                    user_id: user.id,
                    primary_group_id: groupId,
                    ...profileData,
                    ...emergencyData
                });
            }

            // 2. Update Membership with Custom Fields
            await base44.entities.Membership.update(membership.id, {
                custom_field_values: customData,
                membership_status: 'active' // Ensure active
            });
        },
        onSuccess: () => {
            toast.success("Setup complete!");
            navigate(`/Dashboard?groupId=${groupId}`);
        },
        onError: () => toast.error("Failed to save details")
    });

    const renderStepContent = () => {
        switch (step) {
            case 1:
                return (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Date of Birth</Label>
                                <Input type="date" onChange={e => setProfileData({...profileData, date_of_birth: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <Label>Gender</Label>
                                <Select onValueChange={v => setProfileData({...profileData, gender: v})}>
                                    <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Male">Male</SelectItem>
                                        <SelectItem value="Female">Female</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="col-span-2 space-y-2">
                                <Label>Address</Label>
                                <Input placeholder="123 Main St" onChange={e => setProfileData({...profileData, address: e.target.value})} />
                            </div>
                            <div className="space-y-2">
                                <Label>National ID</Label>
                                <Input placeholder="ID Number" onChange={e => setProfileData({...profileData, national_id_number: e.target.value})} />
                            </div>
                        </div>
                    </div>
                );
            case 2:
                const schema = group.custom_fields_schema || [];
                if (schema.length === 0) return <div className="text-center py-8 text-gray-500">No additional information required.</div>;
                
                return (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                        {schema.map(field => (
                            <div key={field.id} className="space-y-2">
                                <Label>{field.label} {field.required && <span className="text-red-500">*</span>}</Label>
                                {field.type === 'select' ? (
                                    <Select onValueChange={v => setCustomData({...customData, [field.id]: v})}>
                                        <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                                        <SelectContent>
                                            {field.options?.map(opt => <SelectItem key={opt} value={opt}>{opt}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                ) : (
                                    <Input 
                                        type={field.type} 
                                        required={field.required}
                                        value={customData[field.id] || ''}
                                        onChange={e => setCustomData({...customData, [field.id]: e.target.value})}
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                );
            case 3:
                return (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                        <div className="space-y-2">
                            <Label>Emergency Contact Name</Label>
                            <Input onChange={e => setEmergencyData({...emergencyData, emergency_contact_name: e.target.value})} />
                        </div>
                        <div className="space-y-2">
                            <Label>Emergency Contact Phone</Label>
                            <Input onChange={e => setEmergencyData({...emergencyData, emergency_contact_phone: e.target.value})} />
                        </div>
                    </div>
                );
            case 4:
                return (
                    <div className="text-center space-y-4 py-8 animate-in zoom-in duration-300">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto text-green-600">
                            <CheckCircle2 className="w-8 h-8" />
                        </div>
                        <h3 className="text-xl font-bold">All Set!</h3>
                        <p className="text-gray-500 max-w-xs mx-auto">
                            Thank you for completing your profile. You are now ready to participate in {group.name}.
                        </p>
                    </div>
                );
            default: return null;
        }
    };

    return (
        <Card className="w-full max-w-lg mx-auto shadow-xl border-t-4 border-t-primary">
            <CardHeader className="text-center pb-2">
                <CardTitle>{group.name} Onboarding</CardTitle>
                <CardDescription>Step {step} of 4: {steps.find(s => s.id === step)?.title}</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex justify-center gap-2 mb-8">
                    {steps.map((s) => (
                        <div key={s.id} className={`h-2 w-12 rounded-full transition-all duration-300 ${s.id <= step ? 'bg-primary' : 'bg-gray-100'}`} />
                    ))}
                </div>
                {renderStepContent()}
            </CardContent>
            <CardFooter className="flex justify-between pt-4 bg-gray-50/50">
                <Button variant="ghost" onClick={handleBack} disabled={step === 1 || loading}>Back</Button>
                {step === 4 ? (
                    <Button onClick={() => completeOnboarding.mutate()} disabled={loading} className="bg-green-600 hover:bg-green-700">
                        Finish & Go to Dashboard
                    </Button>
                ) : (
                    <Button onClick={handleNext} className="gap-2">
                        Next Step <ArrowRight className="w-4 h-4" />
                    </Button>
                )}
            </CardFooter>
        </Card>
    );
}