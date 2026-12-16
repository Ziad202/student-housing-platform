import {
  $, availabilityTag, categoryTag, empty, escape, getFaculties, getProperties, loading,
  message, money, rate, request,
} from './shared.js';

const propertyTable = $('#admin-properties');
const requestTable = $('#admin-reservations');
const status = $('#admin-status');
const reservationStatus = $('#reservation-status');
const reservationView = $('#reservation-view');
const reservationDialog = $('#reservation-dialog');
const reservationForm = $('#reservation-form');
const reservationError = $('#reservation-error');
const reservationSubmit = $('#save-reservation-action');
const reservationBack = $('#close-reservation-dialog');
const dialog = $('#property-dialog');
const form = $('#property-form');
const submitButton = $('button[type="submit"]', form);
const fields = form.elements;
const photoFiles = $('#property-photo-files');
const photoPreview = $('#property-photo-preview');
const propertyError = $('#property-error');
let properties = [];
let editing = null;
let saving = false;
let gallery = [];
const reviewing = new Set();
let reservations = [];
let faculties = [];
let reservationLoadError = '';
let reservationAction = null;

const reservationStatusClass = {
  'Pending approval': 'pending',
  Approved: 'available',
  Rejected: 'unavailable',
  Cancelled: 'unavailable',
  'Refund pending': 'pending',
  Refunded: 'available',
};

function renderProperties() {
  if (!properties.length) {
    empty(propertyTable, 'No properties', 'Use Add property to create a listing.');
    return;
  }
  propertyTable.innerHTML = `<table>
    <thead><tr><th scope="col">Property</th><th scope="col">Area</th><th scope="col">Stay</th>
      <th scope="col">Rate</th><th scope="col">Availability</th><th scope="col">Actions</th></tr></thead>
    <tbody>${properties.map((property) => `<tr>
      <th scope="row">${escape(property.name)}</th><td>${escape(property.area)}</td>
      <td>${categoryTag(property)}</td><td>${rate(property)}</td><td>${availabilityTag(property)}</td>
      <td><div class="table-actions">
        <button class="button outline" type="button" data-edit="${escape(property.id)}" aria-label="Edit ${escape(property.name)}">Edit</button>
        <button class="button outline danger" type="button" data-delete="${escape(property.id)}" aria-label="Delete ${escape(property.name)}">Delete</button>
      </div></td>
    </tr>`).join('')}</tbody></table>`;
}

function requestActions(reservation, requestStatus) {
  const refundPending = reservation.refund?.status === 'Refund pending';
  let actions = [];
  if (reservation.archivedAt) actions = [['restore', 'Restore']];
  else if (requestStatus === 'Pending approval') actions = [['Approved', 'Approve'], ['Rejected', 'Reject', 'danger']];
  else if (requestStatus === 'Approved') actions = [['cancel', 'Cancel booking', 'danger']];
  else if (refundPending) actions = [['refund', 'Record refund']];
  else if (requestStatus === 'Rejected' || requestStatus === 'Cancelled') actions = [['archive', 'Archive']];

  return actions.map(([action, label, variant = '']) => `
    <button class="button outline ${variant}" type="button" data-request-action="${action}"
      aria-label="${label} request from ${escape(reservation.studentName)}"
      ${reviewing.has(reservation.id) ? 'disabled' : ''}>${label}</button>
  `).join('');
}

