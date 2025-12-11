import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { CheckCheck, Filter, Calendar } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import { format } from "date-fns";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { Settings } from "lucide-react";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import NotificationPreferences from "@/components/notifications/NotificationPreferences";

export default function NotificationsPage() {
    const queryClient = useQueryClient();
    const [user, setUser] = React.useState(null);
    const [currentMembership, setCurrentMembership] = useState(null);

    // Fetch primary membership to edit settings (Just picking first one for simplicity in this global view)
    // In a real app, user might have different settings per group, but here we likely want a global context or per-group.
    // The requirement says "Allow users to customize their notification preferences".
    // Since preferences are on Membership, it's per group.
    // We should probably let them select which group to edit or just use the first active one if they only have one.
    // Or better, fetch all memberships and let them pick?
    // For simplicity, let's assume they edit settings for the context they came from, or we show a dropdown.
    // Actually, let's just fetch the first membership for now to enable the UI.
    
    useQuery({
        queryKey: ['first-membership', user?.id],
        queryFn: async () => {
            if (!user) return null;
            const ms = await base44.entities.Membership.filter({ user_id: user.id }, {}, 1);
            if (ms.length > 0) setCurrentMembership(ms[0]);
            return ms[0];
        },
        enabled: !!user && !currentMembership
    });
    const [filters, setFilters] = useState({
        type: 'all',
        status: 'all',
        dateStart: '',
        dateEnd: ''
    });

    React.useEffect(() => {
        base44.auth.me().then(setUser).catch(() => {});
    }, []);

    // Construct query based on filters
    const query = React.useMemo(() => {
        if (!user) return null;
        const q = { recipient_user_id: user.id };
        
        if (filters.type !== 'all') {
            q.notification_type = filters.type;
        }
        
        if (filters.status !== 'all') {
            q.is_read = filters.status === 'read';
        }

        // Date range filtering (client-side or server-side depending on SDK support)
        // Assuming simple equality or client-side for this implementation if SDK doesn't support range query easily
        // Adding basic range support if SDK allows mongo-style
        if (filters.dateStart || filters.dateEnd) {
            q.created_date = {};
            if (filters.dateStart) q.created_date['$gte'] = new Date(filters.dateStart).toISOString();
            if (filters.dateEnd) q.created_date['$lte'] = new Date(filters.dateEnd).toISOString();
            if (Object.keys(q.created_date).length === 0) delete q.created_date;
        }

        return q;
    }, [user, filters]);

    const { data: notifications, isLoading } = useQuery({
        queryKey: ['all-notifications', user?.id, filters],
        queryFn: () => query ? base44.entities.Notification.filter(query, { created_date: -1 }, 50) : [],
        enabled: !!user
    });

    const markAsReadMutation = useMutation({
        mutationFn: async () => {
             const unread = notifications?.filter(n => !n.is_read) || [];
             // Bulk update if supported, else iterate
             await Promise.all(unread.map(n => base44.entities.Notification.update(n.id, { is_read: true })));
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['all-notifications']);
            queryClient.invalidateQueries(['my-notifications']);
        }
    });

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-neutral-dark">Notifications</h1>
                    <p className="text-gray-500">Stay updated with your group activities.</p>
                </div>
                <div className="flex gap-2">
                    {currentMembership && (
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline" size="icon" title="Preferences">
                                    <Settings className="h-4 w-4" />
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <NotificationPreferences membership={currentMembership} />
                            </DialogContent>
                        </Dialog>
                    )}
                    <Button variant="outline" onClick={() => markAsReadMutation.mutate()}>
                        <CheckCheck className="mr-2 h-4 w-4" /> Mark all as read
                    </Button>
                </div>
            </div>

            <div className="flex flex-wrap gap-4 bg-gray-50 p-4 rounded-lg border items-end">
                <div className="space-y-2">
                    <Label className="text-xs text-gray-500 uppercase">Type</Label>
                    <Select value={filters.type} onValueChange={(val) => handleFilterChange('type', val)}>
                        <SelectTrigger className="w-[180px] bg-white">
                            <SelectValue placeholder="All Types" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="contribution_due">Contribution Due</SelectItem>
                            <SelectItem value="meeting_reminder">Meeting Reminder</SelectItem>
                            <SelectItem value="claim_status_change">Claim Update</SelectItem>
                            <SelectItem value="event_created">New Event</SelectItem>
                            <SelectItem value="hosting_assignment">Hosting Duty</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <Label className="text-xs text-gray-500 uppercase">Status</Label>
                    <Select value={filters.status} onValueChange={(val) => handleFilterChange('status', val)}>
                        <SelectTrigger className="w-[150px] bg-white">
                            <SelectValue placeholder="All Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="unread">Unread</SelectItem>
                            <SelectItem value="read">Read</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-2">
                    <Label className="text-xs text-gray-500 uppercase">Date Range</Label>
                    <div className="flex items-center gap-2">
                        <Input 
                            type="date" 
                            className="bg-white w-[140px]" 
                            value={filters.dateStart}
                            onChange={(e) => handleFilterChange('dateStart', e.target.value)}
                        />
                        <span className="text-gray-400">-</span>
                        <Input 
                            type="date" 
                            className="bg-white w-[140px]" 
                            value={filters.dateEnd}
                            onChange={(e) => handleFilterChange('dateEnd', e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <DataTable 
                data={notifications || []}
                isLoading={isLoading}
                columns={[
                    { header: "Date", accessor: "created_date", render: (row) => format(new Date(row.created_date || row.sent_at), 'MMM d, h:mm a') },
                    { header: "Message", accessor: "title", render: (row) => (
                        <div className="max-w-xl">
                            <div className={`text-sm ${!row.is_read ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                                {row.title}
                            </div>
                            <div className="text-xs text-gray-500 mt-1 line-clamp-2">{row.body}</div>
                        </div>
                    )},
                    { header: "Type", accessor: "notification_type", render: (row) => (
                        <span className={`capitalize text-xs px-2 py-1 rounded-full font-medium ${
                            row.notification_type === 'contribution_due' ? 'bg-orange-100 text-orange-700' :
                            row.notification_type === 'meeting_reminder' ? 'bg-purple-100 text-purple-700' :
                            'bg-gray-100 text-gray-700'
                        }`}>
                            {row.notification_type?.replace(/_/g, ' ')}
                        </span>
                    )},
                    { header: "Status", accessor: "is_read", render: (row) => (
                        row.is_read ? 
                        <span className="text-gray-400 text-xs flex items-center"><CheckCheck className="w-3 h-3 mr-1"/> Read</span> : 
                        <span className="text-blue-600 text-xs font-bold bg-blue-50 px-2 py-1 rounded-full">New</span> 
                    )},
                    { header: "", accessor: "actions", render: (row) => (
                        row.link_url && (
                            <Button variant="ghost" size="sm" onClick={() => window.location.href = row.link_url}>
                                View
                            </Button>
                        )
                    )}
                ]}
            />
        </div>
    );
}