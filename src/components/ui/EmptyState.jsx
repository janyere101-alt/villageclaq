import React from 'react';
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Inbox } from "lucide-react";

export default function EmptyState({ 
  icon: Icon = Inbox, 
  title = "No items found", 
  description = "Get started by creating a new item.", 
  actionLabel, 
  onAction,
  className 
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center p-8 min-h-[300px]", className)}>
      <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-slate-300" />
      </div>
      <h3 className="text-lg font-semibold text-neutral-dark mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-sm">{description}</p>
      {actionLabel && onAction && (
        <Button onClick={onAction} className="bg-primary hover:bg-teal-800 text-white font-medium shadow-md shadow-teal-900/10 rounded-full px-6">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}