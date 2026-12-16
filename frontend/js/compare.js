import {
  $, availabilityTag, categoryTag, empty, escape, exploreReturn, getFaculties, getProperty, image,
  kilometers, loading, money, params, photos, populateFaculty, rate, saveComparison, savedComparison, url,
} from './shared.js';

const target = $('#comparison');
let facultyId = params.get('faculty') || '';
const stay = { start: params.get('start'), guests: params.get('guests'), returnTo: params.get('returnTo') };
const exploreLink = { href: exploreReturn({ start: stay.start, guests: stay.guests, faculty: facultyId }), label: 'Explore housing' };
$('#back-to-housing').href = exploreLink.href;
const shortlist = savedComparison();
const lastCategory = shortlist.at(-1)?.category;
const rawIds = params.get('ids')?.split(',') ?? shortlist.filter(({ category }) => category === lastCategory).map(({ id }) => id);
const ids = [...new Set(rawIds)].filter((id) => /^[\da-f]{24}$/.test(id)).slice(0, 3);

function render(listings, faculty) {
  const sizes = `(max-width: 760px) max(172px, calc((100vw - 150px) / ${listings.length})), (max-width: 1304px) calc((100vw - 205px) / ${listings.length}), ${listings.length === 2 ? 549 : 356}px`;
  const row = (label, value, mark = () => '') => `<tr><th scope="row">${label}</th>${listings.map((property) => {
    const cue = mark(property);
    return `<td${cue ? ' class="comparison-highlight"' : ''}>${value(property)}${cue ? `<span class="comparison-cue">${cue}</span>` : ''}</td>`;
  }).join('')}</tr>`;
  const rates = listings.map(({ rate: amount }) => amount);
  const comparableRates = new Set(listings.map(({ bookingUnit }) => bookingUnit)).size === 1 && new Set(rates).size > 1;
  const distance = (property) => Math.round(kilometers(property, faculty) * 10) / 10;
  const distances = faculty ? listings.map(distance) : [];
  const lowestRate = Math.min(...rates);
  const closest = Math.min(...distances);
  $('#comparison-table').innerHTML = `<p class="comparison-mobile-hint helper-text">Scroll the table to see all stays.</p>
  <div class="table-shell" role="region" aria-label="Side-by-side stay comparison" tabindex="0">
    <table class="comparison-table">
      <thead><tr><th scope="col">Stay details</th>${listings.map((property) => `<th scope="col">
        ${image(photos(property)[0], '', { sizes, loading: 'eager' })}
        <h2><a href="${escape(url('/property-details.html', { ...stay, id: property.id, faculty: facultyId }))}">${escape(property.name)}</a></h2>
        ${categoryTag(property)}
        <button type="button" class="link-button comparison-remove" data-remove-id="${escape(property.id)}" aria-label="Remove ${escape(property.name)} from comparison">Remove</button>
      </th>`).join('')}</tr></thead>
      <tbody>
        ${row('Area', ({ area }) => escape(area))}
        ${row('Rate', rate, (property) => comparableRates && property.rate === lowestRate ? 'Lowest rate' : '')}
        ${row('Booking unit', ({ bookingUnit }) => escape(bookingUnit))}
        ${row('One-time fee', ({ fee }) => fee ? money(fee) : 'None')}
        ${row('Max guests', ({ capacity }) => escape(capacity))}
        ${row('Eligible students', ({ policy }) => escape(policy))}
        ${faculty ? row(`Distance from ${escape(faculty.name)}`, (property) => `≈ ${distance(property).toFixed(1)} km`,
    (property) => new Set(distances).size > 1 && distance(property) === closest ? 'Closest' : '') : ''}
        ${row('Amenities', ({ amenities }) => escape(amenities.join(', ') || 'None listed'))}
        ${row('Availability', availabilityTag)}
      </tbody>
    </table>
  </div>`;
}

if (ids.length < 2) {
  empty(target, 'Choose stays to compare', 'Select two or three stays from the same category in Explore housing.', exploreLink);
} else {
  loading(target, true);
  try {
    const [properties, faculties] = await Promise.all([
      Promise.allSettled(ids.map(getProperty)),
      getFaculties().catch(() => []),
    ]);
    const listings = properties.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);
    if (listings.length < 2) {
      empty(target, 'Comparison unavailable', 'Fewer than two selected stays could be loaded.', exploreLink);
    } else if (new Set(listings.map(({ category }) => category)).size !== 1) {
      empty(target, 'Choose one stay type', 'Select stays from the same category to compare their prices.', exploreLink);
    } else {
      target.innerHTML = `<div class="comparison-toolbar form-stack">
        <label>Compare distance to faculty<select id="comparison-faculty"><option value="">Choose a faculty</option></select></label>
        <p class="helper-text">Distances are approximate and measured in a straight line.</p>
      </div><div id="comparison-table"></div>`;
      const select = $('#comparison-faculty');
      populateFaculty(select, faculties, facultyId);
      select.disabled = !faculties.length;
      let selected = listings;
      function refresh() {
        facultyId = select.value;
        render(selected, faculties.find(({ id }) => id === facultyId));
      }
      select.addEventListener('change', () => {
        const back = new URL(exploreLink.href, location.origin);
        if (select.value) back.searchParams.set('faculty', select.value);
        else {
          back.searchParams.delete('faculty');
          back.searchParams.delete('distance');
        }
        exploreLink.href = back.pathname + back.search;
        stay.returnTo = exploreLink.href;
        $('#back-to-housing').href = exploreLink.href;
        history.replaceState(null, '', url('/compare.html', { ...stay, ids: selected.map(({ id }) => id).join(','), faculty: select.value }));
        refresh();
      });
      target.addEventListener('click', ({ target: clicked }) => {
        const button = clicked.closest('[data-remove-id]');
        if (!button) return;
        const id = button.dataset.removeId;
        selected = selected.filter((property) => property.id !== id);
        saveComparison(savedComparison().filter((entry) => entry.id !== id));
        history.replaceState(null, '', url('/compare.html', { ...stay, ids: selected.map((property) => property.id).join(','), faculty: facultyId }));
        if (selected.length < 2) {
          empty(target, 'Choose two stays to compare', 'Add another stay of the same type in Explore housing.', exploreLink);
          $('a', target).focus();
        } else {
          refresh();
          $('[data-remove-id]', target)?.focus();
        }
      });
      refresh();
    }
  } finally {
    loading(target, false);
  }
}
