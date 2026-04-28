'use client';

import { useMemo } from 'react';
import { computeDashboardStats, computeInsightData } from '@/server/services/insightService';
import type { EnrichedTransaction } from '@/types';

export function useInsights(transactions: EnrichedTransaction[]) {
  const stats = useMemo(() => computeDashboardStats(transactions), [transactions]);
  const insights = useMemo(() => computeInsightData(transactions), [transactions]);

  return { stats, insights };
}
