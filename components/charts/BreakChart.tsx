'use client';

import React, { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { BREAK_CONFIGS, BreakTypeId } from '@/lib/constants';

interface BreakChartProps {
  logs: any[];
}

export const BreakChart: React.FC<BreakChartProps> = ({ logs }) => {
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

  // Aggregate break durations (in minutes) for each type today
  const breakDataMap: Record<BreakTypeId, number> = {
    lunch: 0,
    tea_coffee: 0,
    smoke: 0,
    washroom: 0
  };

  logs.forEach(log => {
    const type = log.break_type as BreakTypeId;
    if (breakDataMap[type] !== undefined && log.duration_seconds) {
      breakDataMap[type] += log.duration_seconds / 60;
    }
  });

  const chartData = [
    { name: 'Lunch', value: Math.round(breakDataMap.lunch), color: BREAK_CONFIGS.lunch.accentColor },
    { name: 'Tea / Coffee', value: Math.round(breakDataMap.tea_coffee), color: BREAK_CONFIGS.tea_coffee.accentColor },
    { name: 'Smoke Break', value: Math.round(breakDataMap.smoke), color: BREAK_CONFIGS.smoke.accentColor },
    { name: 'Washroom', value: Math.round(breakDataMap.washroom), color: BREAK_CONFIGS.washroom.accentColor }
  ].filter(item => item.value > 0); // only show breaks that actually occurred

  // If no breaks recorded yet
  if (chartData.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 font-sans p-6">
        <span className="text-sm font-semibold mb-1">No breaks recorded today</span>
        <span className="text-xs">Once employees start clocking breaks, distribution will render here.</span>
      </div>
    );
  }

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={65}
            outerRadius={85}
            paddingAngle={3}
            dataKey="value"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip 
            formatter={(value: any) => [`${value} minutes`, 'Total Time']}
            contentStyle={{
              background: 'rgba(15, 23, 42, 0.9)',
              border: 'none',
              borderRadius: '8px',
              color: '#f8fafc',
              fontSize: '12px'
            }}
          />
          <Legend 
            verticalAlign="bottom" 
            height={36} 
            iconType="circle"
            iconSize={8}
            wrapperStyle={{ fontSize: '11px', fontWeight: 600 }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};
