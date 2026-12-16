import {
  $, empty, escape, getFaculties, getProperties, icon, kilometers, loading, money, params,
  populateFaculty, propertyCard, saveComparison, savedComparison, url,
} from './shared.js';

const form = $('#filters');
const fields = form.elements;
const results = $('#results');
const count = $('#result-count');
const tray = $('#compare-tray');
const compareMessage = $('#compare-message');
const chips = $('#active-filters');
const filterColumn = $('#filter-column');
const panel = $('#filter-panel');
const sheet = $('#filter-dialog');
const openFilters = $('#toggle-filters');
const showResults = $('#show-results');
const slider = $('#budget-range');
const mobile = matchMedia('(max-width: 760px)');
const start = params.get('start') || '';
const budgets = new Map();
const accommodationTypes = [
  ['private', 'Private room', (stay) => stay.privacy === 'Private room' || (stay.bookingUnit === 'room' && !stay.privacy)],
  ['shared', 'Shared room', (stay) => stay.privacy === 'Shared room'],
  ['bed', 'Bed', (stay) => stay.bookingUnit === 'bed'],
  ['apartment', 'Apartment', (stay) => stay.bookingUnit === 'apartment'],
];
let listings = [];
let faculties = [];
let comparison = [];
let comparisonCategory;
let ready = false;
let inputTimer;
let committedUrl;
let cardKey;
let previousCategory;
let draftSource;
let draftReset = false;
let restoring = false;
let favorites = new Set();
try {
  const stored = JSON.parse(localStorage.getItem('housing-favorites') || '[]');
  if (Array.isArray(stored)) favorites = new Set(stored);
} catch {
  // Saving is available for this page when local storage is unavailable.
}

function readFilters() {
  const values = new FormData(form);
  for (const name of ['budget', 'capacity', 'distance']) {
    if (values.has(name) && !fields[name].validity.valid) values.set(name, '');
  }
  return values;
}

function restore(source) {
  restoring = true;
  form.reset();
  restoring = false;
  const category = source.get('category') || '';
  fields.category.value = ['Flex', 'Residence'].includes(category) ? category : '';
  for (const name of ['faculty', 'sort', 'accommodation']) {
    const value = source.get(name);
    if ([...fields[name].options].some(({ value: option }) => option === value)) fields[name].value = value;
  }
  if (['Female', 'Male'].includes(source.get('policy'))) fields.policy.value = source.get('policy');
  for (const [name, key] of [['budget', 'budget'], ['capacity', 'guests'], ['distance', 'distance']]) {
    fields[name].value = source.get(key) || '';
  }
  fields.available.checked = source.get('available') === '1';
  fields.saved.checked = source.get('saved') === '1';
  const amenities = new Set(source.getAll('amenity'));
  for (const box of form.querySelectorAll('[name=amenity]')) box.checked = amenities.has(box.value);
  previousCategory = fields.category.value;
}

function distanceText(faculty, distance) {
  return faculty && distance ? 'Within ' + distance + ' km of ' + faculty.name : '';
}

