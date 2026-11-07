// Интерактивный обозреватель четырех моделей NoSQL на странице models.html

const MODEL_DATA = {
  document: {
    title: 'Документоориентированная модель (MongoDB / CouchDB)',
    badge: 'JSON / BSON',
    description:
      'Весь заказ вместе со списком товаров и адресом доставки хранится внутри одного самодостаточного JSON-документа. Приложение получает полную карточку заказа за одно чтение без объединения нескольких таблиц.',
    pros: [
      'Естественное соответствие объектам в JavaScript, Python и Go',
      'Разные документы в одной коллекции могут иметь разные дополнительные поля',
      'Вторичные индексы позволяют фильтровать по вложенным массивам',
    ],
    cons: [
      'При изменении названия товара в каталоге ранее встроенные копии не обновляются сами',
      'Крупные вложенные массивы (тысячи элементов) ухудшают производительность записи',
    ],
    systems: ['MongoDB', 'Apache CouchDB', 'Elasticsearch'],
    codeLang: 'MongoDB BSON / MQL',
    code: `// Коллекция orders — один вложенный документ
{
  "_id": "ord_4082",
  "customer": { "id": 109, "name": "Иван Петров", "city": "Москва" },
  "status": "paid",
  "createdAt": "2026-11-05T14:20:00Z",
  "items": [
    { "sku": "KB-87", "title": "Механическая клавиатура", "qty": 1, "price": 7900 },
    { "sku": "MS-04", "title": "Беспроводная мышь", "qty": 1, "price": 3400 }
  ],
  "total": 11300
}

// Выборка оплаченных заказов клиента
db.orders.find({ "customer.id": 109, "status": "paid" })
         .sort({ createdAt: -1 });`,
    svg: null,
  },
  'key-value': {
    title: 'Модель «ключ — значение» (Redis / DynamoDB)',
    badge: 'Hash / TTL',
    description:
      'Доступ строится строго по известному ключу с пространством имён. В Redis заказ разбивают на хеш атрибутов, список позиций и индекс последних заказов пользователя в отсортированном множестве.',
    pros: [
      'Время доступа O(1) и задержки менее миллисекунды',
      'Встроенный механизм устаревания ключей (TTL) для кэша и корзин',
      'Простейшее горизонтальное разделение по хешу ключа',
    ],
    cons: [
      'Невозможно выполнить произвольный поиск по полям без поддержания ручных индексов',
      'Сложнее анализировать агрегированные отчёты по всем ключам',
    ],
    systems: ['Redis', 'Amazon DynamoDB'],
    codeLang: 'Redis CLI',
    code: `# Атрибуты заказа в структуре Hash
HSET order:4082 customer_id 109 status "paid" total 11300 city "Москва"

# Позиции заказа в виде JSON-элементов списка
RPUSH order:4082:items '{"sku":"KB-87","qty":1,"price":7900}' '{"sku":"MS-04","qty":1,"price":3400}'

# Индекс заказов клиента по времени (Sorted Set)
ZADD user:109:orders 1793888400 "order:4082"

# Автоочистка кэша через 24 часа
EXPIRE order:4082 86400`,
    svg: null,
  },
  'wide-column': {
    title: 'Модель семейств столбцов (Cassandra / ScyllaDB / HBase)',
    badge: 'Partition + Clustering Key',
    description:
      'Таблица проектируется под конкретный запрос: ключ партиционирования (customer_id) определяет узел хранения, а ключ кластеризации (created_at) сортирует заказы на диске в обратном хронологическом порядке.',
    pros: [
      'Линейный рост скорости записи при добавлении узлов кластера',
      'Быстрое чтение диапазонов (например, последние 20 заказов клиента)',
      'Надёжное хранение миллиардов событий и логов',
    ],
    cons: [
      'Для нового фильтра (например, по городу) требуется отдельная денормализованная таблица',
      'Операции UPDATE/DELETE создают маркеры удаления (tombstones)',
    ],
    systems: ['Apache Cassandra', 'ScyllaDB', 'Apache HBase'],
    codeLang: 'Cassandra CQL',
    code: `CREATE TABLE orders_by_customer (
  customer_id int,
  created_at timestamp,
  order_id text,
  status text,
  total int,
  items_json text,
  PRIMARY KEY ((customer_id), created_at, order_id)
) WITH CLUSTERING ORDER BY (created_at DESC);

-- Чтение последних 10 заказов клиента выполняется за одно чтение партиции
SELECT order_id, status, total
FROM orders_by_customer
WHERE customer_id = 109
LIMIT 10;`,
    svg: null,
  },
  graph: {
    title: 'Графовая модель (Neo4j / ArangoDB)',
    badge: 'Узлы и рёбра',
    description:
      'Покупатель, заказ, товары и категории представлены отдельными вершинами, соединёнными направленными рёбрами со свойствами. Такой формат позволяет мгновенно строить рекомендации «с этим товаром покупают».',
    pros: [
      'Глубокие многошаговые обходы связей без каскада дорогих JOIN',
      'Наглядная структура предметной области для аналитики и антифрода',
      'Поддержка свойств как у вершин, так и у самих связей',
    ],
    cons: [
      'Менее эффективна для массового пакетного сканирования миллионов записей',
      'Шардирование плотных графов между серверами требует аккуратного разбиения',
    ],
    systems: ['Neo4j', 'ArangoDB'],
    codeLang: 'Neo4j Cypher',
    code: `CREATE (u:Customer {id: 109, name: "Иван Петров"})
CREATE (o:Order {id: "ord_4082", status: "paid", total: 11300})
CREATE (p1:Product {sku: "KB-87", title: "Клавиатура"})
CREATE (p2:Product {sku: "MS-04", title: "Мышь"})
CREATE (u)-[:PLACED {at: "2026-11-05"}]->(o)
CREATE (o)-[:CONTAINS {qty: 1}]->(p1)
CREATE (o)-[:CONTAINS {qty: 1}]->(p2);

// Поиск сопутствующих товаров
MATCH (:Product {sku: "KB-87"})<-[:CONTAINS]-(:Order)-[:CONTAINS]->(rec:Product)
RETURN rec.title, count(*) AS freq ORDER BY freq DESC;`,
    svg: `
      <div class="graph-preview">
        <div class="graph-preview__caption">Визуализация графа заказа #4082 (вершины и направленные связи)</div>
        <svg viewBox="0 0 540 165" role="img" aria-label="Схема графа сущностей заказа">
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-accent)" />
            </marker>
          </defs>
          <line x1="125" y1="82" x2="225" y2="82" stroke="var(--color-accent)" stroke-width="2.2" marker-end="url(#arrow)" />
          <text x="175" y="72" text-anchor="middle" fill="var(--color-text-muted)" font-size="11" font-weight="600">PLACED</text>

          <line x1="315" y1="70" x2="398" y2="42" stroke="var(--color-accent)" stroke-width="2.2" marker-end="url(#arrow)" />
          <text x="358" y="45" text-anchor="middle" fill="var(--color-text-muted)" font-size="11" font-weight="600">CONTAINS</text>

          <line x1="315" y1="95" x2="398" y2="124" stroke="var(--color-accent)" stroke-width="2.2" marker-end="url(#arrow)" />
          <text x="358" y="128" text-anchor="middle" fill="var(--color-text-muted)" font-size="11" font-weight="600">CONTAINS</text>

          <rect x="16" y="54" width="108" height="56" rx="12" fill="var(--color-accent-soft)" stroke="var(--color-accent)" stroke-width="2" />
          <text x="70" y="78" text-anchor="middle" fill="var(--color-text)" font-size="12" font-weight="700">:Customer</text>
          <text x="70" y="96" text-anchor="middle" fill="var(--color-text-muted)" font-size="11">Иван Петров</text>

          <rect x="232" y="54" width="84" height="56" rx="12" fill="var(--color-warn-soft)" stroke="var(--color-warn)" stroke-width="2" />
          <text x="274" y="78" text-anchor="middle" fill="var(--color-text)" font-size="12" font-weight="700">:Order</text>
          <text x="274" y="96" text-anchor="middle" fill="var(--color-text-muted)" font-size="11">#4082</text>

          <rect x="405" y="14" width="120" height="50" rx="12" fill="var(--color-info-soft)" stroke="var(--color-info)" stroke-width="2" />
          <text x="465" y="36" text-anchor="middle" fill="var(--color-text)" font-size="12" font-weight="700">:Product</text>
          <text x="465" y="53" text-anchor="middle" fill="var(--color-text-muted)" font-size="11">Клавиатура</text>

          <rect x="405" y="100" width="120" height="50" rx="12" fill="var(--color-info-soft)" stroke="var(--color-info)" stroke-width="2" />
          <text x="465" y="122" text-anchor="middle" fill="var(--color-text)" font-size="12" font-weight="700">:Product</text>
          <text x="465" y="139" text-anchor="middle" fill="var(--color-text-muted)" font-size="11">Мышь</text>
        </svg>
      </div>`,
  },
};

