import {
  NUCLEO_01_META,
  NUCLEO_01_SUBCATEGORIES,
  NUCLEO_01_SECTIONS
} from './data/nucleo01Data.js';
import { renderNucleo01Page, renderFilterableSections } from './pages/Nucleo01Page.js';
import { buildContextualAIResponse } from './components/ContextualAIPanel.js';

export function mountNucleo01(container, { onSubcategoryNavigate = null } = {}) {
  if (!container) {
    throw new Error('Container inválido para montagem do Núcleo 01.');
  }

  const abortController = new AbortController();
  const { signal } = abortController;

  const allItems = [
    ...NUCLEO_01_SECTIONS.featured,
    ...NUCLEO_01_SECTIONS.courses,
    ...NUCLEO_01_SECTIONS.videos,
    ...NUCLEO_01_SECTIONS.research,
    ...NUCLEO_01_SECTIONS.projects
  ];

  const state = {
    searchQuery: '',
    activeSubcategorySlug: '',
    modalSubcategorySlug: null,
    modalItemId: null,
    ai: {
      mode: 'aprender',
      subcategorySlug: '',
      messages: [
        {
          role: 'assistant',
          scopeLabel: 'Núcleo 01 — Tecnologia, Engenharia e Inovação',
          text: 'Olá! Sou o assistente do Núcleo 01. Como posso te ajudar hoje?',
          references: []
        }
      ]
    }
  };

  function render({ scrollAiToBottom = false } = {}) {
    const prevAiBox = container.querySelector('#n01-ai-messages');
    const prevAiScrollTop = prevAiBox ? prevAiBox.scrollTop : 0;

    container.innerHTML = renderNucleo01Page({
      meta: NUCLEO_01_META,
      subcategories: NUCLEO_01_SUBCATEGORIES,
      sections: NUCLEO_01_SECTIONS,
      state
    });

    const nextAiBox = container.querySelector('#n01-ai-messages');
    if (nextAiBox) {
      nextAiBox.scrollTop = scrollAiToBottom ? nextAiBox.scrollHeight : prevAiScrollTop;
    }
  }

  function renderFilterableOnly() {
    const subSection = container.querySelector('#sec-subcategorias');
    const contentGrid = container.querySelector('#n01-content-grid');

    if (!subSection || !contentGrid) {
      render();
      return;
    }

    const { subcategoriesHtml, contentGridHtml } = renderFilterableSections({
      subcategories: NUCLEO_01_SUBCATEGORIES,
      sections: NUCLEO_01_SECTIONS,
      state
    });

    subSection.innerHTML = subcategoriesHtml;
    contentGrid.innerHTML = contentGridHtml;
  }

  function submitAiQuestion(question) {
    const cleanQ = String(question || '').trim();
    if (!cleanQ) return;

    const modeLabels = { aprender: 'Aprender', pensar: 'Pensar', resolver: 'Resolver' };
    state.ai.messages.push({
      role: 'user',
      modeLabel: modeLabels[state.ai.mode] || 'Aprender',
      text: cleanQ
    });

    const response = buildContextualAIResponse({
      question: cleanQ,
      mode: state.ai.mode,
      subcategorySlug: state.ai.subcategorySlug,
      subcategories: NUCLEO_01_SUBCATEGORIES,
      allItems
    });

    state.ai.messages.push({
      role: 'assistant',
      scopeLabel: response.scopeLabel,
      text: response.guidance,
      references: response.references
    });

    render({ scrollAiToBottom: true });
  }

  function openSubcategory(slug) {
    const subcategory = NUCLEO_01_SUBCATEGORIES.find(s => s.slug === slug);
    if (!subcategory) return;

    if (typeof window !== 'undefined' && window.location) {
      window.location.hash = subcategory.route;
    }

    if (typeof onSubcategoryNavigate === 'function') {
      onSubcategoryNavigate(subcategory);
      return;
    }

    state.modalSubcategorySlug = slug;
    render();
  }

  container.addEventListener(
    'input',
    event => {
      const target = event.target;
      if (target && target.id === 'n01-search-input') {
        state.searchQuery = target.value;
        renderFilterableOnly();
      }
    },
    { signal }
  );

  container.addEventListener(
    'change',
    event => {
      const target = event.target;
      if (target && target.dataset.action === 'set-ai-subcategory') {
        state.ai.subcategorySlug = target.value;
      }
    },
    { signal }
  );

  container.addEventListener(
    'submit',
    event => {
      const form = event.target;
      if (!form || form.dataset.action !== 'submit-ai-question') return;
      event.preventDefault();
      const input = form.querySelector('input[name="aiPrompt"]');
      submitAiQuestion(input ? input.value : '');
    },
    { signal }
  );

  container.addEventListener(
    'click',
    event => {
      const actionEl = event.target.closest('[data-action]');
      if (!actionEl) return;

      const action = actionEl.dataset.action;

      if (action === 'reset-filters') {
        state.searchQuery = '';
        state.activeSubcategorySlug = '';
        if (typeof window !== 'undefined' && window.location) {
          window.location.hash = NUCLEO_01_META.baseRoute;
        }
        render();
        return;
      }

      if (action === 'clear-subcategory-filter') {
        state.activeSubcategorySlug = '';
        render();
        return;
      }

      if (action === 'open-subcategory') {
        openSubcategory(actionEl.dataset.slug);
        return;
      }

      if (action === 'close-subcategory-modal') {
        state.modalSubcategorySlug = null;
        render();
        return;
      }

      if (action === 'filter-by-subcategory') {
        state.activeSubcategorySlug = actionEl.dataset.slug || '';
        state.modalSubcategorySlug = null;
        render();
        return;
      }

      if (action === 'open-item') {
        state.modalItemId = actionEl.dataset.itemId || null;
        render();
        return;
      }

      if (action === 'close-item-modal') {
        state.modalItemId = null;
        render();
        return;
      }

      if (action === 'close-modal-backdrop' && event.target === actionEl) {
        state.modalSubcategorySlug = null;
        state.modalItemId = null;
        render();
        return;
      }

      if (action === 'focus-ai') {
        const aiSection = container.querySelector('#sec-ia-contextual');
        const aiInput = container.querySelector('#n01-ai-input');
        aiSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        aiInput?.focus();
        return;
      }

      if (action === 'open-ai-mode') {
        state.ai.mode = actionEl.dataset.mode || 'resolver';
        render();
        const aiInput = container.querySelector('#n01-ai-input');
        aiInput?.focus();
        return;
      }

      if (action === 'open-ai-for-subcategory') {
        state.modalSubcategorySlug = null;
        state.modalItemId = null;
        state.ai.subcategorySlug = actionEl.dataset.slug || '';
        render();
        const aiInput = container.querySelector('#n01-ai-input');
        aiInput?.focus();
        return;
      }

      if (action === 'set-ai-mode') {
        state.ai.mode = actionEl.dataset.mode || 'aprender';
        render();
        return;
      }

      if (action === 'quick-ai-prompt') {
        submitAiQuestion(actionEl.dataset.prompt || '');
      }
    },
    { signal }
  );

  if (typeof document !== 'undefined') {
    document.addEventListener(
      'keydown',
      event => {
        if (event.key === 'Escape' && (state.modalSubcategorySlug || state.modalItemId)) {
          state.modalSubcategorySlug = null;
          state.modalItemId = null;
          render();
        }
      },
      { signal }
    );
  }

  render();

  return {
    getState: () => ({ ...state }),
    destroy: () => {
      abortController.abort();
      container.innerHTML = '';
    }
  };
}

if (typeof document !== 'undefined') {
  const root = document.getElementById('nucleo-01-root');
  if (root) {
    mountNucleo01(root);
  }
}
