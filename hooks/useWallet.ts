'use client';

import { useAccount, useChainId, useDisconnect, useSignMessage } from 'wagmi';
import { useCallback, useEffect, useState } from 'react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { shortenAddress } from '@/lib/utils/format';

interface UseWalletReturn {
  address: string | undefined;
  chainId: number | undefined;
  isConnected: boolean;
  isAuthenticated: boolean;
  isAuthenticating: boolean;
  shortAddress: string;
  authenticate: () => Promise<void>;
  disconnect: () => void;
}

const SIGN_MESSAGE_PREFIX = 'Sign in to MyFlow3\n\nNonce: ';

export function useWallet(): UseWalletReturn {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { disconnect: wagmiDisconnect } = useDisconnect();
  const { signMessageAsync } = useSignMessage();

  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const supabase = getSupabaseBrowserClient();

  // Check existing session on mount
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setIsAuthenticated(!!data.session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Authenticate: sign message → verify → create Supabase session
  const authenticate = useCallback(async () => {
    if (!address || !isConnected) return;

    setIsAuthenticating(true);
    try {
      // 1. Get a nonce from the server
      const nonceRes = await fetch('/api/auth/nonce', {
        method: 'POST',
        body: JSON.stringify({ address }),
        headers: { 'Content-Type': 'application/json' },
      });
      const { nonce } = await nonceRes.json();

      // 2. Sign the message
      const message = `${SIGN_MESSAGE_PREFIX}${nonce}`;
      const signature = await signMessageAsync({ message });

      // 3. Verify signature on server → get Supabase token
      const verifyRes = await fetch('/api/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ address, signature, nonce }),
        headers: { 'Content-Type': 'application/json' },
      });

      if (!verifyRes.ok) throw new Error('Signature verification failed');

      const { access_token, refresh_token } = await verifyRes.json();

      // 4. Set Supabase session
      await supabase.auth.setSession({ access_token, refresh_token });
      setIsAuthenticated(true);
    } catch (e) {
      console.error('Authentication failed:', e);
    } finally {
      setIsAuthenticating(false);
    }
  }, [address, isConnected, signMessageAsync, supabase]);

  const disconnect = useCallback(async () => {
    await supabase.auth.signOut();
    wagmiDisconnect();
    setIsAuthenticated(false);
  }, [supabase, wagmiDisconnect]);

  return {
    address,
    chainId,
    isConnected,
    isAuthenticated,
    isAuthenticating,
    shortAddress: address ? shortenAddress(address) : '',
    authenticate,
    disconnect,
  };
}
