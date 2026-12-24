import { useEffect, useState } from 'react';

import { useAuth } from '@/auth';

import { useLiveScores } from './LiveScoresContext';
import { useRoundStatus } from './RoundStatusContext';

function viewerHasPredictions(
  scores: { auth_id: string; matches: { prediction: string | null }[] }[],
  viewerAuthId: string | null,
): boolean {
  if (!viewerAuthId) {
    return false;
  }
  const viewer = scores.find((row) => row.auth_id === viewerAuthId);
  if (!viewer) {
    return false;
  }
  return viewer.matches.some((row) => row.prediction != null);
}

/**
 * Whether the header pot should play the money-counter roll.
 *
 * - Auth still hydrating → unknown (`null`); wait so a restored session
 *   that already predicted does not flash a roll.
 * - Signed out → roll.
 * - Signed in, prediction state unknown → wait.
 * - Signed in, no saved picks on the current slate → roll.
 * - Signed in, already predicted → static.
 */
export function usePotShouldRoll(): boolean | null {
  const { status, session } = useAuth();
  const { gameMeta, gamedayHeader } = useRoundStatus();
  const { boards, fetchLiveScores } = useLiveScores();
  const [fetchedRoll, setFetchedRoll] = useState<boolean | null>(null);

  const subroundId = gameMeta?.subround?.id ?? null;
  const viewerAuthId = session?.userId ?? null;
  const cached = subroundId != null ? boards[subroundId] : undefined;

  useEffect(() => {
    if (status !== 'signedIn' || !gamedayHeader.metaLoaded || subroundId == null) {
      return;
    }
    if (cached) {
      return;
    }

    let cancelled = false;
    void fetchLiveScores(subroundId)
      .then((board) => {
        if (!cancelled) {
          setFetchedRoll(!viewerHasPredictions(board.scores, viewerAuthId));
        }
      })
      .catch(() => {
        if (!cancelled) {
          // Could not read picks — treat as unseen so the pot still rolls.
          setFetchedRoll(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    status,
    gamedayHeader.metaLoaded,
    subroundId,
    cached,
    viewerAuthId,
    fetchLiveScores,
  ]);

  if (status === 'loading') {
    return null;
  }
  if (status === 'signedOut') {
    return true;
  }
  if (!gamedayHeader.metaLoaded) {
    return null;
  }
  if (subroundId == null) {
    return true;
  }
  if (cached) {
    return !viewerHasPredictions(cached.scores, viewerAuthId);
  }
  return fetchedRoll;
}
