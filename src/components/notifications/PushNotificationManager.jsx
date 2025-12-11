import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Bell, BellRing, Check } from "lucide-react";
import { toast } from "sonner";

export default function PushNotificationManager({ showButton = true }) {
    const [permission, setPermission] = useState(Notification.permission);
    const [isSubscribed, setIsSubscribed] = useState(false);

    useEffect(() => {
        // Check if already supported and permitted
        if ('Notification' in window && Notification.permission === 'granted') {
            setIsSubscribed(true);
        }
    }, []);

    const requestPermission = async () => {
        if (!('Notification' in window)) {
            toast.error("This browser does not support desktop notification");
            return;
        }

        try {
            const result = await Notification.requestPermission();
            setPermission(result);
            if (result === 'granted') {
                // In a real app, we would subscribe the user to a VAPID key here
                // const subscription = await swRegistration.pushManager.subscribe(...)
                // sendToBackend(subscription)
                setIsSubscribed(true);
                toast.success("Notifications enabled! You will now receive alerts.");
                
                // Test notification
                new Notification("VillageClaq", { body: "Push notifications are now active!" });
            } else {
                toast.error("Permission denied. Please enable notifications in your browser settings.");
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to request permission.");
        }
    };

    if (!showButton) return null;

    if (isSubscribed) {
        return (
            <Button variant="outline" className="text-green-600 border-green-200 bg-green-50" disabled>
                <Check className="w-4 h-4 mr-2" /> Push Notifications Active
            </Button>
        );
    }

    return (
        <Button onClick={requestPermission} variant="outline" className="border-slate-300">
            <BellRing className="w-4 h-4 mr-2" /> Enable Push Notifications
        </Button>
    );
}