import {
  CaseSummary,
  CaseDetail,
  InvestigationState,
  Recommendation,
  PairAnalysisResult,
  TheoryEvaluation,
  OfficialReveal,
  PlayerStats,
  ActionLog
} from '../types/game';

// In dev, Vite proxies /api to the FastAPI backend (see vite.config.ts). For a separately hosted
// backend set VITE_API_URL (e.g. https://api.example.com) at build time.
const BASE_URL = ((import.meta as any).env?.VITE_API_URL || '').replace(/\/$/, '') + '/api';

// FastAPI reports problems as { detail: string | [{ msg }] }.
function errMsg(body: any, fallback: string): string {
  const d = body?.detail ?? body?.error;
  if (typeof d === 'string') return d;
  if (Array.isArray(d) && d[0]?.msg) return d.map((x: any) => x.msg).join('; ');
  return fallback;
}

async function apiRequest(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const token = localStorage.getItem('mystery_session_token');
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(input, { ...init, headers });
  if (res.status === 401 && token) {
    localStorage.removeItem('mystery_session_token');
    window.dispatchEvent(new Event('mystery-session-expired'));
  }
  return res;
}

export async function apiFetchCases(playerId: string): Promise<{ cases: CaseSummary[]; player: any }> {
  const res = await apiRequest(`${BASE_URL}/cases?player_id=${encodeURIComponent(playerId)}`);
  if (!res.ok) throw new Error('Failed to retrieve active case archives');
  return res.json();
}

export async function apiFetchCaseDetail(caseId: string, playerId: string): Promise<{
  case: CaseDetail;
  investigation: InvestigationState;
  current_stage: number;
  is_completed: boolean;
}> {
  const res = await apiRequest(`${BASE_URL}/cases/${encodeURIComponent(caseId)}?player_id=${encodeURIComponent(playerId)}`);
  if (!res.ok) throw new Error(`Failed to load case dossier for ${caseId}`);
  return res.json();
}

export async function apiFetchRecommendations(caseId: string, playerId: string): Promise<{
  recommendations: Recommendation[];
  count: number;
}> {
  const res = await apiRequest(`${BASE_URL}/cases/${encodeURIComponent(caseId)}/recommendations?player_id=${encodeURIComponent(playerId)}`);
  if (!res.ok) throw new Error('Failed to query recommendation engine');
  return res.json();
}

export async function apiFetchHint(caseId: string, playerId: string, level: number): Promise<{
  level: number;
  hint: string;
  evidenceIds: string[];
}> {
  const res = await apiRequest(`${BASE_URL}/cases/${encodeURIComponent(caseId)}/hint?player_id=${encodeURIComponent(playerId)}&level=${level}`);
  if (!res.ok) throw new Error('Failed to fetch hint');
  return res.json();
}

export async function apiRecordAction(
  caseId: string,
  playerId: string,
  actionType: string,
  metadata: Record<string, any> = {}
): Promise<{ success: boolean; player_stats: { xp: number; rank: string; current_stage: number } }> {
  const res = await apiRequest(`${BASE_URL}/actions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ case_id: caseId, player_id: playerId, action_type: actionType, metadata })
  });
  if (!res.ok) throw new Error('Failed to log detective action');
  return res.json();
}

export async function apiFetchActionTimeline(caseId: string, playerId: string): Promise<ActionLog[]> {
  const res = await apiRequest(`${BASE_URL}/actions?case_id=${encodeURIComponent(caseId)}&player_id=${encodeURIComponent(playerId)}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.actions || [];
}

export async function apiAnalyzePair(
  caseId: string,
  evidenceId1: string,
  evidenceId2: string,
  playerId: string
): Promise<{ result: PairAnalysisResult; player_xp: number; player_rank: string }> {
  const res = await apiRequest(`${BASE_URL}/evidence/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      case_id: caseId,
      evidence_id_1: evidenceId1,
      evidence_id_2: evidenceId2,
      player_id: playerId
    })
  });
  if (!res.ok) throw new Error('Failed to run forensic correlation analysis');
  return res.json();
}

export async function apiSubmitTheory(
  caseId: string,
  playerId: string,
  suspectId: string,
  evidenceIds: string[],
  reasoning: string
): Promise<{
  success: boolean;
  solved: boolean;
  score: number;
  xp_awarded: number;
  can_reveal: boolean;
  ai_evaluation: TheoryEvaluation;
  player_stats: any;
}> {
  const res = await apiRequest(`${BASE_URL}/cases/${encodeURIComponent(caseId)}/theory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      player_id: playerId,
      suspect_id: suspectId,
      supporting_evidence_ids: evidenceIds,
      reasoning_text: reasoning
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(errMsg(err, 'Theory submission failed'));
  }
  return res.json();
}

export async function apiFetchOfficialReveal(caseId: string, playerId: string): Promise<OfficialReveal> {
  const res = await apiRequest(`${BASE_URL}/cases/${encodeURIComponent(caseId)}/reveal?player_id=${encodeURIComponent(playerId)}`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(errMsg(err, 'Access denied'));
  }
  return res.json();
}

export async function apiReplayCase(caseId: string, playerId: string): Promise<void> {
  const res = await apiRequest(`${BASE_URL}/cases/${encodeURIComponent(caseId)}/replay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ player_id: playerId })
  });
  if (!res.ok) throw new Error('Failed to reset case state');
}

export async function apiLogin(email: string, password: string, rememberMe = true): Promise<any> {
  const res = await apiRequest(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, remember_me: rememberMe })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(errMsg(err, 'Sign in failed'));
  }
  return res.json();
}

export async function apiSignup(email: string, password: string, name?: string, rememberMe = true): Promise<any> {
  const res = await apiRequest(`${BASE_URL}/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name, remember_me: rememberMe })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(errMsg(err, 'Sign up failed'));
  }
  return res.json();
}

export async function apiDemoSession(): Promise<any> {
  const res = await apiRequest(`${BASE_URL}/auth/demo`, { method: 'POST' });
  if (!res.ok) throw new Error('Could not start a guest detective session.');
  return res.json();
}

export async function apiLogout(): Promise<void> {
  await apiRequest(`${BASE_URL}/auth/logout`, { method: 'POST' });
}

export async function apiFetchPlayerStats(playerId: string): Promise<PlayerStats> {
  const res = await apiRequest(`${BASE_URL}/player/stats?player_id=${encodeURIComponent(playerId)}`);
  if (!res.ok) throw new Error('Failed to retrieve player stats');
  const data = await res.json();
  return data.player;
}