function refreshControls() {
  const category = fields.category.value;
  const faculty = faculties.find(({ id }) => id === fields.faculty.value);
  const categoryListings = category ? listings.filter((stay) => stay.category === category) : listings;
  $('#distance-filter').disabled = !faculty;
  if (!faculty) fields.distance.value = '';
  $('#faculty-context').hidden = !faculty;
  $('#faculty-context').textContent = faculty?.name || '';
  $('#distance-guide').textContent = faculty
    ? distanceText(faculty, fields.distance.value) || 'Straight-line estimates from ' + faculty.name + '.'
    : 'Choose a faculty to filter by distance.';
  for (const button of document.querySelectorAll('[data-distance]')) {
    button.setAttribute('aria-pressed', String(Number(fields.distance.value) === Number(button.dataset.distance)));
  }

  const unit = category === 'Flex' ? 'night' : category === 'Residence' ? 'month' : '';
  $('#budget-unit').textContent = unit ? 'EGP / ' + unit : 'EGP';
  $('#budget-guide').hidden = Boolean(unit);
  const ceiling = Math.max(1, ...categoryListings.map(({ rate }) => Math.ceil(rate)));
  const current = fields.budget.valueAsNumber;
  slider.max = ceiling;
  slider.value = Number.isFinite(current) ? Math.min(current, ceiling) : ceiling;
  slider.setAttribute('aria-valuetext', Number.isFinite(current) ? money(current) : 'No maximum rate');
  $('#budget-limit').textContent = money(ceiling) + '+';
  fields.capacity.max = Math.max(1, ...listings.map(({ capacity }) => capacity));
  $('#capacity-guide').textContent = 'Up to ' + fields.capacity.max + ' students per listing';
  $('[data-step="-1"]').disabled = !fields.capacity.value;
  $('[data-step="1"]').disabled = Number(fields.capacity.value) >= Number(fields.capacity.max);

  const availableAmenities = new Set(categoryListings.flatMap(({ amenities }) => amenities));
  for (const group of $('#amenities').children) {
    let visible = false;
    for (const box of group.querySelectorAll('input')) {
      const show = box.checked || availableAmenities.has(box.value);
      box.closest('label').hidden = !show;
      visible ||= show;
    }
    group.hidden = !visible;
  }
  for (const option of fields.accommodation.options) {
    const type = accommodationTypes.find(([value]) => value === option.value);
    option.hidden = Boolean(type && !option.selected && !categoryListings.some(type[2]));
  }
  for (const option of fields.sort.options) {
    option.disabled = option.value === 'distance' ? !faculty : ['ascending', 'descending'].includes(option.value) && !category;
  }
  if (fields.sort.selectedOptions[0]?.disabled) fields.sort.value = 'default';
  return { category, faculty, categoryListings };
}

function renderFilters(values, faculty) {
  const active = [
    ['faculty', faculty?.name],
    ['distance', distanceText(faculty, values.get('distance'))],
    ['budget', values.get('budget') && 'Up to ' + money(Number(values.get('budget')))],
    ['policy', values.get('policy') && values.get('policy') + ' students'],
    ['capacity', values.get('capacity') && values.get('capacity') + '+ students'],
    ['accommodation', accommodationTypes.find(([value]) => value === values.get('accommodation'))?.[1]],
    ['available', values.has('available') && 'Available only'],
    ['saved', values.has('saved') && 'Saved only'],
    ...values.getAll('amenity').map((amenity) => ['amenity', amenity]),
  ].filter(([, label]) => label);
  chips.hidden = !active.length;
  chips.innerHTML = active.map(([name, label]) => '<button type="button" data-filter="' + name + '" value="' + escape(label) +
    '" aria-label="Remove ' + escape(label) + ' filter">' + escape(label) + ' ' + icon('x') + '</button>').join('');
  $('#filter-toggle-label').textContent = active.length ? 'Filters (' + active.length + ')' : 'Filters';
  updateReset(values);
}

function updateReset(values) {
  $('#reset-filters').disabled = ![...values].some(([name, value]) => value && !(name === 'sort' && value === 'default'));
  const advanced = values.getAll('amenity').length + ['accommodation', 'available', 'saved'].filter((key) => values.get(key)).length;
  $('#more-filter-count').hidden = !advanced;
  $('#more-filter-count').textContent = '(' + advanced + ')';
}

function updateComparison(note = '') {
  const category = new URLSearchParams(location.search).get('category') || comparisonCategory;
  const selected = comparison.filter((entry) => entry.category === category);
  const label = category === 'Flex' ? 'nightly' : 'monthly';
  tray.hidden = !selected.length && !note;
  $('#compare-count').textContent = selected.length + ' of 3 ' + label + ' stays selected';
  compareMessage.textContent = note || (selected.length < 2 ? 'Select one more stay to compare.' : '');
  $('#compare-picks').innerHTML = selected.map(({ id }) => {
    const title = listings.find((listing) => listing.id === id)?.name ?? 'Selected stay';
    return '<li><button type="button" data-remove-stay="' + escape(id) + '" aria-label="Remove ' + escape(title) +
      ' from comparison">' + escape(title) + ' ' + icon('x') + '</button></li>';
  }).join('');
  const link = $('#open-compare');
  link.hidden = selected.length < 2;
  const committed = new URLSearchParams(location.search);
  link.href = url('/compare.html', {
    ids: selected.map(({ id }) => id).join(','), faculty: committed.get('faculty'),
    start, guests: committed.get('guests'), returnTo: location.pathname + location.search,
  });
  saveComparison(comparison);
}

