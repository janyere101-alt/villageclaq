import React from 'react';
import PositionsManager from "@/components/group/PositionsManager";
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent } from "@/components/ui/card";
import { Shield } from "lucide-react";

export default function Roles() {
    const [searchParams] = useSearchParams();
    const groupId = searchParams.get('groupId');

    if (!groupId) {
        return <div className="p-8 text-center text-slate-500">Please select a group to manage roles.</div>;
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold text-neutral-dark flex items-center gap-2">
                    <Shield className="w-8 h-8 text-primary" />
                    Roles & Permissions
                </h1>
                <p className="text-slate-500">Manage access control and define custom roles for your group members.</p>
            </div>

            <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-6">
                    <PositionsManager groupId={groupId} />
                </CardContent>
            </Card>
        </div>
    );
}