import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';

export default function NotificationBell() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);

  useEffect(() => {
     base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['my-notifications', user?.id],
    queryFn: () => base44.entities.Notification.list({
        recipient_user_id: user.id,
        sort: { created_date: -1 },
        limit: 10
    }),
    enabled: !!user,
    refetchInterval: 30000 // Poll every 30s
  });

  const unreadCount = notifications?.filter(n => !n.is_read).length || 0;

  const markAsReadMutation = useMutation({
    mutationFn: (id) => base44.entities.Notification.update(id, { is_read: true }),
    onSuccess: () => {
        queryClient.invalidateQueries(['my-notifications']);
    }
  });

  const handleNotificationClick = (notification) => {
    if (!notification.is_read) {
        markAsReadMutation.mutate(notification.id);
    }
    setIsOpen(false);
    if (notification.link_url) {
        navigate(notification.link_url);
    }
  };

  const markAllRead = async () => {
    const unread = notifications?.filter(n => !n.is_read) || [];
    for (const n of unread) {
        await base44.entities.Notification.update(n.id, { is_read: true });
    }
    queryClient.invalidateQueries(['my-notifications']);
  };

  if (!user) return null;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5 text-gray-600" />
          {unreadCount > 0 && (
            <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="flex items-center justify-between p-4 border-b">
            <h4 className="font-semibold">Notifications</h4>
            {unreadCount > 0 && (
                <Button variant="ghost" size="xs" onClick={markAllRead} className="text-xs text-primary h-auto p-0 hover:bg-transparent">
                    Mark all read
                </Button>
            )}
        </div>
        <ScrollArea className="h-[300px]">
            {isLoading ? (
                <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
            ) : notifications?.length === 0 ? (
                <div className="p-4 text-center text-sm text-gray-500">No notifications</div>
            ) : (
                <div className="divide-y">
                    {notifications.map(notification => (
                        <div 
                            key={notification.id} 
                            onClick={() => handleNotificationClick(notification)}
                            className={`p-4 cursor-pointer hover:bg-gray-50 transition-colors ${!notification.is_read ? 'bg-blue-50/50' : ''}`}
                        >
                            <div className="flex justify-between items-start mb-1">
                                <h5 className={`text-sm ${!notification.is_read ? 'font-bold text-gray-900' : 'font-medium text-gray-700'}`}>
                                    {notification.title}
                                </h5>
                                {!notification.is_read && <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 shrink-0" />}
                            </div>
                            <p className="text-xs text-gray-500 line-clamp-2 mb-2">{notification.body}</p>
                            <span className="text-[10px] text-gray-400">
                                {formatDistanceToNow(new Date(notification.created_date || notification.sent_at), { addSuffix: true })}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </ScrollArea>
        <div className="p-2 border-t text-center">
            <Button variant="ghost" size="sm" className="w-full text-xs" onClick={() => { setIsOpen(false); navigate('/Notifications'); }}>
                View All
            </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}