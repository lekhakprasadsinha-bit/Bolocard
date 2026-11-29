/**
 * BoloCard - Estimate Slip, PNG Canvas Export, WhatsApp Share & Spoken Summary
 * 100% client-side, pure DOM (createElement + textContent + replaceChildren), zero external libs.
 */

(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window : ((typeof global !== 'undefined') ? global : this);
  root.BoloCard = root.BoloCard || {};

  var SHOP_NAME = 'विश्वकर्मा ऑटो वर्क्स, रायपुर';
  var SLIP_HEADING = 'एस्टिमेट पर्ची';
  var PENDING_LABEL = 'Pending Customer Approval';
  var PENDING_NOTE = 'ये रकम कुल बिल में नहीं जुड़ी';
  var QR_PLACEHOLDER_LABEL = 'UPI QR: यहाँ दुकान का QR लगेगा (नमूना)';
  var CANVAS_FONT = '"Noto Sans Devanagari", "Nirmala UI", "Mangal", Arial, sans-serif';

  function formatDateDDMMYYYY(nowOpt) {
    var d = nowOpt ? new Date(nowOpt) : new Date();
    if (isNaN(d.getTime())) {
      d = new Date();
    }
    var dd = String(d.getDate()).padStart(2, '0');
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var yyyy = String(d.getFullYear());
    return dd + '-' + mm + '-' + yyyy;
  }

  function safeStr(val, fallback) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val;
    }
    return fallback || '';
  }

  /**
   * Pure builder: card -> plain slip model.
   */
  function buildSlip(card, options) {
    if (!card || typeof card !== 'object' || Array.isArray(card) || !Array.isArray(card.items)) {
      return { ok: false, message: 'पर्ची नहीं बन सकी।' };
    }

    var opts = (options && typeof options === 'object') ? options : {};
    var lines = [];
    var pendingLines = [];
    var approvedTotal = 0;
    var pendingTotal = 0;

    for (var i = 0; i < card.items.length; i++) {
      var it = card.items[i];
      if (!it || typeof it !== 'object') {
        continue;
      }
      var hasAmt = (typeof it.amount === 'number' && Number.isFinite(it.amount));
      var entry = {
        name: safeStr(it.name, 'पार्ट'),
        amount: hasAmt ? it.amount : null,
        hasAmount: hasAmt,
        amountText: hasAmt ? ('₹' + it.amount) : 'भाव तय नहीं'
      };

      if (it.approval === 'pending') {
        pendingLines.push(entry);
        if (hasAmt) {
          pendingTotal += it.amount;
        }
      } else {
        lines.push(entry);
        if (hasAmt) {
          approvedTotal += it.amount;
        }
      }
    }

    var paid = 0;
    if (card.payment && typeof card.payment === 'object') {
      var rawPaid = card.payment.paidAmount;
      if (typeof rawPaid === 'number' && Number.isFinite(rawPaid)) {
        paid = Math.min(approvedTotal, Math.max(0, rawPaid));
      } else if (card.payment.status === 'paid' && rawPaid === undefined) {
        paid = approvedTotal;
      }
    }
    var due = Math.max(0, approvedTotal - paid);

    var currentShopName = (opts && typeof opts.shopName === 'string' && opts.shopName.trim())
      ? opts.shopName.trim()
      : ((root.BoloCard && root.BoloCard.store && typeof root.BoloCard.store.getShopName === 'function')
        ? root.BoloCard.store.getShopName()
        : SHOP_NAME);

    return {
      ok: true,
      cardId: safeStr(card.id, ''),
      shopName: currentShopName,
      heading: SLIP_HEADING,
      jobNo: safeStr(card.jobNo, ''),
      dateText: formatDateDDMMYYYY(opts.now),
      vehicleModel: safeStr(card.vehicleModel, ''),
      vehicleNumber: safeStr(card.vehicleNumber, ''),
      customerName: safeStr(card.customerName, ''),
      lines: lines,
      approvedTotal: approvedTotal,
      pendingLines: pendingLines,
      pendingTotal: pendingTotal,
      paid: paid,
      due: due
    };
  }

  /**
   * Builds generic WhatsApp share URL (no phone number, no UPI ID).
   */
  function buildWhatsAppUrl(model) {
    if (!model || !model.ok) {
      return 'https://wa.me/?text=' + encodeURIComponent('पर्ची उपलब्ध नहीं है।');
    }

    var vehParts = [];
    if (model.vehicleModel) {
      vehParts.push(model.vehicleModel);
    }
    if (model.vehicleNumber) {
      vehParts.push(model.vehicleNumber);
    }
    var vehLine = vehParts.join(' ');

    var out = [
      model.shopName,
      model.heading + (model.jobNo ? (' - ' + model.jobNo) : ''),
      'तारीख: ' + model.dateText
    ];
    if (vehLine) {
      out.push('गाड़ी: ' + vehLine);
    }
    if (model.customerName) {
      out.push('ग्राहक: ' + model.customerName);
    }
    out.push('');

    for (var i = 0; i < model.lines.length; i++) {
      var ln = model.lines[i];
      out.push('- ' + ln.name + ': ' + ln.amountText);
    }

    out.push('');
    out.push('कुल बिल: ₹' + model.approvedTotal);
    out.push('जमा: ₹' + model.paid);
    out.push('बाकी: ₹' + model.due);

    if (model.pendingLines.length > 0) {
      out.push(PENDING_LABEL + ': ' + model.pendingLines.length + ' आइटम (₹' + model.pendingTotal + ') - ' + PENDING_NOTE);
    }

    return 'https://wa.me/?text=' + encodeURIComponent(out.join('\n'));
  }

  /**
   * Builds Hindi spoken summary reading approved items (up to 15), totals, and pending note if any.
   */
  function buildSpokenText(model) {
    if (!model || !model.ok) {
      return 'पर्ची उपलब्ध नहीं है।';
    }

    var parts = [model.shopName + '।'];
    var vehParts = [];
    if (model.vehicleModel) {
      vehParts.push(model.vehicleModel);
    }
    if (model.vehicleNumber) {
      vehParts.push(model.vehicleNumber);
    }
    if (vehParts.length > 0) {
      parts.push('गाड़ी ' + vehParts.join(' ') + '।');
    }

    var limit = Math.min(15, model.lines.length);
    for (var i = 0; i < limit; i++) {
      var ln = model.lines[i];
      if (ln.hasAmount) {
        parts.push(ln.name + ' ₹' + ln.amount + '।');
      } else {
        parts.push(ln.name + ' भाव तय नहीं।');
      }
    }
    if (model.lines.length > 15) {
      parts.push('और बाकी आइटम पर्ची में देखें।');
    }

    parts.push('कुल बिल ₹' + model.approvedTotal + '।');
    parts.push('₹' + model.paid + ' जमा।');
    parts.push('₹' + model.due + ' बाकी।');

    if (model.pendingLines.length > 0) {
      parts.push('₹' + model.pendingTotal + ' की मंज़ूरी बाकी है।');
    }

    return parts.join(' ');
  }

  function downloadFileName(model) {
    var raw = (model && typeof model.jobNo === 'string') ? model.jobNo : '';
    var clean = raw.replace(/[^A-Za-z0-9-]/g, '');
    if (!clean) {
      return 'BoloCard-slip.png';
    }
    return 'BoloCard-' + clean + '.png';
  }

  function fitLines(ctx, text, maxWidth) {
    var str = String(text || '');
    if (ctx.measureText(str).width <= maxWidth) {
      return [str];
    }
    var words = str.split(' ');
    var wrapped = [];
    var current = '';

    for (var i = 0; i < words.length; i++) {
      var word = words[i];
      var candidate = current ? (current + ' ' + word) : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          wrapped.push(current);
          current = '';
        }
        if (ctx.measureText(word).width <= maxWidth) {
          current = word;
        } else {
          var clipped = word;
          while (clipped.length > 1 && ctx.measureText(clipped + '...').width > maxWidth) {
            clipped = clipped.slice(0, -1);
          }
          wrapped.push(clipped.length < word.length ? (clipped + '...') : clipped);
        }
      }
    }
    if (current) {
      wrapped.push(current);
    }
    return wrapped.length > 0 ? wrapped : [''];
  }

  function truncateToWidth(ctx, text, maxWidth) {
    var str = String(text || '');
    if (ctx.measureText(str).width <= maxWidth) {
      return str;
    }
    var s = str;
    while (s.length > 1 && ctx.measureText(s + '...').width > maxWidth) {
      s = s.slice(0, -1);
    }
    return s + '...';
  }

  /**
   * Draws the estimate slip on a 720px white canvas using fillRect, strokeRect, fillText only.
   */
  function drawPng(model, doc) {
    var d = doc || (typeof document !== 'undefined' ? document : null);
    if (!d || typeof d.createElement !== 'function' || !model || !model.ok) {
      return null;
    }

    var canvas = d.createElement('canvas');
    if (!canvas || typeof canvas.getContext !== 'function') {
      return null;
    }

    var width = 720;
    var padX = 36;
    var contentW = width - padX * 2;
    var ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }

    // Measure height first
    ctx.font = 'bold 24px ' + CANVAS_FONT;
    var vehStr = [model.vehicleModel, model.vehicleNumber].filter(Boolean).join(' | ');
    var metaCount = 2 + (vehStr ? fitLines(ctx, 'गाड़ी: ' + vehStr, contentW).length : 0) +
      (model.customerName ? fitLines(ctx, 'ग्राहक: ' + model.customerName, contentW).length : 0);

    var approvedRowsH = Math.max(1, model.lines.length) * 34;
    var pendingRowsH = model.pendingLines.length > 0 ? (66 + model.pendingLines.length * 34) : 0;
    var totalHeight = 140 + metaCount * 28 + approvedRowsH + pendingRowsH + 170 + 96;
    if (totalHeight < 460) {
      totalHeight = 460;
    }

    canvas.width = width;
    canvas.height = totalHeight;

    // White background & outer border
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, totalHeight);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, width - 24, totalHeight - 24);

    var y = 52;
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 26px ' + CANVAS_FONT;
    ctx.fillText(truncateToWidth(ctx, model.shopName, contentW), padX, y);
    y += 34;

    ctx.font = 'bold 20px ' + CANVAS_FONT;
    ctx.fillText(truncateToWidth(ctx, model.heading + (model.jobNo ? ('  [' + model.jobNo + ']') : ''), contentW), padX, y);
    y += 28;

    ctx.font = '18px ' + CANVAS_FONT;
    ctx.fillText('तारीख: ' + model.dateText, padX, y);
    y += 28;

    if (vehStr) {
      var vehLines = fitLines(ctx, 'गाड़ी: ' + vehStr, contentW);
      for (var v = 0; v < vehLines.length; v++) {
        ctx.fillText(vehLines[v], padX, y);
        y += 26;
      }
    }
    if (model.customerName) {
      var custLines = fitLines(ctx, 'ग्राहक: ' + model.customerName, contentW);
      for (var c = 0; c < custLines.length; c++) {
        ctx.fillText(custLines[c], padX, y);
        y += 26;
      }
    }

    // Divider
    y += 6;
    ctx.fillRect(padX, y, contentW, 2);
    y += 28;

    // Approved item rows
    ctx.font = '19px ' + CANVAS_FONT;
    for (var i = 0; i < model.lines.length; i++) {
      var ln = model.lines[i];
      var amtW = ctx.measureText(ln.amountText).width;
      var nameMaxW = contentW - amtW - 20;
      var leftName = truncateToWidth(ctx, (i + 1) + '. ' + ln.name, nameMaxW);
      ctx.fillText(leftName, padX, y);
      ctx.fillText(ln.amountText, width - padX - amtW, y);
      y += 34;
    }

    // Pending section (only when pending items exist)
    if (model.pendingLines.length > 0) {
      y += 8;
      ctx.strokeStyle = '#111111';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(padX, y, contentW, 52 + model.pendingLines.length * 32);
      y += 24;
      ctx.font = 'bold 17px ' + CANVAS_FONT;
      ctx.fillText(truncateToWidth(ctx, PENDING_LABEL + ' (' + PENDING_NOTE + ')', contentW - 16), padX + 8, y);
      y += 26;
      ctx.font = '17px ' + CANVAS_FONT;
      for (var p = 0; p < model.pendingLines.length; p++) {
        var pl = model.pendingLines[p];
        var pAmtW = ctx.measureText(pl.amountText).width;
        var pName = truncateToWidth(ctx, '- ' + pl.name, contentW - pAmtW - 28);
        ctx.fillText(pName, padX + 8, y);
        ctx.fillText(pl.amountText, width - padX - 8 - pAmtW, y);
        y += 32;
      }
      y += 12;
    }

    // Totals block
    y += 6;
    ctx.fillRect(padX, y, contentW, 2);
    y += 30;
    ctx.font = 'bold 22px ' + CANVAS_FONT;
    var totLabel = 'कुल बिल: ₹' + model.approvedTotal;
    ctx.fillText(totLabel, padX, y);
    y += 30;

    ctx.font = '19px ' + CANVAS_FONT;
    ctx.fillText('जमा: ₹' + model.paid, padX, y);
    var dueTxt = 'बाकी: ₹' + model.due;
    var dueW = ctx.measureText(dueTxt).width;
    ctx.fillText(dueTxt, width - padX - dueW, y);
    y += 30;

    // UPI QR Placeholder Box
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 2;
    ctx.strokeRect(padX, y, contentW, 64);
    ctx.font = '17px ' + CANVAS_FONT;
    ctx.fillText(truncateToWidth(ctx, QR_PLACEHOLDER_LABEL, contentW - 20), padX + 12, y + 38);

    return canvas;
  }

  function createSampleQrSvg(d) {
    if (typeof d.createElementNS !== 'function') {
      return null;
    }
    var NS = 'http://www.w3.org/2000/svg';
    var svg = d.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'upi-qr-svg');
    svg.setAttribute('aria-hidden', 'true');

    var rects = [
      [5, 5, 28, 28, '#181A18'], [9, 9, 20, 20, '#FFFFFF'], [13, 13, 12, 12, '#181A18'],
      [67, 5, 28, 28, '#181A18'], [71, 9, 20, 20, '#FFFFFF'], [75, 13, 12, 12, '#181A18'],
      [5, 67, 28, 28, '#181A18'], [9, 71, 20, 20, '#FFFFFF'], [13, 75, 12, 12, '#181A18'],
      [40, 8, 6, 6, '#181A18'], [50, 14, 8, 6, '#181A18'], [42, 24, 8, 8, '#181A18'],
      [8, 42, 8, 8, '#181A18'], [22, 44, 6, 8, '#181A18'], [36, 38, 12, 12, '#181A18'],
      [54, 42, 14, 6, '#181A18'], [76, 40, 8, 8, '#181A18'], [40, 60, 8, 12, '#181A18'],
      [52, 58, 14, 8, '#181A18'], [74, 62, 16, 6, '#181A18'], [40, 78, 10, 8, '#181A18'],
      [56, 74, 12, 14, '#181A18'], [74, 76, 14, 14, '#181A18']
    ];
    for (var i = 0; i < rects.length; i++) {
      var r = d.createElementNS(NS, 'rect');
      r.setAttribute('x', String(rects[i][0]));
      r.setAttribute('y', String(rects[i][1]));
      r.setAttribute('width', String(rects[i][2]));
      r.setAttribute('height', String(rects[i][3]));
      r.setAttribute('fill', rects[i][4]);
      svg.appendChild(r);
    }
    return svg;
  }

  /**
   * Renders slip content safely inside container using createElement, textContent, replaceChildren.
   */
  function renderSlip(container, model, doc, lang) {
    var d = doc || (typeof document !== 'undefined' ? document : null);
    var isEn = (lang === 'en');
    if (!container || !d) {
      return;
    }
    if (!model || !model.ok) {
      var errP = d.createElement('p');
      errP.className = 'slip-error';
      errP.textContent = (model && model.message) ? model.message : (isEn ? 'Unable to generate slip.' : 'पर्ची नहीं बन सकी।');
      container.replaceChildren(errP);
      return;
    }

    var header = d.createElement('div');
    header.className = 'slip-header';

    var badgeEl = d.createElement('div');
    badgeEl.className = 'slip-badge';
    badgeEl.textContent = isEn ? 'ESTIMATE SLIP / WORKSHOP RECEIPT' : 'कच्चा बिल व एस्टिमेट पर्ची';

    var shopEl = d.createElement('div');
    shopEl.className = 'slip-shop';
    shopEl.textContent = model.shopName;

    var headEl = d.createElement('div');
    headEl.className = 'slip-title';
    headEl.textContent = (isEn ? 'Estimate Slip' : model.heading) + (model.jobNo ? (' (' + model.jobNo + ')') : '');

    var dateEl = d.createElement('div');
    dateEl.className = 'slip-meta';
    dateEl.textContent = (isEn ? 'Date: ' : 'तारीख: ') + model.dateText;

    header.appendChild(badgeEl);
    header.appendChild(shopEl);
    header.appendChild(headEl);
    header.appendChild(dateEl);

    var vehParts = [];
    if (model.vehicleModel) {
      vehParts.push(model.vehicleModel);
    }
    if (model.vehicleNumber) {
      vehParts.push(model.vehicleNumber);
    }
    if (vehParts.length > 0) {
      var vehEl = d.createElement('div');
      vehEl.className = 'slip-meta';
      vehEl.textContent = (isEn ? 'Vehicle: ' : 'गाड़ी: ') + vehParts.join(' | ');
      header.appendChild(vehEl);
    }
    if (model.customerName) {
      var custEl = d.createElement('div');
      custEl.className = 'slip-meta';
      custEl.textContent = (isEn ? 'Customer: ' : 'ग्राहक: ') + model.customerName;
      header.appendChild(custEl);
    }

    var rowsWrap = d.createElement('div');
    rowsWrap.className = 'slip-rows';
    for (var i = 0; i < model.lines.length; i++) {
      var ln = model.lines[i];
      var row = d.createElement('div');
      row.className = 'slip-row';

      var nSpan = d.createElement('span');
      nSpan.className = 'slip-item-name';
      nSpan.textContent = (i + 1) + '. ' + ln.name;

      var aSpan = d.createElement('span');
      aSpan.className = 'slip-item-amt';
      aSpan.textContent = ln.amountText;

      row.appendChild(nSpan);
      row.appendChild(aSpan);
      rowsWrap.appendChild(row);
    }

    var nodes = [header, rowsWrap];

    if (model.pendingLines.length > 0) {
      var pendBox = d.createElement('div');
      pendBox.className = 'slip-pending-box';

      var pTitle = d.createElement('div');
      pTitle.className = 'slip-pending-title';
      pTitle.textContent = PENDING_LABEL;

      var pNote = d.createElement('div');
      pNote.className = 'slip-pending-note';
      pNote.textContent = isEn ? 'Excluded from approved bill total' : PENDING_NOTE;

      pendBox.appendChild(pTitle);
      pendBox.appendChild(pNote);

      for (var p = 0; p < model.pendingLines.length; p++) {
        var pl = model.pendingLines[p];
        var pRow = d.createElement('div');
        pRow.className = 'slip-row';

        var pn = d.createElement('span');
        pn.textContent = pl.name;

        var pa = d.createElement('span');
        pa.textContent = pl.amountText;

        pRow.appendChild(pn);
        pRow.appendChild(pa);
        pendBox.appendChild(pRow);
      }
      nodes.push(pendBox);
    }

    var totalsBox = d.createElement('div');
    totalsBox.className = 'slip-totals';

    var tTotal = d.createElement('div');
    tTotal.className = 'slip-total-row';
    tTotal.textContent = (isEn ? 'Approved Total: ₹' : 'कुल बिल: ₹') + model.approvedTotal;

    var tPaid = d.createElement('div');
    tPaid.className = 'slip-pay-row';
    tPaid.textContent = isEn
      ? ('Paid: ₹' + model.paid + ' | Due: ₹' + model.due)
      : ('जमा: ₹' + model.paid + ' | बाकी: ₹' + model.due);

    totalsBox.appendChild(tTotal);
    totalsBox.appendChild(tPaid);
    nodes.push(totalsBox);

    var qrBox = d.createElement('div');
    qrBox.className = 'upi-qr-box';

    var qrSvg = createSampleQrSvg(d);
    if (qrSvg) {
      var qrFrame = d.createElement('div');
      qrFrame.className = 'upi-qr-frame';
      qrFrame.appendChild(qrSvg);

      var qrScanCap = d.createElement('span');
      qrScanCap.className = 'upi-qr-cap';
      qrScanCap.textContent = isEn ? 'SAMPLE QR' : 'नमूना QR';
      qrFrame.appendChild(qrScanCap);

      var qrInfo = d.createElement('div');
      qrInfo.className = 'upi-qr-info';

      var qrTitle = d.createElement('div');
      qrTitle.className = 'upi-qr-title';
      qrTitle.textContent = isEn ? 'Shop UPI QR (Sample Placeholder)' : QR_PLACEHOLDER_LABEL;

      var qrSub = d.createElement('div');
      qrSub.className = 'upi-qr-sub';
      qrSub.textContent = isEn
        ? 'Sample preview only. Link your shop UPI QR here before accepting live payments.'
        : 'यह केवल नमूना बॉक्स है — असली भुगतान के लिए यहाँ दुकान का UPI QR जोड़ें।';

      qrInfo.appendChild(qrTitle);
      qrInfo.appendChild(qrSub);

      qrBox.appendChild(qrFrame);
      qrBox.appendChild(qrInfo);
    } else {
      qrBox.textContent = QR_PLACEHOLDER_LABEL;
    }
    nodes.push(qrBox);

    container.replaceChildren.apply(container, nodes);
  }

  var slip = {
    buildSlip: buildSlip,
    buildWhatsAppUrl: buildWhatsAppUrl,
    buildSpokenText: buildSpokenText,
    drawPng: drawPng,
    downloadFileName: downloadFileName,
    renderSlip: renderSlip
  };

  root.BoloCard.slip = slip;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = slip;
  }
})();
