import type {
  ApiRef,
  ClassListResponse,
  SpellDetail,
  SpellListResponse,
  SpellSummary,
} from '../types/dnd';

const BASE_URL = 'https://www.dnd5eapi.co/api/2014';

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(`Falha ao consultar a D&D 5e SRD API (HTTP ${response.status}).`);
  }
  return (await response.json()) as T;
}

export async function fetchAllSpells(signal?: AbortSignal): Promise<SpellSummary[]> {
  const data = await fetchJson<SpellListResponse>(`${BASE_URL}/spells`, signal);
  return data.results;
}

export async function fetchClasses(signal?: AbortSignal): Promise<ApiRef[]> {
  const data = await fetchJson<ClassListResponse>(`${BASE_URL}/classes`, signal);
  return data.results;
}

export async function fetchClassSpells(
  classIndex: string,
  signal?: AbortSignal,
): Promise<SpellSummary[]> {
  const data = await fetchJson<SpellListResponse>(
    `${BASE_URL}/classes/${encodeURIComponent(classIndex)}/spells`,
    signal,
  );
  return data.results;
}

export async function fetchSpellDetail(
  index: string,
  signal?: AbortSignal,
): Promise<SpellDetail> {
  return fetchJson<SpellDetail>(`${BASE_URL}/spells/${encodeURIComponent(index)}`, signal);
}

export function formatSpellLevel(level: number): string {
  return level === 0 ? 'Truque' : `Nível ${level}`;
}

export function translateSchool(schoolName: string): string {
  const map: Record<string, string> = {
    Abjuration: 'Abjuração',
    Conjuration: 'Conjuração',
    Divination: 'Adivinhação',
    Enchantment: 'Encantamento',
    Evocation: 'Evocação',
    Illusion: 'Ilusão',
    Necromancy: 'Necromancia',
    Transmutation: 'Transmutação',
  };
  return map[schoolName] ?? schoolName;
}

export function translateComponent(code: string): string {
  switch (code) {
    case 'V':
      return 'Verbal (V)';
    case 'S':
      return 'Somático (S)';
    case 'M':
      return 'Material (M)';
    default:
      return code;
  }
}
