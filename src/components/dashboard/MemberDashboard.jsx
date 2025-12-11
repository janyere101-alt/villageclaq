import React from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wallet, HeartHandshake, Calendar, Users, ArrowRight, BellRing } from "lucide-react";
import { format } from 'date-fns';

export default function MemberDashboard({ groupId, membership }) {
  const navigate = useNavigate();
  const currentYear = new Date().getFullYear();

  // --- Data Fetching ---

  const { data: obligations } = useQuery({
    queryKey: ['my-obligations', membership.id],
    queryFn: () => base44.entities.ContributionObligation.filter({ membership_id: membership.id }),
    enabled: !!membership.id
  });

  const { data: payments } = useQuery({
    queryKey: ['my-payments', membership.id],
    queryFn: () => base44.entities.ContributionPayment.filter({ membership_id: membership.id }),
    enabled: !!membership.id
  });

  const { data: enrollments } = useQuery({
    queryKey: ['my-enrollments', membership.id],
    queryFn: () => base44.entities.ReliefEnrollment.filter({ membership_id: membership.id }),
    enabled: !!membership.id
  });

  const { data: events } = useQuery({
    queryKey: ['group-events', groupId],
    queryFn: () => base44.entities.Event.filter({ group_id: groupId }), 
    enabled: !!groupId
  });

  // --- Calculations ---

  const outstandingDues = obligations?.reduce((sum, o) => {
      if (o.status !== 'paid') return sum + (o.expected_amount || 0);
      return sum;
  }, 0) || 0;

  const contributionsThisYear = payments?.reduce((sum, p) => {
      // Only count confirmed payments (or legacy records without confirmation status)
      const isConfirmed = !p.confirmation_status || p.confirmation_status === 'confirmed';
      if (isConfirmed && new Date(p.payment_date).getFullYear() === currentYear) {
          return sum + (p.amount || 0);
      }
      return sum;
  }, 0) || 0;

  const activeReliefPlans = enrollments?.filter(e => e.status === 'eligible' || e.status === 'pending').length || 0;

  const nextMeeting = events
      ?.filter(e => new Date(e.start_datetime) > new Date())
      .sort((a, b) => new Date(a.start_datetime) - new Date(b.start_datetime))[0];

  // --- Render ---

  // Get group name from context or fetch - for now mock or simple
  // In a real app we would have the group object passed down
  
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
       <div className="mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-neutral-dark mb-2">My Dashboard</h2>
          <p className="text-slate-500">Your contributions, meetings and relief status in this group.</p>
       </div>

       {/* Cards */}
       <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatsCard 
             title="My Outstanding Dues" 
             value={`$${outstandingDues.toLocaleString()}`} 
             icon={BellRing} 
             color="bg-amber-50 text-amber-600"
          />
          <StatsCard 
             title="Contributions YTD" 
             value={`$${contributionsThisYear.toLocaleString()}`} 
             icon={Wallet} 
             color="bg-emerald-50 text-emerald-600"
          />
          <StatsCard 
             title="Active Relief Plans" 
             value={activeReliefPlans} 
             icon={HeartHandshake} 
             color="bg-blue-50 text-blue-600"
          />
          <StatsCard 
             title="Next Meeting" 
             value={nextMeeting ? format(new Date(nextMeeting.start_datetime), 'MMM d') : 'None'} 
             subtext={nextMeeting ? format(new Date(nextMeeting.start_datetime), 'h:mm a') : ''}
             icon={Calendar} 
             color="bg-purple-50 text-purple-600"
          />
       </div>

       {/* Tabs */}
       <div className="grid lg:grid-cols-2 gap-8">
           {/* Left Panel: My Contributions */}
           <Card className="shadow-card border-slate-100 h-full">
              <CardHeader>
                 <CardTitle className="text-lg">My Contributions</CardTitle>
                 <p className="text-sm text-slate-500">You have paid <span className="font-bold text-primary">${contributionsThisYear}</span> this year.</p>
              </CardHeader>
              <CardContent>
                 {payments?.length > 0 ? (
                     <div className="space-y-4 mb-6">
                         {payments.slice(0, 5).map(p => (
                             <div key={p.id} className="flex justify-between items-center border-b border-slate-50 pb-3 last:border-0 last:pb-0">
                                 <div>
                                     <p className="font-medium text-neutral-dark">${p.amount}</p>
                                     <p className="text-xs text-slate-400">{format(new Date(p.payment_date), 'MMM d, yyyy')}</p>
                                 </div>
                                 <Badge variant="outline" className={`uppercase text-[10px] ${(!p.confirmation_status || p.confirmation_status === 'confirmed') ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : p.confirmation_status === 'rejected' ? 'bg-red-50 text-red-700 border-red-100' : 'bg-yellow-50 text-yellow-700 border-yellow-100'}`}>
                                     {p.confirmation_status || 'Confirmed'}
                                 </Badge>
                             </div>
                         ))}
                     </div>
                 ) : (
                     <p className="text-slate-400 mb-6 text-sm italic">No contributions recorded yet.</p>
                 )}
                 <Button onClick={() => navigate(`/MyContributions?groupId=${groupId}`)} variant="outline" className="w-full border-slate-200 text-slate-600 hover:text-primary hover:bg-primary-soft">
                    View All Payments
                 </Button>
              </CardContent>
           </Card>

           {/* Right Panel: My Upcoming Meetings */}
           <Card className="shadow-card border-slate-100 h-full">
              <CardHeader>
                 <CardTitle className="text-lg">My Upcoming Meetings</CardTitle>
              </CardHeader>
              <CardContent>
                 {nextMeeting ? (
                     <div className="bg-purple-50 p-5 rounded-xl mb-6 border border-purple-100">
                         <div className="flex justify-between items-start">
                             <div>
                                 <h4 className="font-bold text-purple-900 text-lg">{nextMeeting.title}</h4>
                                 <p className="text-sm text-purple-700 font-medium mt-1">{format(new Date(nextMeeting.start_datetime), 'EEEE, MMMM d, yyyy • p')}</p>
                                 <div className="flex items-center gap-1 text-sm text-purple-600 mt-3">
                                     <Users className="w-4 h-4"/>
                                     <span>{nextMeeting.location}</span>
                                 </div>
                             </div>
                             <div className="bg-white px-3 py-1 rounded text-xs font-bold text-purple-600 shadow-sm border border-purple-100 uppercase">
                                 Next
                             </div>
                         </div>
                     </div>
                 ) : (
                     <p className="text-slate-400 mb-6 text-sm italic">No upcoming events scheduled.</p>
                 )}
                 <Button onClick={() => navigate(`/MyEvents?groupId=${groupId}`)} variant="outline" className="w-full border-slate-200 text-slate-600 hover:text-primary hover:bg-primary-soft">
                    View Calendar & Attendance
                 </Button>
              </CardContent>
           </Card>
       </div>

       {/* Secondary Sections */}
       <div className="grid md:grid-cols-2 gap-8">
           {/* Relief Plans */}
           <div className="bg-white rounded-xl shadow-card border border-slate-100 p-6">
               <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-neutral-dark text-lg">My Relief Plans & Claims</h3>
                  <HeartHandshake className="w-5 h-5 text-slate-300" />
               </div>
               <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                  You are enrolled in <span className="font-bold text-neutral-dark">{enrollments?.length || 0}</span> active plans. 
                  Use this section to check eligibility or submit a claim.
               </p>
               <Button onClick={() => navigate(`/MyRelief?groupId=${groupId}`)} variant="outline" className="w-full">
                  Manage Relief Plans
               </Button>
           </div>

           {/* Family Members */}
           <div className="bg-white rounded-xl shadow-card border border-slate-100 p-6">
               <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-neutral-dark text-lg">My Family Members</h3>
                  <Users className="w-5 h-5 text-slate-300" />
               </div>
               <p className="text-sm text-slate-500 mb-6 leading-relaxed">
                  Add spouse, children or parents to your profile for relief plan coverage and accurate census.
               </p>
               <Button onClick={() => navigate(`/MyFamily?groupId=${groupId}`)} variant="outline" className="w-full">
                  Manage Family
               </Button>
           </div>
       </div>

    </div>
  );
}

function StatsCard({ title, value, subtext, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-xl p-6 border border-slate-100 shadow-card transition-all hover:translate-y-[-2px] hover:shadow-lg">
      <div className="flex justify-between items-start mb-4">
        <div>
           <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
           <div className="text-3xl font-bold text-neutral-dark tracking-tight">{value}</div>
        </div>
        <div className={`p-2.5 rounded-lg ${color} bg-opacity-10`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {subtext && <p className="text-xs text-muted-foreground font-medium mt-1">{subtext}</p>}
    </div>
  );
}