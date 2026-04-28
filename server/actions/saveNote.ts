'use server';

import { getSupabaseServerClient } from '@/lib/supabase/server';
import { z } from 'zod';
import { revalidatePath } from 'next/cache';

const SaveNoteSchema = z.object({
  tx_hash: z.string().regex(/^0x[a-fA-F0-9]{64}$/, 'Invalid tx hash'),
  wallet_address: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid wallet address'),
  category_id: z.string().uuid().nullable().optional(),
  notes: z.string().max(500, 'Notes max 500 chars').nullable().optional(),
  fiat_value_at_time: z.number().nonnegative().nullable().optional(),
});

type SaveNoteInput = z.infer<typeof SaveNoteSchema>;

export async function saveNote(input: SaveNoteInput): Promise<{ success: boolean; error?: string }> {
  // Validate input
  const parsed = SaveNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0].message };
  }

  const { tx_hash, wallet_address, category_id, notes, fiat_value_at_time } = parsed.data;

  const supabase = await getSupabaseServerClient();

  // RLS will enforce ownership, but verify auth first
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Unauthenticated' };

  const { error } = await supabase.from('transaction_notes').upsert(
    {
      tx_hash,
      wallet_address: wallet_address.toLowerCase(),
      category_id: category_id ?? null,
      notes: notes?.trim() ?? null,
      fiat_value_at_time: fiat_value_at_time ?? null,
    },
    { onConflict: 'tx_hash' }
  );

  if (error) return { success: false, error: error.message };

  revalidatePath('/transactions');
  return { success: true };
}

export async function deleteNote(
  txHash: string,
  walletAddress: string
): Promise<{ success: boolean; error?: string }> {
  if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
    return { success: false, error: 'Invalid tx hash' };
  }

  const supabase = await getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: 'Unauthenticated' };

  const { error } = await supabase
    .from('transaction_notes')
    .delete()
    .eq('tx_hash', txHash)
    .eq('wallet_address', walletAddress.toLowerCase());

  if (error) return { success: false, error: error.message };

  revalidatePath('/transactions');
  return { success: true };
}