function renderRequests() {
  if (reservationLoadError) {
    empty(requestTable, 'Could not load reservations', reservationLoadError);
    return;
  }
  const view = reservationView.value;
  const visible = reservations.filter((reservation) => {
    if (view === 'archived') return Boolean(reservation.archivedAt);
    return !reservation.archivedAt && (view !== 'refunds' || reservation.refund?.status === 'Refund pending');
  });
  if (!visible.length) {
    const emptyCopy = {
      current: ['No current reservation requests', 'New requests will appear here.'],
      refunds: ['No pending refunds', 'Cancellations awaiting a refund will appear here.'],
      archived: ['No archived reservations', 'Archived reservations will appear here.'],
    };
    empty(requestTable, ...emptyCopy[view]);
    return;
  }
  const names = new Map(properties.map(({ id, name }) => [id, name]));
  const facultyNames = new Map(faculties.map(({ id, name }) => [id, name]));
  requestTable.innerHTML = `<table>
    <thead><tr><th scope="col">Reference</th><th scope="col">Student</th><th scope="col">Property</th>
      <th scope="col">Stay</th><th scope="col">Guests</th><th scope="col">Total</th>
      <th scope="col">Status</th><th scope="col">Refund</th><th scope="col">Actions</th></tr></thead>
    <tbody>${visible.map((reservation) => {
    const start = reservation.start.slice(0, 10);
    const duration = reservation.end
      ? `${start} to ${reservation.end.slice(0, 10)}`
      : `${start} · ${reservation.months} ${reservation.months === 1 ? 'month' : 'months'}`;
    const requestStatus = reservation.status ?? 'Pending approval';
    const refund = reservation.refund;
    return `<tr data-reservation-id="${escape(reservation.id)}">
      <td><small>${escape(reservation.reference)}</small></td>
      <th scope="row">${escape(reservation.studentName)}<br><small>${escape(facultyNames.get(reservation.faculty) || reservation.faculty)}</small></th>
      <td>${escape(names.get(reservation.propertyId) || reservation.propertyId)}</td>
      <td>${reservation.end ? 'Flex' : 'Residence'}<br><small>${escape(duration)}</small></td>
      <td>${escape(reservation.guests)}</td><td>${money(reservation.total)}</td>
      <td><span class="tag ${reservationStatusClass[requestStatus] ?? ''}" data-request-status tabindex="-1">${escape(requestStatus)}</span>
        ${reservation.cancelledAt ? `<br><small>${escape(reservation.cancelledAt.slice(0, 10))}</small>` : ''}
      </td>
      <td>${refund?.status ? `<span class="tag ${reservationStatusClass[refund.status] ?? ''}">${escape(refund.status)}</span>` : '—'}
        ${refund?.completedAt ? `<br><small>${money(refund.amount)} · ${escape(refund.completedAt.slice(0, 10))}</small>` : ''}
      </td>
      <td><div class="table-actions">${requestActions(reservation, requestStatus)}</div></td>
    </tr>`;
  }).join('')}</tbody></table>`;
}

function setRateUnit() {
  $('#rate-unit').textContent = fields.category.value === 'Flex' ? 'night' : 'month';
}

function renderGallery() {
  photoPreview.hidden = !gallery.length;
  photoPreview.innerHTML = gallery.map(({ src, file, alt }, index) => {
    const label = escape(file?.name || alt || `photo ${index + 1}`);
    return `<li>
      <img src="${escape(src)}" alt="${label}">
      <div class="table-actions">
        ${index === 0 ? '<span class="tag available">Cover</span>' : `
          <button class="button outline" type="button" data-photo-action="cover" data-index="${index}" aria-label="Use ${label} as cover">Make cover</button>
        `}
        <button class="button outline danger" type="button" data-photo-action="remove" data-index="${index}" aria-label="Remove ${label}">Remove</button>
      </div>
    </li>`;
  }).join('');
}

function openEditor(property = null) {
  if (saving) return;
  editing = property;
  form.reset();
  message(propertyError, '');
  gallery = [...(property?.images ?? [])];
  renderGallery();
  if (property) {
    const editable = ['name', 'area', 'category', 'bookingUnit', 'rate', 'capacity', 'policy',
      'fee', 'feeLabel', 'lat', 'lng', 'beds', 'kitchen', 'bathroom', 'privacy', 'description'];
    for (const key of editable) fields[key].value = property[key] ?? '';
    fields.amenities.value = property.amenities.join(', ');
    fields.rules.value = property.rules.join('\n');
    fields.available.checked = property.available;
  }
  setRateUnit();
  $('#dialog-title').textContent = property ? 'Edit property' : 'Add property';
  dialog.showModal();
}

async function refresh() {
  loading(propertyTable, true);
  loading(requestTable, true);
  const [listings, requests, facultyList] = await Promise.allSettled([
    getProperties(), request('/api/reservations'), getFaculties(),
  ]);
  if (listings.status === 'fulfilled') {
    properties = listings.value;
    renderProperties();
  } else {
    empty(propertyTable, 'Could not load properties', listings.reason.message);
  }
  reservations = requests.status === 'fulfilled' ? requests.value : [];
  faculties = facultyList.status === 'fulfilled' ? facultyList.value : [];
  reservationLoadError = requests.status === 'rejected' ? requests.reason.message : '';
  renderRequests();
  loading(propertyTable, false);
  loading(requestTable, false);
}

