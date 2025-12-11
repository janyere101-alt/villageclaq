import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Filter, Save, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function MemberSegmentation({ groupId, onFilterApply }) {
    const queryClient = useQueryClient();
    const [activeSegmentId, setActiveSegmentId] = useState('all');
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    // Fetch Segments
    const { data: segments } = useQuery({
        queryKey: ['member-segments', groupId],
        queryFn: () => base44.entities.MemberSegment.filter({ group_id: groupId })
    });

    const handleApply = (segment) => {
        setActiveSegmentId(segment?.id || 'all');
        if (onFilterApply) {
            onFilterApply(segment?.criteria || {}); // Pass criteria to parent
        }
    };

    const createMutation = useMutation({
        mutationFn: (data) => base44.entities.MemberSegment.create({ group_id: groupId, ...data }),
        onSuccess: () => {
            setIsCreateOpen(false);
            queryClient.invalidateQueries(['member-segments', groupId]);
            toast.success("Segment created");
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => base44.entities.MemberSegment.delete(id),
        onSuccess: () => {
            if (activeSegmentId === deleteMutation.variables) setActiveSegmentId('all');
            queryClient.invalidateQueries(['member-segments', groupId]);
            toast.success("Segment deleted");
        }
    });

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                <Button 
                    variant={activeSegmentId === 'all' ? 'default' : 'outline'} 
                    size="sm"
                    onClick={() => handleApply(null)}
                    className="whitespace-nowrap rounded-full"
                >
                    All Members
                </Button>
                {segments?.map(seg => (
                    <div key={seg.id} className="relative group">
                        <Button 
                            variant={activeSegmentId === seg.id ? 'default' : 'outline'} 
                            size="sm"
                            onClick={() => handleApply(seg)}
                            className="whitespace-nowrap rounded-full pr-8"
                        >
                            {seg.name}
                        </Button>
                        <button 
                            onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(seg.id); }}
                            className="absolute right-1 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-red-100 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                            <X className="w-3 h-3" />
                        </button>
                    </div>
                ))}
                <Button variant="ghost" size="sm" className="rounded-full border border-dashed" onClick={() => setIsCreateOpen(true)}>
                    <Plus className="w-3 h-3 mr-1" /> New Segment
                </Button>
            </div>

            <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Create New Segment</DialogTitle></DialogHeader>
                    <SegmentForm onSubmit={(data) => createMutation.mutate(data)} />
                </DialogContent>
            </Dialog>
        </div>
    );
}

function SegmentForm({ onSubmit }) {
    const [criteria, setCriteria] = useState({
        status: 'active',
        role: 'all',
        min_balance: '',
        joined_after: ''
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        onSubmit({
            name: fd.get('name'),
            description: fd.get('description'),
            criteria: criteria
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label>Segment Name</Label>
                <Input name="name" required placeholder="e.g. Active Donors" />
            </div>
            
            <div className="space-y-2">
                <Label>Membership Status</Label>
                <Select value={criteria.status} onValueChange={v => setCriteria({...criteria, status: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        <SelectItem value="all">All</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2">
                <Label>Minimum Outstanding Balance</Label>
                <Input type="number" value={criteria.min_balance} onChange={e => setCriteria({...criteria, min_balance: e.target.value})} placeholder="0" />
            </div>

             <div className="space-y-2">
                <Label>Joined After</Label>
                <Input type="date" value={criteria.joined_after} onChange={e => setCriteria({...criteria, joined_after: e.target.value})} />
            </div>

            <DialogFooter>
                <Button type="submit">Create Segment</Button>
            </DialogFooter>
        </form>
    );
}