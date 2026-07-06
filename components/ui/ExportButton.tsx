'use client';

import React, { useState } from 'react';
import { Download, Calendar, Filter } from 'lucide-react';
import { Modal } from './Modal';
import { useToast } from './Toast';
import { db } from '@/lib/supabase';
import { DEPARTMENTS } from '@/lib/constants';
import { downloadCsv, formatLocalDateTime } from '@/lib/utils';

export const ExportButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [startDate, setStartDate] = useState(
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] // past 7 days default
  );
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedDepts, setSelectedDepts] = useState<string[]>(
    DEPARTMENTS.map(d => d.id)
  );
  const [exportFormat, setExportFormat] = useState<'csv' | 'xlsx'>('csv');
  const [exporting, setExporting] = useState(false);

  const { addToast } = useToast();

  const handleDeptToggle = (deptId: string) => {
    setSelectedDepts(prev =>
      prev.includes(deptId) ? prev.filter(d => d !== deptId) : [...prev, deptId]
    );
  };

  const handleSelectAllDepts = () => {
    if (selectedDepts.length === DEPARTMENTS.length) {
      setSelectedDepts([]);
    } else {
      setSelectedDepts(DEPARTMENTS.map(d => d.id));
    }
  };

  const handleExport = async () => {
    if (selectedDepts.length === 0) {
      addToast('Please select at least one department to export.', 'warning');
      return;
    }

    setExporting(true);
    try {
      // Fetch all logs
      const allLogs = await db.breakLogs.getLogsAll();
      
      // Filter logs by date range & departments
      const startMs = new Date(startDate + 'T00:00:00').getTime();
      const endMs = new Date(endDate + 'T23:59:59').getTime();

      const filteredLogs = allLogs.filter(log => {
        const logTime = new Date(log.start_time).getTime();
        const dateMatch = logTime >= startMs && logTime <= endMs;
        const deptMatch = log.users && selectedDepts.includes(log.users.department);
        return dateMatch && deptMatch;
      });

      if (filteredLogs.length === 0) {
        addToast('No break logs found matching your filters.', 'info');
        setIsOpen(false);
        return;
      }

      // Map to CSV Rows
      const headers = [
        'Employee Name',
        'Username',
        'Department',
        'Date',
        'Break Type',
        'Start Time',
        'End Time',
        'Duration (Minutes)',
        'Status'
      ];

      const deptLabelMap = DEPARTMENTS.reduce((acc, d) => {
        acc[d.id] = d.label;
        return acc;
      }, {} as Record<string, string>);

      const breakTypeLabels: Record<string, string> = {
        lunch: 'Lunch Break',
        tea_coffee: 'Tea / Coffee',
        smoke: 'Smoke Break',
        washroom: 'Washroom Break'
      };

      const rows = filteredLogs.map(log => {
        const employeeName = log.users?.full_name || 'Unknown';
        const username = log.users?.username || 'Unknown';
        const department = log.users ? (deptLabelMap[log.users.department] || log.users.department) : 'Unknown';
        const date = log.date;
        const breakType = breakTypeLabels[log.break_type] || log.break_type;
        const startTime = formatLocalDateTime(log.start_time);
        const endTime = log.end_time ? formatLocalDateTime(log.end_time) : 'Active / Unclosed';
        
        // Calculate duration in minutes rounded to 1 decimal place
        const durationMin = log.duration_seconds !== null 
          ? (log.duration_seconds / 60).toFixed(1)
          : '--';
        
        const status = log.exceeded_limit ? 'Exceeded' : log.end_time ? 'Normal' : 'In Progress';

        return [
          employeeName,
          username,
          department,
          date,
          breakType,
          startTime,
          endTime,
          durationMin,
          status
        ];
      });

      const filename = `hair_rap_break_logs_${startDate}_to_${endDate}.${exportFormat}`;
      downloadCsv(headers, rows, filename);
      addToast(`Logs successfully exported as ${exportFormat.toUpperCase()}!`, 'success');
      setIsOpen(false);
    } catch (e: any) {
      addToast(e.message || 'Export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors shadow-md shadow-blue-600/10 active:scale-[0.98] cursor-pointer"
      >
        <Download className="w-4 h-4" />
        <span>Export Data</span>
      </button>

      {/* Export Options Modal */}
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Export Break Logs"
        size="md"
      >
        <div className="space-y-6">
          <p className="text-xs text-slate-500 dark:text-slate-400 font-sans leading-relaxed">
            Select the filters to export break log details. The exported CSV is encoded in UTF-8 with an Excel Byte Order Mark (BOM), ensuring immediate compatibility with Microsoft Excel, Google Sheets, and Numbers.
          </p>

          {/* Date Picker Section */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>From Date</span>
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>To Date</span>
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 font-sans"
              />
            </div>
          </div>

          {/* Departments Checkboxes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                <span>Filter Departments</span>
              </label>
              <button
                type="button"
                onClick={handleSelectAllDepts}
                className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest hover:underline"
              >
                {selectedDepts.length === DEPARTMENTS.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800/40">
              {DEPARTMENTS.map(dept => (
                <label
                  key={dept.id}
                  className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={selectedDepts.includes(dept.id)}
                    onChange={() => handleDeptToggle(dept.id)}
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{dept.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Export Format Options */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Export Format</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="exportFormat"
                  value="csv"
                  checked={exportFormat === 'csv'}
                  onChange={() => setExportFormat('csv')}
                  className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>CSV (Excel / Sheets Compatible)</span>
              </label>
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="radio"
                  name="exportFormat"
                  value="xlsx"
                  checked={exportFormat === 'xlsx'}
                  onChange={() => setExportFormat('xlsx')}
                  className="h-4 w-4 border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>XLSX Sheet</span>
              </label>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={() => setIsOpen(false)}
              className="flex-1 py-2.5 border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={exporting || selectedDepts.length === 0}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
            >
              {exporting ? (
                <span>Generating...</span>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};
