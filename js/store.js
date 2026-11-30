/**
 * BoloCard - Data Store Module (localStorage)
 * 100% client-side, zero external dependencies, robust schema validation
 */

(function () {
  'use strict';

  var STORAGE_KEY = 'bolocard_v1';
  var persistentAvailable = true;
  var inMemoryState = null;

  window.BoloCard = window.BoloCard || {};

  /**
   * Generates clean initial seed data
   */
  function createSeedState() {
    var now = new Date();
    // JC-001 visit is 45 days ago
    var fortyFiveDaysAgo = new Date(now.getTime() - 45 * 24 * 60 * 60 * 1000);

    return {
      version: 1,
      shop: {
        name: 'विश्वकर्मा ऑटो वर्क्स, रायपुर',
        city: 'रायपुर, छत्तीसगढ़'
      },
      nextJobNumber: 3,
      cards: [
        {
          id: 'card_jc001',
          jobNo: '01',
          customerName: 'राहुल वर्मा',
          vehicleModel: 'Activa 6G',
          vehicleNumber: 'CG 04 MX 4521',
          status: 'Delivered',
          deliveryNote: null,
          items: [
            {
              id: 'item_jc1_1',
              name: 'इंजन ऑयल Castrol',
              amount: 420,
              partKey: 'engine_oil',
              badge: 'engine',
              approval: 'approved',
              lowConfidence: false
            }
          ],
          payment: {
            status: 'paid',
            paidAmount: 420
          },
          createdAt: fortyFiveDaysAgo.toISOString(),
          updatedAt: fortyFiveDaysAgo.toISOString()
        },
        {
          id: 'card_jc002',
          jobNo: '02',
          customerName: 'अमित साहू',
          vehicleModel: 'Splendor Plus',
          vehicleNumber: 'CG 04 KD 7312',
          status: 'काम चालू',
          deliveryNote: 'शाम 6 बजे',
          items: [
            {
              id: 'item_jc2_1',
              name: 'इंजन ऑयल',
              amount: 350,
              partKey: 'engine_oil',
              badge: 'engine',
              approval: 'approved',
              lowConfidence: false
            },
            {
              id: 'item_jc2_2',
              name: 'जनरल सर्विस',
              amount: 200,
              partKey: 'general_service',
              badge: 'general',
              approval: 'approved',
              lowConfidence: false
            }
          ],
          payment: {
            status: 'due',
            paidAmount: 0
          },
          createdAt: now.toISOString(),
          updatedAt: now.toISOString()
        }
      ]
    };
  }

  /**
   * Validates schema and types of untrusted data
   */
  function isValidState(data) {
    if (!data || typeof data !== 'object') {
      return false;
    }
    if (data.version !== 1) {
      return false;
    }
    if (!data.shop || typeof data.shop.name !== 'string') {
      return false;
    }
    if (typeof data.nextJobNumber !== 'number' || !Number.isFinite(data.nextJobNumber)) {
      return false;
    }
    if (!Array.isArray(data.cards)) {
      return false;
    }

    for (var i = 0; i < data.cards.length; i++) {
      var c = data.cards[i];
      if (!c || typeof c !== 'object') {
        return false;
      }
      if (typeof c.id !== 'string' || typeof c.jobNo !== 'string') {
        return false;
      }
      if (typeof c.customerName !== 'string' || typeof c.vehicleModel !== 'string' || typeof c.vehicleNumber !== 'string') {
        return false;
      }
      if (typeof c.status !== 'string' || !Array.isArray(c.items)) {
        return false;
      }
      if (!c.payment || typeof c.payment.status !== 'string') {
        return false;
      }

      for (var j = 0; j < c.items.length; j++) {
        var itm = c.items[j];
        if (!itm || typeof itm !== 'object') {
          return false;
        }
        if (typeof itm.id !== 'string' || typeof itm.name !== 'string') {
          return false;
        }
        if (typeof itm.amount !== 'number' || !Number.isFinite(itm.amount)) {
          return false;
        }
        if (itm.approval !== undefined && typeof itm.approval !== 'string') {
          return false;
        }
      }
    }

    return true;
  }

  /**
   * Deep clone helper to prevent external state mutation
   */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Normalize vehicle plate for fuzzy matching
   */
  function normalizePlate(plate) {
    if (!plate || typeof plate !== 'string') {
      return '';
    }
    return plate.replace(/\s+/g, '').toUpperCase();
  }

  var itemSeq = 0;

  function generateUniqueItemId(usedIds) {
    var candidate;
    do {
      itemSeq += 1;
      candidate = 'item_' + Date.now() + '_' + itemSeq + '_' + Math.floor(Math.random() * 1000);
    } while (usedIds && usedIds[candidate]);
    if (usedIds) {
      usedIds[candidate] = true;
    }
    return candidate;
  }

  function normalizeCardItems(rawItems) {
    if (!Array.isArray(rawItems)) {
      return [];
    }
    var usedIds = {};
    var normalized = [];
    for (var i = 0; i < rawItems.length; i++) {
      var src = rawItems[i];
      if (!src || typeof src !== 'object') {
        continue;
      }
      var hasValidId = (typeof src.id === 'string' && src.id.trim().length > 0 && !usedIds[src.id]);
      var itemId = hasValidId ? src.id : generateUniqueItemId(usedIds);
      usedIds[itemId] = true;
      normalized.push({
        id: itemId,
        name: (typeof src.name === 'string') ? src.name : '',
        amount: (typeof src.amount === 'number' && Number.isFinite(src.amount)) ? src.amount : 0,
        partKey: src.partKey || null,
        badge: src.badge || null,
        approval: (typeof src.approval === 'string') ? src.approval : 'approved',
        lowConfidence: Boolean(src.lowConfidence)
      });
    }
    return normalized;
  }

  function formatJobNumber(num) {
    var n = Math.max(1, Math.floor(num));
    return n < 10 ? ('0' + n) : String(n);
  }

  function getMaxJobNumber(cards) {
    var maxNum = 0;
    if (!Array.isArray(cards)) {
      return 0;
    }
    for (var i = 0; i < cards.length; i++) {
      var raw = cards[i] && cards[i].jobNo ? String(cards[i].jobNo) : '';
      var digits = raw.replace(/\D/g, '');
      if (digits) {
        var parsed = parseInt(digits, 10);
        if (Number.isFinite(parsed) && parsed > maxNum) {
          maxNum = parsed;
        }
      }
    }
    return maxNum;
  }

  var store = {
    load: function () {
      try {
        var raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (isValidState(parsed)) {
            var maxExisting = getMaxJobNumber(parsed.cards);
            if (typeof parsed.nextJobNumber !== 'number' || parsed.nextJobNumber <= maxExisting) {
              parsed.nextJobNumber = maxExisting + 1;
            }
            inMemoryState = parsed;
            persistentAvailable = true;
            return inMemoryState;
          }
        }
      } catch (err) {
        // Fall back gracefully on corrupted storage
      }

      // First time or corrupted: initialize with seed data
      inMemoryState = createSeedState();
      this.save();
      return inMemoryState;
    },

    save: function () {
      if (!inMemoryState) {
        inMemoryState = createSeedState();
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(inMemoryState));
        persistentAvailable = true;
      } catch (err) {
        // Quota exceeded or disabled: keep working in memory
        persistentAvailable = false;
      }
      return persistentAvailable;
    },

    isPersistent: function () {
      return persistentAvailable;
    },

    resetToSeed: function () {
      var prevShop = (inMemoryState && inMemoryState.shop) ? deepClone(inMemoryState.shop) : null;
      var prevRates = (inMemoryState && inMemoryState.customRates) ? deepClone(inMemoryState.customRates) : null;
      var prevCustomItems = (inMemoryState && Array.isArray(inMemoryState.customRateItems)) ? deepClone(inMemoryState.customRateItems) : null;
      inMemoryState = createSeedState();
      if (prevShop && typeof prevShop.name === 'string' && prevShop.name.trim()) {
        inMemoryState.shop = prevShop;
      }
      if (prevRates) {
        inMemoryState.customRates = prevRates;
      }
      if (prevCustomItems) {
        inMemoryState.customRateItems = prevCustomItems;
      }
      this.save();
      return inMemoryState;
    },

    clearCards: function () {
      if (!inMemoryState) {
        this.load();
      }
      inMemoryState.cards = [];
      inMemoryState.nextJobNumber = 1;
      this.save();
      return [];
    },

    deleteCard: function (cardId) {
      if (!inMemoryState) {
        this.load();
      }
      var prevLen = inMemoryState.cards.length;
      inMemoryState.cards = inMemoryState.cards.filter(function (c) {
        return c.id !== cardId && c.jobNo !== cardId;
      });
      if (inMemoryState.cards.length !== prevLen) {
        this.save();
        return true;
      }
      return false;
    },

    getActiveCards: function () {
      var all = this.getCards();
      return all.filter(function (c) {
        return c && c.status !== 'Delivered' && c.status !== 'Cancelled';
      });
    },

    getCustomRates: function () {
      if (!inMemoryState) {
        this.load();
      }
      return (inMemoryState && inMemoryState.customRates && typeof inMemoryState.customRates === 'object')
        ? deepClone(inMemoryState.customRates)
        : {};
    },

    setCustomRate: function (partKey, rate) {
      if (!inMemoryState) {
        this.load();
      }
      if (typeof partKey !== 'string' || !partKey.trim() || typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0) {
        return false;
      }
      if (!inMemoryState.customRates || typeof inMemoryState.customRates !== 'object') {
        inMemoryState.customRates = {};
      }
      inMemoryState.customRates[partKey.trim()] = Math.round(rate);
      this.save();
      return true;
    },

    getCustomRateItems: function () {
      if (!inMemoryState) {
        this.load();
      }
      return (inMemoryState && Array.isArray(inMemoryState.customRateItems))
        ? deepClone(inMemoryState.customRateItems)
        : [];
    },

    addCustomRateItem: function (name, rate, badge) {
      if (!inMemoryState) {
        this.load();
      }
      if (typeof name !== 'string' || !name.trim() || typeof rate !== 'number' || !Number.isFinite(rate) || rate <= 0) {
        return null;
      }
      if (!Array.isArray(inMemoryState.customRateItems)) {
        inMemoryState.customRateItems = [];
      }
      var entry = {
        key: 'custom_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        nameHi: name.trim().slice(0, 60),
        rate: Math.round(rate),
        badge: badge || 'general'
      };
      inMemoryState.customRateItems.push(entry);
      this.save();
      return deepClone(entry);
    },

    getShopName: function () {
      if (!inMemoryState) {
        this.load();
      }
      if (inMemoryState && inMemoryState.shop && typeof inMemoryState.shop.name === 'string' && inMemoryState.shop.name.trim()) {
        return inMemoryState.shop.name.trim();
      }
      return 'विश्वकर्मा ऑटो वर्क्स, रायपुर';
    },

    setShopName: function (name) {
      if (!inMemoryState) {
        this.load();
      }
      var cleaned = (typeof name === 'string' && name.trim().length > 0)
        ? name.trim().slice(0, 80)
        : 'विश्वकर्मा ऑटो वर्क्स, रायपुर';
      if (!inMemoryState.shop || typeof inMemoryState.shop !== 'object') {
        inMemoryState.shop = { name: cleaned };
      } else {
        inMemoryState.shop.name = cleaned;
      }
      this.save();
      return cleaned;
    },

    getShopCity: function () {
      if (!inMemoryState) {
        this.load();
      }
      if (inMemoryState && inMemoryState.shop && typeof inMemoryState.shop.city === 'string' && inMemoryState.shop.city.trim()) {
        return inMemoryState.shop.city.trim();
      }
      return 'रायपुर, छत्तीसगढ़';
    },

    setShopCity: function (city) {
      if (!inMemoryState) {
        this.load();
      }
      var cleaned = (typeof city === 'string' && city.trim().length > 0)
        ? city.trim().slice(0, 100)
        : 'रायपुर, छत्तीसगढ़';
      if (!inMemoryState.shop || typeof inMemoryState.shop !== 'object') {
        inMemoryState.shop = {
          name: 'विश्वकर्मा ऑटो वर्क्स, रायपुर',
          city: cleaned
        };
      } else {
        inMemoryState.shop.city = cleaned;
      }
      this.save();
      return cleaned;
    },

    getCards: function () {
      if (!inMemoryState) {
        this.load();
      }
      return deepClone(inMemoryState.cards);
    },

    getCardById: function (id) {
      if (!inMemoryState) {
        this.load();
      }
      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var c = inMemoryState.cards[i];
        if (c.id === id || c.jobNo === id) {
          return deepClone(c);
        }
      }
      return null;
    },

    findCardByVehicleNumber: function (input) {
      if (!input || typeof input !== 'string') {
        return null;
      }
      if (!inMemoryState) {
        this.load();
      }

      var cleaned = normalizePlate(input);
      var digitsOnly = input.replace(/\D/g, '');
      var last4Input = digitsOnly.length >= 4 ? digitsOnly.slice(-4) : digitsOnly;

      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var card = inMemoryState.cards[i];
        var cardCleaned = normalizePlate(card.vehicleNumber);
        var cardDigits = card.vehicleNumber.replace(/\D/g, '');
        var cardLast4 = cardDigits.length >= 4 ? cardDigits.slice(-4) : cardDigits;

        // Exact match ignoring whitespace/case
        if (cardCleaned === cleaned && cleaned.length > 0) {
          return deepClone(card);
        }

        // Match on last 4 digits
        if (last4Input.length === 4 && cardLast4 === last4Input) {
          return deepClone(card);
        }
      }

      return null;
    },

    createCard: function (fields) {
      if (!inMemoryState) {
        this.load();
      }

      var maxExisting = getMaxJobNumber(inMemoryState.cards);
      var nextNum = Math.max(1, inMemoryState.nextJobNumber || 1, maxExisting + 1);
      var jobNo = formatJobNumber(nextNum);
      inMemoryState.nextJobNumber = nextNum + 1;

      var nowIso = new Date().toISOString();
      var newCard = {
        id: 'card_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        jobNo: jobNo,
        customerName: (fields && fields.customerName) || '',
        vehicleModel: (fields && fields.vehicleModel) || '',
        vehicleNumber: (fields && fields.vehicleNumber) || '',
        status: (fields && fields.status) || 'काम चालू',
        deliveryNote: (fields && fields.deliveryNote) || null,
        items: normalizeCardItems(fields && fields.items),
        payment: (fields && fields.payment) || { status: 'due', paidAmount: 0 },
        createdAt: nowIso,
        updatedAt: nowIso
      };

      inMemoryState.cards.push(newCard);
      this.save();
      return deepClone(newCard);
    },

    updateCard: function (id, patch) {
      if (!inMemoryState) {
        this.load();
      }
      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var card = inMemoryState.cards[i];
        if (card.id === id || card.jobNo === id) {
          if (patch && typeof patch === 'object') {
            for (var key in patch) {
              if (Object.prototype.hasOwnProperty.call(patch, key) && key !== 'id' && key !== 'jobNo' && key !== 'createdAt') {
                card[key] = (key === 'items') ? normalizeCardItems(patch[key]) : patch[key];
              }
            }
            card.updatedAt = new Date().toISOString();
          }
          this.save();
          return deepClone(card);
        }
      }
      return null;
    },

    addItem: function (cardId, item) {
      if (!inMemoryState) {
        this.load();
      }
      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var card = inMemoryState.cards[i];
        if (card.id === cardId || card.jobNo === cardId) {
          var usedIds = {};
          for (var u = 0; u < card.items.length; u++) {
            if (card.items[u] && card.items[u].id) {
              usedIds[card.items[u].id] = true;
            }
          }
          var hasValidId = (item && typeof item.id === 'string' && item.id.trim().length > 0 && !usedIds[item.id]);
          var newItem = {
            id: hasValidId ? item.id : generateUniqueItemId(usedIds),
            name: (item && item.name) || '',
            amount: typeof (item && item.amount) === 'number' ? item.amount : 0,
            partKey: (item && item.partKey) || null,
            badge: (item && item.badge) || null,
            approval: (item && item.approval === 'pending') ? 'pending' : 'approved',
            lowConfidence: Boolean(item && item.lowConfidence)
          };
          card.items.push(newItem);
          card.updatedAt = new Date().toISOString();
          this.save();
          return deepClone(newItem);
        }
      }
      return null;
    },

    updateItem: function (cardId, itemId, patch) {
      if (!inMemoryState) {
        this.load();
      }
      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var card = inMemoryState.cards[i];
        if (card.id === cardId || card.jobNo === cardId) {
          for (var j = 0; j < card.items.length; j++) {
            var itm = card.items[j];
            if (itm.id === itemId) {
              if (patch && typeof patch === 'object') {
                for (var key in patch) {
                  if (Object.prototype.hasOwnProperty.call(patch, key) && key !== 'id') {
                    itm[key] = patch[key];
                  }
                }
              }
              var newTot = this.computeTotal(card);
              if (card.payment && typeof card.payment.paidAmount === 'number') {
                card.payment.paidAmount = Math.min(newTot, Math.max(0, card.payment.paidAmount));
                card.payment.status = (newTot > 0 && card.payment.paidAmount >= newTot) ? 'paid' : 'due';
              }
              card.updatedAt = new Date().toISOString();
              this.save();
              return deepClone(itm);
            }
          }
        }
      }
      return null;
    },

    removeItem: function (cardId, itemId) {
      if (!inMemoryState) {
        this.load();
      }
      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var card = inMemoryState.cards[i];
        if (card.id === cardId || card.jobNo === cardId) {
          var initialLen = card.items.length;
          card.items = card.items.filter(function (it) {
            return it.id !== itemId;
          });
          if (card.items.length !== initialLen) {
            var newTotRem = this.computeTotal(card);
            if (card.payment && typeof card.payment.paidAmount === 'number') {
              card.payment.paidAmount = Math.min(newTotRem, Math.max(0, card.payment.paidAmount));
              card.payment.status = (newTotRem > 0 && card.payment.paidAmount >= newTotRem) ? 'paid' : 'due';
            }
            card.updatedAt = new Date().toISOString();
            this.save();
            return true;
          }
          return false;
        }
      }
      return false;
    },

    setStatus: function (cardId, status) {
      return this.updateCard(cardId, { status: status });
    },

    setPayment: function (cardId, payment) {
      return this.updateCard(cardId, { payment: payment });
    },

    recordPayment: function (cardId, amountDelta, note) {
      if (!inMemoryState) {
        this.load();
      }
      if (typeof amountDelta !== 'number' || !Number.isFinite(amountDelta) || amountDelta <= 0) {
        return null;
      }
      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var card = inMemoryState.cards[i];
        if (card.id === cardId || card.jobNo === cardId) {
          var total = this.computeTotal(card);
          var prevPaid = (card.payment && typeof card.payment.paidAmount === 'number') ? card.payment.paidAmount : 0;
          var newPaid = Math.min(total, Math.max(0, prevPaid + amountDelta));
          var newDue = Math.max(0, total - newPaid);
          var history = (card.payment && Array.isArray(card.payment.history)) ? card.payment.history.slice() : [];
          history.push({
            amount: amountDelta,
            at: new Date().toISOString(),
            note: (typeof note === 'string') ? note.slice(0, 160) : ''
          });
          card.payment = {
            status: (total > 0 && newDue === 0) ? 'paid' : 'due',
            paidAmount: newPaid,
            history: history
          };
          card.updatedAt = new Date().toISOString();
          this.save();
          return deepClone(card);
        }
      }
      return null;
    },

    approveItem: function (cardId, itemId) {
      return this.updateItem(cardId, itemId, { approval: 'approved' });
    },

    getTodaySummary: function () {
      if (!inMemoryState) {
        this.load();
      }
      function toLocalDateKey(val) {
        if (!val || typeof val !== 'string') {
          return null;
        }
        var d = new Date(val);
        if (isNaN(d.getTime())) {
          return null;
        }
        var y = d.getFullYear();
        var m = String(d.getMonth() + 1).padStart(2, '0');
        var day = String(d.getDate()).padStart(2, '0');
        return y + '-' + m + '-' + day;
      }

      var now = new Date();
      var todayKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      var vehicleCount = 0;
      var totalWork = 0;
      var received = 0;
      var pending = 0;

      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var c = inMemoryState.cards[i];
        var createdKey = toLocalDateKey(c.createdAt);
        var updatedKey = toLocalDateKey(c.updatedAt);
        if (createdKey !== todayKey && updatedKey !== todayKey) {
          continue;
        }

        var cardTotal = this.computeTotal(c);
        var rawPaid = 0;
        if (c.payment && typeof c.payment.paidAmount === 'number' && Number.isFinite(c.payment.paidAmount)) {
          rawPaid = c.payment.paidAmount;
        } else if (c.payment && c.payment.status === 'paid') {
          rawPaid = cardTotal;
        }
        var cardReceived = Math.min(cardTotal, Math.max(0, rawPaid));
        var cardPending = Math.max(0, cardTotal - cardReceived);

        vehicleCount += 1;
        totalWork += cardTotal;
        received += cardReceived;
        pending += cardPending;
      }

      return {
        dateKey: todayKey,
        vehicleCount: vehicleCount,
        totalWork: totalWork,
        received: received,
        pending: pending
      };
    },

    getHistoryForVehicle: function (vehicleNumber) {
      if (!vehicleNumber) {
        return [];
      }
      if (!inMemoryState) {
        this.load();
      }

      var cleaned = normalizePlate(vehicleNumber);
      var digitsOnly = vehicleNumber.replace(/\D/g, '');
      var last4 = digitsOnly.length >= 4 ? digitsOnly.slice(-4) : digitsOnly;
      var nowTime = Date.now();
      var matches = [];

      for (var i = 0; i < inMemoryState.cards.length; i++) {
        var c = inMemoryState.cards[i];
        var cClean = normalizePlate(c.vehicleNumber);
        var cDigits = c.vehicleNumber.replace(/\D/g, '');
        var cLast4 = cDigits.length >= 4 ? cDigits.slice(-4) : cDigits;

        var matched = (cClean === cleaned && cleaned.length > 0) || (last4.length === 4 && cLast4 === last4);
        if (matched) {
          var cardCopy = deepClone(c);
          var createdMs = new Date(c.createdAt).getTime();
          cardCopy.daysAgo = Math.max(0, Math.floor((nowTime - createdMs) / (24 * 60 * 60 * 1000)));
          matches.push(cardCopy);
        }
      }

      // Newest first
      matches.sort(function (a, b) {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      return matches;
    },

    computeTotal: function (card) {
      if (!card || !Array.isArray(card.items)) {
        return 0;
      }
      var total = 0;
      for (var i = 0; i < card.items.length; i++) {
        var item = card.items[i];
        if (item && item.approval !== 'pending' && typeof item.amount === 'number' && Number.isFinite(item.amount)) {
          total += item.amount;
        }
      }
      return total;
    },

    computeBadges: function (card) {
      var badges = {
        engine: false,
        brakes: false,
        clutch: false,
        filters: false,
        general: false
      };

      if (!card || !Array.isArray(card.items)) {
        return badges;
      }

      for (var i = 0; i < card.items.length; i++) {
        var item = card.items[i];
        if (item && item.approval !== 'pending' && item.badge) {
          if (Object.prototype.hasOwnProperty.call(badges, item.badge)) {
            badges[item.badge] = true;
          }
        }
      }

      return badges;
    }
  };

  BoloCard.store = store;
})();
