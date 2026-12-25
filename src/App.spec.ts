import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import App from './App.vue';
import { SPELLBOOK_STORAGE_KEY } from './composables/useSpellbookStorage';
import type { ApiRef, SpellDetail, SpellSummary } from './types/dnd';

const sampleSpells: SpellSummary[] = [
  { index: 'acid-splash', name: 'Acid Splash', level: 0, url: '/api/2014/spells/acid-splash' },
  { index: 'shield', name: 'Shield', level: 1, url: '/api/2014/spells/shield' },
  { index: 'fireball', name: 'Fireball', level: 3, url: '/api/2014/spells/fireball' },
];

const wizardSpells: SpellSummary[] = [sampleSpells[1]!, sampleSpells[2]!];

const sampleClasses: ApiRef[] = [
  { index: 'wizard', name: 'Wizard', url: '/api/2014/classes/wizard' },
  { index: 'cleric', name: 'Cleric', url: '/api/2014/classes/cleric' },
];

const fireballDetail: SpellDetail = {
  index: 'fireball',
  name: 'Fireball',
  level: 3,
  school: { index: 'evocation', name: 'Evocation', url: '/api/2014/magic-schools/evocation' },
  casting_time: '1 action',
  range: '150 feet',
  duration: 'Instantaneous',
  concentration: false,
  ritual: false,
  components: ['V', 'S', 'M'],
  material: 'A tiny ball of bat guano and sulfur.',
  desc: ['A bright streak flashes from your pointing finger.'],
  higher_level: ['When you cast this spell using a spell slot of 4th level or higher...'],
  classes: [{ index: 'wizard', name: 'Wizard', url: '/api/2014/classes/wizard' }],
};

const originalFetch = globalThis.fetch;

