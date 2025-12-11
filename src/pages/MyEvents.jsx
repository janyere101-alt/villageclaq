import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar as CalendarIcon, MapPin, Clock, FileText, CheckCircle2, XCircle, HelpCircle } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import { format, isAfter, isBefore } from "date-fns";
import ReactMarkdown from 'react-markdown';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function MyEvents() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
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

  const { data: events, isLoading } = useQuery({
    queryKey: ['my-events-view', groupId],
    queryFn: () => base44.entities.Event.filter({ group_id: groupId }),
    enabled: !!groupId
  });

  const { data: attendance } = useQuery({
    queryKey: ['my-attendance', membership?.id],
    queryFn: () => base44.entities.EventAttendee.filter({ membership_id: membership.id }),
    enabled: !!membership
  });

  const [selectedEventMinutes, setSelectedEventMinutes] = useState(null);

  const getAttendanceStatus = (eventId) => {
      const record = attendance?.find(a => a.event_id === eventId);
      return record ? record.attendance_status : 'not_marked';
  };

  const upcomingEvents = events?.filter(e => isAfter(new Date(e.start_datetime), new Date())) || [];
  const pastEvents = events?.filter(e => isBefore(new Date(e.start_datetime), new Date())) || [];

  if (!groupId) return <div className="p-8 text-center">Please select a group.</div>;
  if (isMembershipLoading) return <div className="p-8 flex justify-center"><div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full"></div></div>;
  if (!membership) return <div className="p-8 text-center">Membership not found.</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-neutral-dark">Events & Attendance</h1>
      
      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList className="bg-white border mb-6">
          <TabsTrigger value="upcoming">Upcoming Events</TabsTrigger>
          <TabsTrigger value="past">Past Events</TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {upcomingEvents.length === 0 && <p className="text-gray-500 col-span-3 text-center py-12">No upcoming events scheduled.</p>}
                {upcomingEvents.map(event => (
                    <EventCard key={event.id} event={event} />
                ))}
            </div>
        </TabsContent>

        <TabsContent value="past">
             <div className="space-y-4">
                 {pastEvents.length === 0 && <p className="text-gray-500 text-center py-12">No past events history.</p>}
                 {pastEvents.map(event => (
                     <Card key={event.id}>
                         <CardContent className="p-4 flex flex-col md:flex-row justify-between items-center gap-4">
                             <div className="flex-1">
                                 <h3 className="font-bold text-lg">{event.title}</h3>
                                 <p className="text-sm text-gray-500">{format(new Date(event.start_datetime), 'PPP p')}</p>
                             </div>
                             <div className="flex items-center gap-4">
                                 <AttendanceStatusBadge status={getAttendanceStatus(event.id)} />
                                 {(event.minutes_visibility === 'all_members' || event.minutes_visibility === 'public') && (
                                     <Button variant="outline" size="sm" onClick={() => setSelectedEventMinutes(event)}>
                                         <FileText className="w-4 h-4 mr-2" /> Minutes
                                     </Button>
                                 )}
                             </div>
                         </CardContent>
                     </Card>
                 ))}
             </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!selectedEventMinutes} onOpenChange={(open) => !open && setSelectedEventMinutes(null)}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                  <DialogTitle>Minutes: {selectedEventMinutes?.title}</DialogTitle>
              </DialogHeader>
              <div className="prose prose-sm max-w-none mt-4">
                  {/* Mock minutes content if none exists on entity yet, or fetch it properly */}
                  <ReactMarkdown>
                      {selectedEventMinutes?.description || "No minutes recorded."} 
                  </ReactMarkdown>
                  <p className="text-xs text-gray-400 mt-8 italic">Minutes content would be fetched from a separate entity in a real implementation.</p>
              </div>
          </DialogContent>
      </Dialog>
    </div>
  );
}

function EventCard({ event }) {
    return (
        <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                    <div>
                         <p className="text-xs font-bold text-primary uppercase tracking-wide mb-1">{event.event_type}</p>
                         <CardTitle className="text-lg">{event.title}</CardTitle>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                        <CalendarIcon className="w-4 h-4 text-gray-400" />
                        {format(new Date(event.start_datetime), 'PPP')}
                    </div>
                    <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-gray-400" />
                        {format(new Date(event.start_datetime), 'p')}
                    </div>
                    <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        {event.location}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function AttendanceStatusBadge({ status }) {
    switch (status) {
        case 'present': return <span className="flex items-center gap-1 text-green-600 bg-green-50 px-3 py-1 rounded-full text-xs font-bold uppercase"><CheckCircle2 className="w-4 h-4"/> Present</span>;
        case 'absent': return <span className="flex items-center gap-1 text-red-600 bg-red-50 px-3 py-1 rounded-full text-xs font-bold uppercase"><XCircle className="w-4 h-4"/> Absent</span>;
        case 'excused': return <span className="flex items-center gap-1 text-amber-600 bg-amber-50 px-3 py-1 rounded-full text-xs font-bold uppercase"><HelpCircle className="w-4 h-4"/> Excused</span>;
        default: return <span className="text-gray-400 text-xs italic">Not marked</span>;
    }
}