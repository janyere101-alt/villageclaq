import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import NotificationService from '@/components/services/NotificationService';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Plus, Calendar, List, MapPin, Users, Clock, Filter } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import EventCalendar from "@/components/events/EventCalendar";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function Events() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  const [viewMode, setViewMode] = useState('list');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [filterType, setFilterType] = useState('all');

  // Permissions Check
  const { data: currentUser } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
  const { data: myMembership } = useQuery({
      queryKey: ['my-membership', groupId, currentUser?.id],
      queryFn: async () => {
          if (!currentUser || !groupId) return null;
          const mems = await base44.entities.Membership.filter({ user_id: currentUser.id, group_id: groupId });
          return mems[0];
      },
      enabled: !!currentUser && !!groupId
  });

  // Enterprise Check
  const { data: group } = useQuery({
      queryKey: ['group', groupId],
      queryFn: () => base44.entities.Group.get(groupId),
      enabled: !!groupId
  });
  const { data: allMemberships } = useQuery({
      queryKey: ['my-memberships', currentUser?.id],
      queryFn: () => base44.entities.Membership.filter({ user_id: currentUser.id }),
      enabled: !!currentUser
  });
  
  const isEnterpriseAdmin = allMemberships?.some(m => m.is_enterprise_admin) && !!group?.organization_id;
  const isAdmin = myMembership?.is_group_admin || myMembership?.is_group_staff || isEnterpriseAdmin;

  // Fetch Data
  const { data: events, isLoading } = useQuery({
    queryKey: ['events', groupId],
    queryFn: () => base44.entities.Event.filter({ group_id: groupId }),
    enabled: !!groupId
  });

  const { data: members } = useQuery({
    queryKey: ['members-list-basic', groupId],
    queryFn: () => base44.entities.Membership.filter({ group_id: groupId }),
    enabled: !!groupId && isCreateOpen // Fetch only when needed for host selection
  });

  // Create Mutation
  const createMutation = useMutation({
      mutationFn: async (data) => {
          const event = await base44.entities.Event.create({ ...data, group_id: groupId });
          
          // Notify members about new event
          await NotificationService.notifyEventCreated({
              groupId,
              eventTitle: data.title,
              eventDate: data.start_datetime
          });
          
          return event;
      },
      onSuccess: () => {
          setIsCreateOpen(false);
          queryClient.invalidateQueries(['events', groupId]);
      }
  });

  const handleSubmit = (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      
      const baseEvent = {
          title: formData.get('title'),
          event_type: formData.get('event_type'),
          description: formData.get('description'),
          location: formData.get('location'),
          is_mandatory: formData.get('is_mandatory') === 'on',
          target_audience: formData.get('target_audience'),
          max_attendees: parseInt(formData.get('max_attendees') || '0'),
          allow_guests: formData.get('allow_guests') === 'on',
      };

      const start = new Date(formData.get('start_datetime'));
      const end = new Date(formData.get('end_datetime'));
      const recurrence = formData.get('recurrence');
      const recurrenceEndStr = formData.get('recurrence_end');
      const recurrenceEnd = recurrenceEndStr ? new Date(recurrenceEndStr) : new Date(start.getTime() + 90 * 24 * 60 * 60 * 1000); // Default 90 days if not set

      if (recurrence === 'none') {
          createMutation.mutate({
              ...baseEvent,
              start_datetime: start.toISOString(),
              end_datetime: end.toISOString(),
          });
      } else {
          const events = [];
          const recurrenceGroupId = crypto.randomUUID(); 
          
          let currentStart = new Date(start);
          let currentEnd = new Date(end);
          let i = 0;

          // Loop until end date or max 50 instances to prevent infinite loops
          while (currentStart <= recurrenceEnd && i < 50) {
              events.push({
                  ...baseEvent,
                  group_id: groupId,
                  start_datetime: currentStart.toISOString(),
                  end_datetime: currentEnd.toISOString(),
                  recurrence_group_id: recurrenceGroupId,
                  recurrence_rule: recurrence.toUpperCase()
              });

              // Increment
              if (recurrence === 'daily') {
                  currentStart.setDate(currentStart.getDate() + 1);
                  currentEnd.setDate(currentEnd.getDate() + 1);
              } else if (recurrence === 'weekly') {
                  currentStart.setDate(currentStart.getDate() + 7);
                  currentEnd.setDate(currentEnd.getDate() + 7);
              } else if (recurrence === 'monthly') {
                  currentStart.setMonth(currentStart.getMonth() + 1);
                  currentEnd.setMonth(currentEnd.getMonth() + 1);
              }
              i++;
          }
          
          // Bulk create not directly available in single mutation usually, so looping or using bulk tool if available in SDK.
          // Assuming SDK supports bulkCreate or we loop.
          // Since I don't have bulkCreate in the standard simple SDK mock description often, I'll loop.
          // Actually, let's use a backend function for atomicity if possible, or just loop promises.
          // For prototype speed, loop promises.
          Promise.all(events.map(ev => base44.entities.Event.create(ev)))
            .then(() => {
                setIsCreateOpen(false);
                queryClient.invalidateQueries(['events', groupId]);
            });
      }
  };

  const filteredEvents = events?.filter(event => {
      if (filterType !== 'all' && event.event_type !== filterType) return false;
      return true;
  }) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Events & Attendance</h1>
          <p className="text-gray-500">Schedule meetings and track participation.</p>
        </div>
        <div className="flex items-center gap-2">
            <div className="bg-white rounded-lg border p-1 flex">
                <Button 
                    variant={viewMode === 'list' ? 'secondary' : 'ghost'} 
                    size="sm" 
                    onClick={() => setViewMode('list')}
                >
                    <List className="w-4 h-4 mr-2" /> List
                </Button>
                <Button 
                    variant={viewMode === 'calendar' ? 'secondary' : 'ghost'} 
                    size="sm" 
                    onClick={() => setViewMode('calendar')}
                >
                    <Calendar className="w-4 h-4 mr-2" /> Calendar
                </Button>
            </div>
            {isAdmin && (
                <Button onClick={() => setIsCreateOpen(true)} className="bg-primary hover:bg-emerald-800">
                    <Plus className="mr-2 h-4 w-4" /> Create Event
                </Button>
            )}
        </div>
      </div>

      {/* Filters Area */}
      <div className="flex gap-4 items-center bg-white p-4 rounded-xl border border-slate-100 shadow-card">
          <Filter className="w-4 h-4 text-gray-500" />
          <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[180px] bg-white">
                  <SelectValue placeholder="Filter by Type" />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="Meeting">Meeting</SelectItem>
                  <SelectItem value="General Assembly">General Assembly</SelectItem>
                  <SelectItem value="Thanksgiving">Thanksgiving</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
          </Select>
          {/* Add Date Range Picker here if library available, else simple inputs */}
      </div>

      {viewMode === 'list' ? (
          <DataTable 
            data={filteredEvents}
            isLoading={isLoading}
            columns={[
                { header: "Title", accessor: "title", render: (row) => <span className="font-semibold text-gray-900">{row.title}</span> },
                { header: "Type", accessor: "event_type", render: (row) => <span className="px-2 py-1 rounded-full bg-gray-100 text-xs font-medium">{row.event_type}</span> },
                { header: "Date & Time", accessor: "start_datetime", render: (row) => (
                    <div className="flex flex-col text-sm">
                        <span className="font-medium">{format(new Date(row.start_datetime), 'MMM d, yyyy')}</span>
                        <span className="text-gray-500">{format(new Date(row.start_datetime), 'h:mm a')}</span>
                    </div>
                )},
                { header: "Location", accessor: "location", render: (row) => (
                    <div className="flex items-center text-gray-600 text-sm">
                        <MapPin className="w-3 h-3 mr-1" /> {row.location}
                    </div>
                )},
                { header: "Attendance", accessor: "id", render: (row) => (
                    <span className="text-gray-500 text-sm italic">--</span> // Calculate % if we fetch attendance counts
                )},
                { header: "Host", accessor: "id", render: () => <span className="text-gray-400">-</span> }, // Placeholder
                { header: "", accessor: "actions", render: (row) => (
                    <Button variant="outline" size="sm" onClick={() => navigate(`/EventDetail?id=${row.id}&groupId=${groupId}`)}>
                        Manage
                    </Button>
                )}
            ]}
            emptyMessage="No events scheduled. Create a new event to gather your community."
            actionLabel={isAdmin ? "Create Event" : null}
            onAction={isAdmin ? () => setIsCreateOpen(true) : undefined}
          />
      ) : (
          <EventCalendar 
            events={filteredEvents} 
            onEventClick={(event) => navigate(`/EventDetail?id=${event.id}&groupId=${groupId}`)} 
          />
      )}

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>Create New Event</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2 col-span-2">
                        <Label>Event Title</Label>
                        <Input name="title" required placeholder="e.g. Monthly General Meeting" />
                    </div>
                    <div className="space-y-2">
                        <Label>Event Type</Label>
                        <Select name="event_type" defaultValue="Meeting">
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Meeting">Meeting</SelectItem>
                                <SelectItem value="General Assembly">General Assembly</SelectItem>
                                <SelectItem value="Thanksgiving">Thanksgiving</SelectItem>
                                <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Target Audience</Label>
                        <Select name="target_audience" defaultValue="all_members">
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all_members">All Members</SelectItem>
                                <SelectItem value="admins_only">Admins Only</SelectItem>
                                <SelectItem value="subgroup">Sub-group</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Start Date & Time</Label>
                        <Input name="start_datetime" type="datetime-local" required />
                    </div>
                    <div className="space-y-2">
                        <Label>End Date & Time</Label>
                        <Input name="end_datetime" type="datetime-local" required />
                    </div>
                    <div className="space-y-2 col-span-2">
                        <Label>Location</Label>
                        <Input name="location" placeholder="e.g. Community Hall or Zoom Link" />
                    </div>
                    <div className="space-y-2 col-span-2">
                        <Label>Description</Label>
                        <Textarea name="description" placeholder="Agenda or details..." />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 col-span-2">
                        <div className="space-y-2">
                            <Label>Recurrence</Label>
                            <Select name="recurrence" defaultValue="none">
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">One-time Event</SelectItem>
                                    <SelectItem value="daily">Daily</SelectItem>
                                    <SelectItem value="weekly">Weekly</SelectItem>
                                    <SelectItem value="monthly">Monthly</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Recurrence End Date</Label>
                            <Input name="recurrence_end" type="date" placeholder="Optional if recurring" />
                        </div>
                        <div className="space-y-2">
                            <Label>Max Attendees (0 for unlimited)</Label>
                            <Input name="max_attendees" type="number" min="0" defaultValue="0" />
                        </div>
                    </div>

                     <div className="space-y-2 col-span-2">
                        <Label>Host (Optional)</Label>
                        <Select name="host_membership_id">
                            <SelectTrigger><SelectValue placeholder="Select a host" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">No specific host</SelectItem>
                                {members?.map(m => (
                                    <SelectItem key={m.id} value={m.id}>{m.full_name || `Member ${m.id.substr(0,4)}`}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                
                <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center space-x-2">
                        <Switch name="is_mandatory" id="is_mandatory" />
                        <Label htmlFor="is_mandatory">Mandatory Attendance</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Switch name="allow_guests" id="allow_guests" />
                        <Label htmlFor="allow_guests">Allow Guests</Label>
                    </div>
                </div>

                <DialogFooter className="mt-4">
                    <Button type="submit">Create Event</Button>
                </DialogFooter>
            </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}