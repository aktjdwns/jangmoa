import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_WEIGHTS, type Recommendation } from '../shared/scoring';
import type { Profile, Scholarship, Weights } from '../shared/types';
import * as data from './data';
import { demoScholarships } from './demo';
import { supabase } from './supabase';

export type AppState = {
  list: Scholarship[];
  lastRun: string | null;
  profile: Profile | null;
  weights: Weights;
  likes: Set<string>;
  loggedIn: boolean;
  email: string | null;
  loading: boolean;
  error: string | null;
  configured: boolean;
  demo: boolean;
  toggleLike: (id: string) => void;
  setProfile: (p: Profile) => void;
  setWeights: (w: Weights) => void;
  reload: () => void;
  renderFeedback?: (r: Recommendation) => ReactNode;
};

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('AppProvider가 필요해요');
  return v;
}

/** 테스트나 다른 상태 주입용 */
export const AppContext = Ctx;

export function AppProvider({ children, renderFeedback }: { children: ReactNode; renderFeedback?: AppState['renderFeedback'] }) {
  const navigate = useNavigate();
  const [list, setList] = useState<Scholarship[]>([]);
  const [lastRun, setLastRun] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [weights, setWeights] = useState<Weights>({ ...DEFAULT_WEIGHTS });
  const [likes, setLikes] = useState<Set<string>>(new Set());
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!supabase) return;
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user.email ?? null);
      setTick((t) => t + 1);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const [l, r, p, w, k] = await Promise.all([
          data.fetchScholarships(), data.fetchLastRun(), data.getProfile(), data.getWeights(), data.getLikes(),
        ]);
        if (!alive) return;
        const demo = !supabase && import.meta.env.DEV;
        setList(demo ? demoScholarships(new Date()) : l); setLastRun(r); setProfile(p); setWeights(w); setLikes(k); setError(null);
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [tick]);

  const loggedIn = email !== null;

  const toggleLike = useCallback((id: string) => {
    if (!loggedIn) { navigate('/login'); return; }
    setLikes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    data.toggleLike(id).catch(() => setTick((t) => t + 1));
  }, [loggedIn, navigate]);

  const value = useMemo<AppState>(() => ({
    list, lastRun, profile, weights, likes, loggedIn, email, loading, error,
    configured: supabase !== null,
    demo: !supabase && import.meta.env.DEV,
    toggleLike, setProfile, setWeights, reload: () => setTick((t) => t + 1), renderFeedback,
  }), [list, lastRun, profile, weights, likes, loggedIn, email, loading, error, toggleLike, renderFeedback]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
