import { getSubmissions, saveSubmissions } from './storage.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function initFeedbackForm() {
  const form = document.getElementById('suggest-form');
  const statusEl = document.getElementById('sf-status');
  const listEl = document.getElementById('submission-list');

  if (!form || !listEl) return;

  const setFieldError = (fieldName, message) => {
    const field = form.querySelector(`[data-field="${fieldName}"]`);
    if (!field) return;
    const errSpan = field.querySelector('.form-field__error');
    const input = field.querySelector('input, select, textarea');
    const hasErr = Boolean(message);
    field.classList.toggle('form-field--invalid', hasErr);
    if (errSpan) errSpan.textContent = message || '';
    if (input) input.setAttribute('aria-invalid', String(hasErr));
  };

  const clearAllErrors = () => {
    ['author', 'email', 'dbName', 'model', 'docsUrl', 'description', 'consent'].forEach((f) =>
      setFieldError(f, '')
    );
  };

  const renderSubmissions = () => {
    const items = getSubmissions();
    if (items.length === 0) {
      listEl.innerHTML = `
        <div class="card">
          <p class="card__text">Пока нет отправленных заявок. Добавьте первую СУБД через форму слева.</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = items
      .map(
        (item) => `
        <article class="submission-item t-fade-in">
          <div>
            <div class="card__tags u-mb-md">
              <span class="tag tag--model">${escapeHtml(item.model)}</span>
              <span class="tag">${escapeHtml(item.createdAt)}</span>
            </div>
            <h4>${escapeHtml(item.dbName)}</h4>
            <p class="card__text u-mt-sm">${escapeHtml(item.description)}</p>
            <p class="u-text-muted u-mt-sm" style="font-size: 0.82rem;">
              Предложил: ${escapeHtml(item.author)} (${escapeHtml(item.email)})
              ${item.docsUrl ? ` &bull; <a href="${escapeHtml(item.docsUrl)}" target="_blank" rel="noopener noreferrer">Документация</a>` : ''}
            </p>
          </div>
          <button class="btn btn--ghost btn--sm" type="button" data-delete-submission="${item.id}" aria-label="Удалить заявку">Удалить</button>
        </article>`
      )
      .join('');
  };

  const validate = () => {
    clearAllErrors();
    let ok = true;

    const author = form.author.value.trim();
    const email = form.email.value.trim();
    const dbName = form.dbName.value.trim();
    const model = form.model.value;
    const docsUrl = form.docsUrl.value.trim();
    const description = form.description.value.trim();
    const consent = form.consent.checked;

    if (author.length < 2) {
      setFieldError('author', 'Введите имя (не менее 2 символов).');
      ok = false;
    }
    if (!EMAIL_RE.test(email)) {
      setFieldError('email', 'Укажите корректный адрес электронной почты.');
      ok = false;
    }
    if (dbName.length < 2) {
      setFieldError('dbName', 'Укажите название нереляционной СУБД.');
      ok = false;
    }
    if (!model) {
      setFieldError('model', 'Выберите класс модели данных.');
      ok = false;
    }
    if (docsUrl) {
      try {
        const parsed = new URL(docsUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('bad protocol');
        }
      } catch {
        setFieldError('docsUrl', 'Ссылка должна начинаться с http:// или https://');
        ok = false;
      }
    }
    if (description.length < 20) {
      setFieldError('description', `Описание слишком короткое (${description.length}/20 символов).`);
      ok = false;
    }
    if (!consent) {
      setFieldError('consent', 'Необходимо подтвердить корректность данных.');
      ok = false;
    }

    return ok ? { author, email, dbName, model, docsUrl, description } : null;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const payload = validate();
    if (!payload) {
      if (statusEl) {
        statusEl.textContent = 'Проверьте выделенные поля формы и исправьте ошибки.';
        statusEl.className = 'form-status form-status--error';
      }
      return;
    }

    const entry = {
      id: `sub_${Date.now()}`,
      ...payload,
      createdAt: new Date().toLocaleDateString('ru-RU'),
    };

    const next = [entry, ...getSubmissions()].slice(0, 12);
    saveSubmissions(next);
    form.reset();
    clearAllErrors();
    renderSubmissions();

    if (statusEl) {
      statusEl.textContent = `Заявка на добавление «${entry.dbName}» успешно сохранена в локальном журнале.`;
      statusEl.className = 'form-status form-status--success';
    }
  });

  form.addEventListener('reset', () => {
    clearAllErrors();
    if (statusEl) statusEl.className = 'form-status u-hidden';
  });

  listEl.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-delete-submission]');
    if (!btn) return;
    const next = getSubmissions().filter((item) => item.id !== btn.dataset.deleteSubmission);
    saveSubmissions(next);
    renderSubmissions();
  });

  renderSubmissions();
}
