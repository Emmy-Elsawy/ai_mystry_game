export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type EvidenceType = 'document' | 'forensic' | 'statement' | 'digital' | 'physical' | 'financial';
export type ConnectionType = 'contradiction' | 'supportive' | 'neutral';

export interface EvidenceItem {
  id: string;
  case_id: string;
  title: string;
  description: string;
  type: EvidenceType;
  source: string;
  timestamp: string;
  tags: string[];
}

export interface Suspect {
  id: string;
  case_id: string;
  name: string;
  role: string;
  background: string;
  statement: string;
  alibi: string;
  avatar_code: string;
}

export interface CaseSummary {
  id: string;
  case_number: string;
  title: string;
  difficulty: Difficulty;
  level_name: string;
  level_number: number;
  summary: string;
  incident_time: string;
  location: string;
  evidence_count: number;
  banner_image: string;
  target_xp: number;
  is_unlocked: boolean;
  is_completed: boolean;
  current_stage: number;
  progress_percentage: number;
  evidence_collected_count: number;
}

export interface CaseDetail extends CaseSummary {
  incident_report: string;
  suspects: Suspect[];
  evidence: EvidenceItem[];
}

export interface InvestigationState {
  viewed_evidence: string[];
  collected_evidence: string[];
  analyzed_pairs: [string, string][];
  followed_recommendations: string[];
  hints_requested?: number;
  theory_submitted?: {
    suspect_id: string;
    evidence_ids: string[];
    reasoning: string;
    score: number;
    solved: boolean;
    submitted_at: string;
  };
}

export interface Recommendation {
  evidence_id: string;
  title: string;
  reason: string;
  priority: 'CRITICAL' | 'HIGH' | 'RECOMMENDED';
}

export interface PairAnalysisResult {
  evidence_1: string;
  evidence_2: string;
  connection_type: ConnectionType;
  confidence: string;
  explanation: string;
  key_discovery?: string;
  analysis_engine?: 'gemini' | 'rules';
}

export interface TheoryEvaluation {
  engine: 'gemini' | 'rules';
  consistency_percent: number;
  correct_suspect: boolean;
  supporting_evidence_ids: string[];
  missed_evidence_ids: string[];
  weak_assumptions: string[];
  feedback: string;
}

export interface OfficialReveal {
    investigation_summary?: {
    evidence_explored: number; evidence_total: number; evidence_ignored: number;
    key_clues_found: number; key_clues_total: number;
    suspects_investigated: number; suspects_total: number;
    pairs_analyzed: number;
    contradictions_found: number; contradictions_total: number;
    recommendations_followed: number;
    recommendations_shown: number;
    recommendation_follow_rate: number;
    hints_requested: number;
    active_time_seconds: number;
  };
  case_id: string;
  solved: boolean;
  score: number;
  player_theory: {
    suspect_id: string;
    evidence_ids: string[];
    reasoning: string;
    score: number;
    solved: boolean;
    ai_evaluation?: TheoryEvaluation | null;
    submitted_at: string;
  };
  official_outcome: {
    culprit_id: string;
    culprit_name: string;
    culprit_role: string;
    motive: string;
    official_debrief: string;
    key_findings: string[];
    decisive_evidence: { id: string; title: string; description: string }[];
    contradictions: { evidence_1: string; evidence_2: string; type: ConnectionType; explanation: string }[];
  };
  player_rewards: {
    xp_earned: number;
    total_xp: number;
    current_rank: string;
    next_case_unlocked: string | null;
  };
}

export interface PlayerStats {
  id: string;
  email: string;
  name: string;
  rank: string;
  xp: number;
  completed_cases_count: number;
  in_progress_count: number;
  evidence_examined_count: number;
  achievements: Achievement[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked_at?: string;
  icon: string;
}

export interface ActionLog {
  id: string;
  case_id: string;
  player_id: string;
  action_type: string;
  metadata: Record<string, any>;
  timestamp: string;
}
