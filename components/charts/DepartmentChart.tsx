'use client';

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { DEPARTMENTS, DepartmentId } from '@/lib/constants';

interface DepartmentChartProps {
  logs: any[];
}

export const DepartmentChart: React.FC<DepartmentChartProps> = ({ logs }) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-64 flex items-center justify-center text-xs text-slate-400 font-sans font-semibold">
        Loading analytics...
      </div>
    );
  }

  // Set up department totals (minutes)
  const deptDataMap: Record<DepartmentId, number> = {
    fashion_design: 0,
    marketing: 0,
    it: 0,
    hr: 0,
    other: 0
  };

  // Populate maps
  logs.forEach(log => {
    if (log.users && log.duration_seconds) {
      const dept = log.users.department as DepartmentId;
      if (deptDataMap[dept] !== undefined) {
        deptDataMap[dept] += log.duration_seconds / 60;
      }
    }
  });

  const chartData = DEPARTMENTS.map(d => ({
    name: d.label,
    minutes: Math.round(deptDataMap[d.id])
  }));

  // Check if there is any data
  const hasData = chartData.some(d => d.minutes > 0);

  if (!hasData) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 font-sans p-6">
        <span className="text-sm font-semibold mb-1">No break logs recorded today</span>
        <span className="text-xs">Once departments clock breaks, department comparisons will appear.</span>
      </div>
    );
  }

  const colors = ['#3b82f6', '#14b8a6', '#f59e0b', '#a855f7', '#64748b'];

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          margin={{ top: 15, right: 10, left: -20, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-slate-800/40" />
          <XAxis 
            dataKey="name" 
            tickLine={false}
            axisLine={false}
            style={{ fontSize: '10px', fontWeight: 600, fill: '#64748b' }}
          />
          <YAxis 
            tickLine={false}
            axisLine={false}
            style={{ fontSize: '10px', fontWeight: 600, fill: '#64748b' }}
          />
          <Tooltip
            formatter={(value: any) => [`${value} mins`, 'Total Duration']}
            cursor={{ fill: 'rgba(226, 232, 240, 0.2)' }}
            contentStyle={{
              background: 'rgba(15, 23, 42, 0.9)',
              border: 'none',
              borderRadius: '8px',
              color: '#f8fafc',
              fontSize: '12px'
            }}
          />
          <Bar dataKey="minutes" radius={[6, 6, 0, 0]} maxBarSize={38}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
