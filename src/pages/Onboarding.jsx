import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import OnboardingWizard from "@/components/members/OnboardingWizard";
import { Loader2 } from "lucide-react";

export default function Onboarding() {
    const [searchParams] = useSearchParams();
    const groupId = searchParams.get('groupId');
    const navigate = useNavigate();

    // Permissions / Data
    const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
    
    const { data: group } = useQuery({
        queryKey: ['group', groupId],
        queryFn: () => base44.entities.Group.get(groupId),
        enabled: !!groupId
    });

    const { data: membership } = useQuery({
        queryKey: ['my-membership', groupId, user?.id],
        queryFn: async () => {
             const res = await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId });
             return res[0];
        },
        enabled: !!user && !!groupId
    });

    if (!groupId || !user) return <div className="h-screen flex items-center justify-center"><Loader2 className="animate-spin" /></div>;
    
    if (membership && !group) return <div>Loading...</div>;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-4xl">
                 <OnboardingWizard groupId={groupId} group={group} membership={membership} />
            </div>
        </div>
    );
}