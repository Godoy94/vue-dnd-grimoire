<script setup lang="ts">
import type { SpellSlotLevel, SpellSummary } from '../types/dnd';
import SpellCard from './SpellCard.vue';

defineProps<{
  preparedSpells: SpellSummary[];
  spellSlots: SpellSlotLevel[];
}>();

const emit = defineEmits<{
  select: [spell: SpellSummary];
  togglePrepared: [spell: SpellSummary];
  clearPrepared: [];
  expendSlot: [level: number];
  recoverSlot: [level: number];
  setMaxSlots: [level: number, max: number];
  longRest: [];
  explore: [];
}>();
</script>

<template>
  <div class="spellbook-layout">
    <section class="panel" aria-label="Rastreador de espaços de magia">
      <div class="panel__header">
        <div>
          <h2>Espaços de Magia (Spell Slots)</h2>
          <p class="muted">Controle seus espaços por círculo e recupere tudo no Descanso Longo.</p>
        </div>
        <button type="button" class="btn btn--primary" @click="emit('longRest')">
          ☾ Descanso Longo
        </button>
      </div>

      <div class="slots-grid">
        <div v-for="slot in spellSlots" :key="slot.level" class="slot-card">
          <div class="slot-card__head">
            <strong>Nível {{ slot.level }}</strong>
            <span class="slot-card__count">
              {{ slot.max - slot.used }} / {{ slot.max }} livres
            </span>
          </div>

          <div class="slot-pips" aria-hidden="true">
            <span
              v-for="n in slot.max"
              :key="n"
              class="slot-pip"
              :class="{ 'slot-pip--used': n > slot.max - slot.used }"
            />
            <span v-if="slot.max === 0" class="muted">Sem espaços</span>
          </div>

          <div class="slot-card__controls">
            <button
              type="button"
              class="btn btn--sm btn--secondary"
              :disabled="slot.used >= slot.max"
              @click="emit('expendSlot', slot.level)"
            >
              Gastar
            </button>
            <button
              type="button"
              class="btn btn--sm btn--ghost"
              :disabled="slot.used <= 0"
              @click="emit('recoverSlot', slot.level)"
            >
              Recuperar
            </button>
            <label class="slot-max-label">
              <span>Máx</span>
              <input
                type="number"
                min="0"
                max="9"
                class="slot-max-input"
                :value="slot.max"
                :aria-label="`Máximo de espaços de nível ${slot.level}`"
                @change="
                  emit(
                    'setMaxSlots',
                    slot.level,
                    Number(($event.target as HTMLInputElement).value),
                  )
                "
              />
            </label>
          </div>
        </div>
      </div>
    </section>

    <section class="panel" aria-label="Magias preparadas">
      <div class="panel__header">
        <div>
          <h2>Magias Preparadas ({{ preparedSpells.length }})</h2>
          <p class="muted">Salvas automaticamente no navegador via localStorage.</p>
        </div>
        <button
          v-if="preparedSpells.length > 0"
          type="button"
          class="btn btn--danger"
          @click="emit('clearPrepared')"
        >
          Limpar magias
        </button>
      </div>

      <div v-if="preparedSpells.length === 0" class="state-box">
        <p class="state-box__title">Nenhuma magia preparada no seu grimório.</p>
        <p class="muted">Explore o catálogo SRD para preparar truques e magias.</p>
        <button type="button" class="btn btn--primary" @click="emit('explore')">
          Explorar magias
        </button>
      </div>

      <div v-else class="spells-grid">
        <SpellCard
          v-for="spell in preparedSpells"
          :key="spell.index"
          :spell="spell"
          :prepared="true"
          @select="emit('select', $event)"
          @toggle-prepared="emit('togglePrepared', $event)"
        />
      </div>
    </section>
  </div>
</template>
