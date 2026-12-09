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

/* ---------- Amount in words ---------- */
(function () {
  var ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  var TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  var SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

  function below100(n) {
    if (n < 20) return ONES[n];
    var unit = n % 10;
    return TENS[Math.floor(n / 10)] + (unit ? '-' + ONES[unit] : '');
  }

  function below1000(n) {
    var hundreds = Math.floor(n / 100);
    var rest = n % 100;
    var text = hundreds ? ONES[hundreds] + ' hundred' : '';
    if (rest) text += (hundreds ? ' and ' : '') + below100(rest);
    return text;
  }

  function integerToWords(n) {
    if (n === 0) return 'zero';
    var lastChunk = n % 1000;
    var parts = [];
    var scale = 0;
    while (n > 0) {
      var chunk = n % 1000;
      if (chunk) parts.unshift(below1000(chunk) + (SCALES[scale] ? ' ' + SCALES[scale] : ''));
      n = Math.floor(n / 1000);
      scale++;
    }
    // "one thousand and five" instead of "one thousand, five"
    if (parts.length > 1 && lastChunk > 0 && lastChunk < 100) {
      return parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
    }
    return parts.join(', ');
  }

  // "sixty-seven thousand" becomes "Sixty-Seven Thousand" (keeps "and" small)
  function titleCase(text) {
    return text
      .replace(/(^|[\s-])([a-z])/g, function (m, before, letter) { return before + letter.toUpperCase(); })
      .replace(/ And /g, ' and ');
  }

  function amountInWords(totalText) {
    var clean = String(totalText).replace(/[^0-9.]/g, '');
    var parts = clean.split('.');
    var naira = parseInt(parts[0] || '0', 10);
    var kobo = parseInt(((parts[1] || '') + '00').slice(0, 2), 10);
    if (!naira && !kobo) return '';
    var text = '';
    if (naira) text = integerToWords(naira) + ' naira';
    if (kobo) text += (text ? ', ' : '') + integerToWords(kobo) + ' kobo';
    return titleCase(text + ' only');
  }

  var totalEl = document.getElementById('total');
  var wordsEl = document.getElementById('amountWords');
  if (!totalEl || !wordsEl) return;

  function update() { wordsEl.textContent = amountInWords(totalEl.textContent); }

  // Update whenever the total changes
  new MutationObserver(update).observe(totalEl, { childList: true, characterData: true, subtree: true });
  update();
})();