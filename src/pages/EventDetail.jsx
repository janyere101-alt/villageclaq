import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, CheckCircle2, XCircle, HelpCircle, QrCode, ClipboardList, Maximize2, Search, X, UserPlus, Calendar as CalendarIcon } from "lucide-react";
import ReactQuill from 'react-quill';
import AddToCalendar from "@/components/events/AddToCalendar";
import { toast } from "sonner";
import 'react-quill/dist/quill.snow.css';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent } from "@/components/ui/dialog";

export default function EventDetail() {
  const [searchParams] = useSearchParams();
  const id = searchParams.get('id');
  const groupId = searchParams.get('groupId');
  const navigate = useNavigate();
  const [isAttendanceMode, setIsAttendanceMode] = useState(false);

  const { data: event, isLoading } = useQuery({
    queryKey: ['event', id],
    queryFn: () => base44.entities.Event.get(id),
    enabled: !!id
  });

  if (isLoading) return <div className="p-8">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate(`/Events?groupId=${groupId}`)} className="pl-0 text-gray-500 hover:text-gray-900">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to Events
          </Button>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start gap-4">
        <div>
             <h1 className="text-3xl font-bold text-neutral-dark">{event?.title}</h1>
             <div className="flex items-center gap-2 mt-1 text-gray-500">
                <span>{new Date(event?.start_datetime).toLocaleString()}</span>
                <span>•</span>
                <span>{event?.location}</span>
                {event?.is_mandatory && <span className="text-amber-600 font-semibold text-xs bg-amber-50 px-2 py-0.5 rounded ml-2">Mandatory</span>}
             </div>
        </div>
        <div className="flex flex-wrap gap-2 w-full md:w-auto">
           <AddToCalendar event={event} />
           <Button className="flex-1 md:flex-none bg-indigo-600 hover:bg-indigo-700 text-white shadow-md" onClick={() => setIsAttendanceMode(true)}>
             <ClipboardList className="mr-2 h-4 w-4" /> Attendance Mode
           </Button>
           <Button variant="outline" size="icon">
             <QrCode className="h-4 w-4" />
           </Button>
        </div>
      </div>

      {/* RSVP Section for Members */}
      <RSVPSection event={event} groupId={groupId} />

      <Tabs defaultValue="attendance" className="w-full">
        <TabsList className="bg-white border mb-6">
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="minutes">Minutes & Agenda</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
        </TabsList>

        <TabsContent value="attendance">
           <AttendanceList eventId={id} groupId={groupId} />
        </TabsContent>

        <TabsContent value="minutes">
           <MeetingMinutes eventId={id} event={event} />
        </TabsContent>
        
        <TabsContent value="details">
            <div className="bg-white p-6 rounded-lg border">
                <p className="text-gray-700 whitespace-pre-wrap">{event?.description || "No description provided."}</p>
            </div>
        </TabsContent>
      </Tabs>

      {/* Full Screen Attendance Mode Overlay */}
      {isAttendanceMode && (
          <div className="fixed inset-0 z-50 bg-white flex flex-col animate-in fade-in duration-200">
              <div className="p-4 border-b flex justify-between items-center bg-gray-50 shadow-sm">
                  <div>
                      <h2 className="text-lg font-bold">{event?.title}</h2>
                      <p className="text-xs text-gray-500">Attendance Mode</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setIsAttendanceMode(false)}>
                      <X className="w-6 h-6" />
                  </Button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 bg-gray-100">
                  <div className="max-w-3xl mx-auto">
                      <AttendanceList eventId={id} groupId={groupId} isMode={true} />
                  </div>
              </div>
          </div>
      )}
    </div>
  );
}

