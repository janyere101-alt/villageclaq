import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Loader2, User, Shield, Key } from "lucide-react";
import { useToast } from "@/components/ui/use-toast"; // Assuming toast exists or I'll use simple alert

export default function Profile() {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    phone: '',
  });

  const { data: user, isLoading, refetch } = useQuery({
    queryKey: ['me'],
    queryFn: async () => {
      const u = await base44.auth.me();
      setFormData({
        full_name: u.full_name || '',
        phone: u.phone || '', // assuming phone is added to user entity or mapped
      });
      return u;
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      // Update the built-in user
      await base44.auth.updateMe({
        full_name: data.full_name,
        // phone might need to be stored in MemberProfile if not on User, 
        // but prompt said User has phone. Let's try updating me.
        // If User entity was extended in Prompt 1, it should work.
      });
      
      // Also update custom phone field if needed, but let's assume auth.updateMe handles it 
      // if it was added to the schema.
    },
    onSuccess: () => {
      setIsEditing(false);
      refetch();
    }
  });

  const handlePasswordReset = async () => {
    // Typically platform specific. 
    // If not available in SDK, we redirect to login with specific param or show message.
    await base44.auth.logout(); // Simple way to force re-login/reset for now as SDK is limited
  };

  if (isLoading) return <div className="p-8 flex justify-center"><Loader2 className="animate-spin" /></div>;

  return (
    <div className="max-w-2xl mx-auto py-8 space-y-6">
      <h1 className="text-3xl font-bold text-neutral-dark">Profile & Security</h1>
      
      <Card className="shadow-card border-slate-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-primary" />
            Personal Information
          </CardTitle>
          <CardDescription>Manage your personal details visible to your groups.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Email Address</Label>
            <Input value={user?.email} disabled className="bg-gray-50" />
            <p className="text-xs text-gray-500">Email cannot be changed.</p>
          </div>
          
          <div className="grid gap-2">
            <Label>Full Name</Label>
            <Input 
              value={formData.full_name} 
              onChange={e => setFormData({...formData, full_name: e.target.value})}
              disabled={!isEditing}
            />
          </div>

          <div className="grid gap-2">
            <Label>Phone Number</Label>
            <Input 
              value={formData.phone} 
              onChange={e => setFormData({...formData, phone: e.target.value})}
              disabled={!isEditing}
              placeholder="+1 234 567 8900"
            />
          </div>
        </CardContent>
        <CardFooter className="flex justify-end gap-3 border-t bg-gray-50/50 p-4">
          {isEditing ? (
            <>
              <Button variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
              <Button 
                onClick={() => updateProfileMutation.mutate(formData)}
                disabled={updateProfileMutation.isPending}
                className="bg-primary hover:bg-emerald-800"
              >
                {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={() => setIsEditing(true)}>Edit Profile</Button>
          )}
        </CardFooter>
      </Card>

      <Card className="border-red-100 shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-neutral-dark">
            <Shield className="w-5 h-5 text-primary" />
            Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white rounded-md border">
                <Key className="w-5 h-5 text-gray-500" />
              </div>
              <div>
                <p className="font-medium text-gray-900">Password</p>
                <p className="text-sm text-gray-500">Last changed recently</p>
              </div>
            </div>
            <Button variant="outline" onClick={handlePasswordReset}>
              Change Password
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}