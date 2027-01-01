// ボタンのクリックをGoogleアナリティクスに記録する（data-cta の名前で集計）
document.addEventListener('click', (event) => {
  const link = event.target.closest('[data-cta]');
  if (!link || typeof gtag !== 'function') return;
  gtag('event', 'cta_click', { cta_name: link.dataset.cta, page_path: location.pathname });
});
