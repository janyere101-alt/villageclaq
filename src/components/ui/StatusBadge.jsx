import React from 'react';
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const statusConfig = {
  // Membership
  active: { label: "Active", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  partially_active: { label: "Partially Active", className: "bg-amber-50 text-amber-700 border-amber-200" },
  inactive: { label: "Inactive", className: "bg-slate-100 text-slate-600 border-slate-200" },
  
  // Relief
  eligible: { label: "Eligible", className: "bg-teal-50 text-teal-700 border-teal-200" },
  pending: { label: "Pending", className: "bg-amber-50 text-amber-700 border-amber-200" },
  ineligible: { label: "Ineligible", className: "bg-rose-50 text-rose-700 border-rose-200" },
  
  // Payment
  paid: { label: "Paid", className: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  partially_paid: { label: "Partially Paid", className: "bg-amber-50 text-amber-700 border-amber-200" },
  unpaid: { label: "Unpaid", className: "bg-rose-50 text-rose-700 border-rose-200" },
  overdue: { label: "Overdue", className: "bg-rose-100 text-rose-800 border-rose-200 font-bold" },
  
  // General
  default: { label: "Unknown", className: "bg-slate-100 text-slate-600 border-slate-200" }
};

export default function StatusBadge({ status, type, className }) {
  const normalizedStatus = status?.toLowerCase().replace(/\s+/g, '_') || 'default';
  const config = statusConfig[normalizedStatus] || statusConfig.default;

  return (
    <Badge 
      variant="outline" 
      className={cn("px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full shadow-sm", config.className, className)}
    >
      {config.label}
    </Badge>
  );
}