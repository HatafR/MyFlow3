'use client';

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { formatIDRCompact } from '@/lib/utils/format';
import type { MonthlyBreakdown } from '@/types';

interface Props {
  data: MonthlyBreakdown[];
}

export function MonthlyBarChart({ data }: Props) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-200">
      <div className="mb-6">
        <h2 className="font-semibold text-slate-900">Monthly Breakdown</h2>
        <p className="text-sm text-slate-500 mt-0.5">Transaction value vs gas costs in IDR</p>
      </div>

      {data.length === 0 ? (
        <div className="flex items-center justify-center h-48 text-slate-400 text-sm">
          No monthly data yet
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} barGap={4} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 12, fill: '#94A3B8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#94A3B8' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={formatIDRCompact}
              width={72}
            />
            <Tooltip
              formatter={(value: number, name: string) => [
                formatIDRCompact(value),
                name === 'totalIdr' ? 'Transactions' : 'Gas',
              ]}
              contentStyle={{
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                fontSize: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              }}
            />
            <Legend
              formatter={(value) => (value === 'totalIdr' ? 'Transactions' : 'Gas')}
              wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }}
            />
            <Bar dataKey="totalIdr" fill="#4F46E5" radius={[4, 4, 0, 0]} />
            <Bar dataKey="gasIdr" fill="#F59E0B" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
