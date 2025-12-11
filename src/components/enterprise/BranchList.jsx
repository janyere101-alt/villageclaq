import React from 'react';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MoreVertical, ExternalLink } from "lucide-react";
import DataTable from '@/components/ui/DataTable';
import { useNavigate } from 'react-router-dom';

export default function BranchList({ branches, isLoading }) {
    const navigate = useNavigate();

    const columns = [
        { 
            header: "Branch Name", 
            accessor: "name", 
            render: (row) => (
                <div>
                    <div className="font-medium text-neutral-dark">{row.name}</div>
                    <div className="text-xs text-slate-500">{row.slug}</div>
                </div>
            )
        },
        { header: "City", accessor: "city" },
        { header: "Region", accessor: "region" },
        { 
            header: "Status", 
            accessor: "status",
            render: (row) => (
                <Badge variant={row.status === 'active' ? 'default' : 'secondary'} className={row.status === 'active' ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100' : ''}>
                    {row.status}
                </Badge>
            ) 
        },
        {
            header: "Actions",
            accessor: "actions",
            render: (row) => (
                <div className="flex items-center gap-2">
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => navigate(`/Dashboard?groupId=${row.id}`)}
                        className="text-primary hover:text-primary hover:bg-primary-soft"
                    >
                        <ExternalLink className="w-4 h-4 mr-1" />
                        Dashboard
                    </Button>
                </div>
            )
        }
    ];

    return (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            <DataTable 
                data={branches || []}
                columns={columns}
                isLoading={isLoading}
                searchPlaceholder="Search branches..."
                emptyMessage="No branches found. Create your first branch to get started."
            />
        </div>
    );
}