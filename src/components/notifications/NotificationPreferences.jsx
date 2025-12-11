import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export default function NotificationPreferences({ membership }) {
    const [preferences, setPreferences] = useState(membership?.notification_preferences || {
        email_alerts: true,
        push_alerts: true,
        meeting_reminders: true,
        payment_due: true,
        announcements: true
    });

    const updateMutation = useMutation({
        mutationFn: (prefs) => base44.entities.Membership.update(membership.id, { notification_preferences: prefs }),
        onSuccess: () => toast.success("Preferences updated")
    });

    const handleToggle = (key) => {
        const newPrefs = { ...preferences, [key]: !preferences[key] };
        setPreferences(newPrefs);
        updateMutation.mutate(newPrefs);
    };

    if (!membership) return <div className="p-4 text-center text-slate-500">Loading preferences...</div>;

    return (
        <Card className="border-none shadow-none">
            <CardHeader className="px-0">
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Control which alerts you receive from this group.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 px-0">
                <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                        <Label className="text-base">Email Alerts</Label>
                        <p className="text-sm text-slate-500">Receive summaries and important updates via email.</p>
                    </div>
                    <Switch checked={preferences.email_alerts} onCheckedChange={() => handleToggle('email_alerts')} />
                </div>
                <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                        <Label className="text-base">Push Notifications</Label>
                        <p className="text-sm text-slate-500">Receive real-time alerts on your device.</p>
                    </div>
                    <Switch checked={preferences.push_alerts} onCheckedChange={() => handleToggle('push_alerts')} />
                </div>
                
                <div className="border-t border-slate-100 my-4"></div>
                <h3 className="font-semibold text-sm text-slate-900 mb-4">Alert Types</h3>

                <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                        <Label>Meeting Reminders</Label>
                        <p className="text-xs text-slate-500">Get notified 24h before events.</p>
                    </div>
                    <Switch checked={preferences.meeting_reminders} onCheckedChange={() => handleToggle('meeting_reminders')} />
                </div>
                <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                        <Label>Payment Due Dates</Label>
                        <p className="text-xs text-slate-500">Reminders when contributions are due.</p>
                    </div>
                    <Switch checked={preferences.payment_due} onCheckedChange={() => handleToggle('payment_due')} />
                </div>
                <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                        <Label>Announcements</Label>
                        <p className="text-xs text-slate-500">Important messages from group admins.</p>
                    </div>
                    <Switch checked={preferences.announcements} onCheckedChange={() => handleToggle('announcements')} />
                </div>
            </CardContent>
        </Card>
    );
}