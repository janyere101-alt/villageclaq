import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Save, Trash2, RefreshCw, Download, User, Globe, Moon, Sun } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import { toast } from "sonner";
import { formatCurrency } from '@/components/utils/currencyUtils';
import NotificationPreferences from '@/components/notifications/NotificationPreferences';
import { Switch } from "@/components/ui/switch";

export default function Settings() {
  const { data: user } = useQuery({ queryKey: ['me'], queryFn: () => base44.auth.me() });
  const { data: memberships } = useQuery({
      queryKey: ['my-memberships', user?.id],
      queryFn: () => base44.entities.Membership.filter({ user_id: user.id }),
      enabled: !!user
  });
  
  const [selectedGroupId, setSelectedGroupId] = React.useState(null);
  
  React.useEffect(() => {
      if (memberships && memberships.length > 0 && !selectedGroupId) {
          setSelectedGroupId(memberships[0].group_id);
      }
  }, [memberships, selectedGroupId]);
  
  const currentMembership = memberships?.find(m => m.group_id === selectedGroupId);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-neutral-dark">Platform Settings</h1>
      <Tabs defaultValue="notifications" className="w-full">
        <TabsList>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="currency">Currency & Localization</TabsTrigger>
          <TabsTrigger value="general">General</TabsTrigger>
        </TabsList>
        
        <TabsContent value="notifications">
           <Card>
              <CardHeader>
                  <CardTitle>Notification Preferences</CardTitle>
                  <CardDescription>Manage how you receive alerts from your groups</CardDescription>
                  {memberships && memberships.length > 1 && (
                      <Select value={selectedGroupId || ''} onValueChange={setSelectedGroupId}>
                          <SelectTrigger className="w-64 mt-2">
                              <SelectValue placeholder="Select group" />
                          </SelectTrigger>
                          <SelectContent>
                              {memberships.map(m => (
                                  <SelectItem key={m.group_id} value={m.group_id}>
                                      Group {m.group_id.substring(0, 8)}
                                  </SelectItem>
                              ))}
                          </SelectContent>
                      </Select>
                  )}
              </CardHeader>
              <CardContent>
                  {!memberships ? (
                      <div className="text-center text-slate-500 py-8 flex items-center justify-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Loading preferences...
                      </div>
                  ) : memberships.length === 0 ? (
                      <div className="text-center py-12 space-y-4">
                          <p className="text-slate-500">You haven't joined any groups yet.</p>
                          <Button onClick={() => window.location.href = '/CreateGroup'} className="bg-primary hover:bg-emerald-800">
                              Create Your First Group
                          </Button>
                      </div>
                  ) : currentMembership ? (
                      <NotificationPreferences membership={currentMembership} />
                  ) : (
                      <div className="text-center text-slate-500 py-8">Select a group to manage preferences</div>
                  )}
              </CardContent>
           </Card>
        </TabsContent>
        
        <TabsContent value="currency">
           <ExchangeRateSettings />
        </TabsContent>
        
        <TabsContent value="general">
           <GeneralSettings user={user} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ExchangeRateSettings() {
    const queryClient = useQueryClient();
    const [isAdding, setIsAdding] = useState(false);
    const [newRate, setNewRate] = useState({ target_currency: '', rate: '' });
    const [isSyncing, setIsSyncing] = useState(false);

    const { data: rates, isLoading } = useQuery({
        queryKey: ['exchange-rates'],
        queryFn: () => base44.entities.ExchangeRate.list(),
    });

    const createMutation = useMutation({
        mutationFn: (data) => base44.entities.ExchangeRate.create({
            ...data,
            base_currency: 'USD',
            updated_at: new Date().toISOString(),
            rate: parseFloat(data.rate)
        }),
        onSuccess: () => {
            queryClient.invalidateQueries(['exchange-rates']);
            setIsAdding(false);
            setNewRate({ target_currency: '', rate: '' });
            toast.success("Rate added successfully");
        }
    });

    const updateRateMutation = useMutation({
        mutationFn: async (updates) => {
            const existingRates = await base44.entities.ExchangeRate.list();
            const promises = updates.map(async (up) => {
                const existing = existingRates.find(r => r.target_currency === up.target_currency);
                if (existing) {
                    return base44.entities.ExchangeRate.update(existing.id, {
                        rate: up.rate,
                        updated_at: new Date().toISOString()
                    });
                } else {
                    return base44.entities.ExchangeRate.create({
                        base_currency: 'USD',
                        target_currency: up.target_currency,
                        rate: up.rate,
                        updated_at: new Date().toISOString()
                    });
                }
            });
            return Promise.all(promises);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['exchange-rates']);
            toast.success("Rates synchronized successfully");
            setIsSyncing(false);
        },
        onError: () => {
            toast.error("Failed to sync rates");
            setIsSyncing(false);
        }
    });

    const handleSync = async () => {
        setIsSyncing(true);
        try {
            const res = await fetch('https://open.er-api.com/v6/latest/USD');
            const data = await res.json();
            if (data && data.rates) {
                const targetCurrencies = ['XAF', 'CAD', 'NGN', 'EUR', 'GBP', 'GHS', 'KES', 'ZAR'];
                const updates = targetCurrencies.map(curr => ({
                    target_currency: curr,
                    rate: data.rates[curr]
                })).filter(u => u.rate !== undefined);
                updateRateMutation.mutate(updates);
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to fetch live rates");
            setIsSyncing(false);
        }
    };

    const updateMutation = useMutation({
        mutationFn: ({ id, rate }) => base44.entities.ExchangeRate.update(id, {
            rate: parseFloat(rate),
            updated_at: new Date().toISOString()
        }),
        onSuccess: () => {
            queryClient.invalidateQueries(['exchange-rates']);
            toast.success("Rate updated successfully");
        }
    });

    const deleteMutation = useMutation({
        mutationFn: (id) => base44.entities.ExchangeRate.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries(['exchange-rates']);
            toast.success("Rate deleted");
        }
    });

    const handleUpdate = (id, newRateVal) => {
        updateMutation.mutate({ id, rate: newRateVal });
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Exchange Rates</CardTitle>
                <CardDescription>
                    Define approximate exchange rates for 1 USD. These are used for display purposes on the pricing page.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex justify-end gap-2">
                    <Button onClick={handleSync} variant="default" size="sm" disabled={isSyncing} className="bg-emerald-600 hover:bg-emerald-700">
                        {isSyncing ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                        Sync Live Rates
                    </Button>
                    <Button onClick={() => setIsAdding(!isAdding)} variant="outline" size="sm">
                        {isAdding ? 'Cancel' : 'Add Manual Rate'}
                    </Button>
                </div>

                {isAdding && (
                    <div className="bg-slate-50 p-4 rounded-lg border flex items-end gap-4 animate-in fade-in">
                        <div className="space-y-2 flex-1">
                            <Label>Target Currency (ISO Code)</Label>
                            <Input 
                                placeholder="e.g. CAD" 
                                value={newRate.target_currency} 
                                onChange={e => setNewRate({...newRate, target_currency: e.target.value.toUpperCase()})}
                            />
                        </div>
                        <div className="space-y-2 flex-1">
                            <Label>Rate (1 USD = ?)</Label>
                            <Input 
                                type="number" 
                                placeholder="e.g. 1.35" 
                                value={newRate.rate} 
                                onChange={e => setNewRate({...newRate, rate: e.target.value})}
                            />
                        </div>
                        <Button 
                            onClick={() => createMutation.mutate(newRate)}
                            disabled={!newRate.target_currency || !newRate.rate || createMutation.isPending}
                        >
                            {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                            Save
                        </Button>
                    </div>
                )}

                <DataTable 
                    data={rates || []}
                    isLoading={isLoading}
                    columns={[
                        { header: "Currency", accessor: "target_currency", render: (row) => (
                            <div className="font-bold flex items-center gap-2">
                                <span className="bg-slate-100 px-2 py-1 rounded text-xs">{row.target_currency}</span>
                            </div>
                        )},
                        { header: "Rate (1 USD =)", accessor: "rate", render: (row) => (
                            <div className="flex items-center gap-2">
                                <Input 
                                    className="w-32 h-8" 
                                    defaultValue={row.rate} 
                                    onBlur={(e) => {
                                        if (parseFloat(e.target.value) !== row.rate) {
                                            handleUpdate(row.id, e.target.value);
                                        }
                                    }}
                                />
                            </div>
                        )},
                        { header: "Last Updated", accessor: "updated_at", render: (row) => (
                            <span className="text-xs text-slate-500">{row.updated_at ? new Date(row.updated_at).toLocaleDateString() : '-'}</span>
                        )},
                        { header: "Actions", accessor: "id", render: (row) => (
                             <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(row.id)} className="text-red-400 hover:text-red-600">
                                 <Trash2 className="w-4 h-4" />
                             </Button>
                        )}
                    ]}
                />
            </CardContent>
        </Card>
    );
}

function GeneralSettings({ user }) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = React.useState({
        full_name: user?.full_name || '',
        email: user?.email || ''
    });
    const [theme, setTheme] = React.useState(() => {
        return localStorage.getItem('theme') || 'light';
    });

    React.useEffect(() => {
        // Apply theme to document
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
        localStorage.setItem('theme', theme);
    }, [theme]);

    const updateUserMutation = useMutation({
        mutationFn: (data) => base44.auth.updateMe(data),
        onSuccess: () => {
            queryClient.invalidateQueries(['me']);
            toast.success("Profile updated successfully");
        }
    });

    const handleExportData = async () => {
        try {
            const memberships = await base44.entities.Membership.filter({ user_id: user.id });
            
            // Convert to CSV format
            let csvContent = "Account Information\n";
            csvContent += "Email,Full Name,Export Date\n";
            csvContent += `"${user.email}","${user.full_name || ''}","${new Date().toISOString()}"\n\n`;
            
            csvContent += "Memberships\n";
            csvContent += "Group ID,Role,Status,Join Date\n";
            memberships.forEach(m => {
                csvContent += `"${m.group_id}","${m.role_name || ''}","${m.membership_status || ''}","${m.join_date || ''}"\n`;
            });
            
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `villageclaq-data-${Date.now()}.csv`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();
            toast.success("Data exported successfully");
        } catch (error) {
            toast.error("Failed to export data");
        }
    };

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <User className="w-5 h-5 text-primary" />
                        Account Information
                    </CardTitle>
                    <CardDescription>Your basic account details</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label>Full Name</Label>
                        <Input 
                            value={formData.full_name}
                            onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Email Address</Label>
                        <Input value={formData.email} disabled className="bg-slate-50" />
                        <p className="text-xs text-slate-500">Email address cannot be changed</p>
                    </div>
                    <div className="flex justify-end">
                        <Button 
                            onClick={() => updateUserMutation.mutate({ full_name: formData.full_name })}
                            disabled={updateUserMutation.isPending || formData.full_name === user?.full_name}
                            className="bg-primary hover:bg-emerald-800"
                        >
                            {updateUserMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Save Changes
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Globe className="w-5 h-5 text-primary" />
                        Preferences
                    </CardTitle>
                    <CardDescription>Customize your experience</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-slate-50 rounded-md">
                                {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                            </div>
                            <div>
                                <p className="font-medium text-neutral-dark">Dark Mode</p>
                                <p className="text-sm text-slate-500">Toggle dark theme</p>
                            </div>
                        </div>
                        <Switch 
                            checked={theme === 'dark'}
                            onCheckedChange={(checked) => {
                                setTheme(checked ? 'dark' : 'light');
                                toast.info("Theme preference saved");
                            }}
                        />
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Download className="w-5 h-5 text-primary" />
                        Data Management
                    </CardTitle>
                    <CardDescription>Export or manage your data</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                            <p className="font-medium text-neutral-dark">Export Your Data</p>
                            <p className="text-sm text-slate-500">Download a copy of your account data</p>
                        </div>
                        <Button variant="outline" onClick={handleExportData}>
                            <Download className="w-4 h-4 mr-2" />
                            Export
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}