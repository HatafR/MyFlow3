import { NextRequest, NextResponse } from 'next/server';
import { createHmac, randomBytes } from 'crypto';

// In production, store nonces in Redis/KV with TTL.
// For MVP, we use a signed nonce (HMAC) that encodes the address + timestamp.
const SECRET = process.env.AUTH_SECRET ?? 'change-me-in-production';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const address = (body?.address as string)?.toLowerCase();

  if (!address || !/^0x[a-f0-9]{40}$/.test(address)) {
    return NextResponse.json({ error: 'Invalid address' }, { status: 400 });
  }

  const timestamp = Date.now();
  const random = randomBytes(8).toString('hex');
  const payload = `${address}:${timestamp}:${random}`;
  const hmac = createHmac('sha256', SECRET).update(payload).digest('hex');
  const nonce = `${payload}:${hmac}`;

  return NextResponse.json({ nonce });
}
