import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import DataTable from "@/components/ui/DataTable";
import { format } from 'date-fns';
import { Badge } from "@/components/ui/badge";
import { Search } from "lucide-react";

export default function AuditLogViewer({ groupId }) {
    // In a real app, we might need pagination or date filtering on the backend
    const { data: logs, isLoading } = useQuery({
        queryKey: ['audit-logs', groupId],
        queryFn: () => base44.entities.AuditLog.filter({ group_id: groupId }, { created_at: -1 }, 100), // Last 100 logs
        enabled: !!groupId
    });

    const { data: members } = useQuery({
        queryKey: ['group-members-map', groupId],
        queryFn: () => base44.entities.Membership.filter({ group_id: groupId }),
        enabled: !!groupId
    });

    const getActorName = (membershipId) => {
        const member = members?.find(m => m.id === membershipId);
        // Assuming we might populate name differently, or using a known field
        // In Members.js we used a mock name generator if name wasn't on entity.
        // Let's assume user.full_name or similar if joined, but here we just have Membership.
        // We'll use the ID or role for now if name is missing.
        // In a real scenario, we'd fetch User entities for these memberships.
        return member ? (member.role_name || 'Member') : 'Unknown';
    };

    const columns = [
        { 
            header: "Time", 
            accessor: "created_at", 
            render: (row) => <span className="text-xs text-slate-500">{format(new Date(row.created_at), 'MMM d, HH:mm')}</span> 
        },
        { 
            header: "Actor", 
            accessor: "actor_membership_id", 
            render: (row) => <span className="font-medium text-sm">{getActorName(row.actor_membership_id)}</span> 
        },
        { 
            header: "Action", 
            accessor: "action", 
            render: (row) => <Badge variant="outline" className="text-xs">{row.action}</Badge> 
        },
        { 
            header: "Target", 
            accessor: "target_entity",
            render: (row) => <span className="text-xs text-slate-600">{row.target_entity} {row.target_id && `(${row.target_id.substr(0,4)})`}</span>
        },
        { 
            header: "Details", 
            accessor: "details", 
            render: (row) => (
                <div className="max-w-[300px] truncate text-xs text-slate-500" title={row.details}>
                    {row.details}
                </div>
            ) 
        },
    ];

    return (
        <Card className="shadow-none border-slate-200">
            <CardHeader className="pb-2">
                <CardTitle className="text-lg">Audit Logs</CardTitle>
            </CardHeader>
            <CardContent>
                <DataTable 
                    data={logs || []}
                    isLoading={isLoading}
                    columns={columns}
                    searchPlaceholder="Search logs..."
                />
            </CardContent>
        </Card>
    );
}