import { $, empty, getFaculties, getProperties, loading, money, populateFaculty, propertyCard } from './shared.js';

const featured = $('#featured');
const search = $('#home-search');
const searchTabs = [...document.querySelectorAll('[data-stay]')];
const featuredTabs = [...document.querySelectorAll('[data-category]')];
let listings = [];
let faculties = [];
let featuredCategory = 'Flex';
let listingError = '';

function updateRate() {
  const stays = listings.filter(({ category }) => category === search.elements.category.value);
  $('#landing-rate').hidden = !stays.length;
  if (!stays.length) return;
  const cheapest = stays.reduce((lowest, property) => property.rate < lowest.rate ? property : lowest);
  $('#landing-price').innerHTML = `${money(cheapest.rate)} <small>/ ${cheapest.rateUnit === 'month' ? 'month' : 'night'}</small>`;
}

function showFeatured() {
  const picks = listings.filter(({ category }) => category === featuredCategory).slice(0, 2);
  if (picks.length) {
    const faculty = faculties.find(({ id }) => id === search.elements.faculty.value);
    featured.innerHTML = picks.map((property) => propertyCard(property, { faculty, stay: {
      start: search.elements.start.value, guests: search.elements.guests.value,
    } })).join('');
  } else {
    empty(featured, listingError ? 'Featured stays unavailable' : 'No featured stays',
      listingError || 'Check the full listing for more options.');
  }
}

for (const button of searchTabs) {
  button.addEventListener('click', () => {
    search.elements.category.value = button.dataset.stay;
    $('#home-date-label').textContent = button.dataset.stay === 'Flex' ? 'Check in' : 'Move in';
    searchTabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab === button)));
    updateRate();
  });
}

for (const button of featuredTabs) {
  button.addEventListener('click', () => {
    featuredCategory = button.dataset.category;
    featuredTabs.forEach((tab) => tab.setAttribute('aria-pressed', String(tab === button)));
    if (featured.getAttribute('aria-busy') !== 'true') showFeatured();
  });
}

search.addEventListener('change', () => {
  if (featured.getAttribute('aria-busy') !== 'true') showFeatured();
});

loading(featured, true);

getFaculties().then((entries) => {
  faculties = entries;
  populateFaculty($('#home-faculty'), faculties, 'fcds');
  if (featured.getAttribute('aria-busy') !== 'true') showFeatured();
}).catch(() => {
  $('#home-faculty').options[0].textContent = 'Faculties unavailable';
});

try {
  listings = (await getProperties()).filter((property) => property.available);
} catch (error) {
  listingError = error.message;
} finally {
  loading(featured, false);
  showFeatured();
  updateRate();
}
