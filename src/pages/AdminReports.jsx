import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend } from 'recharts';
import { Download, FileDown } from "lucide-react";
import { exportToCSV, exportToPDF } from '@/components/utils/exportUtils';
import DataTable from "@/components/ui/DataTable";

export default function AdminReports() {
  const { data: groups } = useQuery({
    queryKey: ['admin-all-groups'],
    queryFn: () => base44.entities.Group.list(),
  });

  const { data: users } = useQuery({
    queryKey: ['admin-all-users'],
    queryFn: () => base44.entities.User.list(), // Assuming available to super admin
  });

  // Fetch Payment Stats (Mocking mostly as listing ALL payments might be heavy, but for demo OK)
  const { data: payments } = useQuery({
      queryKey: ['admin-all-payments'],
      queryFn: async () => {
          // In real world, this would be an aggregation query
          // Simulating fetch
          return [
              { amount: 5000, date: '2023-01-15' },
              { amount: 7500, date: '2023-02-20' },
              { amount: 6200, date: '2023-03-10' },
          ]; 
      }
  });

  // Derived Stats
  const stats = {
      totalGroups: groups?.length || 0,
      totalUsers: users?.length || 0,
      totalContributions: 18700, // Mocked sum
      totalPayouts: 4200 // Mocked sum
  };

  const groupByPlan = groups?.reduce((acc, g) => {
     // Assuming plan info is linked or mocked. 
     // For demo, randomized plan if not present or check subscription
     // In real app, we would join with subscription table
     const plan = g.subscription_status === 'active' ? 'Premium' : 'Free'; 
     acc[plan] = (acc[plan] || 0) + 1;
     return acc;
  }, {}) || {};

  const groupByRegion = groups?.reduce((acc, g) => {
      const region = g.country || 'Unknown';
      acc[region] = (acc[region] || 0) + 1;
      return acc;
  }, {}) || {};

  const planData = Object.keys(groupByPlan).map(k => ({ name: k, value: groupByPlan[k] }));
  const regionData = Object.keys(groupByRegion).map(k => ({ name: k, value: groupByRegion[k] }));
  
  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

  // Mock Usage Stats
  const usageStats = [
      { month: 'Jan', groups: 120, users: 4500 },
      { month: 'Feb', groups: 135, users: 5100 },
      { month: 'Mar', groups: 150, users: 6200 },
      { month: 'Apr', groups: 165, users: 6800 },
      { month: 'May', groups: 190, users: 7500 },
      { month: 'Jun', groups: 210, users: 8200 },
  ];

  const handleExportGroups = () => {
      if (!groups) return;
      const data = groups.map(g => ({
          Name: g.name,
          Type: g.group_type,
          Country: g.country,
          Status: g.status,
          Created: g.created_date
      }));
      exportToCSV(data, 'Platform_Groups_Export');
  };

  const handleExportStats = () => {
      exportToCSV(usageStats, 'Platform_Usage_Stats');
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-neutral-dark">Platform Reports</h1>
          <p className="text-gray-500">System-wide analytics and performance metrics.</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" onClick={handleExportStats}>
              <FileDown className="mr-2 h-4 w-4" /> Export Stats (CSV)
            </Button>
            <Button variant="outline" onClick={handleExportGroups}>
              <FileDown className="mr-2 h-4 w-4" /> Export Groups (CSV)
            </Button>
            <Button variant="outline" onClick={() => exportToPDF('Platform Groups', [{header:'Name', dataKey:'Name'}, {header:'Country', dataKey:'Country'}], groups?.map(g => ({Name: g.name, Country: g.country})) || [], 'Platform_Groups')}>
              <FileDown className="mr-2 h-4 w-4" /> Export PDF
            </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-blue-50 border-blue-100">
              <CardContent className="p-6">
                  <p className="text-sm font-semibold text-blue-600 mb-1">Total Groups</p>
                  <p className="text-3xl font-bold text-neutral-dark">{stats.totalGroups}</p>
              </CardContent>
          </Card>
          <Card className="bg-purple-50 border-purple-100">
              <CardContent className="p-6">
                  <p className="text-sm font-semibold text-purple-600 mb-1">Total Users</p>
                  <p className="text-3xl font-bold text-neutral-dark">{stats.totalUsers}</p>
              </CardContent>
          </Card>
          <Card className="bg-emerald-50 border-emerald-100">
              <CardContent className="p-6">
                  <p className="text-sm font-semibold text-emerald-600 mb-1">Total Contributions</p>
                  <p className="text-3xl font-bold text-neutral-dark">${stats.totalContributions.toLocaleString()}</p>
              </CardContent>
          </Card>
          <Card className="bg-orange-50 border-orange-100">
              <CardContent className="p-6">
                  <p className="text-sm font-semibold text-orange-600 mb-1">Total Payouts</p>
                  <p className="text-3xl font-bold text-neutral-dark">${stats.totalPayouts.toLocaleString()}</p>
              </CardContent>
          </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Groups by Region</CardTitle>
            <CardDescription>Geographic distribution</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
               <PieChart>
                  <Pie data={regionData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} fill="#8884d8" paddingAngle={5} dataKey="value">
                    {regionData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
               </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Groups by Plan</CardTitle>
            <CardDescription>Subscription tier distribution</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={planData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]}>
                    {planData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
          <CardHeader>
              <CardTitle>Platform Growth</CardTitle>
              <CardDescription>Active groups and users over time</CardDescription>
          </CardHeader>
          <CardContent className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={usageStats}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="month" />
                      <YAxis yAxisId="left" />
                      <YAxis yAxisId="right" orientation="right" />
                      <Tooltip />
                      <Legend />
                      <Line yAxisId="left" type="monotone" dataKey="groups" stroke="#8884d8" name="Active Groups" strokeWidth={2} />
                      <Line yAxisId="right" type="monotone" dataKey="users" stroke="#82ca9d" name="Active Users" strokeWidth={2} />
                  </LineChart>
              </ResponsiveContainer>
          </CardContent>
      </Card>
    </div>
  );
}