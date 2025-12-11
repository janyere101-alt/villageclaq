import React from 'react';
import { Button } from "@/components/ui/button";
import { CalendarPlus, Download, ExternalLink } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export default function AddToCalendar({ event }) {
    if (!event) return null;

    const formatDate = (dateStr) => {
        return new Date(dateStr).toISOString().replace(/-|:|\.\d\d\d/g,"");
    };

    const getEventDetails = () => {
        return {
            title: event.title,
            description: event.description || '',
            location: event.location || '',
            start: formatDate(event.start_datetime),
            end: formatDate(event.end_datetime),
            rawStart: new Date(event.start_datetime),
            rawEnd: new Date(event.end_datetime)
        };
    };

    const handleGoogle = () => {
        const { title, description, location, start, end } = getEventDetails();
        const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${start}/${end}&details=${encodeURIComponent(description)}&location=${encodeURIComponent(location)}`;
        window.open(url, '_blank');
    };

    const handleOutlook = () => {
        const { title, description, location, rawStart, rawEnd } = getEventDetails();
        const url = new URL("https://outlook.live.com/calendar/0/deeplink/compose");
        url.searchParams.append("subject", title);
        url.searchParams.append("body", description);
        url.searchParams.append("location", location);
        url.searchParams.append("startdt", rawStart.toISOString());
        url.searchParams.append("enddt", rawEnd.toISOString());
        url.searchParams.append("path", "/calendar/action/compose&rru=addevent");
        window.open(url.toString(), '_blank');
    };

    const handleICS = () => {
        const { title, description, location, start, end } = getEventDetails();
        const icsContent = [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//VillageClaq//NONSGML Event//EN',
            'BEGIN:VEVENT',
            `DTSTART:${start}`,
            `DTEND:${end}`,
            `SUMMARY:${title}`,
            `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
            `LOCATION:${location}`,
            'END:VEVENT',
            'END:VCALENDAR'
        ].join('\r\n');

        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = `${title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.ics`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                    <CalendarPlus className="w-4 h-4" /> Add to Calendar
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleGoogle} className="cursor-pointer">
                    <ExternalLink className="mr-2 h-4 w-4 text-blue-500" /> Google Calendar
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleOutlook} className="cursor-pointer">
                    <ExternalLink className="mr-2 h-4 w-4 text-blue-400" /> Outlook.com
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleICS} className="cursor-pointer">
                    <Download className="mr-2 h-4 w-4 text-gray-500" /> Download .ICS File
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}