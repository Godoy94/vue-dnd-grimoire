<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import SpellCard from './components/SpellCard.vue';
import SpellDetailModal from './components/SpellDetailModal.vue';
import SpellbookPanel from './components/SpellbookPanel.vue';
import { useSpellbookStorage } from './composables/useSpellbookStorage';
import {
  fetchAllSpells,
  fetchClasses,
  fetchClassSpells,
  fetchSpellDetail,
  formatSpellLevel,
} from './services/dndApi';
import type { ActiveView, ApiRef, SpellDetail, SpellSummary } from './types/dnd';

const LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const activeView = ref<ActiveView>('explore');
const searchQuery = ref('');
const selectedLevel = ref<number | 'all'>('all');
const selectedClass = ref('');

const spells = ref<SpellSummary[]>([]);
const classes = ref<ApiRef[]>([]);
const loading = ref(false);
const errorMessage = ref<string | null>(null);

const selectedSpell = ref<SpellSummary | null>(null);
const spellDetail = ref<SpellDetail | null>(null);
const detailLoading = ref(false);
const detailError = ref<string | null>(null);
const detailCache = new Map<string, SpellDetail>();

const {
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
} = useSpellbookStorage();

const filteredSpells = computed(() => {
  const term = searchQuery.value.trim().toLowerCase();
  return spells.value.filter((spell) => {
    const matchesLevel =
      selectedLevel.value === 'all' || spell.level === selectedLevel.value;
    const matchesName = term.length === 0 || spell.name.toLowerCase().includes(term);
    return matchesLevel && matchesName;
  });
});

const hasActiveFilters = computed(
  () =>
    searchQuery.value.trim().length > 0 ||
    selectedLevel.value !== 'all' ||
    selectedClass.value !== '',
);

async function loadCatalog(): Promise<void> {
  loading.value = true;
  errorMessage.value = null;

  try {
    const [spellList, classList] = await Promise.all([
      selectedClass.value ? fetchClassSpells(selectedClass.value) : fetchAllSpells(),
      classes.value.length > 0 ? Promise.resolve(classes.value) : fetchClasses(),
    ]);
    spells.value = spellList;
    classes.value = classList;
  } catch (err) {
    errorMessage.value =
      err instanceof Error ? err.message : 'Erro ao carregar o catálogo de magias.';
  } finally {
    loading.value = false;
  }
}

async function openSpellDetail(spell: SpellSummary): Promise<void> {
  selectedSpell.value = spell;
  detailError.value = null;

  const cached = detailCache.get(spell.index);
  if (cached) {
    spellDetail.value = cached;
    detailLoading.value = false;
    return;
  }

  spellDetail.value = null;
  detailLoading.value = true;
  try {
    const detail = await fetchSpellDetail(spell.index);
    detailCache.set(spell.index, detail);
    if (selectedSpell.value?.index === spell.index) {
      spellDetail.value = detail;
    }
  } catch (err) {
    if (selectedSpell.value?.index === spell.index) {
      detailError.value =
        err instanceof Error ? err.message : 'Não foi possível carregar os detalhes da magia.';
    }
  } finally {
    if (selectedSpell.value?.index === spell.index) {
      detailLoading.value = false;
    }
  }
}

function closeModal(): void {
  selectedSpell.value = null;
  spellDetail.value = null;
  detailError.value = null;
}

function clearFilters(): void {
  searchQuery.value = '';
  selectedLevel.value = 'all';
  if (selectedClass.value !== '') {
    selectedClass.value = '';
  }
}

watch(selectedClass, () => {
  void loadCatalog();
});

onMounted(() => {
  void loadCatalog();
});
</script>

