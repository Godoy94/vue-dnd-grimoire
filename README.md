# Grimório D&D 5e

Explorador de magias e gerenciador de grimório para **Dungeons & Dragons 5ª Edição (SRD)** construído com **Vue 3.5.48**, **TypeScript** e **Vite**, consumindo a **D&D 5e SRD API** (pública e sem chave).

![Screenshot do Grimório D&D 5e](docs/screenshot.png)

## Funcionalidades

- **Catálogo completo de magias SRD** com busca instantânea por nome.
- **Filtros por nível** (*Truque* e *Níveis 1 a 9*) e **por classe** (*Wizard*, *Cleric*, *Bard*, etc.) diretamente via API.
- **Modal de detalhes sob demanda** com cache em memória: exibe escola de magia, tempo de conjuração, alcance, duração, concentração/ritual, componentes (V/S/M + material), classes compatíveis, descrição completa e efeitos em níveis superiores.
- **Meu Grimório persistido em `localStorage`**:
  - Lista de **magias preparadas** ordenadas por nível;
  - **Rastreador de Espaços de Magia (Spell Slots)** para níveis 1–9 com botões *Gastar*, *Recuperar*, ajuste de máximo e **Descanso Longo**.
- **Estados completos de interface**: carregamento, erro com *Tentar novamente* (no catálogo e no modal) e estado vazio com limpeza de filtros.

## API Pública Consumida

- [D&D 5e SRD API](https://www.dnd5eapi.co/) — endpoints `/api/2014/spells`, `/api/2014/spells/{index}`, `/api/2014/classes` e `/api/2014/classes/{index}/spells` (sem necessidade de chave ou autenticação).

## Stack

- **Vue 3.5.48** (`<script setup lang="ts">`, Composition API)
- **TypeScript** (modo `strict`) + `vue-tsc`
- **Vite 8** + `@vitejs/plugin-vue`
- **Vitest** + **@vue/test-utils** + **jsdom** (30 testes unitários e de componente com `fetch` mockado)
- **oxlint** para lint rápido
- **GitHub Actions** (CI em Node 22)

## Estrutura de Pastas

```text
src/
├── components/       # SpellCard, SpellDetailModal, SpellbookPanel
├── composables/      # useSpellbookStorage (+ testes)
├── services/         # dndApi.ts (+ testes)
├── styles/           # main.css
├── types/            # dnd.ts
├── App.vue           # Orquestração principal (+ App.spec.ts)
└── main.ts
```

## Como Executar

```bash
npm install
npm run dev       # Servidor de desenvolvimento
npm run lint      # Verificação de lint (oxlint)
npm run typecheck # Verificação de tipos (vue-tsc)
npm test          # Testes unitários e de componente (Vitest)
npm run build     # Build de produção
```
