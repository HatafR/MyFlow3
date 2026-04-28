'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { syncTransactions } from '@/server/actions/syncTransactions';
import { saveNote } from '@/server/actions/saveNote';
import type { EnrichedTransaction, FilterState, SortState } from '@/types';

const DEFAULT_FILTERS: FilterState = {
  search: '',
  categories: [],
  dateFrom: null,
  dateTo: null,
  direction: 'all',
  chain: null,
};

const DEFAULT_SORT: SortState = { field: 'date', dir: 'desc' };

export function useTransactions(walletAddress: string | undefined) {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [sort, setSort] = useState<SortState>(DEFAULT_SORT);

  // Fetch enriched transactions from API route (which calls service layer)
  const {
    data: transactions = [],
    isLoading,
    error,
    refetch,
  } = useQuery<EnrichedTransaction[]>({
    queryKey: ['transactions', walletAddress],
    queryFn: async () => {
      if (!walletAddress) return [];
      const res = await fetch(`/api/transactions?address=${walletAddress}`);
      if (!res.ok) throw new Error('Failed to fetch transactions');
      return res.json();
    },
    enabled: !!walletAddress,
    staleTime: 2 * 60 * 1000,
  });

  // Sync mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      if (!walletAddress) throw new Error('No wallet');
      return syncTransactions(walletAddress);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions', walletAddress] });
    },
  });

  // Save note mutation
  const saveNoteMutation = useMutation({
    mutationFn: saveNote,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions', walletAddress] });
    },
  });

  // Filtered + sorted transactions
  const filtered = useMemo(() => {
    let result = [...transactions];

    if (filters.search) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (t) =>
          t.tx_hash.includes(q) ||
          t.to_address?.toLowerCase().includes(q) ||
          t.notes?.toLowerCase().includes(q)
      );
    }

    if (filters.categories.length) {
      result = result.filter((t) => {
        const cat = t.category?.name ?? t.auto_category;
        return filters.categories.includes(cat);
      });
    }

    if (filters.direction !== 'all') {
      result = result.filter((t) => t.direction === filters.direction);
    }

    if (filters.chain !== null) {
      result = result.filter((t) => t.chain_id === filters.chain);
    }

    if (filters.dateFrom) {
      result = result.filter((t) => t.block_timestamp >= filters.dateFrom!);
    }

    if (filters.dateTo) {
      result = result.filter((t) => t.block_timestamp <= filters.dateTo! + 'T23:59:59');
    }

    result.sort((a, b) => {
      let diff = 0;
      if (sort.field === 'date') {
        diff = new Date(a.block_timestamp).getTime() - new Date(b.block_timestamp).getTime();
      } else if (sort.field === 'value') {
        diff = (a.value_idr ?? 0) - (b.value_idr ?? 0);
      } else if (sort.field === 'gas') {
        diff = a.gas_cost_eth - b.gas_cost_eth;
      }
      return sort.dir === 'asc' ? diff : -diff;
    });

    return result;
  }, [transactions, filters, sort]);

  return {
    transactions: filtered,
    allTransactions: transactions,
    isLoading,
    error,
    isSyncing: syncMutation.isPending,
    isSaving: saveNoteMutation.isPending,
    syncResult: syncMutation.data,
    filters,
    sort,
    setFilters,
    setSort,
    resetFilters: () => setFilters(DEFAULT_FILTERS),
    sync: () => syncMutation.mutate(),
    saveNote: saveNoteMutation.mutate,
    refetch,
  };
}
