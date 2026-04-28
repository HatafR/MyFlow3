'use client';

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from 'recharts';
import { useMemo } from 'react';
import { dateToMonthKey, monthKeyToLabel, formatIDRCompact } from '@/lib/utils/format';
import type { EnrichedTransaction } from '@/types';

interface Props {
  transactions: EnrichedTransaction[];
}

export function SpendingChart({ transactions }: Props) {
  const data = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of transactions) {
      if (tx.direction !== 'out') continue;
      const key = dateToMonthKey(tx.block_timestamp);
      map[key] = (map[key] ?? 0) + (tx.value_idr ?? 0);
    }
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-6)
      .map(([month, totalIdr]) => ({ month: monthKeyToLabel(month), totalIdr }));
  }, [transactions]);

  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200">
      <div className="mb-6">
        <h2 className="font-semibold text-slate-900">Spending Over Time</h2>
        <p className="text-sm text-slate-500 mt-0.5">Monthly outbound in IDR</p>
      </div>

      {data.length === 0 ? (
        <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
          No spending data yet — sync your wallet to get started.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
            <defs>
              <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 12, fill: '#94A3B8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#94A3B8' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => formatIDRCompact(v)}
              width={70}
            />
            <Tooltip
              formatter={(value: number) => [formatIDRCompact(value), 'Spent']}
              contentStyle={{
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                fontSize: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              }}
            />
            <Area
              type="monotone"
              dataKey="totalIdr"
              stroke="#4F46E5"
              strokeWidth={2}
              fill="url(#spendGradient)"
              dot={{ fill: '#4F46E5', r: 3, strokeWidth: 0 }}
              activeDot={{ r: 5, strokeWidth: 0 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
