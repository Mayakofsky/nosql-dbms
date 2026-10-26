// Обертка над localStorage с безопасным парсингом JSON

const KEYS = {
  theme: 'nosql_theme',
  compare: 'nosql_compare',
  quizHistory: 'nosql_quiz_history',
  submissions: 'nosql_submissions',
};

const DEFAULT_COMPARE = ['mongodb', 'redis', 'cassandra'];

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // В приватном режиме или при переполнении квоты запись может быть недоступна
  }
}

export function getSavedTheme() {
  try {
    const value = window.localStorage.getItem(KEYS.theme);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null;
  }
}

export function saveTheme(theme) {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export function getCompareIds() {
  const saved = safeRead(KEYS.compare, null);
  if (Array.isArray(saved) && saved.length > 0) {
    return saved.slice(0, 4);
  }
  return [...DEFAULT_COMPARE];
}

export function saveCompareIds(ids) {
  const unique = [...new Set(ids)].slice(0, 4);
  safeWrite(KEYS.compare, unique);
  window.dispatchEvent(new CustomEvent('comparechange', { detail: { ids: unique } }));
  return unique;
}

export function toggleCompareId(id) {
  const current = getCompareIds();
  if (current.includes(id)) {
    return {
      ids: saveCompareIds(current.filter((item) => item !== id)),
      added: false,
      limitReached: false,
    };
  }
  if (current.length >= 4) {
    return { ids: current, added: false, limitReached: true };
  }
  return {
    ids: saveCompareIds([...current, id]),
    added: true,
    limitReached: false,
  };
}

export function resetCompareIds() {
  return saveCompareIds(DEFAULT_COMPARE);
}

export function getQuizHistory() {
  const list = safeRead(KEYS.quizHistory, []);
  return Array.isArray(list) ? list : [];
}

export function addQuizResult(entry) {
  const next = [entry, ...getQuizHistory()].slice(0, 8);
  safeWrite(KEYS.quizHistory, next);
  return next;
}

export function getSubmissions() {
  const list = safeRead(KEYS.submissions, []);
  return Array.isArray(list) ? list : [];
}

export function saveSubmissions(list) {
  safeWrite(KEYS.submissions, list);
  return list;
}
