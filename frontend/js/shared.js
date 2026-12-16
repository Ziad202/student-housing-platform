const paths = {
  house: '<path d="m3 11 9-8 9 8v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21v-6a3 3 0 0 1 6 0v6"/>',
  'map-pin': '<path d="M20 10c0 4.5-8 10-8 10S4 14.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  'arrow-right': '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  'arrow-left': '<path d="M19 12H5m6 6-6-6 6-6"/>',
  moon: '<path d="M20.9 13.35a9 9 0 0 1-10.25-10.25A9 9 0 1 0 20.9 13.35Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.87M15 3.13a4 4 0 0 1 0 7.75"/><circle cx="9" cy="7" r="4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  bookmark: '<path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4z"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bed: '<path d="M3 18v-6m18 6v-6M3 15h18M5 12V7h14v5M3 12h18"/>',
  expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3m13-5h3a2 2 0 0 1 2 2v3M3 16v3a2 2 0 0 0 2 2h3m8 0h3a2 2 0 0 0 2-2v-3"/>',
  sliders: '<path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2" fill="var(--surface)"/><circle cx="15" cy="17" r="2" fill="var(--surface)"/>',
};

export function icon(name) {
  return paths[name] ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>` : '';
}

export function escape(value = '') {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const params = new URLSearchParams(location.search);
export const defaultPhoto = '/assets/photos/placeholder.webp';

export function url(path, values = {}) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (Array.isArray(value)) value.forEach((item) => query.append(key, item));
    else if (value) query.set(key, value);
  }
  return query.size ? `${path}?${query}` : path;
}

export function exploreReturn(values = {}) {
  const destination = params.get('returnTo');
  if (destination && /^\/explore\.html(?:\?[^#]*)?$/.test(destination)) return destination;
  return url('/explore.html', values);
}

export function photos(property) {
  return property.images?.length ? property.images : [{ src: defaultPhoto }];
}

export function image(photo, alt, { className = '', sizes = '100vw', loading = 'lazy', priority = 'auto' } = {}) {
  const responsive = photo.srcSet ? ` srcset="${escape(photo.srcSet)}" sizes="${escape(sizes)}"` : '';
  const dimensions = photo.width && photo.height ? ` width="${escape(photo.width)}" height="${escape(photo.height)}"` : '';
  const element = `<img class="${className}" src="${escape(photo.src)}"${responsive}${dimensions}
    alt="${escape(alt)}" loading="${loading}" fetchpriority="${priority}" decoding="async">`;
  if (!photo.avifSrcSet) return element;
  return `<picture><source type="image/avif" srcset="${escape(photo.avifSrcSet)}" sizes="${escape(sizes)}">${element}</picture>`;
}

export function loading(element, active) {
  element.setAttribute('aria-busy', String(active));
}

export function message(element, text, error = false) {
  element.textContent = text;
  element.classList.toggle('error', error);
  element.hidden = !text;
}

export function empty(element, title, description, link) {
  element.innerHTML = `<div class="empty-state" ${link ? '' : 'role="status"'}>
    <h2>${escape(title)}</h2><p>${escape(description)}</p>
    ${link ? `<a class="button outline" href="${escape(link.href)}">${escape(link.label)}</a>` : ''}
  </div>`;
}

export async function request(route, options = {}) {
  const { body, ...rest } = options;
  let response;
  try {
    response = await fetch(route, body === undefined ? rest : body instanceof FormData ? { ...rest, body } : {
      ...rest,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || payload === null) {
    throw Object.assign(
      new Error(payload?.message || 'The server could not complete this request.'),
      { status: response.status },
    );
  }
  return payload;
}

export const getProperties = (category) => request(url('/api/properties', { category }));
export const getProperty = (id) => request(`/api/properties/${encodeURIComponent(id)}`);
export const getFaculties = () => request('/data/faculties.json');

export function populateFaculty(select, faculties, selected = '') {
  select.append(...faculties.map(({ name, id }) => new Option(name, id)));
  if (faculties.some(({ id }) => id === selected)) select.value = selected;
}

const priceFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
export const money = (amount) => `EGP ${priceFormat.format(amount)}`;
export const rate = (property) => `<span class="rate">${money(property.rate)} <small>/ ${escape(property.rateUnit)}</small></span>`;
export const categoryTag = (property) => `<span class="tag ${property.category === 'Residence' ? 'residence' : ''}">${escape(property.category)}</span>`;
export const availabilityTag = (property) => property.available
  ? '<span class="tag available">Available</span>'
  : '<span class="tag unavailable">Unavailable</span>';

export function kilometers(property, faculty) {
  if (!faculty) return null;
  const radians = Math.PI / 180;
  const latDifference = (property.lat - faculty.lat) * radians;
  const lngDifference = (property.lng - faculty.lng) * radians;
  const arc = Math.sin(latDifference / 2) ** 2 +
    Math.cos(faculty.lat * radians) * Math.cos(property.lat * radians) * Math.sin(lngDifference / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(arc)));
}

export function propertyCard(property, { faculty, compare = false, checked = false, saved = false, stay, eager = false } = {}) {
  const href = escape(url('/property-details.html', { ...stay, id: property.id, faculty: faculty?.id }));
  const distance = kilometers(property, faculty);
  const sizes = compare
    ? '(max-width: 480px) calc(100vw - 32px), (max-width: 760px) 50vw, (max-width: 1090px) calc((100vw - 350px) / 2), (max-width: 1304px) calc((100vw - 371px) / 3), 311px'
    : '(max-width: 480px) calc(100vw - 32px), (max-width: 760px) 50vw, (max-width: 1150px) calc((100vw - 120px) / 3), (max-width: 1440px) calc((100vw - 184px) / 3), 418px';
  if (compare) {
    return `<article class="property-card listing-card">
      <div class="listing-media"><a class="property-photo" href="${href}" tabindex="-1" aria-hidden="true">
        ${image(photos(property)[0], '', { sizes, loading: eager ? 'eager' : 'lazy' })}${categoryTag(property)}
      </a><button class="icon-button listing-save" type="button" data-favorite="${escape(property.id)}"
        aria-label="${saved ? 'Unsave' : 'Save'} ${escape(property.name)}" aria-pressed="${saved}">${icon('bookmark')}</button></div>
      <div class="property-body">
        <h3><a href="${href}">${escape(property.name)}</a></h3>
        <div class="listing-price">${rate(property)}<small>per ${escape(property.bookingUnit)}</small></div>
        <p class="card-location">${icon('map-pin')} ${escape(property.area)}${distance === null ? '' : ` · ≈ ${distance.toFixed(1)} km`}</p>
        <p class="card-meta"><span>${icon('users')} Up to ${escape(property.capacity)}</span><span>${escape(property.policy)} students</span></p>
        <div class="listing-meta"><p class="listing-amenities">${escape(property.amenities?.slice(0, 3).join(' · ') || 'No amenities listed')}</p>${availabilityTag(property)}</div>
        <div class="card-bottom"><a class="listing-details" href="${href}" aria-label="View details for ${escape(property.name)}">View details</a><label class="check"><input type="checkbox" data-compare="${escape(property.id)}" aria-label="Compare ${escape(property.name)}" ${checked ? 'checked' : ''}> Compare</label></div>
      </div>
    </article>`;
  }
  return `<article class="property-card">
    <a class="property-photo" href="${href}" tabindex="-1" aria-hidden="true">
      ${image(photos(property)[0], '', { sizes, loading: eager ? 'eager' : 'lazy' })}${categoryTag(property)}
    </a>
    <div class="property-body">
      <h3><a href="${href}">${escape(property.name)}</a></h3>
      <p class="card-location">${icon('map-pin')} ${escape(property.area)}${distance === null ? '' : ` · ${distance.toFixed(1)} km`}</p>
      <p class="card-meta"><span>${icon('users')} Up to ${escape(property.capacity)}</span><span>${escape(property.policy)}</span><span>${escape(property.amenities?.slice(0, 2).join(' · '))}</span></p>
      <div class="card-bottom">${rate(property)}${availabilityTag(property)}</div>
    </div>
  </article>`;
}

export function savedComparison() {
  try {
    const value = JSON.parse(sessionStorage.getItem('housing-comparison') || '[]');
    if (!Array.isArray(value)) return [];
    const entries = [];
    for (const entry of value) {
      if (!/^[\da-f]{24}$/.test(entry?.id) || !['Flex', 'Residence'].includes(entry.category)) continue;
      if (entries.some(({ id }) => id === entry.id) ||
          entries.filter(({ category }) => category === entry.category).length >= 3) continue;
      entries.push(entry);
    }
    return entries;
  } catch {
    return [];
  }
}

export function saveComparison(entries) {
  try {
    sessionStorage.setItem('housing-comparison', JSON.stringify(entries));
  } catch {
    // The comparison link carries the same selection if storage is unavailable.
  }
}

function installShell() {
  const page = location.pathname === '/' ? '/index.html' : location.pathname;
  const navLink = (href, label) => `<a href="${href}"${page === href ? ' aria-current="page"' : ''}>${label}</a>`;
  const landing = document.body.classList.contains('landing');
  const brand = landing
    ? '<a class="brand" href="/"><span class="landing-mark" aria-hidden="true"></span><span>Student<br>Housing</span></a>'
    : `<a class="brand" href="/"><span class="brand-mark">${icon('house')}</span><span>Student Housing<br>Platform</span></a>`;
  const links = landing
    ? '<a href="/explore.html">Explore housing</a><a href="#how-it-works">How it works</a><a href="#about">About</a><a href="#site-footer">Help</a>'
    : `${navLink('/index.html', 'Home')}${navLink('/explore.html', 'Explore housing')}${navLink('/compare.html', 'Compare')}`;
  $('#site-header').innerHTML = `<a class="skip-link" href="#main">Skip to content</a>
    <nav class="site-nav wrap" aria-label="Main navigation">
      ${brand}
      <div class="nav-links">${links}</div>
      <div class="nav-actions"><button class="icon-button" id="theme-toggle" type="button"></button>
        <a class="button outline" href="/admin.html"${page === '/admin.html' ? ' aria-current="page"' : ''}>${landing ? 'List your property' : 'Admin'}</a>
      </div>
    </nav>`;
  $('#site-footer').innerHTML = landing
    ? `<div class="wrap landing-footer">
      <div>${brand}<p>Affordable housing made easier to discover, understand, and request.</p></div>
      <div><strong>Explore</strong><a href="/explore.html?category=Flex">Flex stays</a><a href="/explore.html?category=Residence">Residences</a><a href="#how-it-works">How it works</a></div>
      <div><strong>About the demo</strong><a href="#about">Housing guide</a><a href="/compare.html">Compare stays</a></div>
    </div><p class="landing-footer-note">Student Housing Platform · Academic project · Illustrative listings</p>`
    : '<div class="footer-content wrap"><strong>Student Housing Platform</strong><p>Academic demo · Listings, photos and coordinates are illustrative.</p></div>';

  const toggle = $('#theme-toggle');
  function updateThemeButton() {
    const dark = document.documentElement.dataset.theme === 'dark';
    const label = dark ? 'Switch to light theme' : 'Switch to dark theme';
    toggle.innerHTML = icon(dark ? 'sun' : 'moon');
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  }
  toggle.addEventListener('click', () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('housing-theme', root.dataset.theme);
    } catch {
      // The current document can still change theme.
    }
    updateThemeButton();
  });
  updateThemeButton();
  for (const element of document.querySelectorAll('[data-icon]')) {
    element.insertAdjacentHTML('afterbegin', icon(element.dataset.icon));
  }
  for (const element of document.querySelectorAll('[data-icon-after]')) {
    element.insertAdjacentHTML('beforeend', icon(element.dataset.iconAfter));
  }
  document.addEventListener('error', ({ target }) => {
    if (target instanceof HTMLImageElement && target.getAttribute('src') !== defaultPhoto) {
      const source = target.parentElement?.matches('picture') && target.parentElement.querySelector('source');
      if (source) {
        source.remove();
        return;
      }
      target.removeAttribute('srcset');
      target.removeAttribute('sizes');
      target.src = defaultPhoto;
    }
  }, true);
}

installShell();
