import { initTheme } from './modules/theme.js';
import { initNavigation } from './modules/navigation.js';
import { initCapBoard } from './modules/cap.js';
import { initModelsExplorer } from './modules/modelsExplorer.js';
import { initCatalog } from './modules/catalog.js';
import { initComparison } from './modules/comparison.js';
import { renderCompareChart, bindChartListeners } from './modules/chart.js';
import { initWizard } from './modules/wizard.js';
import { initUseCases } from './modules/calculator.js';
import { initQuiz } from './modules/quiz.js';
import { initFeedbackForm } from './modules/feedbackForm.js';

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  initNavigation();

  const page = document.body.dataset.page;
  if (page === 'index') {
    initCapBoard();
  } else if (page === 'models') {
    initModelsExplorer();
  } else if (page === 'catalog') {
    initCatalog();
  } else if (page === 'compare') {
    bindChartListeners();
    const list = await initComparison(renderCompareChart);
    initWizard(list);
  } else if (page === 'use-cases') {
    initUseCases();
  } else if (page === 'practice') {
    initQuiz();
    initFeedbackForm();
  }
});
