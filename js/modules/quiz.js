import { loadQuizQuestions } from './dataLoader.js';
import { getQuizHistory, addQuizResult } from './storage.js';

export async function initQuiz() {
  const root = document.getElementById('quiz-root');
  const historyEl = document.getElementById('quiz-history');
  if (!root) return;

  let questions = [];
  try {
    questions = await loadQuizQuestions();
  } catch (err) {
    root.innerHTML = `<p class="form-status form-status--error">${err.message}</p>`;
    return;
  }

  let currentIndex = 0;
  let score = 0;
  let answered = false;

  const renderHistory = () => {
    if (!historyEl) return;
    const history = getQuizHistory();
    if (history.length === 0) {
      historyEl.innerHTML = '<p class="u-text-muted u-mt-sm">Пока нет завершённых попыток.</p>';
      return;
    }
    const best = Math.max(...history.map((h) => h.percent));
    historyEl.innerHTML = `
      <div class="stat-card u-mt-sm">
        <div class="stat-card__value">${best}%</div>
        <div class="stat-card__label">Лучший результат (попыток: ${history.length})</div>
      </div>
      <ul class="quiz-history__list">
        ${history
          .map(
            (item) => `
            <li class="quiz-history__item">
              <span>${item.date}</span>
              <strong>${item.score} / ${item.total} (${item.percent}%)</strong>
            </li>`
          )
          .join('')}
      </ul>
    `;
  };

  const renderQuestion = () => {
    if (currentIndex >= questions.length) {
      const percent = Math.round((score / questions.length) * 100);
      const now = new Date();
      const dateStr = now.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      });
      addQuizResult({ date: dateStr, score, total: questions.length, percent });
      renderHistory();

      let verdict = 'Рекомендуется повторить разделы «Модели данных» и «Каталог СУБД».';
      if (percent >= 80) verdict = 'Отличное владение базовыми принципами нереляционных СУБД.';
      else if (percent >= 60) verdict = 'Хороший результат, стоит обратить внимание на кворум и CAP.';

      root.innerHTML = `
        <div class="t-fade-in">
          <span class="tag tag--model">Тест завершён</span>
          <h2 class="u-mt-sm">Ваш результат: ${score} из ${questions.length} (${percent}%)</h2>
          <p class="card__text u-mt-sm">${verdict}</p>
          <div class="quiz-actions">
            <button class="btn btn--primary" type="button" id="quiz-restart">Пройти заново</button>
            <a class="btn btn--secondary" href="models.html">Повторить теорию</a>
          </div>
        </div>
      `;

      document.getElementById('quiz-restart')?.addEventListener('click', () => {
        currentIndex = 0;
        score = 0;
        answered = false;
        renderQuestion();
      });
      return;
    }

    const q = questions[currentIndex];
    const progress = Math.round((currentIndex / questions.length) * 100);
    answered = false;

    root.innerHTML = `
      <div class="quiz-progress">
        <div class="quiz-progress__meta">
          <span>Вопрос ${currentIndex + 1} из ${questions.length}</span>
          <span>Верно: ${score}</span>
        </div>
        <div class="quiz-progress__track">
          <div class="quiz-progress__bar" style="width: ${progress}%"></div>
        </div>
      </div>

      <h2 class="quiz-question">${q.question}</h2>

      <div class="quiz-options" id="quiz-options">
        ${q.options
          .map(
            (opt, idx) => `
            <button class="quiz-option" type="button" data-option-idx="${idx}">${opt}</button>`
          )
          .join('')}
      </div>

      <div class="quiz-feedback u-hidden" id="quiz-feedback"></div>

      <div class="quiz-actions">
        <button class="btn btn--primary u-hidden" type="button" id="quiz-next">
          ${currentIndex + 1 === questions.length ? 'Показать результат' : 'Следующий вопрос →'}
        </button>
      </div>
    `;

    const optionsWrap = document.getElementById('quiz-options');
    const feedbackEl = document.getElementById('quiz-feedback');
    const nextBtn = document.getElementById('quiz-next');

    optionsWrap?.addEventListener('click', (event) => {
      if (answered) return;
      const btn = event.target.closest('[data-option-idx]');
      if (!btn) return;

      answered = true;
      const chosen = Number(btn.dataset.optionIdx);
      const allBtns = optionsWrap.querySelectorAll('.quiz-option');

      allBtns.forEach((b, i) => {
        b.disabled = true;
        if (i === q.correct) b.classList.add('quiz-option--correct');
        else if (i === chosen && chosen !== q.correct) b.classList.add('quiz-option--wrong');
      });

      if (chosen === q.correct) {
        score += 1;
      }

      if (feedbackEl) {
        feedbackEl.textContent = `${chosen === q.correct ? 'Верно. ' : 'Неверно. '}${q.explanation}`;
        feedbackEl.classList.remove('u-hidden');
      }
      nextBtn?.classList.remove('u-hidden');
    });

    nextBtn?.addEventListener('click', () => {
      currentIndex += 1;
      renderQuestion();
    });
  };

  renderHistory();
  renderQuestion();
}
