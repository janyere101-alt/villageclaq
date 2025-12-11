import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Mail, Phone, Shield, MoreVertical, Lock, Unlock, CheckCircle, XCircle, Users, Banknote, FileText, User } from "lucide-react";
import DataTable from '@/components/ui/DataTable';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format } from 'date-fns';
import { toast } from "sonner";

export default function AdminUsers() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch Users
  const { data: users, isLoading } = useQuery({
    queryKey: ['admin-users-list'],
    queryFn: () => base44.entities.User.list(),
  });

  // Update Platform Role Mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, role }) => {
        return await base44.entities.User.update(id, { 
            platform_role: role,
            is_super_admin: role === 'super_admin' // Sync legacy flag
        });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users-list']);
      toast.success("User role updated");
    },
    onError: () => toast.error("Failed to update user role")
  });

  // Toggle Status Mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }) => {
        const newStatus = status === 'active' ? 'locked' : 'active';
        return await base44.entities.User.update(id, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-users-list']);
      toast.success("User status updated");
    },
    onError: () => toast.error("Failed to update user status")
  });

  const filteredUsers = users?.filter(user => 
    user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-neutral-dark mb-1">User Management</h2>
          <p className="text-slate-500">Manage platform users, roles, and access.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-card border border-slate-100 overflow-hidden">
        <DataTable
          data={filteredUsers}
          isLoading={isLoading}
          onSearch={setSearchTerm}
          searchPlaceholder="Search by name or email..."
          columns={[
            { 
              header: "User", 
              accessor: "full_name", 
              render: (user) => (
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold uppercase">
                    {user.full_name?.charAt(0) || user.email?.charAt(0)}
                  </div>
                  <div>
                    <div className="font-medium text-neutral-dark">{user.full_name || 'Unnamed User'}</div>
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {user.email}
                    </div>
                  </div>
                </div>
              ) 
            },
            { 
              header: "Platform Role", 
              accessor: "platform_role", 
              render: (user) => (
                <div className="flex flex-col gap-1">
                  {user.platform_role === 'super_admin' || user.is_super_admin ? (
                    <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-200 border-purple-200 w-fit">
                      <Shield className="w-3 h-3 mr-1" /> Super Admin
                    </Badge>
                  ) : user.platform_role && user.platform_role !== 'user' ? (
                    <Badge variant="outline" className="border-blue-200 text-blue-700 bg-blue-50 w-fit capitalize">
                       {user.platform_role.replace('_', ' ')}
                    </Badge>
                  ) : (
                    <span className="text-sm text-slate-500">Standard User</span>
                  )}
                </div>
              ) 
            },
            { 
              header: "Status", 
              accessor: "status", 
              render: (user) => (
                <Badge variant="outline" className={user.status === 'locked' ? 'bg-red-50 text-red-600 border-red-200' : 'bg-emerald-50 text-emerald-600 border-emerald-200'}>
                  {user.status === 'locked' ? 'Locked' : 'Active'}
                </Badge>
              ) 
            },
            { 
              header: "Joined", 
              accessor: "created_date", 
              render: (user) => <span className="text-slate-500 text-sm">{user.created_date ? format(new Date(user.created_date), 'MMM d, yyyy') : '-'}</span> 
            },
            {
              header: "",
              accessor: "actions",
              render: (user) => (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4 text-slate-400" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel>Assign Platform Role</DropdownMenuLabel>
                    <DropdownMenuItem onClick={() => updateRoleMutation.mutate({ id: user.id, role: 'super_admin' })}>
                        <Shield className="w-4 h-4 mr-2" /> Super Admin
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => updateRoleMutation.mutate({ id: user.id, role: 'support_admin' })}>
                        <Users className="w-4 h-4 mr-2" /> Support Admin
                    </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => updateRoleMutation.mutate({ id: user.id, role: 'finance_support' })}>
                        <Banknote className="w-4 h-4 mr-2" /> Finance Support
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => updateRoleMutation.mutate({ id: user.id, role: 'content_manager' })}>
                        <FileText className="w-4 h-4 mr-2" /> Content Manager
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => updateRoleMutation.mutate({ id: user.id, role: 'user' })}>
                        <User className="w-4 h-4 mr-2" /> Standard User
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem 
                      onClick={() => toggleStatusMutation.mutate({ id: user.id, status: user.status })}
                      className={user.status === 'active' ? 'text-red-600' : 'text-emerald-600'}
                    >
                      {user.status === 'active' ? <Lock className="w-4 h-4 mr-2" /> : <Unlock className="w-4 h-4 mr-2" />}
                      {user.status === 'active' ? 'Lock Account' : 'Unlock Account'}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )
            }
          ]}
        />
      </div>
    </div>
  );
}