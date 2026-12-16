import { $, escape, exploreReturn, icon, money } from './shared.js';

const returnTo = escape(exploreReturn());

let receipt;
try {
  receipt = JSON.parse(sessionStorage.getItem('housing-receipt') || 'null');
} catch {
  receipt = null;
}

if (receipt?.reference && receipt.status === 'Pending approval' && Number.isFinite(receipt.total)) {
  $('#receipt').innerHTML = `<span class="tag pending">${icon('check')} Pending approval</span>
    <h1>Reservation requested</h1>
    <p>Your reservation request for <strong>${escape(receipt.name)}</strong> has been submitted.</p>
    <div class="receipt-total"><span class="rate">${money(receipt.total)}</span><p class="helper-text">Estimated total</p></div>
    <p class="receipt-reference">Request reference: ${escape(receipt.reference)}</p>
    <a class="button primary" href="${returnTo}">Return to housing ${icon('arrow-right')}</a>`;
} else {
  $('#receipt').innerHTML = `<h1>Reservation requests</h1><p>Submit a request to receive a reference.</p>
    <a class="button primary" href="${returnTo}">Explore housing ${icon('arrow-right')}</a>`;
}
