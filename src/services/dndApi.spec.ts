import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchAllSpells,
  fetchClasses,
  fetchClassSpells,
  fetchSpellDetail,
  formatSpellLevel,
  translateComponent,
  translateSchool,
} from './dndApi';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('dndApi', () => {
  it('fetches all spells from /api/2014/spells', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        count: 1,
        results: [{ index: 'fireball', name: 'Fireball', level: 3, url: '/api/2014/spells/fireball' }],
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const spells = await fetchAllSpells();
    expect(fetchMock).toHaveBeenCalledWith('https://www.dnd5eapi.co/api/2014/spells', {
      signal: undefined,
    });
    expect(spells).toHaveLength(1);
    expect(spells[0]?.index).toBe('fireball');
  });

  it('fetches classes from /api/2014/classes', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        count: 1,
        results: [{ index: 'wizard', name: 'Wizard', url: '/api/2014/classes/wizard' }],
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const classes = await fetchClasses();
    expect(fetchMock).toHaveBeenCalledWith('https://www.dnd5eapi.co/api/2014/classes', {
      signal: undefined,
    });
    expect(classes[0]?.name).toBe('Wizard');
  });

  it('fetches spells filtered by class index', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ count: 0, results: [] }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await fetchClassSpells('wizard');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://www.dnd5eapi.co/api/2014/classes/wizard/spells',
      { signal: undefined },
    );
  });

  it('fetches full spell detail by index', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ index: 'fireball', name: 'Fireball', level: 3 }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const detail = await fetchSpellDetail('fireball');
    expect(fetchMock).toHaveBeenCalledWith('https://www.dnd5eapi.co/api/2014/spells/fireball', {
      signal: undefined,
    });
    expect(detail.name).toBe('Fireball');
  });

  it('throws descriptive error when API responds with HTTP error', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: false, status: 502 }) as unknown as typeof fetch;
    await expect(fetchAllSpells()).rejects.toThrow(/HTTP 502/);
  });

  it('formats spell levels in pt-BR', () => {
    expect(formatSpellLevel(0)).toBe('Truque');
    expect(formatSpellLevel(1)).toBe('Nível 1');
    expect(formatSpellLevel(9)).toBe('Nível 9');
  });

  it('translates schools of magic to pt-BR and falls back for unknown', () => {
    expect(translateSchool('Evocation')).toBe('Evocação');
    expect(translateSchool('Necromancy')).toBe('Necromancia');
    expect(translateSchool('Chronurgy')).toBe('Chronurgy');
  });

  it('translates spell components V/S/M to pt-BR', () => {
    expect(translateComponent('V')).toBe('Verbal (V)');
    expect(translateComponent('S')).toBe('Somático (S)');
    expect(translateComponent('M')).toBe('Material (M)');
    expect(translateComponent('X')).toBe('X');
  });
});
