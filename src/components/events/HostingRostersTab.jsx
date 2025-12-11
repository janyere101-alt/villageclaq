import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Plus, Trash2, User, Calendar as CalendarIcon, Repeat } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";

export default function HostingRostersTab({ groupId }) {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const queryClient = useQueryClient();

    // Fetch Rosters
    const { data: rosters, isLoading } = useQuery({
        queryKey: ['hosting-rosters', groupId],
        queryFn: () => base44.entities.HostingRoster.filter({ group_id: groupId }),
        enabled: !!groupId
    });

    const createMutation = useMutation({
        mutationFn: (data) => base44.entities.HostingRoster.create({ ...data, group_id: groupId }),
        onSuccess: () => {
            setIsDialogOpen(false);
            queryClient.invalidateQueries(['hosting-rosters', groupId]);
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        createMutation.mutate({
            name: formData.get('name'),
            description: formData.get('description'),
            schedule_type: formData.get('schedule_type'),
            recurrence_rule: formData.get('recurrence_rule'),
        });
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                   <h3 className="text-lg font-semibold text-neutral-dark">Hosting Rosters</h3>
                   <p className="text-sm text-gray-500">Manage who hosts meetings and when.</p>
                </div>
                <Button onClick={() => setIsDialogOpen(true)} variant="outline">
                    <Plus className="mr-2 h-4 w-4"/> Create Roster
                </Button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                {rosters?.map(roster => (
                    <RosterCard key={roster.id} roster={roster} groupId={groupId} />
                ))}
                {(!rosters || rosters.length === 0) && (
                    <div className="col-span-2 text-center py-12 bg-gray-50 rounded-lg border border-dashed">
                        <p className="text-gray-500">No hosting rosters defined yet.</p>
                    </div>
                )}
            </div>

            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent>
                    <DialogHeader><DialogTitle>Create Hosting Roster</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Roster Name</Label>
                            <Input name="name" required placeholder="e.g. Monthly Meeting Hosts" />
                        </div>
                        <div className="space-y-2">
                            <Label>Description</Label>
                            <Input name="description" placeholder="Rotation for main events" />
                        </div>
                        <div className="space-y-2">
                            <Label>Schedule Type</Label>
                            <Select name="schedule_type" defaultValue="monthly">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="monthly">Monthly</SelectItem>
                                    <SelectItem value="bi_weekly">Bi-Weekly</SelectItem>
                                    <SelectItem value="weekly">Weekly</SelectItem>
                                    <SelectItem value="custom">Custom</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Recurrence Rule (Optional)</Label>
                            <Input name="recurrence_rule" placeholder="e.g. First Sunday" />
                        </div>
                        <DialogFooter className="mt-4">
                            <Button type="submit">Create Roster</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function RosterCard({ roster, groupId }) {
    // Fetch upcoming assignments for this roster
    // Mocking this as the logic to "generate next host" is complex backend logic usually.
    // We will just show manual assignments if any exist.
    const { data: assignments } = useQuery({
        queryKey: ['roster-assignments', roster.id],
        queryFn: () => base44.entities.HostingAssignment.filter({ hosting_roster_id: roster.id }),
    });

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-base">{roster.name}</CardTitle>
                        <CardDescription>{roster.schedule_type}</CardDescription>
                    </div>
                    <Button variant="ghost" size="icon"><Repeat className="w-4 h-4 text-gray-400" /></Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    <h4 className="text-xs font-semibold text-gray-500 uppercase">Upcoming Assignments</h4>
                    {assignments?.length > 0 ? (
                        <div className="space-y-2">
                            {assignments.slice(0, 3).map(a => (
                                <div key={a.id} className="flex items-center gap-2 text-sm bg-gray-50 p-2 rounded">
                                    <User className="w-3 h-3 text-primary" />
                                    <span>Member {a.membership_id.substr(0,4)}</span>
                                    <span className="text-gray-400 ml-auto text-xs">{format(new Date(a.assigned_at), 'MMM d')}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-sm text-gray-400 italic">No future assignments.</div>
                    )}
                    <Button variant="link" className="px-0 text-primary h-auto py-1">Manage Assignments</Button>
                </div>
            </CardContent>
        </Card>
    );
}