import { beforeEach, describe, expect, it } from 'vitest';
import {
  createDefaultSlots,
  SPELLBOOK_STORAGE_KEY,
  useSpellbookStorage,
} from './useSpellbookStorage';
import type { SpellSummary } from '../types/dnd';

const fireball: SpellSummary = {
  index: 'fireball',
  name: 'Fireball',
  level: 3,
  url: '/api/2014/spells/fireball',
};

const acidSplash: SpellSummary = {
  index: 'acid-splash',
  name: 'Acid Splash',
  level: 0,
  url: '/api/2014/spells/acid-splash',
};

beforeEach(() => {
  localStorage.clear();
});

describe('useSpellbookStorage', () => {
  it('initializes with empty prepared spells and 9 default slot levels', () => {
    const { preparedSpells, spellSlots, remainingSlotsTotal } = useSpellbookStorage();
    expect(preparedSpells.value).toEqual([]);
    expect(spellSlots.value).toHaveLength(9);
    expect(remainingSlotsTotal.value).toBe(13);
  });

  it('recovers safely from corrupted localStorage JSON', () => {
    localStorage.setItem(SPELLBOOK_STORAGE_KEY, 'not-valid-json');
    const { preparedSpells, spellSlots } = useSpellbookStorage();
    expect(preparedSpells.value).toEqual([]);
    expect(spellSlots.value).toHaveLength(9);
  });

  it('loads saved prepared spells and slot counts from localStorage', () => {
    const slots = createDefaultSlots();
    slots[0]!.used = 2;
    localStorage.setItem(
      SPELLBOOK_STORAGE_KEY,
      JSON.stringify({ prepared: [fireball], slots }),
    );

    const { isPrepared, spellSlots } = useSpellbookStorage();
    expect(isPrepared('fireball')).toBe(true);
    expect(spellSlots.value[0]?.used).toBe(2);
  });

  it('toggles prepared spells, sorts by level then name, and persists', () => {
    const { togglePrepared, preparedSpells, preparedCount } = useSpellbookStorage();
    togglePrepared(fireball);
    togglePrepared(acidSplash);
    expect(preparedCount.value).toBe(2);
    expect(preparedSpells.value[0]?.index).toBe('acid-splash');
    expect(preparedSpells.value[1]?.index).toBe('fireball');

    togglePrepared(fireball);
    expect(preparedCount.value).toBe(1);
  });

  it('clears all prepared spells', () => {
    const { togglePrepared, clearPrepared, preparedCount } = useSpellbookStorage();
    togglePrepared(fireball);
    clearPrepared();
    expect(preparedCount.value).toBe(0);
  });

  it('expends and recovers spell slots within bounds', () => {
    const { expendSlot, recoverSlot, spellSlots } = useSpellbookStorage();
    expendSlot(1);
    expendSlot(1);
    expect(spellSlots.value[0]?.used).toBe(2);

    recoverSlot(1);
    expect(spellSlots.value[0]?.used).toBe(1);

    recoverSlot(1);
    recoverSlot(1); // should not go negative
    expect(spellSlots.value[0]?.used).toBe(0);
  });

  it('does not expend slots beyond max', () => {
    const { expendSlot, spellSlots } = useSpellbookStorage();
    expendSlot(5); // default max = 1
    expendSlot(5);
    expect(spellSlots.value[4]?.used).toBe(1);
  });

  it('clamps max slots between 0 and 9 and adjusts used when max shrinks', () => {
    const { expendSlot, setMaxSlots, spellSlots } = useSpellbookStorage();
    expendSlot(1);
    expendSlot(1);
    expendSlot(1);
    setMaxSlots(1, 2);
    expect(spellSlots.value[0]?.max).toBe(2);
    expect(spellSlots.value[0]?.used).toBe(2);

    setMaxSlots(1, 99);
    expect(spellSlots.value[0]?.max).toBe(9);
  });

  it('restores all spent slots on longRest', () => {
    const { expendSlot, longRest, remainingSlotsTotal } = useSpellbookStorage();
    expendSlot(1);
    expendSlot(2);
    expendSlot(3);
    expect(remainingSlotsTotal.value).toBe(10);

    longRest();
    expect(remainingSlotsTotal.value).toBe(13);
  });
});
