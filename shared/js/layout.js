// Shared layout & navigation across all experiment pages.
// Injects <header class="topbar"> and <nav class="tabnav"> into .wrap,
// eliminating repeated header/nav HTML and fixing active-tab detection.
(function () {
  const wrap = document.querySelector('.wrap');
  if (!wrap) return;

  const title = document.body.dataset.title || 'Experiment';
  const subtitle = document.body.dataset.subtitle || '';
  const portalUrl = document.body.dataset.portal || '../../../../../index.html';
  const hasOverview = document.body.dataset.overview === 'true';

  const tabs = hasOverview
    ? [
        { id: 'Overview',    num: '00', label: 'Overview',     href: '../../Overview/html/index.html' },
        { id: 'Theory',      num: '01', label: 'Aim & Theory', href: '../../Theory/html/index.html' },
        { id: 'Formula',     num: '02', label: 'Formula',      href: '../../Formula/html/index.html' },
        { id: 'Setup',       num: '03', label: 'Setup',        href: '../../Setup/html/index.html' },
        { id: 'Procedure',   num: '04', label: 'Procedure',    href: '../../Procedure/html/index.html' },
        { id: 'Observation', num: '05', label: 'Observation',  href: '../../Observation/html/index.html' },
        { id: 'Simulation',  num: '06', label: 'Simulation',   href: '../../Simulation/html/index.html' },
      ]
    : [
        { id: 'Portal',      num: '00', label: 'Lab Portal',   href: portalUrl, isPortal: true },
        { id: 'Theory',      num: '01', label: 'Aim & Theory', href: '../../Theory/html/index.html' },
        { id: 'Formula',     num: '02', label: 'Formula',      href: '../../Formula/html/index.html' },
        { id: 'Setup',       num: '03', label: 'Setup',        href: '../../Setup/html/index.html' },
        { id: 'Procedure',   num: '04', label: 'Procedure',    href: '../../Procedure/html/index.html' },
        { id: 'Observation', num: '05', label: 'Observation',  href: '../../Observation/html/index.html' },
        { id: 'Simulation',  num: '06', label: 'Simulation',   href: '../../Simulation/html/index.html' },
      ];

  // Detect active tab from URL folder name (e.g. .../pages/Theory/html/index.html -> "Theory")
  const pathParts = window.location.pathname.split('/').filter(Boolean);
  const currentTab = document.body.dataset.tab ||
    tabs.find((t) => !t.isPortal && pathParts.some((seg) => seg.toLowerCase() === t.id.toLowerCase()))?.id ||
    '';

  const headerHTML = `
  <header class="topbar">
    <div class="brandblock">
      <div class="brand-icon"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M3 9C3 9 6 6 12 6C18 6 21 9 21 9" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M3 12C3 12 6 15 12 15C18 15 21 12 21 12" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.6"/>
        <path d="M3 15.5C3 15.5 6 18 12 18C18 18 21 15.5 21 15.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.3"/>
      </svg></div>
      <div>
        <div class="eyebrow">Virtual Fluid Laboratory</div>
        <h1>${title}</h1>
        <div class="subtitle">${subtitle}</div>
      </div>
    </div>
    <div class="header-right">
      ${hasOverview ? `<a href="${portalUrl}" class="btn">← Lab Portal</a>` : ''}
      <a href="../../Simulation/html/index.html" class="btn btn-primary">▶ Open Simulation</a>
    </div>
  </header>`;

  const navLinks = tabs.map((t) => {
    const activeClass = t.id === currentTab ? ' active' : '';
    return `<a href="${t.href}" class="tab-${t.id.toLowerCase()}${activeClass}"><span class="num">${t.num}</span>${t.label}</a>`;
  }).join('\n    ');

  const navHTML = `<nav class="tabnav">\n    ${navLinks}\n  </nav>`;

  wrap.insertAdjacentHTML('afterbegin', headerHTML + '\n\n  ' + navHTML);
})();