function matches(values, { faculty, categoryListings }) {
  const budget = values.get('budget');
  const distance = values.get('distance');
  const capacity = values.get('capacity');
  const amenities = values.getAll('amenity');
  const type = accommodationTypes.find(([key]) => key === values.get('accommodation'));
  const distances = new Map();
  if (faculty) categoryListings.forEach((stay) => distances.set(stay.id, kilometers(stay, faculty)));
  const matched = categoryListings.filter((stay) => (
    (!values.get('policy') || stay.policy === values.get('policy')) &&
    (!budget || stay.rate <= Number(budget)) &&
    (!capacity || stay.capacity >= Number(capacity)) &&
    (!distance || distances.get(stay.id) <= Number(distance)) &&
    (!type || type[2](stay)) &&
    (!values.has('available') || stay.available) &&
    (!values.has('saved') || favorites.has(stay.id)) &&
    amenities.every((amenity) => stay.amenities.includes(amenity))
  ));
  const sort = values.get('sort');
  if (sort === 'distance') matched.sort((a, b) => distances.get(a.id) - distances.get(b.id));
  if (sort === 'ascending') matched.sort((a, b) => a.rate - b.rate);
  if (sort === 'descending') matched.sort((a, b) => b.rate - a.rate);
  return matched;
}

function emptyResults(values, faculty) {
  const suggestions = [
    values.get('budget') !== '' && ['budget', 'Remove budget limit'],
    faculty && values.get('distance') && ['distance', 'Search any distance'],
    values.get('amenity') && ['amenity', 'Remove ' + values.get('amenity'), values.get('amenity')],
  ].filter(Boolean);
  empty(results, 'No matching stays', 'No stays match all your preferences.');
  $('.empty-state', results).insertAdjacentHTML('beforeend', '<div class="empty-actions">' +
    suggestions.slice(0, 2).map(([key, label, value = '']) => '<button type="button" class="button outline" data-relax="' +
      key + '" value="' + escape(value) + '">' + escape(label) + '</button>').join('') +
    '<button type="button" class="button outline" data-reset-filters>Clear filters</button></div>');
}

function display(values, faculty, matched) {
  count.textContent = matched.length + (matched.length === 1 ? ' stay' : ' stays') +
    (faculty ? ' · distance from ' + faculty.name : '');
  renderFilters(values, faculty);
  const key = [faculty?.id, ...matched.map(({ id }) => id)].join('|');
  const stay = { start, guests: values.get('capacity'), returnTo: committedUrl };
  if (!matched.length) {
    emptyResults(values, faculty);
  } else if (cardKey !== key) {
    results.innerHTML = matched.map((property, index) => propertyCard(property, {
      faculty, compare: true, saved: favorites.has(property.id), eager: index === 0,
      checked: comparison.some(({ id }) => id === property.id), stay,
    })).join('');
  } else {
    for (const [index, card] of [...results.children].entries()) {
      const property = matched[index];
      const href = url('/property-details.html', { ...stay, id: property.id, faculty: faculty?.id });
      card.querySelectorAll('a').forEach((link) => { link.href = href; });
      $('[data-compare]', card).checked = comparison.some(({ id }) => id === property.id);
    }
  }
  cardKey = key;
  updateComparison();
}

function synchronize(commit = false, force = false) {
  clearTimeout(inputTimer);
  const context = refreshControls();
  if (!ready) return;
  const values = readFilters();
  updateReset(values);
  const next = url('/explore.html', {
    category: context.category, faculty: context.faculty?.id, start, guests: values.get('capacity'),
    budget: values.get('budget'), policy: values.get('policy'), distance: values.get('distance'),
    accommodation: values.get('accommodation'), available: values.has('available') ? '1' : '',
    saved: values.has('saved') ? '1' : '', amenity: values.getAll('amenity'),
    sort: fields.sort.value === 'default' ? '' : fields.sort.value,
  });
  if (!sheet.open && next === committedUrl && !force) return;
  const matched = matches(values, context);
  const showLabel = 'Show ' + matched.length + (matched.length === 1 ? ' stay' : ' stays');
  if (showResults.textContent !== showLabel) {
    showResults.textContent = showLabel;
    if (sheet.open) $('#draft-count').textContent = matched.length + ' matching stays';
  }
  if (sheet.open && !commit) return;
  committedUrl = next;
  budgets.set(context.category, values.get('budget') || '');
  if (location.pathname + location.search !== next) history.replaceState(null, '', next);
  display(values, context.faculty, matched);
}

