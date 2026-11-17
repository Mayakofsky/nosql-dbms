import { saveCompareIds } from './storage.js';

function scoreDbms(db, prefs) {
  let score = 0;
  const reasons = [];

  // 1. Модель данных / специализация (42 балла)
  if (prefs.structure === 'search') {
    if (db.tags.includes('search')) {
      score += 42;
      reasons.push('оптимизирована для полнотекстового поиска и фасетов');
    } else if (db.model === 'document') {
      score += 24;
      reasons.push('поддерживает текстовые индексы поверх JSON-документов');
    } else {
      score += 8;
    }
  } else if (db.model === prefs.structure) {
    score += 42;
    reasons.push(`точное совпадение модели хранения (${db.modelLabel})`);
  } else if (db.tags.includes(prefs.structure)) {
    score += 28;
    reasons.push('поддерживает смежную модель данных');
  } else {
    score += 6;
  }

  // 2. CAP-гарантии (20 баллов)
  if (prefs.cap === 'any') {
    score += 18;
  } else if (db.cap === prefs.cap) {
    score += 20;
    reasons.push(`соответствует классу ${db.cap} по теореме CAP`);
  } else {
    score += 4;
  }

  // 3. Профиль нагрузки (18 баллов)
  if (prefs.workload === 'read') {
    score += Math.round((db.scores.read / 100) * 18);
    if (db.scores.read >= 90) reasons.push('высокая скорость операций чтения');
  } else if (prefs.workload === 'write') {
    score += Math.round((db.scores.write / 100) * 18);
    if (db.scores.write >= 90) reasons.push('рассчитана на интенсивную запись');
  } else {
    const avg = (db.scores.read + db.scores.write) / 2;
    score += Math.round((avg / 100) * 18);
  }

  // 4. Задержка ответа (10 баллов)
  if (prefs.latency === 'low') {
    if (db.tags.includes('low-latency')) {
      score += 10;
      reasons.push('обеспечивает минимальную задержку ответа');
    } else {
      score += 4;
    }
  } else {
    score += 9;
  }

  // 5. Масштабирование (10 баллов)
  if (prefs.scale === 'high') {
    score += Math.round((db.scores.scale / 100) * 10);
    if (db.scores.scale >= 90) reasons.push('линейно масштабируется в кластере');
  } else {
    score += 9;
  }

  return {
    db,
    percent: Math.min(100, Math.round(score)),
    reasons: reasons.slice(0, 3),
  };
}

export function initWizard(allDbms) {
  const form = document.getElementById('wizard-form');
  const resultsEl = document.getElementById('wizard-results');
  const resetBtn = document.getElementById('wizard-reset');

  if (!form || !resultsEl || !Array.isArray(allDbms) || allDbms.length === 0) return;

  const evaluate = () => {
    const formData = new FormData(form);
    const prefs = {
      structure: formData.get('structure'),
      cap: formData.get('cap'),
      workload: formData.get('workload'),
      latency: formData.get('latency'),
      scale: formData.get('scale'),
    };

    const ranked = allDbms
      .map((db) => scoreDbms(db, prefs))
      .sort((a, b) => b.percent - a.percent)
      .slice(0, 3);

    const topIds = ranked.map((item) => item.db.id);

    resultsEl.innerHTML = `
      ${ranked
        .map(
          (item, index) => `
          <article class="wizard-item t-fade-in">
            <div class="wizard-item__head">
              <div>
                <span class="tag tag--model">#${index + 1}</span>
                <strong style="margin-left: 0.4rem;">${item.db.name}</strong>
                <span class="tag ${item.db.cap === 'CP' ? 'tag--cp' : 'tag--ap'}" style="margin-left: 0.35rem;">${item.db.cap}</span>
              </div>
              <span class="wizard-item__score">${item.percent}%</span>
            </div>
            <div class="wizard-bar" role="progressbar" aria-valuenow="${item.percent}" aria-valuemin="0" aria-valuemax="100">
              <div class="wizard-bar__fill" style="width: ${item.percent}%"></div>
            </div>
            <p class="card__text">
              ${item.reasons.length ? `Ключевые факторы: ${item.reasons.join('; ')}.` : item.db.summary}
            </p>
          </article>`
        )
        .join('')}
      <div>
        <button class="btn btn--secondary btn--sm" type="button" id="wizard-apply-compare">
          Загрузить ТОП-3 в таблицу и диаграмму сравнения &uarr;
        </button>
      </div>
    `;

    document.getElementById('wizard-apply-compare')?.addEventListener('click', () => {
      saveCompareIds(topIds);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    evaluate();
  });

  resetBtn?.addEventListener('click', () => {
    setTimeout(evaluate, 0);
  });

  evaluate();
}
