export interface ApiRef {
  index: string;
  name: string;
  url: string;
}

export interface SpellSummary {
  index: string;
  name: string;
  level: number;
  url: string;
}

export interface SpellListResponse {
  count: number;
  results: SpellSummary[];
}

export interface ClassListResponse {
  count: number;
  results: ApiRef[];
}

export interface SpellDetail {
  index: string;
  name: string;
  level: number;
  school: ApiRef;
  casting_time: string;
  range: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  components: string[];
  material?: string;
  desc: string[];
  higher_level?: string[];
  classes: ApiRef[];
  attack_type?: string;
  damage?: {
    damage_type?: ApiRef;
  };
}

export interface SpellSlotLevel {
  level: number;
  max: number;
  used: number;
}

export interface SpellbookState {
  prepared: SpellSummary[];
  slots: SpellSlotLevel[];
}

export type ActiveView = 'explore' | 'spellbook';
