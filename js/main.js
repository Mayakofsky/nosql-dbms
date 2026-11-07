import { initTheme } from './modules/theme.js';
import { initNavigation } from './modules/navigation.js';
import { initCapBoard } from './modules/cap.js';
import { initModelsExplorer } from './modules/modelsExplorer.js';

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initNavigation();

  const page = document.body.dataset.page;
  if (page === 'index') {
    initCapBoard();
  } else if (page === 'models') {
    initModelsExplorer();
  }
});
