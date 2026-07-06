'use client';

import React, { useState } from 'react';
import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';

interface Column {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (row: any) => React.ReactNode;
}

interface DataTableProps {
  columns: Column[];
  data: any[];
  pageSize?: number;
  emptyMessage?: string;
}

export const DataTable: React.FC<DataTableProps> = ({
  columns,
  data,
  pageSize = 25,
  emptyMessage = 'No matching records found'
}) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Handle Sort
  const handleSort = (columnKey: string) => {
    if (sortColumn === columnKey) {
      // Toggle direction
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(columnKey);
      setSortDirection('asc');
    }
  };

  // Sort Data
  const sortedData = React.useMemo(() => {
    if (!sortColumn) return data;

    return [...data].sort((a, b) => {
      let valA = a[sortColumn];
      let valB = b[sortColumn];

      // Handle nested values (e.g. users.full_name)
      if (sortColumn.includes('.')) {
        const keys = sortColumn.split('.');
        valA = a;
        valB = b;
        for (const k of keys) {
          valA = valA ? valA[k] : undefined;
          valB = valB ? valB[k] : undefined;
        }
      }

      // Format comparisons
      const stringA = valA !== undefined && valA !== null ? String(valA).toLowerCase() : '';
      const stringB = valB !== undefined && valB !== null ? String(valB).toLowerCase() : '';

      // Check numeric
      const numA = Number(valA);
      const numB = Number(valB);

      if (!isNaN(numA) && !isNaN(numB) && valA !== '' && valB !== '') {
        return sortDirection === 'asc' ? numA - numB : numB - numA;
      }

      if (stringA < stringB) return sortDirection === 'asc' ? -1 : 1;
      if (stringA > stringB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, sortColumn, sortDirection]);

  // Paginate Data
  const totalPages = Math.ceil(sortedData.length / pageSize);
  const paginatedData = React.useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return sortedData.slice(startIndex, startIndex + pageSize);
  }, [sortedData, currentPage, pageSize]);

  // Page index range helper
  const firstIndex = (currentPage - 1) * pageSize + 1;
  const lastIndex = Math.min(currentPage * pageSize, sortedData.length);

  return (
    <div className="flex flex-col bg-white dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl overflow-hidden shadow-sm">
      {/* Table grid wrapper */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/10">
              {columns.map(col => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && handleSort(col.key)}
                  className={`px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 select-none ${
                    col.sortable ? 'cursor-pointer hover:text-slate-800 dark:hover:text-slate-200' : ''
                  }`}
                >
                  <div className="flex items-center gap-1">
                    <span>{col.label}</span>
                    {col.sortable && (
                      <ArrowUpDown className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center text-sm text-slate-400 dark:text-slate-500 font-medium">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIdx) => (
                <tr
                  key={row.id || rowIdx}
                  className="border-b border-slate-100 last:border-0 hover:bg-slate-50/40 dark:border-slate-700/30 dark:hover:bg-slate-900/10 transition-colors"
                >
                  {columns.map(col => (
                    <td key={col.key} className="px-6 py-4 text-sm font-sans font-medium text-slate-700 dark:text-slate-300">
                      {col.render ? col.render(row) : (
                        // Default render helper for nested objects (e.g. users.full_name)
                        col.key.includes('.') ? (
                          (() => {
                            const keys = col.key.split('.');
                            let val = row;
                            for (const k of keys) {
                              val = val ? val[k] : undefined;
                            }
                            return val !== undefined && val !== null ? String(val) : '--';
                          })()
                        ) : (
                          row[col.key] !== undefined && row[col.key] !== null ? String(row[col.key]) : '--'
                        )
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-700/40 px-6 py-4 bg-slate-50/20 dark:bg-slate-900/5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Showing {firstIndex} - {lastIndex} of {sortedData.length} records
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 px-2 font-sans">
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
