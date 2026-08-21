// Shared across every page of the Venturimeter experiment.
// Highlights whichever tab matches the current filename, so each page.html
// only needs to include the same <nav> markup — no per-page edits required.
(function () {
  const current = window.location.pathname.split('/').pop();
  document.querySelectorAll('nav.tabnav a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    const target = href.split('/').pop();
    if (target === current) {
      link.classList.add('active');
    }
  });
})();
