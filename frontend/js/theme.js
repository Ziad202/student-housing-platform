(() => {
  let preference;
  try {
    preference = localStorage.getItem('housing-theme');
  } catch {
    // Keep the system preference when storage is unavailable.
  }
  document.documentElement.dataset.theme = preference === 'dark' || preference === 'light'
    ? preference
    : (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})();
