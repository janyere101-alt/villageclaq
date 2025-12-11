import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Loader2, Save } from "lucide-react";

export default function OrgSettings({ organizationId, open, onOpenChange }) {
    const queryClient = useQueryClient();
    const [formData, setFormData] = useState({
        sharing_mode: 'none',
        share_contribution_types: false,
        share_relief_plans: false,
        share_member_directory_summary: false,
        share_full_member_directory: false
    });

    const { data: settings, isLoading } = useQuery({
        queryKey: ['org-sharing-settings', organizationId],
        queryFn: async () => {
            const res = await base44.entities.OrgSharingSettings.filter({ organization_id: organizationId });
            return res?.[0];
        },
        enabled: !!organizationId
    });

    useEffect(() => {
        if (settings) {
            setFormData({
                sharing_mode: settings.sharing_mode || 'none',
                share_contribution_types: settings.share_contribution_types || false,
                share_relief_plans: settings.share_relief_plans || false,
                share_member_directory_summary: settings.share_member_directory_summary || false,
                share_full_member_directory: settings.share_full_member_directory || false
            });
        }
    }, [settings]);

    const saveMutation = useMutation({
        mutationFn: async (data) => {
            if (settings?.id) {
                return base44.entities.OrgSharingSettings.update(settings.id, data);
            } else {
                return base44.entities.OrgSharingSettings.create({ ...data, organization_id: organizationId });
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['org-sharing-settings', organizationId]);
            // alert('Settings saved successfully'); // Or use toast if available
        }
    });

    const handleChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    if (isLoading) return <div>Loading settings...</div>;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Sharing & Access</CardTitle>
                <CardDescription>Configure how data and resources are shared between HQ and branches.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4">
                    <Label className="text-base font-semibold">Sharing Mode</Label>
                    <RadioGroup 
                        value={formData.sharing_mode} 
                        onValueChange={(val) => handleChange('sharing_mode', val)}
                        className="space-y-3"
                    >
                        <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-slate-50 transition-colors">
                            <RadioGroupItem value="none" id="none" className="mt-1" />
                            <div className="space-y-1">
                                <Label htmlFor="none" className="font-medium">No sharing (Branches Independent)</Label>
                                <p className="text-sm text-slate-500">Branches operate in isolation. HQ only sees billing info.</p>
                            </div>
                        </div>
                        <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-slate-50 transition-colors">
                            <RadioGroupItem value="summary_only" id="summary_only" className="mt-1" />
                            <div className="space-y-1">
                                <Label htmlFor="summary_only" className="font-medium">Summary Only</Label>
                                <p className="text-sm text-slate-500">HQ sees aggregated metrics (counts & totals) but cannot view individual member details.</p>
                            </div>
                        </div>
                        <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-slate-50 transition-colors">
                            <RadioGroupItem value="shared_resources" id="shared_resources" className="mt-1" />
                            <div className="space-y-1">
                                <Label htmlFor="shared_resources" className="font-medium">Shared Resources</Label>
                                <p className="text-sm text-slate-500">Enable granular sharing of configurations and directories.</p>
                            </div>
                        </div>
                    </RadioGroup>
                </div>

                {formData.sharing_mode === 'shared_resources' && (
                    <div className="pl-6 border-l-2 border-primary/20 space-y-4 animate-in fade-in slide-in-from-top-2">
                        <Label className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Resource Visibility</Label>
                        
                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label>Share Contribution Types</Label>
                                <p className="text-xs text-slate-500">Branches can use HQ-defined contribution types</p>
                            </div>
                            <Switch 
                                checked={formData.share_contribution_types} 
                                onCheckedChange={(checked) => handleChange('share_contribution_types', checked)} 
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label>Share Relief Plans</Label>
                                <p className="text-xs text-slate-500">Branches can enroll members in HQ relief plans</p>
                            </div>
                            <Switch 
                                checked={formData.share_relief_plans} 
                                onCheckedChange={(checked) => handleChange('share_relief_plans', checked)} 
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <div className="space-y-0.5">
                                <Label>Member Directory Summary</Label>
                                <p className="text-xs text-slate-500">Share names and counts only</p>
                            </div>
                            <Switch 
                                checked={formData.share_member_directory_summary} 
                                onCheckedChange={(checked) => handleChange('share_member_directory_summary', checked)} 
                            />
                        </div>

                        <div className="flex items-center justify-between bg-amber-50 p-3 rounded-lg border border-amber-100">
                            <div className="space-y-0.5">
                                <Label className="text-amber-900">Full Member Directory</Label>
                                <p className="text-xs text-amber-700/80">
                                    Warning: Allows branches to see detailed profiles of other branches.
                                </p>
                            </div>
                            <Switch 
                                checked={formData.share_full_member_directory} 
                                onCheckedChange={(checked) => handleChange('share_full_member_directory', checked)} 
                            />
                        </div>
                    </div>
                )}

                <div className="pt-4">
                    <Button onClick={() => saveMutation.mutate(formData)} disabled={saveMutation.isPending} className="w-full sm:w-auto">
                        {saveMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        <Save className="mr-2 h-4 w-4" />
                        Save Configuration
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}