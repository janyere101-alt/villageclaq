import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Plus, Users, Edit2, Trash2, Calendar as CalendarIcon } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";

export default function MyFamily() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const queryClient = useQueryClient();

  const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });

  const { data: membership, isLoading: isMembershipLoading } = useQuery({
    queryKey: ['my-membership', groupId, user?.id],
    queryFn: async () => {
        if (!user || !groupId) return null;
        const ms = await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId });
        return ms?.[0] || null;
    },
    enabled: !!user && !!groupId
  });

  const { data: familyMembers, isLoading } = useQuery({
    queryKey: ['my-family', membership?.id],
    queryFn: () => base44.entities.FamilyMember.filter({ membership_id: membership.id }),
    enabled: !!membership
  });

  const mutation = useMutation({
    mutationFn: (data) => {
        if (editingMember) {
            return base44.entities.FamilyMember.update(editingMember.id, data);
        }
        return base44.entities.FamilyMember.create({ ...data, membership_id: membership.id });
    },
    onSuccess: () => {
        setIsDialogOpen(false);
        setEditingMember(null);
        queryClient.invalidateQueries(['my-family']);
    }
  });

  const deleteMutation = useMutation({
      mutationFn: (id) => base44.entities.FamilyMember.delete(id),
      onSuccess: () => queryClient.invalidateQueries(['my-family'])
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    mutation.mutate({
        full_name: formData.get('full_name'),
        relationship: formData.get('relationship'),
        date_of_birth: formData.get('date_of_birth'),
        notes: formData.get('notes'),
    });
  };

  const openEdit = (member) => {
      setEditingMember(member);
      setIsDialogOpen(true);
  };

  const openCreate = () => {
      setEditingMember(null);
      setIsDialogOpen(true);
  }

  if (!groupId) return <div className="p-8 text-center">Please select a group.</div>;
  if (isMembershipLoading) return <div className="p-8 flex justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div></div>;
  if (!membership) return <div className="p-8 text-center">Membership not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">My Family</h1>
          <p className="text-gray-500">Manage dependents covered by your membership.</p>
        </div>
        <Button onClick={openCreate} className="bg-primary hover:bg-emerald-800">
          <Plus className="mr-2 h-4 w-4" /> Add Member
        </Button>
      </div>

      <DataTable 
        data={familyMembers || []}
        isLoading={isLoading}
        columns={[
          { header: "Name", accessor: "full_name", render: (row) => <span className="font-medium">{row.full_name}</span> },
          { header: "Relationship", accessor: "relationship" },
          { header: "Date of Birth", accessor: "date_of_birth", render: (row) => row.date_of_birth ? format(new Date(row.date_of_birth), 'MMM d, yyyy') : '-' },
          { header: "Actions", accessor: "actions", render: (row) => (
             <div className="flex gap-2">
                 <Button variant="ghost" size="icon" onClick={() => openEdit(row)}><Edit2 className="w-4 h-4 text-gray-500" /></Button>
                 <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(row.id)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
             </div>
          )}
        ]}
      />

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingMember ? 'Edit' : 'Add'} Family Member</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label>Full Name</Label>
                <Input name="full_name" defaultValue={editingMember?.full_name} required />
            </div>
            <div className="space-y-2">
                <Label>Relationship</Label>
                <Select name="relationship" defaultValue={editingMember?.relationship || "Spouse"}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="Spouse">Spouse</SelectItem>
                        <SelectItem value="Child">Child</SelectItem>
                        <SelectItem value="Parent">Parent</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label>Date of Birth</Label>
                <Input name="date_of_birth" type="date" defaultValue={editingMember?.date_of_birth} />
            </div>
            <div className="space-y-2">
                <Label>Notes</Label>
                <Input name="notes" defaultValue={editingMember?.notes} />
            </div>
            <DialogFooter className="mt-4">
                <Button type="submit">Save</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}