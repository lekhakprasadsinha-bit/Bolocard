/**
 * BoloCard - Main UI Application Module
 * Renders job cards directly from the data store into #card-list using safe DOM APIs.
 * 100% textContent & createElement - zero unsanitized sinks.
 */

(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  window.BoloCard = window.BoloCard || {};

  /**
   * Helper to create SVG icon elements safely
   */
  function createBadgeIcon(badgeType) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');

    if (badgeType === 'engine') {
      var p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', 'M7 4V2H17V4H20V8H22V15H20V19H17V21H15V19H9V21H7V19H4V15H2V8H4V4H7M6 6V17H18V6H6Z');
      svg.appendChild(p);
    } else if (badgeType === 'brakes') {
      var c1 = document.createElementNS(SVG_NS, 'circle');
      c1.setAttribute('cx', '12');
      c1.setAttribute('cy', '12');
      c1.setAttribute('r', '9');
      c1.setAttribute('fill', 'none');
      c1.setAttribute('stroke', 'currentColor');
      c1.setAttribute('stroke-width', '2');

      var c2 = document.createElementNS(SVG_NS, 'circle');
      c2.setAttribute('cx', '12');
      c2.setAttribute('cy', '12');
      c2.setAttribute('r', '3');
      c2.setAttribute('fill', 'currentColor');

      var p1 = document.createElementNS(SVG_NS, 'path');
      p1.setAttribute('d', 'M12 5V3M12 21V19M5 12H3M21 12H19');
      p1.setAttribute('stroke', 'currentColor');
      p1.setAttribute('stroke-width', '2');

      svg.appendChild(c1);
      svg.appendChild(c2);
      svg.appendChild(p1);
    } else if (badgeType === 'clutch') {
      var cc = document.createElementNS(SVG_NS, 'circle');
      cc.setAttribute('cx', '12');
      cc.setAttribute('cy', '12');
      cc.setAttribute('r', '8');
      cc.setAttribute('fill', 'none');
      cc.setAttribute('stroke', 'currentColor');
      cc.setAttribute('stroke-width', '2');

      var cp = document.createElementNS(SVG_NS, 'path');
      cp.setAttribute('d', 'M12 2V6M12 18V22M2 12H6M18 12H22M4.9 4.9L7.8 7.8M16.2 16.2L19.1 19.1M4.9 19.1L7.8 16.2M16.2 7.8L19.1 4.9');
      cp.setAttribute('stroke', 'currentColor');
      cp.setAttribute('stroke-width', '2');

      svg.appendChild(cc);
      svg.appendChild(cp);
    } else if (badgeType === 'filters') {
      var fp = document.createElementNS(SVG_NS, 'path');
      fp.setAttribute('d', 'M3 4H21V7L14 14V20L10 18V14L3 7V4Z');
      svg.appendChild(fp);
    } else if (badgeType === 'general') {
      var gp = document.createElementNS(SVG_NS, 'path');
      gp.setAttribute('d', 'M22.7 19.3L16.4 13C17.4 11.4 17.2 9.2 15.8 7.8C14.3 6.3 12.1 6.1 10.5 7.1L13.3 9.9L11.9 11.3L9.1 8.5C8.1 10.1 8.3 12.3 9.8 13.8C11.2 15.2 13.4 15.4 15 14.4L21.3 20.7C21.7 21.1 22.3 21.1 22.7 20.7C23.1 20.3 23.1 19.7 22.7 19.3Z');
      svg.appendChild(gp);
    }

    return svg;
  }

  /**
   * Build a single card DOM element from card data
   */
  function renderCardElement(card) {
    var store = BoloCard.store;
    var totalAmount = store.computeTotal(card);
    var activeBadges = store.computeBadges(card);

    var cardEl = document.createElement('article');
    cardEl.className = 'card';
    cardEl.setAttribute('data-card-id', card.id);

    // 1. Header (ID, Customer, Status)
    var headerEl = document.createElement('div');
    headerEl.className = 'card-header';

    var titleGroup = document.createElement('div');
    titleGroup.className = 'card-title-group';

    var idSpan = document.createElement('span');
    idSpan.className = 'card-id';
    idSpan.textContent = card.jobNo;

    var custSpan = document.createElement('span');
    custSpan.className = 'card-customer';
    custSpan.textContent = card.customerName;

    titleGroup.appendChild(idSpan);
    titleGroup.appendChild(custSpan);

    var statusSpan = document.createElement('span');
    statusSpan.className = 'card-status';
    if (card.status === 'Delivered') {
      statusSpan.classList.add('status-delivered');
    } else if (card.status === 'काम चालू') {
      statusSpan.classList.add('status-working');
    } else if (card.status === 'Ready for Pickup') {
      statusSpan.classList.add('status-ready');
    }
    statusSpan.textContent = card.status;

    headerEl.appendChild(titleGroup);
    headerEl.appendChild(statusSpan);
    cardEl.appendChild(headerEl);

    // 2. Vehicle Row
    var vehicleRow = document.createElement('div');
    vehicleRow.className = 'card-vehicle-row';

    var modelSpan = document.createElement('span');
    modelSpan.className = 'vehicle-desc vehicle-model';
    modelSpan.textContent = card.vehicleModel;

    var plateSpan = document.createElement('span');
    plateSpan.className = 'vehicle-plate vehicle-number';
    plateSpan.textContent = card.vehicleNumber;

    vehicleRow.appendChild(modelSpan);
    vehicleRow.appendChild(plateSpan);
    cardEl.appendChild(vehicleRow);

    // 3. Derived Vehicle Memory Alert (older visits only, exclude self)
    if (card.vehicleNumber && typeof card.vehicleNumber === 'string' && card.vehicleNumber.trim().length > 0) {
      var cardCreatedMs = new Date(card.createdAt).getTime();
      var historyList = store.getHistoryForVehicle(card.vehicleNumber);
      var latestOlder = null;
      for (var hIdx = 0; hIdx < historyList.length; hIdx++) {
        var hist = historyList[hIdx];
        if (!hist || hist.id === card.id || hist.jobNo === card.jobNo) {
          continue;
        }
        var histCreatedMs = new Date(hist.createdAt).getTime();
        if (Number.isFinite(cardCreatedMs) && Number.isFinite(histCreatedMs) && histCreatedMs < cardCreatedMs) {
          latestOlder = hist;
          break;
        }
      }
      if (latestOlder) {
        var prevEl = document.createElement('div');
        prevEl.className = 'prev-visit';
        prevEl.textContent = (latestOlder.daysAgo === 0)
          ? 'पिछली विज़िट: आज'
          : ('पिछली विज़िट: ' + latestOlder.daysAgo + ' दिन पहले');
        cardEl.appendChild(prevEl);
      }
    }

    // 4. Note Row (Delivery note only)
    if (card.deliveryNote) {
      var noteEl = document.createElement('div');
      noteEl.className = 'card-note-row';
      noteEl.textContent = 'डिलीवरी: ' + card.deliveryNote;
      cardEl.appendChild(noteEl);
    }

    // 4. Five Health Badges
    var badgeLabel = document.createElement('div');
    badgeLabel.className = 'health-badges-label';
    badgeLabel.textContent = 'व्हीकल हेल्थ सिस्टम';
    cardEl.appendChild(badgeLabel);

    var badgesContainer = document.createElement('div');
    badgesContainer.className = 'health-badges';

    var badgeDefs = [
      { key: 'engine', label: 'Engine & Oil' },
      { key: 'brakes', label: 'Brakes' },
      { key: 'clutch', label: 'Clutch & Chain' },
      { key: 'filters', label: 'Filters' },
      { key: 'general', label: 'General Service' }
    ];

    for (var b = 0; b < badgeDefs.length; b++) {
      var bDef = badgeDefs[b];
      var badgeEl = document.createElement('div');
      badgeEl.className = 'badge';
      badgeEl.setAttribute('data-badge', bDef.key);

      if (activeBadges[bDef.key]) {
        badgeEl.classList.add('is-on');
      }

      badgeEl.appendChild(createBadgeIcon(bDef.key));

      var bSpan = document.createElement('span');
      bSpan.textContent = bDef.label;
      badgeEl.appendChild(bSpan);

      badgesContainer.appendChild(badgeEl);
    }
    cardEl.appendChild(badgesContainer);

    // 5. Line Items Table with Dotted Leaders
    var itemsTable = document.createElement('div');
    itemsTable.className = 'items-table';

    if (Array.isArray(card.items)) {
      for (var i = 0; i < card.items.length; i++) {
        var item = card.items[i];
        var itemEl = document.createElement('div');
        itemEl.className = 'line-item';
        if (item.lowConfidence) {
          itemEl.classList.add('low-confidence');
        }

        var nameSpan = document.createElement('span');
        nameSpan.className = 'item-name';
        nameSpan.textContent = item.name + (item.approval === 'pending' ? ' (स्वीकृति बाकी)' : '');

        var dotsSpan = document.createElement('span');
        dotsSpan.className = 'item-dots';

        var priceSpan = document.createElement('span');
        priceSpan.className = 'item-price';
        priceSpan.textContent = '₹' + item.amount;

        itemEl.appendChild(nameSpan);
        itemEl.appendChild(dotsSpan);
        itemEl.appendChild(priceSpan);
        itemsTable.appendChild(itemEl);
      }
    }
    cardEl.appendChild(itemsTable);

    // 6. Summary Row (Total + Paid/Due Badge)
    var summaryRow = document.createElement('div');
    summaryRow.className = 'card-summary-row';

    var totalEl = document.createElement('div');
    totalEl.className = 'card-total';
    totalEl.appendChild(document.createTextNode('कुल बिल '));

    var amountSpan = document.createElement('span');
    amountSpan.className = 'amount';
    amountSpan.textContent = '₹' + totalAmount;
    totalEl.appendChild(amountSpan);

    var paySpan = document.createElement('span');
    paySpan.className = 'pay-status';
    if (card.payment && card.payment.status === 'paid') {
      paySpan.classList.add('pay-paid');
      paySpan.textContent = 'Paid';
    } else {
      paySpan.classList.add('pay-due');
      var paidAmt = (card.payment && typeof card.payment.paidAmount === 'number') ? card.payment.paidAmount : 0;
      var remaining = Math.max(0, totalAmount - paidAmt);
      paySpan.textContent = 'बाकी ₹' + remaining;
    }

    summaryRow.appendChild(totalEl);
    summaryRow.appendChild(paySpan);
    cardEl.appendChild(summaryRow);

    // 7. Action Button
    var slipBtn = document.createElement('button');
    slipBtn.className = 'btn btn-slip';
    slipBtn.type = 'button';
    slipBtn.textContent = 'पर्ची भेजें';
    cardEl.appendChild(slipBtn);

    return cardEl;
  }

  var app = {
    renderAll: function () {
      var listContainer = document.getElementById('card-list');
      if (!listContainer) {
        return;
      }

      var cards = BoloCard.store.getCards();
      var fragment = document.createDocumentFragment();

      for (var i = 0; i < cards.length; i++) {
        fragment.appendChild(renderCardElement(cards[i]));
      }

      listContainer.replaceChildren(fragment);
    },

    init: function () {
      if (BoloCard.store) {
        BoloCard.store.load();
      }
      this.renderAll();
    }
  };

  BoloCard.app = app;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      app.init();
    });
  } else {
    app.init();
  }
})();
