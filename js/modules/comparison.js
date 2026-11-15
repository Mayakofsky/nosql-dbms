import { loadDbmsList } from './dataLoader.js';
import { getCompareIds, saveCompareIds, resetCompareIds } from './storage.js';

export async function initComparison(onRenderChart = null) {
  const chipsEl = document.getElementById('compare-chips');
  const selectEl = document.getElementById('compare-add-select');
  const addBtn = document.getElementById('compare-add-btn');
  const resetBtn = document.getElementById('compare-reset-btn');
  const tableWrap = document.getElementById('compare-table-wrap');

  if (!tableWrap || !chipsEl) return [];

  let allDbms = [];
  try {
    allDbms = await loadDbmsList();
  } catch (err) {
    tableWrap.innerHTML = `<div class="empty-state">${err.message}</div>`;
    return [];
  }

  const render = () => {
    const selectedIds = getCompareIds();
    const selected = selectedIds
      .map((id) => allDbms.find((db) => db.id === id))
      .filter(Boolean);

    chipsEl.innerHTML = selected.length
      ? selected
          .map(
            (db) => `
            <span class="compare-chip">
              ${db.name}
              <button class="compare-chip__remove" type="button" data-remove-compare="${db.id}" aria-label="Убрать ${db.name}">&times;</button>
            </span>`
          )
          .join('')
      : '<span class="u-text-muted">Список сравнения пуст — выберите СУБД справа</span>';

    if (selectEl) {
      const available = allDbms.filter((db) => !selectedIds.includes(db.id));
      selectEl.innerHTML = available.length
        ? available.map((db) => `<option value="${db.id}">${db.name} (${db.modelLabel})</option>`).join('')
        : '<option value="">Все СУБД добавлены</option>';
      selectEl.disabled = available.length === 0 || selected.length >= 4;
      if (addBtn) addBtn.disabled = available.length === 0 || selected.length >= 4;
    }

    if (selected.length === 0) {
      tableWrap.innerHTML = '<div class="empty-state">Добавьте минимум одну СУБД для отображения таблицы сравнения.</div>';
    } else {
      const rows = [
        { label: 'Модель данных', get: (d) => `<span class="tag tag--model">${d.modelLabel}</span>` },
        { label: 'Класс CAP', get: (d) => `<span class="tag ${d.cap === 'CP' ? 'tag--cp' : 'tag--ap'}">${d.cap}</span>` },
        { label: 'Язык запросов', get: (d) => d.queryLanguage },
        { label: 'Масштабирование', get: (d) => d.scaling },
        { label: 'Типичная задержка', get: (d) => d.latency },
        { label: 'Язык / год релиза', get: (d) => `${d.language} (${d.year})` },
        { label: 'Лицензия', get: (d) => d.license },
        { label: 'Основные сценарии', get: (d) => d.useCases.join('; ') },
      ];

      tableWrap.innerHTML = `
        <table class="compare-table">
          <thead>
            <tr>
              <th>Параметр</th>
              ${selected.map((d) => `<th>${d.name}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (row) => `
                <tr>
                  <td>${row.label}</td>
                  ${selected.map((d) => `<td>${row.get(d)}</td>`).join('')}
                </tr>`
              )
              .join('')}
          </tbody>
        </table>
      `;
    }

    if (typeof onRenderChart === 'function') {
      onRenderChart(selected);
    }
  };

  chipsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-remove-compare]');
    if (!btn) return;
    const next = getCompareIds().filter((id) => id !== btn.dataset.removeCompare);
    saveCompareIds(next);
  });

  addBtn?.addEventListener('click', () => {
    const id = selectEl?.value;
    if (!id) return;
    const current = getCompareIds();
    if (current.length < 4 && !current.includes(id)) {
      saveCompareIds([...current, id]);
    }
  });

  resetBtn?.addEventListener('click', () => {
    resetCompareIds();
  });

  window.addEventListener('comparechange', render);
  render();
  return allDbms;
}
