/**
 * BoloCard - Main UI Application Module
 * Renders job cards directly from the data store into #card-list using safe DOM APIs.
 * 100% textContent & createElement - zero unsanitized sinks.
 */

(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var activeCardId = null;
  var activeSlipCardId = null;
  var originalSpeakBtnText = '';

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
        (function (currentItem) {
          var isPending = currentItem.approval === 'pending';
          var itemEl = document.createElement('div');
          itemEl.className = 'line-item';
          if (currentItem.lowConfidence) {
            itemEl.classList.add('low-confidence');
          }
          if (isPending) {
            itemEl.classList.add('is-pending');
          }

          var nameSpan = document.createElement('span');
          nameSpan.className = 'item-name';
          nameSpan.textContent = currentItem.name;

          var dotsSpan = document.createElement('span');
          dotsSpan.className = 'item-dots';

          var priceSpan = document.createElement('span');
          priceSpan.className = 'item-price';
          priceSpan.textContent = '₹' + currentItem.amount;

          itemEl.appendChild(nameSpan);
          itemEl.appendChild(dotsSpan);
          itemEl.appendChild(priceSpan);
          itemsTable.appendChild(itemEl);

          if (isPending) {
            var actionsRow = document.createElement('div');
            actionsRow.className = 'pending-actions';

            var tagSpan = document.createElement('span');
            tagSpan.className = 'pending-tag';
            tagSpan.textContent = 'Pending Customer Approval';
            actionsRow.appendChild(tagSpan);

            var btnGroup = document.createElement('div');
            btnGroup.className = 'pending-btn-group';

            var approveBtn = document.createElement('button');
            approveBtn.type = 'button';
            approveBtn.className = 'btn-approve';
            approveBtn.textContent = 'मंज़ूर';
            approveBtn.addEventListener('click', function () {
              if (store && typeof store.approveItem === 'function') {
                store.approveItem(card.id, currentItem.id);
                app.renderAll();
              }
            });
            btnGroup.appendChild(approveBtn);

            if (BoloCard.router && typeof BoloCard.router.buildWhatsAppUrl === 'function') {
              var waLink = document.createElement('a');
              waLink.className = 'btn-wa-approve';
              waLink.href = BoloCard.router.buildWhatsAppUrl(card, currentItem, totalAmount);
              waLink.target = '_blank';
              waLink.rel = 'noopener noreferrer';
              waLink.textContent = 'WhatsApp मंज़ूरी';
              btnGroup.appendChild(waLink);
            }

            actionsRow.appendChild(btnGroup);
            itemsTable.appendChild(actionsRow);
          }
        })(card.items[i]);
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
    slipBtn.addEventListener('click', function () {
      openSlipPanel(card.id);
    });
    cardEl.appendChild(slipBtn);

    return cardEl;
  }

  function renderVoiceGallaPanel(summary, spokenText) {
    var panel = document.getElementById('voice-galla-panel');
    if (!panel || !summary) {
      return;
    }

    var heading = document.createElement('div');
    heading.className = 'galla-heading';
    heading.textContent = 'आज का गल्ला (हिसाब)';

    var grid = document.createElement('div');
    grid.className = 'galla-grid';

    var metrics = [
      { label: 'कुल गाड़ियाँ', val: String(summary.vehicleCount) },
      { label: 'कुल काम', val: '₹' + summary.totalWork },
      { label: 'मिला (Paid)', val: '₹' + summary.received },
      { label: 'बाकी (Due)', val: '₹' + summary.pending }
    ];

    for (var m = 0; m < metrics.length; m++) {
      var cell = document.createElement('div');
      cell.className = 'galla-cell';

      var lbl = document.createElement('span');
      lbl.className = 'galla-label';
      lbl.textContent = metrics[m].label;

      var val = document.createElement('span');
      val.className = 'galla-value';
      val.textContent = metrics[m].val;

      cell.appendChild(lbl);
      cell.appendChild(val);
      grid.appendChild(cell);
    }

    var spokenEl = document.createElement('div');
    spokenEl.className = 'galla-spoken';
    spokenEl.textContent = spokenText || '';

    panel.replaceChildren(heading, grid, spokenEl);
    panel.hidden = false;
  }

  function renderFeedback(message, isError) {
    var box = document.getElementById('status-feedback');
    if (!box) {
      return;
    }
    if (!message) {
      box.textContent = '';
      box.hidden = true;
      return;
    }
    box.textContent = message;
    box.className = 'status-feedback' + (isError ? ' is-error' : '');
    box.hidden = false;
  }

  function closeSlipPanel() {
    var panel = document.getElementById('slip-panel');
    activeSlipCardId = null;
    if (panel) {
      panel.replaceChildren();
      panel.hidden = true;
    }
  }

  function openSlipPanel(cardId) {
    var panel = document.getElementById('slip-panel');
    if (!panel || !BoloCard.store || !BoloCard.slip) {
      return;
    }
    var card = BoloCard.store.getCardById(cardId);
    if (!card) {
      closeSlipPanel();
      return;
    }

    activeSlipCardId = card.id;
    var model = BoloCard.slip.buildSlip(card);

    var bodyEl = document.createElement('div');
    bodyEl.className = 'slip-body';
    BoloCard.slip.renderSlip(bodyEl, model, document);

    var actionsEl = document.createElement('div');
    actionsEl.className = 'slip-actions';

    if (model.ok && model.approvedTotal > 0) {
      var payToggleBtn = document.createElement('button');
      payToggleBtn.type = 'button';
      payToggleBtn.className = 'btn-slip-action btn-pay-toggle';
      if (model.due > 0) {
        payToggleBtn.textContent = 'पूरा पैसा मिला';
        payToggleBtn.addEventListener('click', function () {
          BoloCard.store.setPayment(model.cardId, { status: 'paid', paidAmount: model.approvedTotal });
          app.renderAll();
        });
      } else {
        payToggleBtn.textContent = 'फिर से बाकी करें';
        payToggleBtn.addEventListener('click', function () {
          BoloCard.store.setPayment(model.cardId, { status: 'due', paidAmount: 0 });
          app.renderAll();
        });
      }
      actionsEl.appendChild(payToggleBtn);
    }

    if (model.ok) {
      var waLink = document.createElement('a');
      waLink.className = 'btn-slip-action btn-wa-slip';
      waLink.href = BoloCard.slip.buildWhatsAppUrl(model);
      waLink.target = '_blank';
      waLink.rel = 'noopener noreferrer';
      waLink.textContent = 'WhatsApp पर भेजें';
      actionsEl.appendChild(waLink);

      var pngBtn = document.createElement('button');
      pngBtn.type = 'button';
      pngBtn.className = 'btn-slip-action btn-png-slip';
      pngBtn.textContent = 'PNG डाउनलोड';
      pngBtn.addEventListener('click', function () {
        var canvas = BoloCard.slip.drawPng(model, document);
        if (!canvas || typeof canvas.toBlob !== 'function' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
          renderFeedback('इस ब्राउज़र में पर्ची की फोटो (PNG) नहीं बन सकती।', true);
          return;
        }
        canvas.toBlob(function (blob) {
          if (!blob) {
            renderFeedback('इस ब्राउज़र में पर्ची की फोटो (PNG) नहीं बन सकती।', true);
            return;
          }
          var objUrl = URL.createObjectURL(blob);
          var dlLink = document.createElement('a');
          dlLink.href = objUrl;
          dlLink.download = BoloCard.slip.downloadFileName(model);
          document.body.appendChild(dlLink);
          dlLink.click();
          document.body.removeChild(dlLink);
          setTimeout(function () {
            if (typeof URL.revokeObjectURL === 'function') {
              URL.revokeObjectURL(objUrl);
            }
          }, 1000);
          renderFeedback('पर्ची की फोटो डाउनलोड हो गई।', false);
        }, 'image/png');
      });
      actionsEl.appendChild(pngBtn);

      var listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.className = 'btn-slip-action btn-listen-slip';
      listenBtn.textContent = 'एस्टीमेट सुनें 🔊';
      listenBtn.addEventListener('click', function () {
        if (!BoloCard.speech || typeof BoloCard.speech.speak !== 'function') {
          var micEl = document.getElementById('mic-status');
          if (micEl) {
            micEl.textContent = 'इस डिवाइस में हिंदी आवाज़ नहीं है। जवाब स्क्रीन पर पढ़ें।';
          }
          return;
        }
        var ttsRes = BoloCard.speech.speak(BoloCard.slip.buildSpokenText(model));
        if (ttsRes && !ttsRes.ok && ttsRes.message) {
          var micStatusEl = document.getElementById('mic-status');
          if (micStatusEl) {
            micStatusEl.textContent = ttsRes.message;
          }
        }
      });
      actionsEl.appendChild(listenBtn);
    }

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-slip-action btn-close-slip';
    closeBtn.textContent = 'बंद करें';
    closeBtn.addEventListener('click', function () {
      closeSlipPanel();
    });
    actionsEl.appendChild(closeBtn);

    panel.replaceChildren(bodyEl, actionsEl);
    panel.hidden = false;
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

      if (activeSlipCardId) {
        var slipPanel = document.getElementById('slip-panel');
        if (slipPanel && !slipPanel.hidden) {
          openSlipPanel(activeSlipCardId);
        }
      }
    },

    handleTranscript: function (text, context) {
      if (!BoloCard.router || typeof BoloCard.router.dispatch !== 'function') {
        return null;
      }
      var res = BoloCard.router.dispatch(text, context);
      if (!res) {
        return null;
      }

      if (res.ok) {
        if (res.card && res.card.id) {
          activeCardId = res.card.id;
        } else if (res.cardId) {
          activeCardId = res.cardId;
        }
      }

      if (res.intent === 'CORRECTION' && res.segments && BoloCard.corrections) {
        var tBox = document.getElementById('transcript-box');
        if (tBox) {
          BoloCard.corrections.renderTranscript(tBox, res.segments);
        }
      } else if (typeof text === 'string' && text.trim().length > 0) {
        var tBoxPlain = document.getElementById('transcript-box');
        if (tBoxPlain) {
          var sp = document.createElement('span');
          sp.textContent = text;
          tBoxPlain.replaceChildren(sp);
        }
      }

      if (res.intent === 'VOICE_GALLA' && res.ok && res.summary) {
        renderVoiceGallaPanel(res.summary, res.spokenText);
        if (res.spokenText && BoloCard.speech && typeof BoloCard.speech.speak === 'function') {
          var ttsRes = BoloCard.speech.speak(res.spokenText);
          if (ttsRes && !ttsRes.ok && ttsRes.message) {
            var micStatusEl = document.getElementById('mic-status');
            if (micStatusEl) {
              micStatusEl.textContent = ttsRes.message;
            }
          }
        }
      }

      renderFeedback(res.message || '', !res.ok);
      this.renderAll();
      return res;
    },

    setTranscriptText: function (text) {
      var tBox = document.getElementById('transcript-box');
      if (!tBox) {
        return;
      }
      var sp = document.createElement('span');
      sp.textContent = (typeof text === 'string') ? text : '';
      tBox.replaceChildren(sp);
    },

    resetSession: function () {
      activeCardId = null;
      closeSlipPanel();
      var gallaPanel = document.getElementById('voice-galla-panel');
      if (gallaPanel) {
        gallaPanel.replaceChildren();
        gallaPanel.hidden = true;
      }
      renderFeedback('', false);
      var micEl = document.getElementById('mic-status');
      if (micEl) {
        micEl.textContent = '';
      }
    },

    submitText: function (rawText, shouldClearInput) {
      var trimmed = (typeof rawText === 'string') ? rawText.trim() : '';
      if (trimmed.length === 0) {
        renderFeedback('पहले कुछ लिखिए।', true);
        return null;
      }
      var res = this.handleTranscript(trimmed, { activeCardId: activeCardId });
      if (shouldClearInput) {
        var inputEl = document.getElementById('text-input');
        if (inputEl) {
          inputEl.value = '';
        }
      }
      return res;
    },

    init: function () {
      if (BoloCard.store) {
        BoloCard.store.load();
      }
      this.renderAll();

      var textInput = document.getElementById('text-input');
      var sendBtn = document.getElementById('send-btn');
      var speakBtn = document.getElementById('speak-btn');
      var demoBtn = document.getElementById('demo-btn');
      var micStatus = document.getElementById('mic-status');
      var transcriptBox = document.getElementById('transcript-box');

      if (speakBtn && !originalSpeakBtnText) {
        originalSpeakBtnText = speakBtn.textContent;
      }

      if (demoBtn && BoloCard.demo && typeof BoloCard.demo.run === 'function') {
        demoBtn.addEventListener('click', function () {
          BoloCard.demo.run();
        });
      }

      if (sendBtn && textInput) {
        sendBtn.addEventListener('click', function () {
          app.submitText(textInput.value, true);
        });
        textInput.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            app.submitText(textInput.value, true);
          }
        });
      }

      if (speakBtn && BoloCard.speech) {
        speakBtn.addEventListener('click', function () {
          if (BoloCard.speech.isListening()) {
            BoloCard.speech.stopListening();
            return;
          }
          BoloCard.speech.startListening({
            onStart: function (msg) {
              if (micStatus) {
                micStatus.textContent = msg || 'सुन रहा हूँ... बोलिए';
              }
              speakBtn.classList.add('is-listening');
              speakBtn.textContent = msg || 'सुन रहा हूँ... बोलिए';
            },
            onInterim: function (interimText) {
              if (transcriptBox) {
                var sp = document.createElement('span');
                sp.textContent = interimText;
                transcriptBox.replaceChildren(sp);
              }
            },
            onFinal: function (finalText) {
              if (micStatus) {
                micStatus.textContent = '';
              }
              app.submitText(finalText, false);
            },
            onError: function (errMsg) {
              if (micStatus) {
                micStatus.textContent = errMsg;
              }
            },
            onEnd: function () {
              speakBtn.classList.remove('is-listening');
              if (originalSpeakBtnText) {
                speakBtn.textContent = originalSpeakBtnText;
              }
            }
          });
        });
      }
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
