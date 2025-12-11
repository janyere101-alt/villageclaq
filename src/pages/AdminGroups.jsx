import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import { Eye, MoreHorizontal, Filter } from "lucide-react";

export default function AdminGroups() {
  const navigate = useNavigate();

  const { data: groups, isLoading } = useQuery({
    queryKey: ['admin-groups-list'],
    queryFn: () => base44.entities.Group.list(),
  });

  // Mock function to simulate getting subscription plan - 
  // in real app we'd fetch relations or map ids
  const getPlanName = () => ["Free", "Standard", "Premium"][Math.floor(Math.random() * 3)];
  const getMemberCount = () => Math.floor(Math.random() * 100) + 5;

  const groupsWithMeta = groups?.map(g => ({
    ...g,
    plan_name: getPlanName(),
    member_count: getMemberCount()
  })) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Groups Management</h1>
          <p className="text-gray-500">Monitor and manage all tenant communities.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Filter className="mr-2 h-4 w-4" />
            Filter
          </Button>
          <Button>Export CSV</Button>
        </div>
      </div>

      <DataTable 
        data={groupsWithMeta}
        isLoading={isLoading}
        searchPlaceholder="Search groups by name..."
        columns={[
          { header: "Group Name", accessor: "name", render: (row) => (
            <div className="flex flex-col">
              <span className="font-bold text-gray-900">{row.name}</span>
              <span className="text-xs text-gray-500">{row.slug}</span>
            </div>
          )},
          { header: "Type", accessor: "group_type" },
          { header: "Plan", accessor: "plan_name", render: (row) => <span className="font-medium text-indigo-600">{row.plan_name}</span> },
          { header: "Members", accessor: "member_count", render: (row) => <span className="text-gray-600">{row.member_count}</span> },
          { header: "Location", accessor: "country", render: (row) => <span>{row.city}, {row.country}</span> },
          { header: "Status", accessor: "status", render: (row) => <StatusBadge status={row.status} /> },
          { header: "Actions", accessor: "actions", render: (row) => (
            <Button variant="ghost" size="sm" onClick={() => navigate(`/AdminGroupDetail?id=${row.id}`)}>
              <Eye className="h-4 w-4 mr-1" /> Details
            </Button>
          )}
        ]}
        filters={[
          { key: 'status', label: 'Status', options: [{label: 'Active', value: 'active'}, {label: 'Suspended', value: 'suspended'}] },
          { key: 'group_type', label: 'Type', options: [
            {label: 'Njangi', value: 'Njangi'}, 
            {label: 'Alumni', value: 'Alumni Association'},
            {label: 'Church', value: 'Church Group'}
          ]}
        ]}
      />
    </div>
  );
}