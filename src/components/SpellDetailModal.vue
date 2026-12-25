<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue';
import type { SpellDetail, SpellSummary } from '../types/dnd';
import {
  formatSpellLevel,
  translateComponent,
  translateSchool,
} from '../services/dndApi';

defineProps<{
  spellSummary: SpellSummary;
  detail: SpellDetail | null;
  loading: boolean;
  error: string | null;
  prepared: boolean;
}>();

const emit = defineEmits<{
  close: [];
  retry: [];
  togglePrepared: [spell: SpellSummary];
}>();

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    emit('close');
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown);
});
</script>

<template>
  <div
    class="modal-backdrop"
    role="dialog"
    aria-modal="true"
    :aria-labelledby="`spell-title-${spellSummary.index}`"
    @click.self="emit('close')"
  >
    <div class="modal">
      <button
        type="button"
        class="modal__close"
        aria-label="Fechar detalhes da magia"
        @click="emit('close')"
      >
        ✕
      </button>

      <div class="modal__header">
        <div>
          <span class="level-badge" :class="{ 'level-badge--cantrip': spellSummary.level === 0 }">
            {{ formatSpellLevel(spellSummary.level) }}
          </span>
          <h2 :id="`spell-title-${spellSummary.index}`" class="modal__title">
            {{ spellSummary.name }}
          </h2>
          <p v-if="detail" class="modal__subtitle">
            Escola de {{ translateSchool(detail.school.name) }}
            <span v-if="detail.ritual"> · Ritual</span>
            <span v-if="detail.concentration"> · Concentração</span>
          </p>
        </div>

        <button
          type="button"
          class="btn"
          :class="prepared ? 'btn--active' : 'btn--primary'"
          :aria-pressed="prepared"
          @click="emit('togglePrepared', spellSummary)"
        >
          {{ prepared ? '✦ Remover do grimório' : '✧ Preparar magia' }}
        </button>
      </div>

      <div v-if="loading" class="state-box state-box--compact" role="status">
        <div class="spinner" aria-hidden="true" />
        <p>Consultando pergaminhos arcanos...</p>
      </div>

      <div v-else-if="error" class="state-box state-box--error state-box--compact" role="alert">
        <p>{{ error }}</p>
        <button type="button" class="btn btn--primary" @click="emit('retry')">
          Tentar novamente
        </button>
      </div>

      <template v-else-if="detail">
        <dl class="meta-grid">
          <div class="meta-box">
            <dt>Tempo de conjuração</dt>
            <dd>{{ detail.casting_time }}</dd>
          </div>
          <div class="meta-box">
            <dt>Alcance</dt>
            <dd>{{ detail.range }}</dd>
          </div>
          <div class="meta-box">
            <dt>Duração</dt>
            <dd>{{ detail.duration }}</dd>
          </div>
          <div class="meta-box">
            <dt>Componentes</dt>
            <dd>{{ detail.components.map(translateComponent).join(', ') }}</dd>
          </div>
        </dl>

        <p v-if="detail.material" class="material-note">
          <strong>Material:</strong> {{ detail.material }}
        </p>

        <div class="spell-section">
          <h3>Descrição</h3>
          <p v-for="(paragraph, idx) in detail.desc" :key="idx" class="spell-paragraph">
            {{ paragraph }}
          </p>
        </div>

        <div v-if="detail.higher_level && detail.higher_level.length > 0" class="spell-section">
          <h3>Em níveis superiores</h3>
          <p
            v-for="(paragraph, idx) in detail.higher_level"
            :key="idx"
            class="spell-paragraph"
          >
            {{ paragraph }}
          </p>
        </div>

        <div v-if="detail.classes.length > 0" class="spell-section">
          <h3>Classes compatíveis</h3>
          <div class="pill-list">
            <span v-for="cls in detail.classes" :key="cls.index" class="class-pill">
              {{ cls.name }}
            </span>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>