function RSVPSection({ event, groupId }) {
    const queryClient = useQueryClient();
    const [guestCount, setGuestCount] = useState(0);
    
    const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
    
    const { data: myMembership } = useQuery({
        queryKey: ['my-membership-event', groupId, user?.id],
        queryFn: async () => {
            if(!user) return null;
            const res = await base44.entities.Membership.filter({ user_id: user.id, group_id: groupId });
            return res[0];
        },
        enabled: !!user
    });

    const { data: myRsvp } = useQuery({
        queryKey: ['my-rsvp', event?.id, myMembership?.id],
        queryFn: async () => {
            if(!myMembership) return null;
            const res = await base44.entities.EventAttendee.filter({ event_id: event.id, membership_id: myMembership.id });
            return res[0];
        },
        enabled: !!event && !!myMembership
    });

    // Sync local guest state with remote
    React.useEffect(() => {
        if (myRsvp) setGuestCount(myRsvp.guest_count || 0);
    }, [myRsvp]);

    const { data: totalRsvps } = useQuery({
        queryKey: ['total-rsvps', event?.id],
        queryFn: async () => {
            if(!event) return 0;
            const all = await base44.entities.EventAttendee.filter({ event_id: event.id });
            // Sum 1 (member) + guest_count for all "yes" RSVPs
            return all.reduce((acc, curr) => {
                if (['present', 'rsvp_yes'].includes(curr.attendance_status)) {
                    return acc + 1 + (curr.guest_count || 0);
                }
                return acc;
            }, 0);
        },
        enabled: !!event
    });

    const rsvpMutation = useMutation({
        mutationFn: async (status) => {
            if (!myMembership) return;
            
            const myTotal = 1 + guestCount;
            const currentOccupancy = totalRsvps || 0;
            const myPreviousOccupancy = myRsvp && ['present', 'rsvp_yes'].includes(myRsvp.attendance_status) ? (1 + (myRsvp.guest_count || 0)) : 0;
            const newOccupancy = currentOccupancy - myPreviousOccupancy + (status === 'rsvp_yes' ? myTotal : 0);

            if (status === 'rsvp_yes' && event.max_attendees > 0 && newOccupancy > event.max_attendees) {
                throw new Error(`Event is full. Only ${event.max_attendees - (currentOccupancy - myPreviousOccupancy)} spots remaining.`);
            }

            const data = { 
                attendance_status: status, 
                guest_count: event.allow_guests ? guestCount : 0 
            };

            if (myRsvp) {
                return base44.entities.EventAttendee.update(myRsvp.id, data);
            } else {
                return base44.entities.EventAttendee.create({
                    event_id: event.id,
                    membership_id: myMembership.id,
                    check_in_method: 'manual',
                    ...data
                });
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['my-rsvp']);
            queryClient.invalidateQueries(['total-rsvps']);
            toast.success("RSVP updated");
        },
        onError: (err) => toast.error(err.message)
    });

    if (!myMembership) return null;

    const currentStatus = myRsvp?.attendance_status;
    const isFull = event?.max_attendees > 0 && (totalRsvps || 0) >= event.max_attendees;

    return (
        <Card className="bg-slate-50 border-dashed border-slate-200">
            <CardContent className="p-4 flex flex-col gap-4">
                <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                    <div>
                        <h3 className="font-semibold text-slate-900">Are you going?</h3>
                        <p className="text-sm text-slate-500">
                            {event?.max_attendees > 0 ? `${totalRsvps} / ${event.max_attendees} spots filled` : 'Open to all'}
                        </p>
                    </div>
                    
                    {event?.allow_guests && (
                        <div className="flex items-center gap-2">
                            <Label className="text-sm">Guests:</Label>
                            <Input 
                                type="number" 
                                min="0" 
                                max="10" 
                                className="w-16 h-9 bg-white" 
                                value={guestCount}
                                onChange={(e) => setGuestCount(parseInt(e.target.value) || 0)}
                            />
                        </div>
                    )}

                    <div className="flex gap-2">
                        <Button 
                            variant={currentStatus === 'rsvp_yes' ? 'default' : 'outline'} 
                            className={currentStatus === 'rsvp_yes' ? 'bg-green-600 hover:bg-green-700' : ''}
                            onClick={() => rsvpMutation.mutate('rsvp_yes')}
                            disabled={isFull && currentStatus !== 'rsvp_yes'}
                        >
                            <CheckCircle2 className="mr-2 h-4 w-4" /> {isFull && currentStatus !== 'rsvp_yes' ? 'Full' : 'Yes, I\'m going'}
                        </Button>
                        <Button 
                            variant={currentStatus === 'rsvp_no' ? 'default' : 'outline'}
                            className={currentStatus === 'rsvp_no' ? 'bg-slate-600' : ''} 
                            onClick={() => rsvpMutation.mutate('rsvp_no')}
                        >
                            <XCircle className="mr-2 h-4 w-4" /> No
                        </Button>
                        <Button 
                            variant={currentStatus === 'rsvp_maybe' ? 'default' : 'outline'} 
                            onClick={() => rsvpMutation.mutate('rsvp_maybe')}
                        >
                            <HelpCircle className="mr-2 h-4 w-4" /> Maybe
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function AttendanceList({ eventId, groupId, isMode = false }) {
    const [searchTerm, setSearchTerm] = useState('');
    const queryClient = useQueryClient();
    
    // Fetch members
    const { data: members } = useQuery({
        queryKey: ['group-members', groupId],
        queryFn: () => base44.entities.Membership.filter({ group_id: groupId })
    });
    
    // Fetch existing attendance
    const { data: attendanceRecords } = useQuery({
        queryKey: ['event-attendance', eventId],
        queryFn: () => base44.entities.EventAttendee.filter({ event_id: eventId })
    });

    // Create a map for quick lookup
    const attendanceMap = React.useMemo(() => {
        const map = {};
        attendanceRecords?.forEach(r => map[r.membership_id] = r);
        return map;
    }, [attendanceRecords]);

    const recordAttendanceMutation = useMutation({
        mutationFn: async ({ membershipId, status }) => {
            const existing = attendanceMap[membershipId];
            if (existing) {
                return base44.entities.EventAttendee.update(existing.id, { attendance_status: status });
            } else {
                return base44.entities.EventAttendee.create({
                    event_id: eventId,
                    membership_id: membershipId,
                    attendance_status: status,
                    check_in_time: new Date().toISOString(),
                    check_in_method: 'manual'
                });
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['event-attendance', eventId]);
        }
    });

    const filteredMembers = members?.filter(m => 
        m.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (m.full_name || `Member ${m.id.substr(0,4)}`).toLowerCase().includes(searchTerm.toLowerCase())
    ) || [];
    
    return (
        <div className="space-y-4">
             {/* Search */}
            <div className={`relative ${isMode ? 'sticky top-0 z-10 py-2 bg-gray-100' : ''}`}>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input 
                    placeholder="Search member..." 
                    className="pl-10 h-12 text-lg bg-white shadow-sm" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    autoFocus={isMode}
                />
            </div>

            <div className={`grid gap-3 ${isMode ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
                {filteredMembers.map(member => {
                    const record = attendanceMap[member.id];
                    const status = record?.attendance_status || 'absent'; // Default visual state (not saved unless clicked)
                    
                    return (
                        <div key={member.id} className={`bg-white p-4 rounded-xl border-2 transition-all shadow-sm ${
                            status === 'present' ? 'border-green-500 bg-green-50' : 
                            status === 'excused' ? 'border-amber-400 bg-amber-50' : 'border-gray-200'
                        }`}>
                            <div className="flex justify-between items-center mb-3">
                                 <div>
                                     <h4 className="font-bold text-gray-900 text-lg">{member.full_name || `Member ${member.id.substr(0,4)}`}</h4>
                                     <p className="text-xs text-gray-500 font-mono">{member.id.substr(0,8)}</p>
                                 </div>
                                 <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${
                                     status === 'present' ? 'bg-green-200 text-green-800' : 
                                     status === 'excused' ? 'bg-amber-200 text-amber-800' : 'bg-gray-100 text-gray-500'
                                 }`}>
                                     {status}
                                 </div>
                            </div>
                            
                            <div className="grid grid-cols-3 gap-2">
                                <Button 
                                    size="lg" 
                                    className={`h-12 text-base ${status === 'present' ? 'bg-green-600 hover:bg-green-700 text-white' : 'bg-white border-2 border-gray-200 text-gray-700 hover:bg-green-50 hover:border-green-300'}`}
                                    onClick={() => recordAttendanceMutation.mutate({ membershipId: member.id, status: 'present' })}
                                >
                                    Present
                                </Button>
                                <Button 
                                    size="lg" 
                                    className={`h-12 text-base ${status === 'excused' ? 'bg-amber-500 hover:bg-amber-600 text-white' : 'bg-white border-2 border-gray-200 text-gray-700 hover:bg-amber-50 hover:border-amber-300'}`}
                                    onClick={() => recordAttendanceMutation.mutate({ membershipId: member.id, status: 'excused' })}
                                >
                                    Excused
                                </Button>
                                <Button 
                                    size="lg" 
                                    variant="ghost"
                                    className="h-12 text-base text-gray-400 hover:text-red-500 hover:bg-red-50"
                                    onClick={() => recordAttendanceMutation.mutate({ membershipId: member.id, status: 'absent' })}
                                >
                                    Absent
                                </Button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function MeetingMinutes({ eventId, event }) {
    const queryClient = useQueryClient();
    
    // Fetch Minutes
    const { data: minutes } = useQuery({
        queryKey: ['event-minutes', eventId],
        queryFn: async () => {
             const res = await base44.entities.MeetingMinutes.filter({ event_id: eventId });
             return res[0] || { content_rich_text: '' };
        }
    });

    const [value, setValue] = useState(minutes?.content_rich_text || '');
    const [visibility, setVisibility] = useState(event?.minutes_visibility || 'admin_only');

    // Sync state when data loads
    React.useEffect(() => {
        if (minutes) {
            setValue(minutes.content_rich_text || '');
        }
        if (event) {
            setVisibility(event.minutes_visibility || 'admin_only');
        }
    }, [minutes, event]);

    const saveMutation = useMutation({
        mutationFn: async () => {
             // 1. Update Event Visibility
             await base44.entities.Event.update(eventId, { minutes_visibility: visibility });
             
             // 2. Create or Update Minutes
             const existing = await base44.entities.MeetingMinutes.filter({ event_id: eventId });
             if (existing.length > 0) {
                 await base44.entities.MeetingMinutes.update(existing[0].id, { content_rich_text: value });
             } else {
                 await base44.entities.MeetingMinutes.create({ 
                     event_id: eventId, 
                     content_rich_text: value,
                     recorded_by_membership_id: 'admin' // Mocked
                 });
             }
        },
        onSuccess: () => {
             alert("Minutes saved successfully!"); // Simple feedback
             queryClient.invalidateQueries(['event-minutes', eventId]);
             queryClient.invalidateQueries(['event', eventId]);
        }
    });

    return (
        <Card>
            <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <CardTitle>Meeting Minutes</CardTitle>
                <div className="flex items-center gap-2">
                    <Label className="text-xs text-gray-500 uppercase whitespace-nowrap">Visible to:</Label>
                    <Select value={visibility} onValueChange={setVisibility}>
                        <SelectTrigger className="w-[180px] h-9">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="admin_only">Admins Only</SelectItem>
                            <SelectItem value="all_members">All Members</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-4">
                    <div className="bg-blue-50 p-4 rounded-md text-sm text-blue-700 mb-2">
                        <h5 className="font-bold mb-1">Agenda & Notes</h5>
                        <p>Use this editor to record the meeting agenda, key discussions, and decisions made.</p>
                    </div>
                    
                    <div className="h-[400px] mb-12">
                         <ReactQuill theme="snow" value={value} onChange={setValue} className="h-full" />
                    </div>
                    
                    <div className="flex flex-col sm:flex-row justify-between items-center border-t pt-6 gap-4">
                        <div className="w-full sm:w-auto">
                             <Label className="mb-2 block text-sm">Attachments</Label>
                             <Input type="file" multiple className="w-full" disabled />
                             <p className="text-xs text-gray-400 mt-1">File upload coming soon.</p>
                        </div>
                        <Button className="w-full sm:w-auto bg-primary hover:bg-emerald-800" onClick={() => saveMutation.mutate()}>
                            Save & Publish
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}