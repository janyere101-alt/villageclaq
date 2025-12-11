import React from 'react';
import { Cloud, CloudOff, AlertCircle, CheckCircle2 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export default function SyncIndicator({ isOffline, status, error }) {
  if (!isOffline && !status) return null; // Standard online record

  let icon = null;
  let color = "";
  let text = "";

  if (status === 'error') {
    icon = <AlertCircle className="w-4 h-4 text-red-500" />;
    color = "text-red-500";
    text = `Sync Error: ${error || 'Unknown error'}`;
  } else if (status === 'pending') {
    icon = <CloudOff className="w-4 h-4 text-gray-400" />;
    color = "text-gray-400";
    text = "Pending Sync (Captured Offline)";
  } else if (status === 'synced' && isOffline) {
     // Only show synced check if it was originally offline, to distinguish
    icon = <CheckCircle2 className="w-4 h-4 text-green-500" />;
    color = "text-green-500";
    text = "Synced Successfully";
  } else {
    return null; 
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className={`flex items-center justify-center ${color}`}>
            {icon}
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>{text}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}