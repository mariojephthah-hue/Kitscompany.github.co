/* KITS invoice page - invoice.js
   Adds and removes item rows, works out the totals, sets today's date
   and opens the print dialog. Nothing is saved or sent anywhere. */

(function () {
  var money = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' });

  var rowsEl = document.getElementById('rows');
  var vatEl = document.getElementById('vat');
  var discEl = document.getElementById('disc');

  // Turn text like "₦20,000.00" or "20000" into a number
  function num(value) {
    var n = parseFloat(String(value).replace(/[^0-9.]/g, ''));
    return isNaN(n) ? 0 : n;
  }

  function bindRow(row) {
    var price = row.querySelector('.price');
    var qty = row.querySelector('.qty');

    price.addEventListener('input', recalc);
    qty.addEventListener('input', recalc);

    // Show a plain number while typing, and a neat amount when finished
    price.addEventListener('focus', function () {
      var n = num(price.value);
      price.value = n ? String(n) : '';
    });
    price.addEventListener('blur', function () {
      price.value = money.format(num(price.value));
      recalc();
    });

    row.querySelector('.remove').addEventListener('click', function () {
      if (rowsEl.children.length > 1) {
        row.remove();
        recalc();
      }
    });
  }

  function addRow() {
    var row = document.createElement('div');
    row.className = 'row';
    row.innerHTML =
      '<div class="desc">' +
        '<p class="item-name" contenteditable="true" data-ph="Item name"></p>' +
        '<p class="item-desc" contenteditable="true" data-ph="Short description"></p>' +
      '</div>' +
      '<input class="price" type="text" inputmode="decimal" value="' + money.format(0) + '" aria-label="Unit price">' +
      '<input class="qty" type="text" inputmode="decimal" value="1" aria-label="Quantity">' +
      '<p class="line-total">' + money.format(0) + '</p>' +
      '<button type="button" class="remove no-print" aria-label="Remove this item">&times;</button>';
    rowsEl.appendChild(row);
    bindRow(row);
    recalc();
  }

  function recalc() {
    var subtotal = 0;

    rowsEl.querySelectorAll('.row').forEach(function (row) {
      var lineTotal = num(row.querySelector('.price').value) * num(row.querySelector('.qty').value);
      row.querySelector('.line-total').textContent = money.format(lineTotal);
      subtotal += lineTotal;
    });

    // The discount is taken off first, then VAT is added on what is left
    var discount = subtotal * num(discEl.value) / 100;
    var vat = (subtotal - discount) * num(vatEl.value) / 100;

    document.getElementById('subtotal').textContent = money.format(subtotal);
    document.getElementById('vatAmt').textContent = money.format(vat);
    document.getElementById('discAmt').textContent = money.format(discount);
    document.getElementById('total').textContent = money.format(subtotal - discount + vat);
  }

  // Today's date, which you can still edit
  var dateEl = document.getElementById('invDate');
  dateEl.textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  // Paste as plain text so copied formatting does not break the layout
  document.addEventListener('paste', function (e) {
    if (e.target.isContentEditable) {
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, text);
    }
  });

  vatEl.addEventListener('input', recalc);
  discEl.addEventListener('input', recalc);
  document.getElementById('addRow').addEventListener('click', addRow);
  document.getElementById('printBtn').addEventListener('click', function () { window.print(); });

  // Start with two empty rows
  addRow();
  addRow();
})();

// Mark the page as "phone" just before printing, so print CSS can target it
const phoneScreen = window.matchMedia('(max-width: 640px)');
window.addEventListener('beforeprint', () => {
  document.documentElement.classList.toggle('phone', phoneScreen.matches);
});
window.addEventListener('afterprint', () => {
  document.documentElement.classList.remove('phone');
});