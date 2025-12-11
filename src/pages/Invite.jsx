import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, Users, AlertCircle, CheckCircle2 } from "lucide-react";
import { useQuery, useMutation } from '@tanstack/react-query';

export default function Invite() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  
  // 1. Check Auth Status
  useEffect(() => {
    const checkAuth = async () => {
      const isAuth = await base44.auth.isAuthenticated();
      if (isAuth) {
        const me = await base44.auth.me();
        setUser(me);
      }
    };
    checkAuth();
  }, []);

  // 2. Fetch Invitation
  const { data: invitation, isLoading: isInviteLoading, error: inviteError } = useQuery({
    queryKey: ['invitation', token],
    queryFn: async () => {
      if (!token) throw new Error("No token provided");
      // In a real backend we'd have a specific endpoint to validate token safely.
      // Here we filter the entity.
      const invites = await base44.entities.Invitation.filter({ token });
      if (!invites || invites.length === 0) throw new Error("Invalid invitation token");
      const invite = invites[0];
      
      // Check expiration
      if (invite.expires_at && new Date(invite.expires_at) < new Date()) {
        throw new Error("Invitation expired");
      }
      return invite;
    },
    enabled: !!token,
    retry: false
  });

  // 3. Fetch Group Details
  const { data: group, isLoading: isGroupLoading } = useQuery({
    queryKey: ['group-public', invitation?.group_id],
    queryFn: () => base44.entities.Group.get(invitation.group_id),
    enabled: !!invitation,
  });

  // 4. Join Group Mutation
  const joinMutation = useMutation({
    mutationFn: async () => {
      if (!user || !group || !invitation) return;
      
      // Check if already a member
      const existing = await base44.entities.Membership.filter({ 
        user_id: user.id, 
        group_id: group.id 
      });
      
      if (existing && existing.length > 0) {
        return existing[0]; // Already joined
      }

      // Create Membership
      return await base44.entities.Membership.create({
        user_id: user.id,
        group_id: group.id,
        role_name: invitation.role_name || 'Member',
        is_group_admin: false,
        is_group_staff: false,
        membership_status: 'active',
        join_date: new Date().toISOString().split('T')[0]
      });
    },
    onSuccess: () => {
      // Redirect to onboarding instead of dashboard
      navigate(`/Onboarding?groupId=${group.id}`);
    }
  });

  const handleLogin = async () => {
    // Redirect to login, coming back to this URL
    await base44.auth.redirectToLogin(window.location.href);
  };

  if (!token) {
     return (
       <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
         <Card className="max-w-md w-full text-center">
            <CardContent className="pt-6">
               <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
               <h2 className="text-xl font-bold text-gray-900">Invalid Link</h2>
               <p className="text-gray-500 mt-2">This invitation link is missing a token.</p>
            </CardContent>
             <CardFooter className="justify-center">
               <Button variant="ghost" onClick={() => navigate('/')}>Go Home</Button>
            </CardFooter>
         </Card>
       </div>
     )
  }

  if (isInviteLoading || isGroupLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (inviteError || !group) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
         <Card className="max-w-md w-full text-center">
            <CardContent className="pt-6">
               <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
               <h2 className="text-xl font-bold text-gray-900">Invitation Failed</h2>
               <p className="text-gray-500 mt-2">{inviteError?.message || "Group not found or invitation invalid."}</p>
            </CardContent>
            <CardFooter className="justify-center">
               <Button variant="ghost" onClick={() => navigate('/')}>Go Home</Button>
            </CardFooter>
         </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="max-w-md w-full shadow-lg border-indigo-100">
        <CardHeader className="text-center pb-2">
          <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4 text-indigo-600">
            {group.logo_url ? (
              <img src={group.logo_url} alt={group.name} className="w-full h-full object-cover rounded-full" />
            ) : (
              <Users className="w-8 h-8" />
            )}
          </div>
          <CardTitle className="text-2xl font-bold">{group.name}</CardTitle>
          <CardDescription className="text-base">{group.slogan}</CardDescription>
        </CardHeader>
        
        <CardContent className="text-center space-y-4 pt-4">
           <div className="bg-gray-50 p-4 rounded-lg text-sm text-gray-600">
              <p>{group.about || "You've been invited to join this community on VillageClaq."}</p>
           </div>
           <div className="flex flex-col items-center gap-1">
             <span className="text-xs text-gray-400 uppercase tracking-wide font-semibold">Invited As</span>
             <span className="font-medium text-gray-900 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
               {invitation.role_name}
             </span>
           </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-3 pt-2 pb-8">
          {user ? (
            <div className="w-full space-y-3">
              <div className="flex items-center justify-center gap-2 text-sm text-gray-500 mb-2">
                 <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-xs">
                    {user.full_name?.charAt(0)}
                 </div>
                 <span>Signed in as <strong>{user.email}</strong></span>
              </div>
              <Button 
                className="w-full bg-primary hover:bg-emerald-800 text-lg h-12"
                onClick={() => joinMutation.mutate()}
                disabled={joinMutation.isPending}
              >
                {joinMutation.isPending ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-5 w-5" />
                )}
                Accept & Join Group
              </Button>
            </div>
          ) : (
            <div className="w-full space-y-3">
              <Button 
                className="w-full bg-primary hover:bg-emerald-800 text-lg h-12"
                onClick={handleLogin}
              >
                Log in to Join
              </Button>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-gray-500">Or</span>
                </div>
              </div>
              <Button 
                variant="outline"
                className="w-full h-12"
                onClick={() => base44.auth.redirectToLogin(window.location.href)}
              >
                Create New Account
              </Button>
            </div>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}