openFilters.addEventListener('click', (event) => {
  if (sheet.open) return;
  draftSource = new URLSearchParams(location.search);
  draftReset = false;
  $('.filter-dialog-body').append(panel);
  sheet.toggleAttribute('data-pointer', event.detail > 0);
  sheet.returnValue = '';
  sheet.showModal();
  openFilters.setAttribute('aria-expanded', 'true');
  $('#close-filters').focus();
});
$('#close-filters').addEventListener('click', () => sheet.close());
showResults.addEventListener('click', () => {
  if (draftReset) budgets.clear();
  synchronize(true);
  sheet.close('apply');
});
sheet.addEventListener('close', () => {
  if (sheet.open) return;
  if (sheet.returnValue !== 'apply') {
    restore(draftSource);
    synchronize();
  }
  filterColumn.append(panel);
  openFilters.setAttribute('aria-expanded', 'false');
  (mobile.matches ? openFilters : fields.faculty).focus({ preventScroll: true });
});
mobile.addEventListener('change', () => { if (!mobile.matches && sheet.open) sheet.close(); });

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (sheet.open) showResults.click();
  else synchronize();
});
form.addEventListener('reset', () => {
  if (restoring) return;
  if (sheet.open) draftReset = true;
  else budgets.clear();
  setTimeout(() => {
    previousCategory = fields.category.value;
    synchronize();
  }, 0);
});
form.addEventListener('input', ({ target }) => {
  if (target === slider) {
    fields.budget.value = slider.value === slider.max ? '' : slider.value;
    slider.setAttribute('aria-valuetext', fields.budget.value ? money(Number(fields.budget.value)) : 'No maximum rate');
  } else if (target.type !== 'number' || !target.validity.valid) return;
  clearTimeout(inputTimer);
  inputTimer = setTimeout(() => synchronize(), 150);
});
form.addEventListener('change', ({ target }) => {
  if (target.type === 'number' && !target.validity.valid && Number.isFinite(target.valueAsNumber)) {
    const value = target.name === 'capacity' ? Math.trunc(target.valueAsNumber) : target.valueAsNumber;
    target.value = Math.max(Number(target.min), Math.min(value, target.max ? Number(target.max) : Infinity));
  }
  synchronize();
});
form.addEventListener('click', ({ target }) => {
  const step = target.closest('[data-step]');
  const shortcut = target.closest('[data-distance]');
  if (step) {
    const next = Number(fields.capacity.value) + Number(step.dataset.step);
    fields.capacity.value = next > 0 ? String(Math.min(next, Number(fields.capacity.max))) : '';
  } else if (shortcut) {
    fields.distance.value = Number(fields.distance.value) === Number(shortcut.dataset.distance) ? '' : shortcut.dataset.distance;
  } else return;
  synchronize();
});
for (const element of document.querySelectorAll('[form="filters"]:is(select,input)')) {
  element.addEventListener('change', () => {
    if (element.name === 'category') {
      budgets.set(previousCategory, fields.budget.value);
      previousCategory = fields.category.value;
      fields.budget.value = budgets.get(previousCategory) || '';
    }
    synchronize();
  });
}

function clearFilter(field, value) {
  if (field === 'amenity') {
    for (const box of form.querySelectorAll('[name=amenity]')) if (box.value === value) box.checked = false;
  } else if (['available', 'saved'].includes(field)) fields[field].checked = false;
  else fields[field].value = '';
  synchronize();
}

chips.addEventListener('click', ({ target }) => {
  const chip = target.closest('[data-filter]');
  if (!chip) return;
  clearFilter(chip.dataset.filter, chip.value);
  ($('button', chips) ?? (mobile.matches ? openFilters : fields.faculty)).focus();
});