$('#add-property').addEventListener('click', () => openEditor());
$('#close-dialog').addEventListener('click', () => { if (!saving) dialog.close(); });
$('#cancel-dialog').addEventListener('click', () => { if (!saving) dialog.close(); });
dialog.addEventListener('cancel', (event) => { if (saving) event.preventDefault(); });
dialog.addEventListener('close', () => {
  gallery.filter(({ file }) => file).forEach(({ src }) => URL.revokeObjectURL(src));
  gallery = [];
  renderGallery();
});
fields.category.addEventListener('change', setRateUnit);

photoFiles.addEventListener('change', () => {
  const files = Array.from(photoFiles.files);
  photoFiles.value = '';
  if (!files.length || saving) return;
  if (gallery.filter(({ file, src }) => file || src.startsWith('/property-photos/')).length + files.length > 8) {
    message(propertyError, 'Use up to 8 uploaded photos per property.', true);
    return;
  }
  const pendingBytes = gallery.reduce((total, { file }) => total + (file?.size ?? 0), 0);
  const selectedBytes = files.reduce((total, file) => total + file.size, 0);
  if (files.some((file) => !file.size) || pendingBytes + selectedBytes > 4 * 1024 * 1024) {
    message(propertyError, 'Choose non-empty photos totaling no more than 4 MB per save.', true);
    return;
  }
  gallery.push(...files.map((file) => ({ file, src: URL.createObjectURL(file) })));
  message(propertyError, '');
  renderGallery();
});

fields.image.addEventListener('change', () => {
  const { value: src } = fields.image;
  fields.image.value = '';
  if (!saving && src && !gallery.some((photo) => photo.src === src)) {
    gallery.push({ src });
    renderGallery();
  }
});

photoPreview.addEventListener('click', ({ target }) => {
  const button = target.closest('[data-photo-action]');
  if (!button || saving) return;
  const { index, photoAction } = button.dataset;
  const [photo] = gallery.splice(Number(index), 1);
  if (photoAction === 'cover') gallery.unshift(photo);
  else if (photo.file) URL.revokeObjectURL(photo.src);
  message(propertyError, '');
  renderGallery();
  const nextIndex = photoAction === 'cover' ? 0 : Math.min(Number(index), gallery.length - 1);
  ($(`[data-index="${nextIndex}"][data-photo-action="remove"]`, photoPreview) || photoFiles).focus();
});

async function saveReservation(reservationId, payload, button) {
  const modal = button === reservationSubmit;
  const rowSelector = `[data-reservation-id="${CSS.escape(reservationId)}"]`;
  const hadFocus = modal || document.activeElement === button;
  reviewing.add(reservationId);
  requestTable.querySelectorAll(`${rowSelector} [data-request-action]`).forEach((action) => { action.disabled = true; });
  message(reservationStatus, '');
  if (modal) {
    reservationSubmit.disabled = true;
    reservationBack.disabled = true;
    message(reservationError, '');
  }
  try {
    const decision = payload.action === 'Approved' || payload.action === 'Rejected';
    const result = await request(`/api/reservations/${encodeURIComponent(reservationId)}${decision ? '/status' : ''}`, {
      method: 'PATCH',
      body: decision ? { status: payload.action } : payload,
    });
    reservations = reservations.map((reservation) => reservation.id === result.id ? result : reservation);
    if (modal) reservationDialog.close();
    renderRequests();
    if (hadFocus && document.activeElement === document.body) {
      ($(`${rowSelector} [data-request-status]`, requestTable) || reservationView).focus({ preventScroll: true });
    }
    const feedback = {
      cancel: `Booking for ${result.studentName} was cancelled. ${result.refund?.status}.`,
      refund: `Refund recorded for ${result.studentName}.`,
      archive: `Reservation for ${result.studentName} moved to Archived.`,
      restore: `Reservation for ${result.studentName} restored to Current.`,
    };
    message(reservationStatus, feedback[payload.action] ?? `Request from ${result.studentName} was ${result.status.toLowerCase()}.`);
  } catch (error) {
    if (error.status === 409 || error.status === 404) {
      if (modal) reservationDialog.close();
      await refresh();
    }
    message(modal && reservationDialog.open ? reservationError : reservationStatus, error.message, true);
  } finally {
    reviewing.delete(reservationId);
    if (modal) {
      reservationSubmit.disabled = false;
      reservationBack.disabled = false;
    }
    requestTable.querySelectorAll(`${rowSelector} [data-request-action]`).forEach((action) => { action.disabled = false; });
  }
}

