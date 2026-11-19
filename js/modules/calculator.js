// Фильтр отраслевых кейсов и интерактивный калькулятор кластера на use-cases.html

export function initUseCases() {
  const filterBtns = document.querySelectorAll('[data-case-filter]');
  const cards = document.querySelectorAll('[data-case-category]');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = btn.dataset.caseFilter;
      filterBtns.forEach((b) => b.classList.toggle('tabs__btn--active', b === btn));
      cards.forEach((card) => {
        const visible = cat === 'all' || card.dataset.caseCategory === cat;
        card.classList.toggle('u-hidden', !visible);
      });
    });
  });

  const form = document.getElementById('cluster-form');
  const output = document.getElementById('cluster-result');
  if (!form || !output) return;

  const calculate = () => {
    const rawGb = Number(document.getElementById('calc-raw').value);
    const rf = Number(document.getElementById('calc-rf').value);
    const growth = Number(document.getElementById('calc-growth').value);
    const nodeCap = Number(document.getElementById('calc-node-cap').value);

    const errRaw = document.getElementById('err-raw');
    const errGrowth = document.getElementById('err-growth');
    const errCap = document.getElementById('err-node-cap');

    let valid = true;
    errRaw.textContent = '';
    errGrowth.textContent = '';
    errCap.textContent = '';

    if (!Number.isFinite(rawGb) || rawGb < 10 || rawGb > 500000) {
      errRaw.textContent = 'Укажите значение от 10 до 500 000 ГБ';
      valid = false;
    }
    if (!Number.isFinite(growth) || growth < 0 || growth > 500) {
      errGrowth.textContent = 'Укажите рост от 0% до 500%';
      valid = false;
    }
    if (!Number.isFinite(nodeCap) || nodeCap < 100 || nodeCap > 32000) {
      errCap.textContent = 'Ёмкость диска узла: от 100 до 32 000 ГБ';
      valid = false;
    }

    if (!valid) return;

    // 30% запас на compaction, индексы и WAL-журналы
    const overheadFactor = 1.3;
    const totalNowGb = Math.round(rawGb * rf * overheadFactor);
    const totalYearGb = Math.round(totalNowGb * (1 + growth / 100));
    const usablePerNode = Math.round(nodeCap * 0.75);
    const minNodes = Math.max(rf, Math.ceil(totalYearGb / usablePerNode));
    const quorum = Math.floor(rf / 2) + 1;
    const maxFailures = Math.floor((rf - 1) / 2);

    const visibleNodes = Math.min(minNodes, 8);
    const perNodeLoad = Math.round(totalYearGb / minNodes);

    const nodesHtml = Array.from({ length: visibleNodes }, (_, idx) => `
      <div class="shard-node">
        <span class="shard-node__title">Node ${idx + 1}</span>
        <span>~${perNodeLoad} ГБ</span>
      </div>
    `).join('');

    const moreNote = minNodes > 8 ? `<div class="shard-node"><span class="shard-node__title">+${minNodes - 8} узлов</span><span>всего ${minNodes}</span></div>` : '';

    output.innerHTML = `
      <h3 class="card__title">Расчётная конфигурация кластера</h3>
      <div class="cluster-output">
        <div class="stat-card">
          <div class="stat-card__value">${(totalYearGb / 1024).toFixed(2)} ТБ</div>
          <div class="stat-card__label">Ёмкость через год (RF=${rf}, запас +30%)</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__value">${minNodes}</div>
          <div class="stat-card__label">Рекомендуемое число узлов (загрузка диска &le; 75%)</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__value">R=${quorum}, W=${quorum}</div>
          <div class="stat-card__label">Кворум для строгой согласованности (R + W &gt; ${rf})</div>
        </div>
        <div class="stat-card">
          <div class="stat-card__value">${maxFailures}</div>
          <div class="stat-card__label">Допустимый одновременный отказ узлов без простоя</div>
        </div>
      </div>

      <div>
        <div class="cap-panel__box-label u-mt-sm">Распределение нагрузки по узлам кольца</div>
        <div class="shard-grid">${nodesHtml}${moreNote}</div>
      </div>
    `;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    calculate();
  });

  calculate();
}
