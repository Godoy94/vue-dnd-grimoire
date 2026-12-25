<script setup lang="ts">
import type { SpellSummary } from '../types/dnd';
import { formatSpellLevel } from '../services/dndApi';

defineProps<{
  spell: SpellSummary;
  prepared: boolean;
}>();

const emit = defineEmits<{
  select: [spell: SpellSummary];
  togglePrepared: [spell: SpellSummary];
}>();
</script>

<template>
  <article class="spell-card">
    <div class="spell-card__top">
      <span class="level-badge" :class="{ 'level-badge--cantrip': spell.level === 0 }">
        {{ formatSpellLevel(spell.level) }}
      </span>
      <span v-if="prepared" class="prepared-pill">Preparada</span>
    </div>

    <h3 class="spell-card__title">{{ spell.name }}</h3>

    <div class="spell-card__actions">
      <button type="button" class="btn btn--secondary" @click="emit('select', spell)">
        Ler grimório
      </button>
      <button
        type="button"
        class="btn"
        :class="prepared ? 'btn--active' : 'btn--ghost'"
        :aria-pressed="prepared"
        @click="emit('togglePrepared', spell)"
      >
        {{ prepared ? '✦ No grimório' : '✧ Preparar' }}
      </button>
    </div>
  </article>
</template>
