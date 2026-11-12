import { loadDbmsList } from './dataLoader.js';
import { getCompareIds, toggleCompareId } from './storage.js';

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export async function initCatalog() {
  const grid = document.getElementById('catalog-grid');
  const countEl = document.getElementById('catalog-count');
  const noticeEl = document.getElementById('catalog-notice');
  const searchInput = document.getElementById('filter-search');
  const modelSelect = document.getElementById('filter-model');
  const capSelect = document.getElementById('filter-cap');
  const sortSelect = document.getElementById('filter-sort');
  const resetBtn = document.getElementById('filter-reset');
  const modal = document.getElementById('db-modal');
  const modalBody = document.getElementById('db-modal-body');

  if (!grid) return;

  let allDbms = [];
  let noticeTimer = null;

  const showNotice = (message) => {
    if (!noticeEl) return;
    noticeEl.textContent = message;
    noticeEl.classList.remove('u-hidden');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      noticeEl.classList.add('u-hidden');
    }, 3200);
  };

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
                <span class="db-card__subtitle">Релиз: ${db.year} &bull; ${db.language}</span>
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

  const openModal = (dbId) => {
    if (!modal || !modalBody) return;
    const db = allDbms.find((item) => item.id === dbId);
    if (!db) return;

    const inCompare = getCompareIds().includes(db.id);
    const capClass = db.cap === 'CP' ? 'tag--cp' : 'tag--ap';

    modalBody.innerHTML = `
      <div class="db-modal__head">
        <div>
          <div class="card__tags u-mb-md">
            <span class="tag tag--model">${db.modelLabel}</span>
            <span class="tag ${capClass}">CAP: ${db.cap}</span>
            <span class="tag">${db.license}</span>
          </div>
          <h2 id="db-modal-title">${db.name}</h2>
        </div>
        <button class="db-modal__close" type="button" id="modal-close-btn" aria-label="Закрыть окно">&times;</button>
      </div>

      <p class="card__text u-mt-md">${db.summary}</p>

      <div class="db-modal__specs">
        <div class="db-modal__spec">
          <span class="db-modal__spec-key">Язык запросов</span>
          <span class="db-modal__spec-val">${db.queryLanguage}</span>
        </div>
        <div class="db-modal__spec">
          <span class="db-modal__spec-key">Масштабирование</span>
          <span class="db-modal__spec-val">${db.scaling}</span>
        </div>
        <div class="db-modal__spec">
          <span class="db-modal__spec-key">Задержка</span>
          <span class="db-modal__spec-val">${db.latency}</span>
        </div>
        <div class="db-modal__spec">
          <span class="db-modal__spec-key">Язык реализации / релиз</span>
          <span class="db-modal__spec-val">${db.language} (${db.year})</span>
        </div>
      </div>

      <div class="db-modal__cols">
        <div>
          <h3 class="u-mb-md">Преимущества</h3>
          <ul class="info-list">
            ${db.pros.map((p) => `<li class="info-list__item">${p}</li>`).join('')}
          </ul>
        </div>
        <div>
          <h3 class="u-mb-md">Ограничения</h3>
          <ul class="info-list">
            ${db.cons.map((c) => `<li class="info-list__item">${c}</li>`).join('')}
          </ul>
        </div>
      </div>

      <div class="code-viewer u-mt-md">
        <div class="code-viewer__bar">
          <span class="code-viewer__lang">Пример запроса — ${db.queryLanguage}</span>
          <button class="code-viewer__copy" type="button" id="modal-copy-query">Копировать</button>
        </div>
        <pre class="code-viewer__pre t-scroll"><code>${escapeHtml(db.queryExample)}</code></pre>
      </div>

      <div class="db-modal__actions">
        <button class="btn ${inCompare ? 'btn--active' : 'btn--primary'} btn--sm" type="button" id="modal-compare-btn" data-db-id="${db.id}">
          ${inCompare ? 'Убрать из сравнения' : '+ Добавить в сравнение'}
        </button>
        <a class="btn btn--secondary btn--sm" href="compare.html">Открыть таблицу сравнения &rarr;</a>
      </div>
    `;

    document.getElementById('modal-close-btn')?.addEventListener('click', () => modal.close());

    const copyBtn = document.getElementById('modal-copy-query');
    copyBtn?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(db.queryExample);
        copyBtn.textContent = 'Скопировано';
      } catch {
        copyBtn.textContent = 'Выделите вручную';
      }
      setTimeout(() => {
        copyBtn.textContent = 'Копировать';
      }, 1500);
    });

    const compareBtn = document.getElementById('modal-compare-btn');
    compareBtn?.addEventListener('click', () => {
      const res = toggleCompareId(db.id);
      if (res.limitReached) {
        showNotice('В сравнении может быть не более 4 СУБД. Уберите одну систему на странице сравнения.');
        return;
      }
      const active = res.ids.includes(db.id);
      compareBtn.textContent = active ? 'Убрать из сравнения' : '+ Добавить в сравнение';
      compareBtn.classList.toggle('btn--active', active);
      compareBtn.classList.toggle('btn--primary', !active);
      renderCards();
    });

    modal.showModal();
  };

  grid.addEventListener('click', (event) => {
    const openBtn = event.target.closest('[data-open-db]');
    if (openBtn) {
      openModal(openBtn.dataset.openDb);
      return;
    }

    const compareBtn = event.target.closest('[data-toggle-compare]');
    if (compareBtn) {
      const result = toggleCompareId(compareBtn.dataset.toggleCompare);
      if (result.limitReached) {
        showNotice('Достигнут лимит: одновременно можно сравнивать до 4 СУБД.');
      }
      renderCards();
    }
  });

  modal?.addEventListener('click', (event) => {
    if (event.target === modal) {
      modal.close();
    }
  });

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
