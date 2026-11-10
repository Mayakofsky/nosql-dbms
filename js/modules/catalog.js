import { loadDbmsList } from './dataLoader.js';
import { getCompareIds } from './storage.js';

export async function initCatalog() {
  const grid = document.getElementById('catalog-grid');
  const countEl = document.getElementById('catalog-count');
  const searchInput = document.getElementById('filter-search');
  const modelSelect = document.getElementById('filter-model');
  const capSelect = document.getElementById('filter-cap');
  const sortSelect = document.getElementById('filter-sort');
  const resetBtn = document.getElementById('filter-reset');

  if (!grid) return;

  let allDbms = [];
  try {
    allDbms = await loadDbmsList();
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">${err.message}</div>`;
    return;
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get('model') && modelSelect) {
    modelSelect.value = params.get('model');
  }
  if (params.get('cap') && capSelect) {
    capSelect.value = params.get('cap');
  }

  const renderCards = () => {
    const query = (searchInput?.value || '').trim().toLowerCase();
    const model = modelSelect?.value || 'all';
    const cap = capSelect?.value || 'all';
    const sort = sortSelect?.value || 'default';
    const compareIds = getCompareIds();

    let filtered = allDbms.filter((db) => {
      const matchesModel = model === 'all' || db.model === model;
      const matchesCap = cap === 'all' || db.cap === cap;
      const haystack = `${db.name} ${db.modelLabel} ${db.summary} ${db.useCases.join(' ')}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      return matchesModel && matchesCap && matchesQuery;
    });

    if (sort === 'name') {
      filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'write' || sort === 'read' || sort === 'scale') {
      filtered = [...filtered].sort((a, b) => b.scores[sort] - a.scores[sort]);
    }

    if (countEl) {
      countEl.textContent = `Показано СУБД: ${filtered.length} из ${allDbms.length}`;
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div class="empty-state">
          <p>По выбранным фильтрам ничего не найдено. Попробуйте изменить запрос или сбросить ограничения.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered
      .map((db) => {
        const inCompare = compareIds.includes(db.id);
        const capClass = db.cap === 'CP' ? 'tag--cp' : 'tag--ap';
        return `
          <article class="card t-fade-in">
            <div class="card__header">
              <div>
                <h3 class="card__title">${db.name}</h3>
                <span class="u-text-muted" style="font-size: 0.82rem;">Релиз: ${db.year} &bull; ${db.language}</span>
              </div>
              <span class="tag ${capClass}">${db.cap}</span>
            </div>

            <div class="card__tags">
              <span class="tag tag--model">${db.modelLabel}</span>
              <span class="tag">${db.latency}</span>
            </div>

            <p class="card__text">${db.summary}</p>

            <div class="db-card__metrics" aria-label="Оценки характеристик">
              <div class="db-card__metric">
                <span class="db-card__metric-val">${db.scores.read}</span>
                <span class="db-card__metric-lbl">Чтение</span>
              </div>
              <div class="db-card__metric">
                <span class="db-card__metric-val">${db.scores.write}</span>
                <span class="db-card__metric-lbl">Запись</span>
              </div>
              <div class="db-card__metric">
                <span class="db-card__metric-val">${db.scores.scale}</span>
                <span class="db-card__metric-lbl">Масштаб</span>
              </div>
            </div>

            <div class="card__footer">
              <button class="btn btn--secondary btn--sm" type="button" data-open-db="${db.id}">Подробнее</button>
              <button class="btn btn--sm ${inCompare ? 'btn--active' : 'btn--ghost'}" type="button" data-toggle-compare="${db.id}">
                ${inCompare ? 'В сравнении ✓' : '+ Сравнить'}
              </button>
            </div>
          </article>
        `;
      })
      .join('');
  };

  [searchInput, modelSelect, capSelect, sortSelect].forEach((el) => {
    if (!el) return;
    el.addEventListener('input', renderCards);
    el.addEventListener('change', renderCards);
  });

  resetBtn?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (modelSelect) modelSelect.value = 'all';
    if (capSelect) capSelect.value = 'all';
    if (sortSelect) sortSelect.value = 'default';
    renderCards();
  });

  renderCards();
}
