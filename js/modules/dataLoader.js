// Асинхронная загрузка локальных JSON-данных с кэшированием в памяти

const cache = new Map();

export async function loadJson(relativePath) {
  if (cache.has(relativePath)) {
    return cache.get(relativePath);
  }

  const response = await fetch(relativePath, {
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Не удалось загрузить ${relativePath} (HTTP ${response.status})`);
  }

  const data = await response.json();
  cache.set(relativePath, data);
  return data;
}

export function loadDbmsList() {
  return loadJson('./data/dbms.json');
}

export function loadQuizQuestions() {
  return loadJson('./data/quiz.json');
}
