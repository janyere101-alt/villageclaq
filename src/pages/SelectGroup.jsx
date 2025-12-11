import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, ArrowRight, Loader2, PlusCircle } from "lucide-react";
import { useNavigate } from 'react-router-dom';

export default function SelectGroup() {
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ['me'],
    queryFn: () => base44.auth.me(),
  });

  const { data: memberships, isLoading } = useQuery({
    queryKey: ['my-memberships', user?.id],
    queryFn: async () => {
       if (!user?.id) return [];
       return await base44.entities.Membership.filter({ user_id: user.id });
    },
    enabled: !!user?.id,
  });

  const { data: groups } = useQuery({
    queryKey: ['my-groups-details', memberships],
    queryFn: async () => {
      if (!memberships || memberships.length === 0) return [];
      const promises = memberships.map(async (m) => {
        const g = await base44.entities.Group.get(m.group_id);
        return { ...g, membership: m };
      });
      return await Promise.all(promises);
    },
    enabled: !!memberships && memberships.length > 0
  });

  const handleSelectGroup = (groupId) => {
    // In a real app we might store this in local storage or context
    // For now we just navigate to Dashboard, which picks up the first one or we can pass state
    // To make it sticky, let's assume Dashboard reads from a persisted state or URL param.
    // For MVP, simply navigating to dashboard is fine, but Dashboard needs to know which one.
    // We'll update Dashboard to look for ?groupId=...
    navigate(`/Dashboard?groupId=${groupId}`);
  };

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-primary" /></div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center mx-auto shadow-lg mb-6">
            <Users className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-neutral-dark">Welcome back, {user?.full_name}</h1>
          <p className="text-gray-500">Select a community group to continue.</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {groups?.map((group) => (
            <Card key={group.id} className="hover:shadow-lg transition-all cursor-pointer border-l-4 border-l-primary" onClick={() => handleSelectGroup(group.id)}>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg font-bold truncate">{group.name}</CardTitle>
                <CardDescription className="capitalize">{group.group_type}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2 py-1 rounded-full uppercase tracking-wide">
                    {group.membership.role_name}
                  </span>
                  <ArrowRight className="w-5 h-5 text-gray-300" />
                </div>
                <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t text-xs text-gray-500">
                    <div>
                        <p className="font-semibold text-gray-700">$120</p>
                        <p>Outstanding</p>
                    </div>
                    <div>
                        <p className="font-semibold text-gray-700">3</p>
                        <p>Active Plans</p>
                    </div>
                </div>
              </CardContent>
            </Card>
          ))}

          <Card className="border-dashed border-2 hover:border-primary hover:bg-primary-soft/50 transition-all cursor-pointer flex flex-col items-center justify-center min-h-[160px]" onClick={() => navigate('/CreateGroup')}>
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3 text-primary">
              <PlusCircle className="w-6 h-6" />
            </div>
            <p className="font-semibold text-primary">Create New Group</p>
          </Card>
        </div>
        
        <div className="text-center pt-8">
            <Button variant="link" onClick={() => base44.auth.logout()} className="text-red-500 hover:text-red-600">
                Log out
            </Button>
        </div>
      </div>
    </div>
  );
}