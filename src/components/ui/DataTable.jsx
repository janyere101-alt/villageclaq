import React, { useState } from 'react';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function DataTable({ 
  columns, 
  data, 
  isLoading, 
  onSearch, 
  searchPlaceholder = "Search...",
  filters = [], // Array of { key, label, options: [{label, value}] }
  onFilterChange,
  emptyMessage = "No records found.",
  actionLabel,
  onAction
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    onSearch && onSearch(e.target.value);
    setCurrentPage(1);
  };

  // Basic client-side pagination if not handled by parent
  // Note: For real SaaS, server-side is better, but this handles simple lists
  const filteredData = data.filter(item => 
    Object.values(item).some(val => 
      String(val).toLowerCase().includes(searchTerm.toLowerCase())
    )
  );
  
  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const currentData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <Card className="border border-slate-100 shadow-card overflow-hidden rounded-xl bg-white">
      {/* Toolbar */}
      <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-4 justify-between bg-white">
        <div className="flex gap-2 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder={searchPlaceholder}
              value={searchTerm}
              onChange={handleSearch}
              className="pl-9 bg-slate-50/50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-primary/20 transition-all rounded-lg"
            />
          </div>
          {filters.map(filter => (
             <Select key={filter.key} onValueChange={(val) => onFilterChange && onFilterChange(filter.key, val)}>
              <SelectTrigger className="w-[140px] border-slate-200 bg-slate-50/50 rounded-lg">
                <div className="flex items-center gap-2 text-slate-600">
                   <Filter className="w-3.5 h-3.5" />
                   <span className="truncate">{filter.label}</span>
                </div>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {filter.options.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </div>
        {actionLabel && (
          <Button onClick={onAction} className="bg-primary hover:bg-teal-800 text-white font-medium shadow-md shadow-teal-900/10 rounded-full px-6">
            {actionLabel}
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-[#F3F4F6] border-b-[var(--border)]">
            <TableRow className="border-none hover:bg-transparent">
              {columns.map((col, idx) => (
                <TableHead key={idx} className="font-semibold text-xs uppercase tracking-wider text-[hsl(var(--neutral-dark))] h-12 px-4">
                  {col.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
               Array(5).fill(0).map((_, i) => (
                 <TableRow key={i} className="border-b border-slate-50">
                   {columns.map((_, j) => (
                     <TableCell key={j} className="px-4 py-3"><div className="h-4 w-24 bg-slate-100 rounded animate-pulse" /></TableCell>
                   ))}
                 </TableRow>
               ))
            ) : currentData.length > 0 ? (
              currentData.map((row, rowIndex) => (
                <TableRow key={rowIndex} className="bg-white hover:bg-[#F9FAFB] transition-colors border-b border-slate-50 even:bg-slate-50/30">
                  {columns.map((col, colIndex) => (
                    <TableCell key={colIndex} className="px-4 py-3.5 text-sm text-[hsl(var(--neutral-dark))] font-medium">
                      {col.render ? col.render(row) : row[col.accessor]}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-64 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-400">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                      <Inbox className="w-8 h-8 text-slate-300" />
                    </div>
                    <h3 className="text-lg font-semibold text-neutral-dark mb-1">No records found</h3>
                    <p className="text-sm text-muted-foreground mb-6 max-w-sm">{emptyMessage}</p>
                    {actionLabel && (
                      <Button onClick={onAction} className="bg-primary hover:bg-teal-800 text-white font-medium shadow-md shadow-teal-900/10 rounded-full px-6">
                        {actionLabel}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {!isLoading && filteredData.length > 0 && (
        <div className="p-4 border-t border-slate-100 bg-white flex items-center justify-between text-sm text-slate-500">
          <div>
            Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length} entries
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="h-8 w-8 rounded-full"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button 
              variant="outline" 
              size="icon" 
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="h-8 w-8 rounded-full"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}