results.addEventListener('click', ({ target }) => {
  const reset = target.closest('[data-reset-filters]');
  const relax = target.closest('[data-relax]');
  const favorite = target.closest('[data-favorite]');
  if (reset) {
    form.reset();
    (mobile.matches ? openFilters : fields.faculty).focus();
  } else if (relax) {
    clearFilter(relax.dataset.relax, relax.value);
    ($('.empty-actions button') ?? $('#result-count')).focus();
  } else if (favorite) {
    const id = favorite.dataset.favorite;
    const saved = !favorites.has(id);
    if (saved) favorites.add(id);
    else favorites.delete(id);
    try { localStorage.setItem('housing-favorites', JSON.stringify([...favorites])); } catch { /* Keep the in-memory selection. */ }
    const property = listings.find((stay) => stay.id === id);
    favorite.setAttribute('aria-pressed', String(saved));
    favorite.setAttribute('aria-label', (saved ? 'Unsave ' : 'Save ') + property.name);
    if (fields.saved.checked) {
      synchronize(false, true);
      ($('[data-favorite]', results) ?? (mobile.matches ? openFilters : fields.faculty)).focus();
    }
  }
});

results.addEventListener('change', ({ target }) => {
  if (!target.matches('[data-compare]')) return;
  const property = listings.find(({ id }) => id === target.dataset.compare);
  if (!property) return;
  comparisonCategory = property.category;
  if (!target.checked) comparison = comparison.filter(({ id }) => id !== property.id);
  else if (comparison.filter(({ category }) => category === property.category).length >= 3) {
    target.checked = false;
    updateComparison('Remove a stay before adding another.');
    return;
  } else comparison.push({ id: property.id, category: property.category });
  updateComparison();
});

tray.addEventListener('click', ({ target }) => {
  const remove = target.closest('[data-remove-stay]');
  const clear = target.closest('#clear-compare');
  if (!remove && !clear) return;
  const category = fields.category.value || comparisonCategory;
  comparison = comparison.filter((entry) => remove ? entry.id !== remove.dataset.removeStay : entry.category !== category);
  comparisonCategory = comparison.at(-1)?.category;
  synchronize(false, true);
  (($('#compare-picks button') && !tray.hidden) ? $('#compare-picks button') : $('[data-compare]', results))?.focus();
});

function buildAmenities() {
  const groups = new Map();
  for (const amenity of [...new Set(listings.flatMap((stay) => stay.amenities))].sort()) {
    const label = /wi.fi|study|desk|quiet/i.test(amenity) ? 'Study and connectivity'
      : /kitchen|bath|wardrobe|storage|laundry/i.test(amenity) ? 'Living essentials' : 'Comfort';
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(amenity);
  }
  $('#amenities').innerHTML = [...groups].map(([label, values]) => '<fieldset><legend>' + label + '</legend>' +
    values.map((value) => '<label class="check"><input type="checkbox" name="amenity" value="' +
      escape(value) + '"> ' + escape(value) + '</label>').join('') + '</fieldset>').join('');
  for (const [value, label, match] of accommodationTypes) {
    if (listings.some(match)) fields.accommodation.add(new Option(label, value));
  }
}

function restoreComparison() {
  comparison = savedComparison().filter(({ id, category }) =>
    listings.some((property) => property.id === id && property.category === category));
  comparisonCategory = comparison.at(-1)?.category;
}

window.addEventListener('pageshow', (event) => {
  if (!event.persisted || !ready) return;
  restoreComparison();
  synchronize(false, true);
});

loading(results, true);
try {
  const datasets = await Promise.allSettled([getFaculties(), getProperties()]);
  if (datasets[0].status === 'fulfilled') {
    faculties = datasets[0].value;
    populateFaculty(fields.faculty, faculties);
  } else {
    fields.faculty.options[0].textContent = 'Faculties unavailable';
  }
  if (datasets[1].status === 'rejected') throw datasets[1].reason;
  listings = datasets[1].value;
  restoreComparison();
  buildAmenities();
  restore(params);
  ready = true;
  openFilters.disabled = false;
  synchronize();
} catch (error) {
  count.textContent = 'Results unavailable';
  empty(results, 'Could not load stays', error.message, { href: location.href, label: 'Try again' });
} finally {
  loading(results, false);
}
