import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { PlayerStats, CaseSummary } from '../types/game';
import { apiFetchCases, apiFetchPlayerStats, apiLogout } from '../services/api';
import { sound } from '../services/audio';

export type ScreenType = 'AUTH' | 'HQ' | 'CASES' | 'INVESTIGATION' | 'REVEAL' | 'ACHIEVEMENTS';

export interface CelebrationData {
  id: string;
  points: number;
  title: string;
  subtitle: string;
  details?: string;
  type?: 'xp' | 'badge' | 'case_solved';
}

interface ToastItem {
  id: string;
  message: string;
  type?: 'info' | 'success' | 'danger' | 'xp';
}

interface GameContextType {
  playerId: string;
  playerName: string;
  playerRank: string;
  playerXp: number;
  currentScreen: ScreenType;
  activeCaseId: string;
  cases: CaseSummary[];
  playerStats: PlayerStats | null;
  audioEnabled: boolean;
  toasts: ToastItem[];
  celebration: CelebrationData | null;
  setCurrentScreen: (screen: ScreenType) => void;
  setActiveCaseId: (caseId: string) => void;
  openCase: (caseId: string) => void;
  toggleAudio: () => void;
  addToast: (message: string, type?: 'info' | 'success' | 'danger' | 'xp') => void;
  celebratePoints: (points: number, title: string, subtitle: string, details?: string, type?: 'xp' | 'badge' | 'case_solved') => void;
  dismissCelebration: () => void;
  refreshGameData: () => Promise<void>;
  loginUser: (id: string, name: string, rank: string | undefined, xp: number | undefined, token: string) => void;
  logoutUser: () => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [playerId, setPlayerId] = useState<string>(() => {
    return localStorage.getItem('mystery_player_id') || 'demo-player';
  });
  const [playerName, setPlayerName] = useState<string>(() => {
    return localStorage.getItem('mystery_player_name') || 'Detective J. Vance';
  });
  const [playerRank, setPlayerRank] = useState<string>('Rookie Detective');
  const [playerXp, setPlayerXp] = useState<number>(0);
  const [currentScreen, setCurrentScreen] = useState<ScreenType>(() => {
    const isAuthed = localStorage.getItem('mystery_is_authed');
    return isAuthed === 'true' && localStorage.getItem('mystery_session_token') ? 'HQ' : 'AUTH';
  });
  const [activeCaseId, setActiveCaseId] = useState<string>('case-001');
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [playerStats, setPlayerStats] = useState<PlayerStats | null>(null);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(sound.enabled);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [celebration, setCelebration] = useState<CelebrationData | null>(null);

  const addToast = (message: string, type: 'info' | 'success' | 'danger' | 'xp' = 'info') => {
    const id = 'toast-' + Date.now() + '-' + Math.random().toString(36).substr(2, 3);
    setToasts(prev => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3800);
  };

  const celebratePoints = (
    points: number,
    title: string,
    subtitle: string,
    details?: string,
    type: 'xp' | 'badge' | 'case_solved' = 'xp'
  ) => {
    const id = 'celeb-' + Date.now() + '-' + Math.random().toString(36).substr(2, 3);
    setCelebration({ id, points, title, subtitle, details, type });

    // Instantly update XP display on client
    setPlayerXp(prev => prev + points);

    // Audio cue
    sound.playCelebration(points >= 50 || type === 'case_solved' ? 'major' : 'normal');

    // Auto dismiss after 4.5 seconds
    setTimeout(() => {
      setCelebration(curr => (curr && curr.id === id ? null : curr));
    }, 4500);
  };

  const dismissCelebration = () => {
    setCelebration(null);
  };

  const toggleAudio = () => {
    const res = sound.toggle();
    setAudioEnabled(res);
    addToast(res ? 'Audio cues engaged.' : 'Audio cues muted.', 'info');
  };

  const refreshGameData = async () => {
    try {
      const [casesRes, statsRes] = await Promise.all([
        apiFetchCases(playerId),
        apiFetchPlayerStats(playerId)
      ]);
      setCases(casesRes.cases);
      setPlayerStats(statsRes);
      setPlayerRank(statsRes.rank);
      setPlayerXp(statsRes.xp);
      if (statsRes.name) setPlayerName(statsRes.name);
    } catch (e) {
      console.warn('Game data refresh warning:', e);
    }
  };

  useEffect(() => {
    if (currentScreen !== 'AUTH') {
      refreshGameData();
    }
  }, [playerId, currentScreen]);

  useEffect(() => {
    const expired = () => {
      localStorage.removeItem('mystery_is_authed');
      setCurrentScreen('AUTH');
      addToast('Your detective session expired. Please sign in again.', 'info');
    };
    window.addEventListener('mystery-session-expired', expired);
    return () => window.removeEventListener('mystery-session-expired', expired);
  }, []);

  const loginUser = (id: string, name: string, rank: string | undefined, xp: number | undefined, token: string) => {
    setPlayerId(id);
    setPlayerName(name);
    if (rank) setPlayerRank(rank);
    if (xp !== undefined) setPlayerXp(xp);
    localStorage.setItem('mystery_player_id', id);
    localStorage.setItem('mystery_player_name', name);
    localStorage.setItem('mystery_session_token', token);
    localStorage.setItem('mystery_is_authed', 'true');
    setCurrentScreen('HQ');
    sound.playSuccess();
    addToast(`Welcome back, ${name}. Classified dossier access granted.`, 'success');
  };

  const logoutUser = () => {
    void apiLogout().catch(() => undefined);
    localStorage.removeItem('mystery_session_token');
    localStorage.removeItem('mystery_is_authed');
    setCurrentScreen('AUTH');
    addToast('Detective session secured and logged out.', 'info');
  };

  const openCase = (caseId: string) => {
    setActiveCaseId(caseId);
    setCurrentScreen('INVESTIGATION');
    sound.playInspect();
  };

  return (
    <GameContext.Provider
      value={{
        playerId,
        playerName,
        playerRank,
        playerXp,
        currentScreen,
        activeCaseId,
        cases,
        playerStats,
        audioEnabled,
        toasts,
        celebration,
        setCurrentScreen,
        setActiveCaseId,
        openCase,
        toggleAudio,
        addToast,
        celebratePoints,
        dismissCelebration,
        refreshGameData,
        loginUser,
        logoutUser
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
};
