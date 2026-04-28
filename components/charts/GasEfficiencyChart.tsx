'use client';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { formatEth } from '@/lib/utils/format';

interface Props {
  data: { hour: number; avgGasEth: number; txCount: number }[];
}

export function GasEfficiencyChart({ data }: Props) {
  const chartData = data.map((d) => ({
    ...d,
    label: `${d.hour.toString().padStart(2, '0')}:00`,
  }));

  if (chartData.filter(d => d.txCount > 0).length === 0) {
    return <div className="h-64 flex items-center justify-center text-slate-400 text-sm">No gas data</div>;
  }

  // Find the minimum gas hour (where txCount > 0) to highlight it
  const validData = chartData.filter(d => d.txCount > 0);
  const minGas = Math.min(...validData.map(d => d.avgGasEth));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <XAxis 
            dataKey="label" 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            interval={3}
          />
          <YAxis 
            axisLine={false} 
            tickLine={false} 
            tick={{ fontSize: 10, fill: '#94a3b8' }}
            tickFormatter={(val) => formatEth(val, 4)}
          />
          <Tooltip
            cursor={{ fill: '#f8fafc' }}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
            formatter={(value: number, name: string) => {
              if (name === 'avgGasEth') return [formatEth(value, 6) + ' ETH', 'Avg Gas'];
              if (name === 'txCount') return [value, 'Transactions'];
              return [value, name];
            }}
            labelStyle={{ color: '#64748b', fontWeight: 'bold', marginBottom: '4px' }}
          />
          <Bar dataKey="avgGasEth" radius={[4, 4, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.txCount > 0 && entry.avgGasEth === minGas ? '#10b981' : '#c7d2fe'} 
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