function escapeHtml(str) {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function initModelsExplorer() {
  const buttons = document.querySelectorAll('[data-model-tab]');
  const container = document.getElementById('model-explorer-view');
  if (!container || buttons.length === 0) return;

  const render = (key) => {
    const item = MODEL_DATA[key] || MODEL_DATA.document;

    buttons.forEach((btn) => {
      const active = btn.dataset.modelTab === key;
      btn.classList.toggle('tabs__btn--active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const prosHtml = item.pros.map((p) => `<li class="info-list__item">${p}</li>`).join('');
    const consHtml = item.cons.map((c) => `<li class="info-list__item">${c}</li>`).join('');
    const sysHtml = item.systems.map((s) => `<span class="tag tag--model">${s}</span>`).join('');

    container.innerHTML = `
      <article class="explorer__info t-fade-in">
        <span class="tag tag--model">${item.badge}</span>
        <h3 class="u-mt-sm">${item.title}</h3>
        <p class="card__text u-mt-sm">${item.description}</p>

        <div class="explorer__meta">
          <div>
            <h4 class="u-mb-md">Сильные стороны</h4>
            <ul class="info-list">${prosHtml}</ul>
          </div>
          <div>
            <h4 class="u-mb-md">Ограничения</h4>
            <ul class="info-list">${consHtml}</ul>
          </div>
        </div>

        <div class="card__footer u-mt-lg">
          <div class="card__tags">${sysHtml}</div>
          <a class="btn btn--secondary btn--sm" href="catalog.html?model=${key}">Открыть в каталоге &rarr;</a>
        </div>
      </article>

      <div class="t-fade-in">
        <div class="code-viewer">
          <div class="code-viewer__bar">
            <span class="code-viewer__lang">${item.codeLang}</span>
            <button class="code-viewer__copy" type="button" id="copy-model-code">Копировать</button>
          </div>
          <pre class="code-viewer__pre t-scroll"><code>${escapeHtml(item.code)}</code></pre>
        </div>
        ${item.svg || ''}
      </div>
    `;

    const copyBtn = document.getElementById('copy-model-code');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(item.code);
          copyBtn.textContent = 'Скопировано';
        } catch {
          copyBtn.textContent = 'Выделите код вручную';
        }
        setTimeout(() => {
          copyBtn.textContent = 'Копировать';
        }, 1600);
      });
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => render(btn.dataset.modelTab));
  });

  render('document');
}
