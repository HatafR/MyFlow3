'use client';

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import type { CategoryBreakdown } from '@/types';
import { formatIDRCompact } from '@/lib/utils/format';

interface Props {
  data: CategoryBreakdown[];
}

export function CategoryDistributionChart({ data }: Props) {
  // Filter out tiny slivers for better visualization if needed
  const chartData = data.filter((d) => d.totalIdr > 0).slice(0, 5);

  if (chartData.length === 0) {
    return <div className="h-64 flex items-center justify-center text-slate-400 text-sm">No spending data</div>;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={80}
            paddingAngle={2}
            dataKey="totalIdr"
            nameKey="category"
          >
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => formatIDRCompact(value)}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
          />
          <Legend verticalAlign="bottom" height={36} iconType="circle" />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
