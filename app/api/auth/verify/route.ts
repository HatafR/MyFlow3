import { NextRequest, NextResponse } from 'next/server';
import { createHmac } from 'crypto';
import { verifyMessage } from 'viem';
import { getSupabaseAdminClient } from '@/lib/supabase/server';

const SECRET = process.env.AUTH_SECRET ?? 'change-me-in-production';
const SIGN_PREFIX = 'Sign in to MyFlow3\n\nNonce: ';
const NONCE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function verifyNonce(nonce: string, address: string): boolean {
  const parts = nonce.split(':');
  if (parts.length !== 4) return false;

  const [addr, timestamp, random, hmac] = parts;

  // Check address matches
  if (addr !== address.toLowerCase()) return false;

  // Check not expired
  if (Date.now() - Number(timestamp) > NONCE_TTL_MS) return false;

  // Check HMAC
  const payload = `${addr}:${timestamp}:${random}`;
  const expected = createHmac('sha256', SECRET).update(payload).digest('hex');
  return expected === hmac;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { address, signature, nonce } = body;

  if (!address || !signature || !nonce) {
    return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  }

  const addr = (address as string).toLowerCase();

  // 1. Verify nonce integrity + TTL
  if (!verifyNonce(nonce, addr)) {
    return NextResponse.json({ error: 'Invalid or expired nonce' }, { status: 401 });
  }

  // 2. Verify signature
  const message = `${SIGN_PREFIX}${nonce}`;
  try {
    const valid = await verifyMessage({
      address: addr as `0x${string}`,
      message,
      signature: signature as `0x${string}`,
    });

    if (!valid) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }
  } catch {
    return NextResponse.json({ error: 'Signature verification failed' }, { status: 401 });
  }

  // 3. Upsert profile in Supabase
  const adminClient = getSupabaseAdminClient();

  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .upsert({ wallet_address: addr }, { onConflict: 'wallet_address' })
    .select('id')
    .single();

  if (profileError) {
    console.error('[auth/verify] profile upsert error:', profileError);
    return NextResponse.json({ error: 'DB error' }, { status: 500 });
  }

  // 4. Create a Supabase auth user or sign them in via custom JWT
  // We use admin.auth.signInWithPassword won't work for wallet auth,
  // so we generate a magic link token via admin API.
  const email = `${addr}@myflow3.wallet`;
  
  // Try to create user (idempotent)
  await adminClient.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { wallet_address: addr, profile_id: profile.id },
  });

  // Generate a session link token
  const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
    type: 'magiclink',
    email,
    options: { data: { wallet_address: addr } },
  });

  if (linkError || !linkData) {
    console.error('[auth/verify] generateLink error:', linkError);
    return NextResponse.json({ error: 'Session creation failed' }, { status: 500 });
  }

  // Extract tokens from the link
  const url = new URL(linkData.properties.action_link);
  const access_token = url.searchParams.get('access_token') ?? linkData.properties.hashed_token;
  const refresh_token = url.hash
    ? new URLSearchParams(url.hash.slice(1)).get('refresh_token')
    : null;

  return NextResponse.json({ access_token, refresh_token });
}
