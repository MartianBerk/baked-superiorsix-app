import { useEffect, useState } from 'react';

import { getOwnBalance } from '@/api';
import { useAuth } from '@/auth';

import {
  formatOweBannerLine,
  OWE_BALANCE_POLL_MS,
  OWE_BANNER_CYCLE_MS,
  oweBannerEligible,
} from './oweBanner';

type OweBannerState = {
  line: string | null;
  showOwe: boolean;
};

/**
 * Logged-in player owe notice for the pot banner.
 * Current-week-only debt shows from 24 hours before kickoff, and after
 * kickoff while still unpaid. Rolled-over debt still shows more than
 * 24 hours before kickoff. Cycles with the pot notice every 15s when
 * both messages exist.
 */
export function useOweBanner(potLine: string | null): OweBannerState {
  const { isAuthenticated, token, roles } = useAuth();
  const isPlayer = roles.includes('player');
  const [owedPence, setOwedPence] = useState(0);
  const [paid, setPaid] = useState(true);
  const [rolledOver, setRolledOver] = useState(false);
  const [firstKickoff, setFirstKickoff] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [cycleOwe, setCycleOwe] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !token || !isPlayer) {
      setOwedPence(0);
      setPaid(true);
      setRolledOver(false);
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
        setRolledOver(row.rolled_over);
        setFirstKickoff(row.first_kickoff);
      } catch {
        if (!cancelled) {
          setOwedPence(0);
          setPaid(true);
          setRolledOver(false);
          setFirstKickoff(null);
        }
      }
    };
    void load();
    const poll = setInterval(() => {
      void load();
    }, OWE_BALANCE_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(poll);
    };
  }, [isAuthenticated, isPlayer, token]);

  const oweLine =
    isAuthenticated && !paid ? formatOweBannerLine(owedPence) : null;
  const eligible =
    oweLine != null &&
    oweBannerEligible({
      owedPence,
      rolledOver,
      firstKickoffIso: firstKickoff,
      nowMs,
    });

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
  }, [eligible, firstKickoff, owedPence, paid, rolledOver]);

  if (!eligible || oweLine == null) {
    return { line: null, showOwe: false };
  }
  if (potLine == null) {
    return { line: oweLine, showOwe: true };
  }
  return { line: oweLine, showOwe: cycleOwe };
}
