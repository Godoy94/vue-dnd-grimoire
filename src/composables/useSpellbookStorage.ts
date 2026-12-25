import { computed, ref } from 'vue';
import type { SpellSlotLevel, SpellSummary, SpellbookState } from '../types/dnd';

export const SPELLBOOK_STORAGE_KEY = 'vue-dnd-grimoire:spellbook';

export function createDefaultSlots(): SpellSlotLevel[] {
  const defaults = [4, 3, 3, 2, 1, 0, 0, 0, 0];
  return defaults.map((max, idx) => ({
    level: idx + 1,
    max,
    used: 0,
  }));
}

function readStoredState(): SpellbookState {
  try {
    const raw = localStorage.getItem(SPELLBOOK_STORAGE_KEY);
    if (!raw) {
      return { prepared: [], slots: createDefaultSlots() };
    }
    const parsed = JSON.parse(raw) as Partial<SpellbookState>;
    const prepared = Array.isArray(parsed.prepared)
      ? parsed.prepared.filter(
          (item): item is SpellSummary =>
            typeof item === 'object' &&
            item !== null &&
            typeof item.index === 'string' &&
            typeof item.name === 'string' &&
            typeof item.level === 'number',
        )
      : [];

    const slots =
      Array.isArray(parsed.slots) && parsed.slots.length === 9
        ? parsed.slots.map((slot, idx) => {
            const max = Math.max(0, Math.min(9, Number(slot.max) || 0));
            const used = Math.max(0, Math.min(max, Number(slot.used) || 0));
            return { level: idx + 1, max, used };
          })
        : createDefaultSlots();

    return { prepared, slots };
  } catch {
    return { prepared: [], slots: createDefaultSlots() };
  }
}

function writeStoredState(state: SpellbookState): void {
  try {
    localStorage.setItem(SPELLBOOK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export function useSpellbookStorage() {
  const initial = readStoredState();
  const preparedSpells = ref<SpellSummary[]>(initial.prepared);
  const spellSlots = ref<SpellSlotLevel[]>(initial.slots);

  const preparedIndexes = computed(() => new Set(preparedSpells.value.map((s) => s.index)));
  const preparedCount = computed(() => preparedSpells.value.length);
  const remainingSlotsTotal = computed(() =>
    spellSlots.value.reduce((acc, s) => acc + Math.max(0, s.max - s.used), 0),
  );

  function persist(): void {
    writeStoredState({
      prepared: preparedSpells.value,
      slots: spellSlots.value,
    });
  }

  function isPrepared(index: string): boolean {
    return preparedIndexes.value.has(index);
  }

  function togglePrepared(spell: SpellSummary): void {
    if (isPrepared(spell.index)) {
      preparedSpells.value = preparedSpells.value.filter((s) => s.index !== spell.index);
    } else {
      preparedSpells.value = [...preparedSpells.value, spell].sort(
        (a, b) => a.level - b.level || a.name.localeCompare(b.name),
      );
    }
    persist();
  }

  function clearPrepared(): void {
    preparedSpells.value = [];
    persist();
  }

  function expendSlot(level: number): void {
    spellSlots.value = spellSlots.value.map((slot) =>
      slot.level === level && slot.used < slot.max
        ? { ...slot, used: slot.used + 1 }
        : slot,
    );
    persist();
  }

  function recoverSlot(level: number): void {
    spellSlots.value = spellSlots.value.map((slot) =>
      slot.level === level && slot.used > 0
        ? { ...slot, used: slot.used - 1 }
        : slot,
    );
    persist();
  }

  function setMaxSlots(level: number, nextMax: number): void {
    const clamped = Math.max(0, Math.min(9, nextMax));
    spellSlots.value = spellSlots.value.map((slot) =>
      slot.level === level
        ? { ...slot, max: clamped, used: Math.min(slot.used, clamped) }
        : slot,
    );
    persist();
  }

  function longRest(): void {
    spellSlots.value = spellSlots.value.map((slot) => ({ ...slot, used: 0 }));
    persist();
  }

  return {
    preparedSpells,
    spellSlots,
    preparedCount,
    remainingSlotsTotal,
    isPrepared,
    togglePrepared,
    clearPrepared,
    expendSlot,
    recoverSlot,
    setMaxSlots,
    longRest,
  };
}
