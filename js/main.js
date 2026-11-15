import { initTheme } from './modules/theme.js';
import { initNavigation } from './modules/navigation.js';
import { initCapBoard } from './modules/cap.js';
import { initModelsExplorer } from './modules/modelsExplorer.js';
import { initCatalog } from './modules/catalog.js';
import { initComparison } from './modules/comparison.js';

document.addEventListener('DOMContentLoaded', () => {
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
    initComparison();
  }
});