<template>
  <div class="app-shell">
    <header class="hero">
      <div class="hero__inner">
        <div>
          <span class="hero__eyebrow">D&amp;D 5ª Edição SRD · Vue 3.5</span>
          <h1 class="hero__title">Grimório D&amp;D 5e</h1>
          <p class="hero__subtitle">
            Consulte magias arcanas e divinas, filtre por círculo ou classe e gerencie seus espaços de magia.
          </p>
        </div>

        <div class="hero__stats" aria-label="Resumo do personagem">
          <div class="stat-chip">
            <span class="stat-chip__value">{{ spells.length || '—' }}</span>
            <span class="stat-chip__label">Magias no catálogo</span>
          </div>
          <div class="stat-chip stat-chip--gold">
            <span class="stat-chip__value">{{ preparedCount }}</span>
            <span class="stat-chip__label">Preparadas</span>
          </div>
          <div class="stat-chip">
            <span class="stat-chip__value">{{ remainingSlotsTotal }}</span>
            <span class="stat-chip__label">Espaços livres</span>
          </div>
        </div>
      </div>

      <nav class="tabs" aria-label="Navegação do grimório">
        <button
          type="button"
          class="tab"
          :class="{ 'tab--active': activeView === 'explore' }"
          @click="activeView = 'explore'"
        >
          Explorar Magias
        </button>
        <button
          type="button"
          class="tab"
          :class="{ 'tab--active': activeView === 'spellbook' }"
          @click="activeView = 'spellbook'"
        >
          ✦ Meu Grimório ({{ preparedCount }})
        </button>
      </nav>
    </header>

    <main class="container">
      <template v-if="activeView === 'explore'">
        <section class="toolbar" aria-label="Filtros de magias">
          <label class="field field--grow">
            <span class="field__label">Buscar magia</span>
            <input
              v-model="searchQuery"
              type="search"
              class="input"
              placeholder="Ex.: Fireball, Shield, Cure Wounds..."
            />
          </label>

          <label class="field">
            <span class="field__label">Classe</span>
            <select v-model="selectedClass" class="select">
              <option value="">Todas as classes</option>
              <option v-for="cls in classes" :key="cls.index" :value="cls.index">
                {{ cls.name }}
              </option>
            </select>
          </label>

          <button
            v-if="hasActiveFilters"
            type="button"
            class="btn btn--ghost"
            @click="clearFilters"
          >
            Limpar filtros
          </button>
        </section>

        <div class="level-strip" role="group" aria-label="Filtrar por nível da magia">
          <button
            type="button"
            class="level-pill"
            :class="{ 'level-pill--active': selectedLevel === 'all' }"
            @click="selectedLevel = 'all'"
          >
            Todos
          </button>
          <button
            v-for="lvl in LEVELS"
            :key="lvl"
            type="button"
            class="level-pill"
            :class="{ 'level-pill--active': selectedLevel === lvl }"
            @click="selectedLevel = lvl"
          >
            {{ formatSpellLevel(lvl) }}
          </button>
        </div>

        <div v-if="loading" class="state-box" role="status" aria-live="polite">
          <div class="spinner" aria-hidden="true" />
          <p class="state-box__title">Invocando catálogo do SRD 5e...</p>
        </div>

        <div v-else-if="errorMessage" class="state-box state-box--error" role="alert">
          <p class="state-box__title">Não foi possível abrir o grimório</p>
          <p class="muted">{{ errorMessage }}</p>
          <button type="button" class="btn btn--primary" @click="loadCatalog">
            Tentar novamente
          </button>
        </div>

        <div v-else-if="filteredSpells.length === 0" class="state-box">
          <p class="state-box__title">Nenhuma magia encontrada com esses filtros.</p>
          <p class="muted">Tente outro termo ou selecione todos os círculos de magia.</p>
          <button type="button" class="btn btn--secondary" @click="clearFilters">
            Limpar filtros
          </button>
        </div>

        <template v-else>
          <p class="results-summary">
            Exibindo <strong>{{ filteredSpells.length }}</strong> de
            <strong>{{ spells.length }}</strong> magias
          </p>
          <div class="spells-grid">
            <SpellCard
              v-for="spell in filteredSpells"
              :key="spell.index"
              :spell="spell"
              :prepared="isPrepared(spell.index)"
              @select="openSpellDetail"
              @toggle-prepared="togglePrepared"
            />
          </div>
        </template>
      </template>

      <SpellbookPanel
        v-else
        :prepared-spells="preparedSpells"
        :spell-slots="spellSlots"
        @select="openSpellDetail"
        @toggle-prepared="togglePrepared"
        @clear-prepared="clearPrepared"
        @expend-slot="expendSlot"
        @recover-slot="recoverSlot"
        @set-max-slots="setMaxSlots"
        @long-rest="longRest"
        @explore="activeView = 'explore'"
      />
    </main>

    <SpellDetailModal
      v-if="selectedSpell"
      :spell-summary="selectedSpell"
      :detail="spellDetail"
      :loading="detailLoading"
      :error="detailError"
      :prepared="isPrepared(selectedSpell.index)"
      @close="closeModal"
      @retry="selectedSpell && openSpellDetail(selectedSpell)"
      @toggle-prepared="togglePrepared"
    />

    <footer class="footer">
      <p>
        Dados fornecidos pela
        <a href="https://www.dnd5eapi.co/" target="_blank" rel="noreferrer">
          D&amp;D 5e SRD API
        </a>
        (pública e sem chave).
      </p>
    </footer>
  </div>
</template>
