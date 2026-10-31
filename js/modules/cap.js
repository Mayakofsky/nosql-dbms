// Интерактивный разбор теоремы CAP на главной странице

const CAP_MODES = {
  CP: {
    code: 'CP',
    badgeClass: 'tag--cp',
    title: 'CP — Согласованность и устойчивость к разделению',
    summary:
      'При обрыве связи между узлами кластера система жертвует частью доступности (отклоняет запись или чтение в изолированном сегменте), но гарантирует, что клиент не получит устаревшие или противоречивые данные.',
    scenario:
      'Финансовые транзакции, остатки товаров на складе, блокировки и хранение конфигурации кластера, где рассинхронизация критичнее кратковременного отказа.',
    examples: ['MongoDB', 'Redis', 'Apache HBase', 'Neo4j'],
    catalogQuery: 'catalog.html?cap=CP',
  },
  AP: {
    code: 'AP',
    badgeClass: 'tag--ap',
    title: 'AP — Доступность и устойчивость к разделению',
    summary:
      'Даже при сетевом разрыве каждый доступный узел продолжает принимать запросы на чтение и запись. После восстановления сети узлы синхронизируются по модели конечной согласованности (Eventual Consistency).',
    scenario:
      'Корзины интернет-магазинов, ленты новостей, сбор телеметрии IoT, аналитика кликов и распределённые каталоги с высокой нагрузкой на запись.',
    examples: ['Apache Cassandra', 'Amazon DynamoDB', 'Apache CouchDB', 'ScyllaDB'],
    catalogQuery: 'catalog.html?cap=AP',
  },
  CA: {
    code: 'CA',
    badgeClass: 'tag--ca',
    title: 'CA — Согласованность и доступность (без сетевого разделения)',
    summary:
      'Комбинация достижима только на одиночном узле или внутри кластера без сетевых разрывов. В реальных распределённых системах сетевые сбои неизбежны, поэтому при масштабировании приходится выбирать между CP и AP.',
    scenario:
      'Классические реляционные СУБД (PostgreSQL, MySQL) на одном сервере или вертикально масштабируемые инсталляции без географического шардирования.',
    examples: ['PostgreSQL (один узел)', 'MySQL (классическая схема)'],
    catalogQuery: 'catalog.html',
  },
};

export function initCapBoard() {
  const buttons = document.querySelectorAll('[data-cap-select]');
  const edges = document.querySelectorAll('[data-cap-edge]');
  const panel = document.getElementById('cap-panel');

  if (!panel || buttons.length === 0) return;

  const renderMode = (modeKey) => {
    const mode = CAP_MODES[modeKey] || CAP_MODES.CP;

    buttons.forEach((btn) => {
      const isActive = btn.dataset.capSelect === mode.code;
      btn.classList.toggle('btn--active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    edges.forEach((edge) => {
      edge.classList.toggle('cap-svg__edge--active', edge.dataset.capEdge === mode.code);
    });

    const chips = mode.examples
      .map((name) => `<span class="tag ${mode.badgeClass}">${name}</span>`)
      .join('');

    panel.innerHTML = `
      <span class="tag ${mode.badgeClass}">Класс ${mode.code}</span>
      <h3 class="cap-panel__title u-mt-sm">${mode.title}</h3>
      <p class="cap-panel__text">${mode.summary}</p>
      <div class="cap-panel__box">
        <div class="cap-panel__box-label">Типичное применение</div>
        <p class="card__text">${mode.scenario}</p>
      </div>
      <div>
        <div class="cap-panel__box-label">Представители</div>
        <div class="cap-panel__examples">${chips}</div>
      </div>
      <div class="u-mt-md">
        <a class="btn btn--secondary btn--sm" href="${mode.catalogQuery}">Показать в каталоге СУБД &rarr;</a>
      </div>
    `;
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => renderMode(btn.dataset.capSelect));
  });

  edges.forEach((edge) => {
    edge.addEventListener('click', () => renderMode(edge.dataset.capEdge));
  });

  renderMode('CP');
}
