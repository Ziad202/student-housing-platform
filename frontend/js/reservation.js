import {
  $, categoryTag, empty, escape, exploreReturn, getFaculties, getProperty, icon, image, loading,
  message, money, params, photos, populateFaculty, rate, request, url,
} from './shared.js';

const target = $('#reservation');
const propertyId = params.get('id');
const initialFaculty = params.get('faculty') || '';
const stay = { start: params.get('start'), guests: params.get('guests'), returnTo: params.get('returnTo') };
const exploreLink = { href: exploreReturn({ start: stay.start, guests: stay.guests, faculty: initialFaculty }), label: 'Explore housing' };
const day = 86_400_000;

function render(property, faculties) {
  const flex = property.category === 'Flex';
  const action = `<button form="reservation-form" type="submit" class="button primary" id="request-button">Send request ${icon('arrow-right')}</button>`;
  target.innerHTML = `<div class="mobile-estimate"><span>Estimated total <strong id="mobile-estimate">—</strong></span><a href="#reservation-summary">View cost breakdown</a></div>
  <div class="detail-layout">
    <form class="panel form-stack booking-form" id="reservation-form" novalidate>
      <p class="notice error" id="reservation-error" role="alert" tabindex="-1" hidden></p>
      <section class="form-section">
        <h2>Your stay</h2>
        <div class="field-grid">
          <label>${flex ? 'Check-in' : 'Move-in date'}<input type="date" name="start" required></label>
          ${flex
    ? '<label>Check-out<input type="date" name="end" required></label>'
    : '<label>Months<input type="number" name="months" min="1" step="1" value="1" required></label>'}
          <label>Guests<input type="number" name="guests" min="1" max="${escape(property.capacity)}" step="1" value="1" required></label>
          <label>Eligibility<select name="eligibility" required><option value="">Choose eligibility</option><option>Female</option><option>Male</option></select></label>
        </div>
      </section>
      <section class="form-section">
        <h2>Your details</h2>
        <div class="field-grid">
          <label>Full name<input name="studentName" autocomplete="off" required></label>
          <label>Email<input type="email" name="email" autocomplete="off" placeholder="student@example.com" required></label>
          <label>Phone<input type="tel" name="phone" autocomplete="off" placeholder="01000000000" required></label>
          <label>University<select name="university"><option>Alexandria University</option></select></label>
          <label>Faculty<select name="faculty" required><option value="">Choose a faculty</option></select></label>
        </div>
        <p class="helper-text">Use fictional student and contact information for this academic demo.</p>
      </section>
      <label>Notes (optional)<textarea name="notes" rows="3"></textarea></label>
      <label class="check"><input type="checkbox" name="acknowledge" required> I have read the house rules and understand that this request is subject to approval.</label>
    </form>
    <aside class="panel summary" id="reservation-summary" aria-label="Reservation summary" tabindex="-1">
      ${image(photos(property)[0], photos(property)[0].alt || 'Illustrative accommodation photo', {
    className: 'summary-image', sizes: '(max-width: 480px) calc(100vw - 66px), (max-width: 760px) calc(100vw - 80px), (max-width: 1304px) calc(38vw - 80px), 411px',
  })}
      ${categoryTag(property)}<h2>${escape(property.name)}</h2>
      <p class="card-location">${icon('map-pin')} ${escape(property.area)}</p>
      <dl class="costs">
        <div><dt>Rate per ${escape(property.bookingUnit)}</dt><dd>${rate(property)}</dd></div>
        <div><dt>Duration</dt><dd id="duration">—</dd></div>
        <div><dt>Stay subtotal</dt><dd id="stay-subtotal">—</dd></div>
        <div><dt>${escape(property.feeLabel || 'One-time fee')}</dt><dd>${money(property.fee)}</dd></div>
        <div class="total"><dt>Estimated total</dt><dd id="estimate" aria-live="polite">—</dd></div>
        <div><dt>Estimated per student</dt><dd id="student-estimate">—</dd></div>
      </dl>
      <p class="helper-text">The stay rate covers one ${escape(property.bookingUnit)}. The per-student amount is a suggested split.</p>
      ${action}
    </aside>
  </div>`;

  const form = $('#reservation-form');
  const fields = form.elements;
  const submit = $('#request-button');
  const errorMessage = $('#reservation-error');
  populateFaculty(fields.faculty, faculties, initialFaculty);
  if (stay.start) fields.start.value = stay.start;
  const guests = Number(stay.guests);
  if (Number.isSafeInteger(guests) && guests >= 1 && guests <= property.capacity) fields.guests.value = guests;

  const validationFields = [...form.elements].filter((field) => field.required);
  const fieldErrors = new Map();
  for (const field of validationFields) {
    const label = field.closest('label');
    const container = document.createElement('div');
    const error = document.createElement('p');
    error.id = `reservation-${field.name}-help`;
    error.className = 'field-error';
    error.hidden = true;
    label.before(container);
    container.append(label, error);
    field.setAttribute('aria-describedby', error.id);
    fieldErrors.set(field, error);
  }

  function showError(field) {
    const error = fieldErrors.get(field);
    if (!error) return;
    const invalid = !field.validity.valid;
    if (invalid) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
    error.textContent = invalid ? field.validationMessage : '';
    error.hidden = !invalid;
  }

  function estimate() {
    const end = flex ? fields.end.value : '';
    const start = fields.start.value;
    const duration = flex ? (Date.parse(end) - Date.parse(start)) / day : Number(fields.months.value);
    if (flex) fields.end.setCustomValidity(start && end && duration < 1 ? 'Choose a check-out date after check-in.' : '');
    fields.eligibility.setCustomValidity(fields.eligibility.value && fields.eligibility.value !== property.policy ? `This stay is for ${property.policy.toLowerCase()} students.` : '');
    const phone = fields.phone.value.trim();
    const validPhone = /^\+?[\d\s()-]+$/.test(phone) && /^\d{7,15}$/.test(phone.replace(/\D/g, ''));
    fields.phone.setCustomValidity(phone && !validPhone ? 'Enter a phone number with 7 to 15 digits.' : '');
    const email = fields.email.value.trim();
    fields.email.setCustomValidity(email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Enter a complete email address.' : '');
    const valid = start && Number.isSafeInteger(duration) && duration >= 1;
    const unit = flex ? 'night' : 'month';
    const guests = Number(fields.guests.value);
    const subtotal = Math.round(property.rate * 100) * duration / 100;
    const total = subtotal + Math.round(property.fee * 100) / 100;
    $('#duration').textContent = valid ? `${duration} ${duration === 1 ? unit : `${unit}s`}` : '—';
    $('#stay-subtotal').textContent = valid ? money(subtotal) : '—';
    const estimated = valid ? money(total) : '—';
    if ($('#estimate').textContent !== estimated) {
      $('#estimate').textContent = estimated;
      $('#mobile-estimate').textContent = estimated;
    }
    $('#student-estimate').textContent = valid && fields.guests.validity.valid && guests >= 1 ? money(total / guests) : '—';
  }

  form.addEventListener('input', () => {
    estimate();
    for (const field of validationFields) if (field.hasAttribute('aria-invalid')) showError(field);
  });
  form.addEventListener('focusout', ({ target: field }) => {
    if (fieldErrors.has(field) && field.value && field.type !== 'checkbox') showError(field);
  });
  estimate();
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    estimate();
    const invalid = validationFields.filter((field) => !field.validity.valid);
    if (invalid.length) {
      validationFields.forEach(showError);
      message(errorMessage, 'Review the highlighted fields and try again.', true);
      invalid[0].focus();
      return;
    }
    message(errorMessage, '');
    const values = Object.fromEntries(new FormData(form));
    Object.assign(values, { propertyId: property.id, acknowledge: fields.acknowledge.checked, guests: Number(values.guests) });
    if (!flex) values.months = Number(values.months);
    submit.disabled = true;
    submit.textContent = 'Sending request…';
    try {
      const { reference, total, status } = await request('/api/reservations', { method: 'POST', body: values });
      const receipt = { reference, total, status, name: property.name };
      try {
        sessionStorage.setItem('housing-receipt', JSON.stringify(receipt));
      } catch {
        target.innerHTML = `<div class="panel receipt"><h2>Request submitted</h2>
          <p>${escape(status)} · ${money(total)}</p><p class="receipt-reference">${escape(reference)}</p>
          <a class="button primary" href="${escape(exploreLink.href)}">Return to housing</a></div>`;
        return;
      }
      location.assign(url('/confirmation.html', { returnTo: exploreLink.href }));
    } catch (error) {
      message(errorMessage, error.message, true);
      errorMessage.focus();
      submit.disabled = false;
      submit.innerHTML = `Send request ${icon('arrow-right')}`;
    }
  });
}

if (!propertyId) {
  empty(target, 'Choose a stay', 'Open the property you would like to request.', exploreLink);
} else {
  $('#back-to-property').href = url('/property-details.html', { ...stay, id: propertyId, faculty: initialFaculty });
  loading(target, true);
  try {
    const [property, faculties] = await Promise.all([getProperty(propertyId), getFaculties()]);
    if (property.available) render(property, faculties);
    else empty(target, 'This stay is unavailable', 'Explore available properties to make a request.', exploreLink);
  } catch (error) {
    empty(target, 'Could not load reservation form', error.message, exploreLink);
  } finally {
    loading(target, false);
  }
}