reservationView.addEventListener('change', renderRequests);
reservationBack.addEventListener('click', () => reservationDialog.close());
reservationDialog.addEventListener('cancel', (event) => { if (reservationSubmit.disabled) event.preventDefault(); });

requestTable.addEventListener('click', async ({ target }) => {
  const button = target.closest('[data-request-action]');
  if (!button) return;
  const { reservationId } = button.closest('[data-reservation-id]').dataset;
  if (reviewing.has(reservationId)) return;

  const action = button.dataset.requestAction;
  if (action !== 'cancel' && action !== 'refund') {
    await saveReservation(reservationId, { action }, button);
    return;
  }

  const reservation = reservations.find(({ id }) => id === reservationId);
  const cancelling = action === 'cancel';
  reservationAction = { action, reservationId };
  reservationForm.reset();
  message(reservationError, '');
  const { refundStatus, amount } = reservationForm.elements;
  refundStatus.closest('label').hidden = !cancelling;
  refundStatus.disabled = !cancelling;
  refundStatus.required = cancelling;
  amount.closest('label').hidden = cancelling;
  amount.disabled = cancelling;
  amount.required = !cancelling;
  amount.max = reservation.total;
  $('#reservation-dialog-title').textContent = cancelling ? 'Cancel booking' : 'Record completed refund';
  $('#reservation-dialog-description').textContent = cancelling
    ? `Cancel the booking for ${reservation.studentName} and tell us whether a refund is due.`
    : `Enter the amount already returned to ${reservation.studentName} outside Sakan.`;
  reservationSubmit.textContent = cancelling ? 'Cancel booking' : 'Record refund';
  reservationDialog.showModal();
});

reservationForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (reservationSubmit.disabled) return;
  const { action, reservationId } = reservationAction;
  const { refundStatus, amount } = reservationForm.elements;
  const payload = action === 'cancel' ? { action, refundStatus: refundStatus.value } : { action, amount: amount.valueAsNumber };
  await saveReservation(reservationId, payload, reservationSubmit);
});

propertyTable.addEventListener('click', async ({ target }) => {
  const button = target.closest('[data-edit], [data-delete]');
  if (!button) return;
  const property = properties.find(({ id }) => id === (button.dataset.edit || button.dataset.delete));
  if (!property) return;
  if (button.dataset.edit) {
    openEditor(property);
    return;
  }
  if (!window.confirm(`Delete “${property.name}”? This removes the listing from Explore housing.`)) return;
  button.disabled = true;
  try {
    await request(`/api/properties/${property.id}`, { method: 'DELETE' });
    await refresh();
    message(status, `${property.name} was deleted.`);
  } catch (error) {
    message(status, error.message, true);
    button.disabled = false;
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (saving) return;
  const payload = Object.fromEntries(new FormData(form));
  delete payload.image;
  for (const key of ['rate', 'fee', 'capacity', 'lat', 'lng']) payload[key] = Number(payload[key]);
  payload.amenities = payload.amenities.split(',').map((item) => item.trim()).filter(Boolean);
  payload.rules = payload.rules.split('\n').map((item) => item.trim()).filter(Boolean);
  payload.available = fields.available.checked;
  const uploads = [];
  payload.images = gallery.map((photo) => {
    if (!photo.file) return photo;
    const uploadIndex = uploads.length;
    uploads.push(photo.file);
    return { uploadIndex };
  });
  payload.rateUnit = fields.category.value === 'Flex' ? 'night' : 'month';
  let body = payload;
  if (uploads.length) {
    body = new FormData();
    body.append('property', JSON.stringify(payload));
    uploads.forEach((file) => body.append('photos', file));
  }

  saving = true;
  submitButton.disabled = true;
  photoFiles.disabled = true;
  fields.image.disabled = true;
  message(propertyError, '');
  try {
    const result = await request(editing ? `/api/properties/${editing.id}` : '/api/properties', {
      method: editing ? 'PUT' : 'POST',
      body,
    });
    dialog.close();
    await refresh();
    message(status, `${result.name} was saved.`);
  } catch (error) {
    message(propertyError, error.message, true);
  } finally {
    saving = false;
    submitButton.disabled = false;
    photoFiles.disabled = false;
    fields.image.disabled = false;
  }
});

await refresh();
