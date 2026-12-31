import { useEffect, useState } from 'react';

import { getOwnBalance } from '@/api';
import { useAuth } from '@/auth';

import {
  formatOweBannerLine,
  OWE_BANNER_CYCLE_MS,
  oweBannerWindowOpen,
} from './oweBanner';

type OweBannerState = {
  line: string | null;
  showOwe: boolean;
};

/**
 * Logged-in player owe notice for the pot banner.
 * Cycles with the pot notice every 30s while the 24h pre-kickoff window is open.
 */
export function useOweBanner(potLine: string | null): OweBannerState {
  const { isAuthenticated, token, roles } = useAuth();
  const isPlayer = roles.includes('player');
  const [owedPence, setOwedPence] = useState(0);
  const [paid, setPaid] = useState(true);
  const [firstKickoff, setFirstKickoff] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [cycleOwe, setCycleOwe] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !token || !isPlayer) {
      setOwedPence(0);
      setPaid(true);
      setFirstKickoff(null);
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const row = await getOwnBalance(token);
        if (cancelled) {
          return;
        }
        setOwedPence(row.owed_pence);
        setPaid(row.paid);
        setFirstKickoff(row.first_kickoff);
      } catch {
        if (!cancelled) {
          setOwedPence(0);
          setPaid(true);
          setFirstKickoff(null);
        }
      }
    };
    void load();
    const poll = setInterval(() => {
      void load();
    }, OWE_BANNER_CYCLE_MS);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, [isAuthenticated, isPlayer, token]);

  const oweLine =
    isAuthenticated && !paid ? formatOweBannerLine(owedPence) : null;
  const windowOpen = oweBannerWindowOpen(firstKickoff, nowMs);
  const eligible = oweLine != null && windowOpen;

  useEffect(() => {
    setCycleOwe(false);
    if (!eligible) {
      return;
    }
    const tick = setInterval(() => {
      setNowMs(Date.now());
      setCycleOwe((prev) => !prev);
    }, OWE_BANNER_CYCLE_MS);
    const clock = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => {
      clearInterval(tick);
      clearInterval(clock);
    };
  }, [eligible, firstKickoff, owedPence, paid]);

  if (!eligible || oweLine == null) {
    return { line: null, showOwe: false };
  }
  if (potLine == null) {
    return { line: oweLine, showOwe: true };
  }
  return { line: oweLine, showOwe: cycleOwe };
}
