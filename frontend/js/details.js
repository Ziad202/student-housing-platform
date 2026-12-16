import {
  $, availabilityTag, categoryTag, empty, escape, exploreReturn, getFaculties, getProperty, icon, image,
  kilometers, loading, money, params, photos, populateFaculty, rate, url,
} from './shared.js';

const target = $('#property');
const propertyId = params.get('id');
const initialFaculty = params.get('faculty') || '';
const stay = { start: params.get('start'), guests: params.get('guests'), returnTo: params.get('returnTo') };
const exploreLink = { href: exploreReturn({ start: stay.start, guests: stay.guests, faculty: initialFaculty }), label: 'Explore housing' };
$('#back-to-housing').href = exploreLink.href;

function enableViewer(gallery) {
  const dialog = $('#gallery-viewer');
  const controls = dialog.querySelectorAll('[data-gallery-step]');
  let current = 0;
  let opener;

  function show(index) {
    current = (index + gallery.length) % gallery.length;
    const photo = gallery[current];
    const alt = photo.alt || `Accommodation photo ${current + 1}`;
    $('#viewer-image').innerHTML = image(photo, alt, {
      className: 'viewer-photo', loading: 'eager', sizes: '(max-width: 1000px) calc(100vw - 52px), 940px',
    });
    $('#viewer-caption').textContent = `${current + 1} of ${gallery.length} · ${alt}`;
  }

  for (const button of document.querySelectorAll('[data-gallery-index]')) {
    button.addEventListener('click', (event) => {
      opener = button;
      dialog.toggleAttribute('data-pointer', event.detail > 0);
      show(Number(button.dataset.galleryIndex));
      dialog.showModal();
    });
  }
  $('#close-gallery').addEventListener('click', () => dialog.close());
  for (const button of controls) {
    button.hidden = gallery.length === 1;
    button.addEventListener('click', () => show(current + Number(button.dataset.galleryStep)));
  }
  dialog.addEventListener('keydown', (event) => {
    if (gallery.length === 1 || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    show(current + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  dialog.addEventListener('close', () => {
    $('#viewer-image').replaceChildren();
    opener?.focus();
  });
}

function render(property, faculties) {
  document.title = `${property.name} | Student Housing Platform`;
  const gallery = photos(property);
  const gallerySizes = gallery.length === 1
    ? ['(max-width: 760px) calc(100vw - 32px), (max-width: 1304px) calc(100vw - 64px), 1240px']
    : ['(max-width: 760px) 63vw, (max-width: 1304px) calc(63vw - 48px), 773px',
      '(max-width: 760px) 37vw, (max-width: 1304px) calc(37vw - 28px), 455px'];
  const facts = [
    ['Guest capacity', `Up to ${property.capacity}`],
    ['Eligibility', property.policy],
    ['Booking unit', property.bookingUnit],
    ['Beds', property.beds],
    ['Kitchen', property.kitchen],
    ['Bathroom', property.bathroom],
    ['Privacy', property.privacy],
  ].filter(([, value]) => value);
  const amenities = property.amenities.length
    ? `<ul class="pill-list">${property.amenities.map((item) => `<li>${escape(item)}</li>`).join('')}</ul>`
    : '<p>No amenities listed.</p>';
  const rules = property.rules.length
    ? `<ul class="plain-list">${property.rules.map((rule) => `<li>${escape(rule)}</li>`).join('')}</ul>`
    : '<p>No additional house rules listed.</p>';

  target.innerHTML = `<div class="detail-header">
    <div class="status-line">${categoryTag(property)} ${availabilityTag(property)}</div>
    <h1>${escape(property.name)}</h1>
    <p class="card-location">${icon('map-pin')} ${escape(property.area)}, Alexandria</p>
  </div>
  <div class="gallery" role="group" aria-label="Property photos">${gallery.slice(0, 2).map((photo, index) => `<button class="gallery-trigger" type="button"
    data-gallery-index="${index}" aria-label="${escape(`Enlarge photo ${index + 1}/${gallery.length}: ${photo.alt || property.name}`)}" aria-haspopup="dialog">
    ${image(photo, '', {
    sizes: gallerySizes[index], loading: 'eager', priority: index === 0 ? 'high' : 'auto',
  })}<span class="gallery-expand" aria-hidden="true">${icon('expand')}<small>${index + 1}/${gallery.length}</small></span></button>`).join('')}</div>
  <dialog class="gallery-viewer" id="gallery-viewer" aria-labelledby="viewer-title">
    <div class="viewer-heading"><h2 id="viewer-title">${escape(property.name)}</h2>
      <button class="icon-button" type="button" id="close-gallery" aria-label="Close gallery" autofocus>${icon('x')}</button>
    </div>
    <div id="viewer-image"></div>
    <div class="viewer-controls">
      <button class="icon-button" type="button" data-gallery-step="-1" aria-label="Previous photo">${icon('arrow-left')}</button>
      <p id="viewer-caption" role="status"></p>
      <button class="icon-button" type="button" data-gallery-step="1" aria-label="Next photo">${icon('arrow-right')}</button>
    </div>
  </dialog>
  <div class="detail-layout property-info">
    <div>
      <section class="panel">
        <h2>About this stay</h2><p>${escape(property.description)}</p>
        <dl class="facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
      </section>
      <section class="panel"><h2>Amenities</h2>${amenities}</section>
      <section class="panel"><h2>House rules</h2>${rules}</section>
    </div>
    <aside class="panel summary">
      <h2>Rates and eligibility</h2>${rate(property)}
      <p class="helper-text">Per ${escape(property.bookingUnit)}. ${property.fee ? `${escape(property.feeLabel)}: ${money(property.fee)}.` : 'No one-time fee.'}</p>
      <p class="booking-policy">${escape(property.policy)} students · Up to ${escape(property.capacity)} guests</p>
      <div class="form-stack"><label>Distance from your faculty
        <select id="detail-faculty"><option value="">Choose a faculty</option></select>
      </label></div>
      <p class="helper-text" role="status" id="detail-distance">Straight-line distance from the selected faculty.</p>
      ${property.available
    ? `<a class="button primary" id="request-stay" href="${escape(url('/reservation.html', { id: property.id }))}">Request reservation ${icon('arrow-right')}</a><p class="helper-text">Requests are subject to approval.</p>`
    : '<p class="notice">This property is currently unavailable for requests.</p>'}
    </aside>
  </div>`;

  const select = $('#detail-faculty');
  populateFaculty(select, faculties, initialFaculty);
  if (!faculties.length) select.disabled = true;
  const backLink = $('#back-to-housing');
  backLink.href = exploreReturn({ start: stay.start, guests: stay.guests, category: property.category, faculty: select.value });
  const updateDistance = () => {
    const faculty = faculties.find(({ id }) => id === select.value);
    const distance = kilometers(property, faculty);
    $('#detail-distance').textContent = distance === null
      ? 'Straight-line distance from the selected faculty.'
      : `About ${distance.toFixed(1)} km from ${faculty.name} (straight-line estimate).`;
    if (property.available) $('#request-stay').href = url('/reservation.html', { ...stay, id: property.id, faculty: select.value });
  };
  select.addEventListener('change', () => {
    const back = new URL(backLink.href, location.origin);
    if (select.value) back.searchParams.set('faculty', select.value);
    else {
      back.searchParams.delete('faculty');
      back.searchParams.delete('distance');
    }
    stay.returnTo = back.pathname + back.search;
    backLink.href = stay.returnTo;
    history.replaceState(null, '', url('/property-details.html', { ...stay, id: property.id, faculty: select.value }));
    updateDistance();
  });
  updateDistance();
  enableViewer(gallery);
}

if (!propertyId) {
  empty(target, 'Choose a property', 'Open a listing to see its availability and details.', exploreLink);
} else {
  loading(target, true);
  try {
    const [property, faculties] = await Promise.all([getProperty(propertyId), getFaculties().catch(() => [])]);
    render(property, faculties);
  } catch (error) {
    empty(target, 'Property unavailable', error.message, exploreLink);
  } finally {
    loading(target, false);
  }
}