function mockApi() {
  return vi.fn().mockImplementation(async (url: string) => {
    if (url.endsWith('/classes')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ count: sampleClasses.length, results: sampleClasses }),
      };
    }
    if (url.includes('/classes/wizard/spells')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ count: wizardSpells.length, results: wizardSpells }),
      };
    }
    if (url.endsWith('/spells/fireball')) {
      return {
        ok: true,
        status: 200,
        json: async () => fireballDetail,
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ count: sampleSpells.length, results: sampleSpells }),
    };
  });
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('App — Grimório D&D 5e', () => {
  it('shows loading state while fetching catalog', async () => {
    let resolveFn!: (v: unknown) => void;
    globalThis.fetch = vi.fn().mockReturnValue(
      new Promise((r) => {
        resolveFn = r;
      }),
    ) as unknown as typeof fetch;

    const wrapper = mount(App);
    await wrapper.vm.$nextTick();
    expect(wrapper.text()).toContain('Invocando catálogo do SRD 5e...');

    resolveFn({ ok: true, status: 200, json: async () => ({ count: 0, results: [] }) });
    await flushPromises();
  });

  it('renders spells and level badges after loading', async () => {
    globalThis.fetch = mockApi() as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.text()).toContain('Acid Splash');
    expect(wrapper.text()).toContain('Fireball');
    expect(wrapper.text()).toContain('Truque');
    expect(wrapper.text()).toContain('Nível 3');
  });

  it('shows error banner and retries successfully', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockResolvedValueOnce({ ok: false, status: 500 })
      .mockImplementation(mockApi());
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const wrapper = mount(App);
    await flushPromises();

    expect(wrapper.text()).toContain('Não foi possível abrir o grimório');
    await wrapper.find('.state-box button').trigger('click');
    await flushPromises();

    expect(wrapper.text()).toContain('Fireball');
  });

  it('filters spells instantly by search query', async () => {
    globalThis.fetch = mockApi() as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    await wrapper.find('input[type="search"]').setValue('fire');
    expect(wrapper.text()).toContain('Fireball');
    expect(wrapper.text()).not.toContain('Acid Splash');
  });

  it('shows empty state when no spells match and clears filters', async () => {
    globalThis.fetch = mockApi() as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    await wrapper.find('input[type="search"]').setValue('zzz-inexistente');
    expect(wrapper.text()).toContain('Nenhuma magia encontrada com esses filtros.');

    await wrapper.find('.state-box button').trigger('click');
    expect(wrapper.text()).toContain('Fireball');
  });

  it('filters spells by level pill (Truque / Nível 3)', async () => {
    globalThis.fetch = mockApi() as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    const pills = wrapper.findAll('.level-pill');
    await pills[1]!.trigger('click'); // Truque
    expect(wrapper.text()).toContain('Acid Splash');
    expect(wrapper.text()).not.toContain('Fireball');
  });

  it('filters spells by D&D class via /classes/{index}/spells', async () => {
    const fetchMock = mockApi();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    await wrapper.find('select').setValue('wizard');
    await flushPromises();

    expect(wrapper.text()).toContain('Fireball');
    expect(wrapper.text()).not.toContain('Acid Splash');
  });

  it('opens spell detail modal, loads full detail, and caches subsequent opens', async () => {
    const fetchMock = mockApi();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    const cards = wrapper.findAll('.spell-card');
    await cards[2]!.find('button.btn--secondary').trigger('click');
    await flushPromises();

    const dialog = wrapper.find('[role="dialog"]');
    expect(dialog.exists()).toBe(true);
    expect(dialog.text()).toContain('Escola de Evocação');
    expect(dialog.text()).toContain('150 feet');
    expect(dialog.text()).toContain('Verbal (V)');
    expect(dialog.text()).toContain('bat guano');

    await wrapper.find('.modal__close').trigger('click');
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);

    // Reopen should hit in-memory cache without another /spells/fireball fetch
    const detailCallsBefore = fetchMock.mock.calls.filter((c) =>
      String(c[0]).endsWith('/spells/fireball'),
    ).length;
    await cards[2]!.find('button.btn--secondary').trigger('click');
    await flushPromises();
    const detailCallsAfter = fetchMock.mock.calls.filter((c) =>
      String(c[0]).endsWith('/spells/fireball'),
    ).length;
    expect(detailCallsAfter).toBe(detailCallsBefore);
  });

  it('handles modal detail fetch error and retries', async () => {
    const baseMock = mockApi();
    let failedOnce = false;
    globalThis.fetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.endsWith('/spells/fireball') && !failedOnce) {
        failedOnce = true;
        return { ok: false, status: 503 };
      }
      return baseMock(url);
    }) as unknown as typeof fetch;

    const wrapper = mount(App);
    await flushPromises();

    const cards = wrapper.findAll('.spell-card');
    await cards[2]!.find('button.btn--secondary').trigger('click');
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').text()).toContain('HTTP 503');
    await wrapper.find('[role="dialog"] .state-box button').trigger('click');
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').text()).toContain('Escola de Evocação');
  });

  it('closes spell detail modal on Escape key', async () => {
    globalThis.fetch = mockApi() as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    const cards = wrapper.findAll('.spell-card');
    await cards[2]!.find('button.btn--secondary').trigger('click');
    await flushPromises();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await wrapper.vm.$nextTick();
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
  });

  it('prepares spell into Meu Grimório and persists to localStorage', async () => {
    globalThis.fetch = mockApi() as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    const prepBtns = wrapper.findAll('button').filter((b) => b.text().includes('Preparar'));
    await prepBtns[2]!.trigger('click');

    const stored = JSON.parse(localStorage.getItem(SPELLBOOK_STORAGE_KEY) ?? '{}');
    expect(stored.prepared).toHaveLength(1);
    expect(stored.prepared[0].index).toBe('fireball');

    const tabs = wrapper.findAll('button.tab');
    await tabs[1]!.trigger('click');
    expect(wrapper.text()).toContain('Magias Preparadas (1)');
    expect(wrapper.text()).toContain('Fireball');
  });

  it('spends and restores spell slots with Descanso Longo in Meu Grimório', async () => {
    globalThis.fetch = mockApi() as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    const tabs = wrapper.findAll('button.tab');
    await tabs[1]!.trigger('click');

    const firstSlot = wrapper.findAll('.slot-card')[0]!;
    expect(firstSlot.text()).toContain('4 / 4 livres');

    await firstSlot.findAll('button')[0]!.trigger('click'); // Gastar
    expect(firstSlot.text()).toContain('3 / 4 livres');

    const longRestBtn = wrapper.findAll('button').find((b) => b.text().includes('Descanso Longo'));
    await longRestBtn!.trigger('click');
    expect(firstSlot.text()).toContain('4 / 4 livres');
  });

  it('clears prepared spells in Meu Grimório', async () => {
    globalThis.fetch = mockApi() as unknown as typeof fetch;
    const wrapper = mount(App);
    await flushPromises();

    const prepBtns = wrapper.findAll('button').filter((b) => b.text().includes('Preparar'));
    await prepBtns[0]!.trigger('click');

    const tabs = wrapper.findAll('button.tab');
    await tabs[1]!.trigger('click');
    await wrapper.find('.btn--danger').trigger('click');

    expect(wrapper.text()).toContain('Nenhuma magia preparada no seu grimório.');
  });
});
