'use client';

import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { formatIDRCompact, formatPercent } from '@/lib/utils/format';
import type { CategoryBreakdown } from '@/types';

interface Props {
  data: CategoryBreakdown[];
}

export function CategoryPieChart({ data }: Props) {
  const top = data.slice(0, 6);

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200">
      <div className="mb-4">
        <h2 className="font-semibold text-slate-900">Category Breakdown</h2>
        <p className="text-sm text-slate-500 mt-0.5">By total IDR value</p>
      </div>

      {top.length === 0 ? (
        <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
          No data available
        </div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={top}
                dataKey="totalIdr"
                nameKey="category"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {top.map((entry) => (
                  <Cell key={entry.category} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: number) => [formatIDRCompact(value), 'Spent']}
                contentStyle={{
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Legend */}
          <div className="space-y-2 mt-2">
            {top.map((item) => (
              <div key={item.category} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-slate-700">
                    {item.icon} {item.category}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-slate-400 text-xs">{formatPercent(item.percentage)}</span>
                  <span className="font-medium text-slate-800 font-mono">
                    {formatIDRCompact(item.totalIdr)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
