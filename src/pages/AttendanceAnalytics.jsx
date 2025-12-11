import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, FileDown } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import { exportToCSV } from "@/components/utils/exportUtils";

export default function AttendanceAnalytics() {
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const navigate = useNavigate();
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // Fetch Member Attendance Stats
  const { data: memberStats, isLoading } = useQuery({
    queryKey: ['attendance-analytics-members', groupId, selectedYear],
    queryFn: async () => {
         const stats = await base44.entities.MemberAttendanceYearSummary.filter({ group_id: groupId, year: selectedYear });
         const members = await base44.entities.Membership.filter({ group_id: groupId });
         
         return stats.map(s => {
             const m = members.find(mem => mem.id === s.membership_id);
             return {
                 ...s,
                 member_name: m?.role_name === 'President' ? 'Admin User' : `Member ${s.membership_id.substr(0,4)}`,
                 role: m?.role_name,
             };
         });
    },
    enabled: !!groupId
  });

  const overview = React.useMemo(() => {
      if (!memberStats || memberStats.length === 0) return { avg: 0, low: 0 };
      const totalRate = memberStats.reduce((acc, curr) => acc + curr.attendance_rate, 0);
      const low = memberStats.filter(m => m.attendance_rate < 50).length;
      return {
          avg: Math.round(totalRate / memberStats.length),
          low
      };
  }, [memberStats]);

  const handleExport = () => {
      exportToCSV(memberStats, `Attendance_Analytics_${selectedYear}`);
  };

  return (
    <div className="space-y-6">
       <div className="flex items-center gap-4">
           <Button variant="ghost" onClick={() => navigate(`/Reports?groupId=${groupId}`)} className="pl-0">
               <ArrowLeft className="mr-2 h-4 w-4" /> Back to Reports
           </Button>
           <h1 className="text-2xl font-bold text-neutral-dark">Attendance Analytics</h1>
       </div>

       <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-100">
           <div className="flex items-center gap-4">
               <span className="text-sm font-medium text-slate-500">Filter Year:</span>
               <Select 
                    value={String(selectedYear)} 
                    onValueChange={(val) => setSelectedYear(parseInt(val))}
                >
                    <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                    <SelectContent>
                        {[0,1,2,3,4].map(i => {
                            const y = new Date().getFullYear() - i;
                            return <SelectItem key={y} value={String(y)}>{y}</SelectItem>;
                        })}
                    </SelectContent>
                </Select>
           </div>
           <Button variant="outline" onClick={handleExport}><FileDown className="mr-2 h-4 w-4" /> Export Report</Button>
       </div>

       <div className="grid md:grid-cols-2 gap-4">
           <Card className="bg-blue-50 border-blue-200">
               <CardContent className="p-4">
                   <div className="text-sm text-blue-700 font-bold">Average Attendance Rate</div>
                   <div className="text-2xl font-bold">{overview.avg}%</div>
               </CardContent>
           </Card>
           <Card className="bg-rose-50 border-rose-200">
               <CardContent className="p-4">
                   <div className="text-sm text-rose-700 font-bold">Members below 50%</div>
                   <div className="text-2xl font-bold">{overview.low}</div>
               </CardContent>
           </Card>
       </div>

       <Card>
           <CardHeader>
               <CardTitle>Member Attendance Details</CardTitle>
           </CardHeader>
           <CardContent>
               <DataTable 
                   data={memberStats || []}
                   isLoading={isLoading}
                   columns={[
                       { header: "Member", accessor: "member_name" },
                       { header: "Role", accessor: "role" },
                       { header: "Rate", accessor: "attendance_rate", render: r => <span className={r.attendance_rate < 50 ? "text-red-600 font-bold" : "text-green-600 font-bold"}>{r.attendance_rate}%</span> },
                       { header: "Expected", accessor: "events_expected" },
                       { header: "Attended", accessor: "events_attended" },
                       { header: "Absent", accessor: "events_absent" },
                       { header: "Excused", accessor: "events_excused" }
                   ]}
               />
           </CardContent>
       </Card>
    </div>
  );
}