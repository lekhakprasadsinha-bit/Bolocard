/**
 * BoloCard - Intent Router & Dispatcher
 * Routes Hindi/Hinglish voice/text commands across:
 *   1. VOICE_GALLA
 *   2. STATUS_UPDATE
 *   3. CORRECTION
 *   4. ADD_ON
 *   5. NEW_CARD
 *   6. UNKNOWN
 */

(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window : ((typeof global !== 'undefined') ? global : this);
  root.BoloCard = root.BoloCard || {};

  function getStore() {
    if (root.BoloCard && root.BoloCard.store) {
      return root.BoloCard.store;
    }
    if (typeof require === 'function') {
      try { return require('./store.js'); } catch (e) { return null; }
    }
    return null;
  }

  function getParser() {
    if (root.BoloCard && root.BoloCard.parser) {
      return root.BoloCard.parser;
    }
    if (typeof require === 'function') {
      try { return require('./parser.js'); } catch (e) { return null; }
    }
    return null;
  }

  function getCorrections() {
    if (root.BoloCard && root.BoloCard.corrections) {
      return root.BoloCard.corrections;
    }
    if (typeof require === 'function') {
      try { return require('./corrections.js'); } catch (e) { return null; }
    }
    return null;
  }

  function getDictionary() {
    if (root.BoloCard && root.BoloCard.dictionary) {
      return root.BoloCard.dictionary;
    }
    if (typeof require === 'function') {
      try { return require('./dictionary.js'); } catch (e) { return null; }
    }
    return null;
  }

  var GALLA_PHRASES = [
    'आज का हिसाब बताओ', 'आज का हिसाब', 'आज का गल्ला', 'गल्ला बताओ',
    'आज की कमाई', 'हिसाब बताओ', 'aaj ka hisab batao', 'aaj ka hisab',
    'aaj ka galla', 'galla batao', 'hisab batao'
  ];

  var READY_PHRASES = [
    'तैयार हो गई', 'तैयार हो गया', 'रेडी हो गई', 'रेडी हो गया',
    'गाड़ी तैयार है', 'तैयार कर दो', 'काम पूरा हो गया',
    'ready ho gayi', 'ready ho gaya', 'ready hai',
    'taiyar ho gayi', 'taiyar ho gaya', 'taiyar hai', 'taiyar kar do'
  ];

  var DELIVERED_PHRASES = [
    'डिलीवर हो गई', 'डिलीवर हो गया', 'गाड़ी ले गए', 'कस्टमर ले गया',
    'गाड़ी दे दी', 'deliver ho gayi', 'deliver ho gaya', 'delivered'
  ];

  var ADDON_CUES_ALWAYS = [
    'भी खराब है', 'भी बदलना पड़ेगा', 'भी बदलना है', 'भी जोड़ना है',
    'एक्स्ट्रा काम', 'अतिरिक्त', 'और लगेंगे', 'add-on', 'addon'
  ];

  var ADDON_CUES_WITH_ACTIVE = [
    'जोड़ दो', 'जोड़ना है', 'भी जोड़ो', 'और जोड़ो'
  ];

  var PAYMENT_CUES = [
    'दिया', 'दिए', 'दिऐ', 'दीया', 'diya', 'diye', 'paid', 'pay',
    'मिला', 'मिले', 'mila', 'mile', 'जमा', 'jama', 'received',
    'भरा', 'bhara', 'भेजा', 'bheja', 'पेमेंट', 'payment'
  ];

  var WORK_AMOUNT_CUES = [
    'जोड़ो', 'जोड़ दो', 'जोड़ना है', 'jodo', 'jod do', 'add karo', 'add',
    'का काम', 'काम', 'सर्विस', 'service', 'repair', 'charge', 'लेबर', 'labour', 'खर्च'
  ];

  var NON_CUSTOMER_WORDS = {
    'aaj': true, 'आज': true, 'nahi': true, 'नहीं': true, 'sorry': true, 'सॉरी': true,
    'gadi': true, 'गाड़ी': true, 'bike': true, 'car': true, 'ye': true, 'यह': true,
    'wo': true, 'वो': true, 'maine': true, 'मैंने': true, 'humne': true, 'हमने': true,
    'card': true, 'कार्ड': true, 'bill': true, 'बिल': true, 'rs': true, 'rupaye': true, 'रुपये': true
  };

  function extractImplicitCustomerName(text, dict) {
    if (typeof text !== 'string' || text.trim().length === 0) {
      return null;
    }
    var m = text.match(/^\s*([A-Za-z\u0900-\u097F]{2,20})\s+(?:ne|ने|ka|ke|ki|का|की|के|paid)\b/i);
    if (!m) {
      m = text.match(/(?:^|[,।\s])([A-Za-z\u0900-\u097F]{2,20})\s+(?:ne|ने|paid)\b/i);
    }
    if (!m || !m[1]) {
      return null;
    }
    var cand = m[1].trim();
    var candNorm = normalizeText(cand, dict);
    if (!candNorm || NON_CUSTOMER_WORDS[candNorm]) {
      return null;
    }
    if (dict && typeof dict.findPartKey === 'function' && dict.findPartKey(cand)) {
      return null;
    }
    return cand;
  }

  function resolveCorrectionOverride(text, corrections, parsed) {
    if (!corrections || typeof corrections.detect !== 'function') {
      return null;
    }
    var det = corrections.detect(text);
    if (!det || det.type !== 'replace' || det.reason !== null) {
      return null;
    }
    return {
      newAmount: det.amount,
      oldAmount: (typeof det.oldAmount === 'number') ? det.oldAmount : null,
      partKey: det.partKey || null,
      det: det
    };
  }

  function normalizeText(text, dict) {
    if (typeof text !== 'string') {
      return '';
    }
    var trimmed = text.replace(/\s+/g, ' ').trim();
    if (dict && typeof dict.normalize === 'function') {
      return dict.normalize(trimmed);
    }
    return trimmed.toLowerCase();
  }

  function containsAnyPhrase(normText, list, dict) {
    for (var i = 0; i < list.length; i++) {
      var pNorm = normalizeText(list[i], dict);
      if (pNorm && normText.indexOf(pNorm) !== -1) {
        return list[i];
      }
    }
    return null;
  }

  function normalizePlate(plate) {
    if (!plate || typeof plate !== 'string') {
      return '';
    }
    return plate.replace(/\s+/g, '').toUpperCase();
  }

  function getLast4Digits(plate) {
    if (!plate || typeof plate !== 'string') {
      return '';
    }
    var digits = plate.replace(/\D/g, '');
    return digits.length >= 4 ? digits.slice(-4) : '';
  }

  function matchCardsByVehicleNumber(cards, vehNumInfo) {
    var matches = [];
    var targetFull = vehNumInfo && vehNumInfo.vehicleNumber ? normalizePlate(vehNumInfo.vehicleNumber) : '';
    var targetLast4 = vehNumInfo && vehNumInfo.vehicleLast4 ? vehNumInfo.vehicleLast4 : '';

    if (!targetFull && !targetLast4) {
      return matches;
    }

    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var cFull = normalizePlate(c.vehicleNumber);
      var cLast4 = getLast4Digits(c.vehicleNumber);

      if (targetFull && cFull && cFull === targetFull) {
        matches.push(c);
      } else if (!targetFull && targetLast4 && cLast4 === targetLast4) {
        matches.push(c);
      } else if (targetFull && cFull === '' && targetLast4 && cLast4 === targetLast4) {
        matches.push(c);
      }
    }
    return matches;
  }

  var COMMON_HI_EN_NAMES = {
    'अमित': 'amit', 'राहुल': 'rahul', 'राजू': 'raju', 'राजेश': 'rajesh',
    'सुनीता': 'sunita', 'संजय': 'sanjay', 'सुरेश': 'suresh', 'रमेश': 'ramesh',
    'मुकेश': 'mukesh', 'मनोज': 'manoj', 'विनोद': 'vinod', 'प्रदीप': 'pradeep',
    'दीपक': 'deepak', 'विकास': 'vikas', 'रोहित': 'rohit', 'अजय': 'ajay',
    'विजय': 'vijay', 'अनिल': 'anil', 'सुनील': 'sunil', 'अरुण': 'arun'
  };

  function customerNameMatches(cNameNorm, targetNorm, normText, dict) {
    if (!cNameNorm) {
      return false;
    }
    var firstWord = cNameNorm.split(' ')[0];
    var latinFirst = COMMON_HI_EN_NAMES[firstWord] || '';

    if (targetNorm) {
      if (cNameNorm === targetNorm || cNameNorm.indexOf(targetNorm) !== -1 || targetNorm.indexOf(cNameNorm) !== -1) {
        return true;
      }
      if (latinFirst && (latinFirst === targetNorm || targetNorm.indexOf(latinFirst) !== -1)) {
        return true;
      }
      return false;
    }
    if (normText) {
      if ((cNameNorm.length >= 3 && normText.indexOf(cNameNorm) !== -1) ||
          (firstWord && firstWord.length >= 3 && normText.indexOf(firstWord) !== -1) ||
          (latinFirst && normText.indexOf(latinFirst) !== -1)) {
        return true;
      }
    }
    return false;
  }

  function matchCardsByCustomerName(cards, explicitName, normText, dict) {
    var matches = [];
    var targetNorm = explicitName ? normalizeText(explicitName, dict) : '';

    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var cNameNorm = normalizeText(c.customerName || '', dict);
      if (customerNameMatches(cNameNorm, targetNorm, normText, dict)) {
        matches.push(c);
      }
    }
    return matches;
  }

  function matchCardsByModel(cards, vehicleModel, dict) {
    var matches = [];
    if (!vehicleModel) {
      return matches;
    }
    var targetNorm = normalizeText(vehicleModel, dict);
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var cModelNorm = normalizeText(c.vehicleModel || '', dict);
      if (!cModelNorm) {
        continue;
      }
      if (cModelNorm === targetNorm || cModelNorm.indexOf(targetNorm) !== -1 || targetNorm.indexOf(cModelNorm) !== -1) {
        matches.push(c);
      }
    }
    return matches;
  }

  function pickFromMatches(matches, activeCardId) {
    if (matches.length === 0) {
      return { card: null, ambiguous: false };
    }
    if (matches.length === 1) {
      return { card: matches[0], ambiguous: false };
    }
    if (activeCardId) {
      for (var i = 0; i < matches.length; i++) {
        if (matches[i].id === activeCardId || matches[i].jobNo === activeCardId) {
          return { card: matches[i], ambiguous: false };
        }
      }
    }
    return { card: null, ambiguous: true };
  }

  function buildWhatsAppUrl(card, item, approvedTotal) {
    var customer = (card && card.customerName) ? card.customerName : 'जी';
    var vehParts = [];
    if (card && card.vehicleModel) {
      vehParts.push(card.vehicleModel);
    }
    if (card && card.vehicleNumber) {
      vehParts.push(card.vehicleNumber);
    }
    var vehDesc = vehParts.length > 0 ? vehParts.join(' ') : 'गाड़ी';
    var jobNo = (card && card.jobNo) ? (' (' + card.jobNo + ')') : '';
    var itemName = (item && item.name) ? item.name : 'अतिरिक्त काम';
    var itemAmt = (item && typeof item.amount === 'number') ? item.amount : 0;
    var baseTotal = (typeof approvedTotal === 'number') ? approvedTotal : 0;
    var projectedTotal = baseTotal + itemAmt;

    var msg = 'नमस्ते ' + customer + ', आपकी ' + vehDesc + jobNo +
      ' में ' + itemName + ' का अतिरिक्त काम (₹' + itemAmt + ') ज़रूरी है। ' +
      'मंज़ूरी के बाद कुल अनुमानित बिल ₹' + projectedTotal + ' होगा। कृपया मंज़ूरी दें।';

    return 'https://wa.me/?text=' + encodeURIComponent(msg);
  }

  /**
   * Pure intent classification & routing (zero store mutation).
   */
  function route(text, context) {
    var ctx = (context && typeof context === 'object') ? context : {};
    var activeCardId = ctx.activeCardId || null;

    if (typeof text !== 'string' || text.trim().length === 0 || text.length > 2000) {
      return {
        intent: 'UNKNOWN',
        ok: false,
        reason: 'invalid_input',
        message: 'कृपया साफ़ हिंदी या हिंग्लिश में बोलें (जैसे: नया कार्ड, सुधार, स्टेटस या आज का हिसाब)।'
      };
    }

    var store = getStore();
    var parser = getParser();
    var corrections = getCorrections();
    var dict = getDictionary();

    if (!store || !parser) {
      return {
        intent: 'UNKNOWN',
        ok: false,
        reason: 'dependency_missing',
        message: 'सिस्टम मॉड्यूल लोड नहीं हुए, पेज रीलोड करें।'
      };
    }

    var normText = normalizeText(text, dict);
    var cards = store.getCards();

    // (1) VOICE_GALLA
    if (containsAnyPhrase(normText, GALLA_PHRASES, dict)) {
      return {
        intent: 'VOICE_GALLA',
        ok: true,
        raw: text
      };
    }

    // Extract common entities once
    var vehNumInfo = parser.extractVehicleNumber(text);
    var vehModelInfo = parser.extractVehicleModel(text);
    var custInfo = parser.extractCustomerName(text);

    // (2) STATUS_UPDATE
    var hasReady = Boolean(containsAnyPhrase(normText, READY_PHRASES, dict));
    var hasDelivered = Boolean(containsAnyPhrase(normText, DELIVERED_PHRASES, dict));

    if (hasReady || hasDelivered) {
      var targetStatus = hasDelivered ? 'Delivered' : 'Ready for Pickup';
      var statusResCard = null;
      var statusAmbiguous = false;

      if (vehNumInfo.vehicleNumber || vehNumInfo.vehicleLast4) {
        var sNumMatches = matchCardsByVehicleNumber(cards, vehNumInfo);
        var sNumPick = pickFromMatches(sNumMatches, activeCardId);
        statusResCard = sNumPick.card;
        statusAmbiguous = sNumPick.ambiguous;
      } else {
        var sCustMatches = matchCardsByCustomerName(cards, custInfo.customerName, normText, dict);
        if (sCustMatches.length > 0) {
          var sCustPick = pickFromMatches(sCustMatches, activeCardId);
          statusResCard = sCustPick.card;
          statusAmbiguous = sCustPick.ambiguous;
        } else if (vehModelInfo.vehicleModel) {
          var sModMatches = matchCardsByModel(cards, vehModelInfo.vehicleModel, dict);
          var sModPick = pickFromMatches(sModMatches, activeCardId);
          statusResCard = sModPick.card;
          statusAmbiguous = sModPick.ambiguous;
        } else if (activeCardId) {
          statusResCard = store.getCardById(activeCardId);
        }
      }

      if (statusAmbiguous) {
        return {
          intent: 'STATUS_UPDATE',
          ok: false,
          reason: 'ambiguous_card',
          targetStatus: targetStatus,
          message: 'एक से ज़्यादा गाड़ियाँ मिलीं, कृपया गाड़ी नंबर के आखिरी 4 अंक बोलें।'
        };
      }

      if (!statusResCard) {
        return {
          intent: 'STATUS_UPDATE',
          ok: false,
          reason: 'not_found',
          targetStatus: targetStatus,
          message: 'यह गाड़ी कार्ड में नहीं मिली, कृपया सही गाड़ी नंबर बोलें।'
        };
      }

      if (statusResCard.status === 'Delivered') {
        return {
          intent: 'STATUS_UPDATE',
          ok: false,
          reason: 'already_delivered',
          cardId: statusResCard.id,
          targetStatus: targetStatus,
          message: 'यह जॉब कार्ड पहले से Delivered है।'
        };
      }

      return {
        intent: 'STATUS_UPDATE',
        ok: true,
        cardId: statusResCard.id,
        jobNo: statusResCard.jobNo,
        targetStatus: targetStatus
      };
    }

    var implicitCust = custInfo.customerName || extractImplicitCustomerName(text, dict);
    var parsed = parser.parse(text);
    var hasParts = parsed && Array.isArray(parsed.items) && parsed.items.length > 0;
    var corrOverride = resolveCorrectionOverride(text, corrections, parsed);
    var hasPaymentCue = Boolean(containsAnyPhrase(normText, PAYMENT_CUES, dict));

    // (2b) PAYMENT_UPDATE (no parts matched, explicit payment cue + amount)
    if (!hasParts && hasPaymentCue) {
      var payAmt = corrOverride ? corrOverride.newAmount : null;
      if (payAmt === null && parsed && Array.isArray(parsed.unassignedAmounts) && parsed.unassignedAmounts.length > 0) {
        var lastUnassigned = parsed.unassignedAmounts[parsed.unassignedAmounts.length - 1];
        payAmt = (lastUnassigned && typeof lastUnassigned.value === 'number') ? lastUnassigned.value : lastUnassigned;
      }
      if (typeof payAmt === 'number' && Number.isFinite(payAmt) && payAmt >= 10 && payAmt <= 500000) {
        var payTarget = null;
        if (vehNumInfo.vehicleNumber || vehNumInfo.vehicleLast4) {
          var pNumMatches = matchCardsByVehicleNumber(cards, vehNumInfo);
          payTarget = pickFromMatches(pNumMatches, activeCardId).card;
        }
        if (!payTarget) {
          var pCustMatches = matchCardsByCustomerName(cards, custInfo.customerName || implicitCust, normText, dict);
          if (pCustMatches.length > 0) {
            payTarget = pickFromMatches(pCustMatches, activeCardId).card || pCustMatches[pCustMatches.length - 1];
          }
        }
        if (!payTarget && vehModelInfo.vehicleModel) {
          var pModMatches = matchCardsByModel(cards, vehModelInfo.vehicleModel, dict);
          if (pModMatches.length === 1) {
            payTarget = pModMatches[0];
          }
        }
        if (!payTarget && !implicitCust && activeCardId) {
          payTarget = store.getCardById(activeCardId);
        }

        return {
          intent: 'PAYMENT_UPDATE',
          ok: true,
          cardId: payTarget ? payTarget.id : null,
          customerName: implicitCust || (payTarget ? payTarget.customerName : null),
          vehicleModel: vehModelInfo.vehicleModel || null,
          vehicleNumber: vehNumInfo.vehicleNumber || vehNumInfo.vehicleLast4 || '',
          amount: payAmt,
          oldAmount: corrOverride ? corrOverride.oldAmount : null,
          correctionDet: corrOverride ? corrOverride.det : null,
          raw: text
        };
      }
    }

    // (3) CORRECTION (only when activeCardId or matching card is targeted AND Step 6 detect matches)
    if (corrections && typeof corrections.detect === 'function') {
      var corrDet = corrections.detect(text);
      if (corrDet && corrDet.type !== 'none') {
        var corrCardId = activeCardId;
        if (!corrCardId && (vehNumInfo.vehicleNumber || vehNumInfo.vehicleLast4)) {
          var corrMatches = matchCardsByVehicleNumber(cards, vehNumInfo);
          if (corrMatches.length === 1) {
            corrCardId = corrMatches[0].id;
          }
        }
        if (!corrCardId) {
          var corrCustMatches = matchCardsByCustomerName(cards, custInfo.customerName || implicitCust, normText, dict);
          if (corrCustMatches.length === 1) {
            corrCardId = corrCustMatches[0].id;
          }
        }
        if (corrCardId) {
          return {
            intent: 'CORRECTION',
            ok: true,
            cardId: corrCardId,
            detection: corrDet,
            raw: text
          };
        }
      }
    }

    // Apply self-correction override to parsed parts/amounts if not handled as CORRECTION above
    if (corrOverride && parsed) {
      if (hasParts && parsed.items.length === 1) {
        parsed.items[0].amount = corrOverride.newAmount;
        parsed.items[0].lowConfidence = false;
      } else if (hasParts && parsed.items.length > 1) {
        parsed.items[parsed.items.length - 1].amount = corrOverride.newAmount;
        parsed.items[parsed.items.length - 1].lowConfidence = false;
      }
      parsed.unassignedAmounts = [corrOverride.newAmount];
    }

    // Fallback: custom work/amount command without dictionary part (e.g. "Raju ke card me 300 jodo")
    var hasWorkCue = Boolean(containsAnyPhrase(normText, WORK_AMOUNT_CUES, dict));
    if (!hasParts && parsed && Array.isArray(parsed.unassignedAmounts) && parsed.unassignedAmounts.length > 0 &&
        (hasWorkCue || implicitCust || vehNumInfo.vehicleNumber || vehNumInfo.vehicleLast4 || vehModelInfo.vehicleModel)) {
      var rawWorkAmt = parsed.unassignedAmounts[parsed.unassignedAmounts.length - 1];
      var extractedWorkAmt = (rawWorkAmt && typeof rawWorkAmt.value === 'number') ? rawWorkAmt.value : rawWorkAmt;
      var workAmt = corrOverride ? corrOverride.newAmount : extractedWorkAmt;
      if (typeof workAmt === 'number' && Number.isFinite(workAmt) && workAmt >= 10 && workAmt <= 500000) {
        parsed.items = [{
          name: 'सामान्य काम / सर्विस',
          amount: workAmt,
          partKey: 'general_service',
          badge: 'general',
          lowConfidence: false
        }];
        if (!parsed.customerName && implicitCust) {
          parsed.customerName = implicitCust;
        }
        hasParts = true;
      }
    }

    var hasAddOnCue = Boolean(containsAnyPhrase(normText, ADDON_CUES_ALWAYS, dict)) ||
      (Boolean(activeCardId) && Boolean(containsAnyPhrase(normText, ADDON_CUES_WITH_ACTIVE, dict)));

    // (4) ADD_ON
    if (hasParts) {
      var hasExplicitVeh = Boolean(vehNumInfo.vehicleNumber || vehNumInfo.vehicleLast4);
      var custMatches = matchCardsByCustomerName(cards, custInfo.customerName, normText, dict);
      var hasExplicitNewCust = Boolean(custInfo.customerName) && custMatches.length === 0;
      var nonDeliveredCards = cards.filter(function (c) { return c.status !== 'Delivered'; });

      // (a) Explicit vehicle number in sentence
      if (hasExplicitVeh) {
        var allVehMatches = matchCardsByVehicleNumber(cards, vehNumInfo);
        if (allVehMatches.length > 0) {
          var activeVehMatches = matchCardsByVehicleNumber(nonDeliveredCards, vehNumInfo);
          if (activeVehMatches.length === 0) {
            return {
              intent: 'ADD_ON',
              ok: false,
              reason: 'already_delivered',
              message: 'यह गाड़ी पहले से Delivered है, नया काम नहीं जोड़ा जा सकता।'
            };
          }
          var vPick = pickFromMatches(activeVehMatches, activeCardId);
          if (vPick.ambiguous) {
            return {
              intent: 'ADD_ON',
              ok: false,
              reason: 'ambiguous_card',
              message: 'एक से ज़्यादा गाड़ियाँ मिलीं, कृपया पूरा गाड़ी नंबर बोलें।'
            };
          }
          return {
            intent: 'ADD_ON',
            ok: true,
            cardId: vPick.card.id,
            parsed: parsed
          };
        }
        // Explicit new vehicle number that matches no existing card -> falls through to NEW_CARD
      } else if (custMatches.length > 0) {
        // (b) Existing customer name matched
        var activeCustMatches = custMatches.filter(function (c) { return c.status !== 'Delivered'; });
        if (activeCustMatches.length === 0) {
          return {
            intent: 'ADD_ON',
            ok: false,
            reason: 'already_delivered',
            message: 'यह गाड़ी पहले से Delivered है, नया काम नहीं जोड़ा जा सकता।'
          };
        }
        var cPick = pickFromMatches(activeCustMatches, activeCardId);
        if (cPick.ambiguous) {
          return {
            intent: 'ADD_ON',
            ok: false,
            reason: 'ambiguous_card',
            message: 'इस नाम के एक से ज़्यादा कार्ड हैं, कृपया गाड़ी नंबर बोलें।'
          };
        }
        return {
          intent: 'ADD_ON',
          ok: true,
          cardId: cPick.card.id,
          parsed: parsed
        };
      } else if (!hasExplicitNewCust && hasAddOnCue && activeCardId) {
        // (c) Explicit add-on cue + activeCardId
        var activeCard = store.getCardById(activeCardId);
        if (!activeCard) {
          return {
            intent: 'ADD_ON',
            ok: false,
            reason: 'not_found',
            message: 'चुना हुआ कार्ड नहीं मिला।'
          };
        }
        if (activeCard.status === 'Delivered') {
          return {
            intent: 'ADD_ON',
            ok: false,
            reason: 'already_delivered',
            message: 'यह गाड़ी पहले से Delivered है, नया काम नहीं जोड़ा जा सकता।'
          };
        }
        return {
          intent: 'ADD_ON',
          ok: true,
          cardId: activeCard.id,
          parsed: parsed
        };
      } else if (!hasExplicitNewCust && vehModelInfo.vehicleModel) {
        // (d) Vehicle model match alone (only if 1 non-delivered card & no conflicting number/customer)
        var modMatches = matchCardsByModel(nonDeliveredCards, vehModelInfo.vehicleModel, dict);
        if (modMatches.length === 1) {
          return {
            intent: 'ADD_ON',
            ok: true,
            cardId: modMatches[0].id,
            parsed: parsed
          };
        }
        if (modMatches.length > 1) {
          var mPick = pickFromMatches(modMatches, activeCardId);
          if (mPick.card) {
            return {
              intent: 'ADD_ON',
              ok: true,
              cardId: mPick.card.id,
              parsed: parsed
            };
          }
          return {
            intent: 'ADD_ON',
            ok: false,
            reason: 'ambiguous_card',
            message: 'एक से ज़्यादा ' + vehModelInfo.vehicleModel + ' गाड़ियाँ चालू हैं, कृपया गाड़ी नंबर बोलें।'
          };
        }
      }
    }

    // (5) NEW_CARD
    var hasVehicleAndCustomer = Boolean(
      (parsed.vehicleModel || parsed.vehicleNumber || parsed.vehicleLast4) && parsed.customerName
    );
    if (hasParts || hasVehicleAndCustomer) {
      return {
        intent: 'NEW_CARD',
        ok: true,
        parsed: parsed
      };
    }

    // (6) UNKNOWN
    return {
      intent: 'UNKNOWN',
      ok: false,
      reason: 'unrecognized',
      message: 'समझ नहीं आया। नया कार्ड, सुधार, स्टेटस या "आज का हिसाब बताओ" बोलें।'
    };
  }

  /**
   * Executes a routed intent against store / corrections / parser.
   */
  function dispatch(text, context) {
    var routeRes = route(text, context);
    var store = getStore();
    var corrections = getCorrections();

    if (!routeRes.ok) {
      return routeRes;
    }

    if (routeRes.intent === 'VOICE_GALLA') {
      var summary = store.getTodaySummary();
      var spokenText = (summary.vehicleCount === 0)
        ? 'आज अभी तक कोई गाड़ी नहीं आई है।'
        : ('आज कुल ' + summary.vehicleCount + ' गाड़ियां हुईं, ₹' + summary.totalWork +
           ' का काम हुआ। ₹' + summary.received + ' मिल चुके हैं और ₹' + summary.pending + ' बाकी हैं।');

      return {
        intent: 'VOICE_GALLA',
        ok: true,
        summary: summary,
        spokenText: spokenText,
        message: spokenText
      };
    }

    if (routeRes.intent === 'STATUS_UPDATE') {
      var updated = store.setStatus(routeRes.cardId, routeRes.targetStatus);
      if (!updated) {
        return {
          intent: 'STATUS_UPDATE',
          ok: false,
          reason: 'not_found',
          message: 'कार्ड अपडेट नहीं हो सका।'
        };
      }
      return {
        intent: 'STATUS_UPDATE',
        ok: true,
        card: updated,
        targetStatus: routeRes.targetStatus,
        message: updated.jobNo + ' का स्टेटस "' + routeRes.targetStatus + '" कर दिया गया।'
      };
    }

    if (routeRes.intent === 'PAYMENT_UPDATE') {
      var pAmt = routeRes.amount;
      var pOldAmt = routeRes.oldAmount;
      var pCard = routeRes.cardId ? store.getCardById(routeRes.cardId) : null;
      var createdNew = false;

      if (!pCard) {
        pCard = store.createCard({
          customerName: routeRes.customerName || 'ग्राहक',
          vehicleModel: routeRes.vehicleModel || 'गाड़ी',
          vehicleNumber: routeRes.vehicleNumber || '',
          status: 'काम चालू',
          items: [
            {
              name: 'सर्विस / काम',
              amount: pAmt,
              partKey: 'general_service',
              badge: 'general',
              approval: 'approved',
              lowConfidence: false
            }
          ],
          payment: {
            status: 'paid',
            paidAmount: pAmt
          }
        });
        createdNew = true;
      } else {
        var existingTot = store.computeTotal(pCard);
        var replacedExistingItem = false;
        if (typeof pOldAmt === 'number' && Array.isArray(pCard.items)) {
          for (var pi = pCard.items.length - 1; pi >= 0; pi--) {
            if (pCard.items[pi].amount === pOldAmt) {
              store.updateItem(pCard.id, pCard.items[pi].id, { amount: pAmt });
              replacedExistingItem = true;
              break;
            }
          }
        }
        if (!replacedExistingItem && existingTot === 0) {
          store.addItem(pCard.id, {
            name: 'सर्विस / काम',
            amount: pAmt,
            partKey: 'general_service',
            badge: 'general',
            approval: 'approved',
            lowConfidence: false
          });
        }
        var updatedTot = store.computeTotal(store.getCardById(pCard.id));
        var paidVal = Math.min(updatedTot, Math.max(0, pAmt));
        var payStat = (updatedTot > 0 && paidVal >= updatedTot) ? 'paid' : 'due';
        pCard = store.setPayment(pCard.id, { status: payStat, paidAmount: paidVal });
      }

      var paySegments = null;
      if (corrections && typeof pOldAmt === 'number') {
        paySegments = corrections.buildTranscriptSegments(text, {
          ok: true,
          strike: { type: 'replace', partKey: null, oldAmount: pOldAmt }
        });
      }

      var pTotFinal = store.computeTotal(pCard);
      var payMsg = createdNew
        ? (pCard.jobNo + ' (' + pCard.customerName + ') के लिए ₹' + pAmt + ' का कार्ड बन गया (Paid)।')
        : (pCard.jobNo + ' (' + pCard.customerName + ') में ₹' + pAmt + ' जमा किया गया (कुल ₹' + pTotFinal + ')।');

      return {
        intent: 'PAYMENT_UPDATE',
        ok: true,
        card: pCard,
        cardId: pCard.id,
        amount: pAmt,
        oldAmount: pOldAmt,
        segments: paySegments,
        message: payMsg
      };
    }

    if (routeRes.intent === 'CORRECTION') {
      var ctx = (context && typeof context === 'object') ? context : {};
      var corrRes = corrections.apply(routeRes.cardId, text, ctx);
      var transcriptSource = ctx.history ? ctx.history : text;
      var segments = corrections.buildTranscriptSegments(transcriptSource, corrRes);
      return {
        intent: 'CORRECTION',
        ok: Boolean(corrRes && corrRes.ok),
        correction: corrRes,
        segments: segments,
        cardId: routeRes.cardId,
        message: corrRes ? corrRes.message : 'सुधार लागू नहीं हो सका।'
      };
    }

    if (routeRes.intent === 'ADD_ON') {
      var parsedAdd = routeRes.parsed;
      var targetCard = store.getCardById(routeRes.cardId);
      if (!targetCard) {
        return {
          intent: 'ADD_ON',
          ok: false,
          reason: 'not_found',
          message: 'कार्ड नहीं मिला।'
        };
      }

      var approvedTotal = store.computeTotal(targetCard);
      var addedItems = [];
      var whatsappLinks = [];

      for (var i = 0; i < parsedAdd.items.length; i++) {
        var pItem = parsedAdd.items[i];
        var itemAmt = (typeof pItem.amount === 'number' && Number.isFinite(pItem.amount)) ? pItem.amount : 0;
        var saved = store.addItem(targetCard.id, {
          name: pItem.name,
          amount: itemAmt,
          partKey: pItem.partKey,
          badge: pItem.badge,
          approval: 'pending',
          lowConfidence: Boolean(pItem.lowConfidence)
        });
        if (saved) {
          addedItems.push(saved);
          whatsappLinks.push({
            itemId: saved.id,
            url: buildWhatsAppUrl(targetCard, saved, approvedTotal)
          });
        }
      }

      var refreshedCard = store.getCardById(targetCard.id);
      return {
        intent: 'ADD_ON',
        ok: addedItems.length > 0,
        card: refreshedCard,
        addedItems: addedItems,
        whatsappLinks: whatsappLinks,
        message: targetCard.jobNo + ' में ' + addedItems.length + ' अतिरिक्त काम (मंज़ूरी बाकी) जोड़ा गया।'
      };
    }

    if (routeRes.intent === 'NEW_CARD') {
      var parsedNew = routeRes.parsed;
      var vehNum = parsedNew.vehicleNumber || parsedNew.vehicleLast4 || '';
      var newCard = store.createCard({
        customerName: parsedNew.customerName || 'ग्राहक',
        vehicleModel: parsedNew.vehicleModel || 'गाड़ी',
        vehicleNumber: vehNum,
        status: 'काम चालू',
        deliveryNote: parsedNew.deliveryNote || null,
        items: []
      });

      for (var j = 0; j < parsedNew.items.length; j++) {
        var ni = parsedNew.items[j];
        var niAmt = (typeof ni.amount === 'number' && Number.isFinite(ni.amount)) ? ni.amount : 0;
        store.addItem(newCard.id, {
          name: ni.name,
          amount: niAmt,
          partKey: ni.partKey,
          badge: ni.badge,
          approval: 'approved',
          lowConfidence: Boolean(ni.lowConfidence)
        });
      }

      var finalCard = store.getCardById(newCard.id);
      return {
        intent: 'NEW_CARD',
        ok: true,
        card: finalCard,
        message: finalCard.jobNo + ' नया जॉब कार्ड बन गया (कुल ₹' + store.computeTotal(finalCard) + ')।'
      };
    }

    return routeRes;
  }

  var router = {
    route: route,
    dispatch: dispatch,
    buildWhatsAppUrl: buildWhatsAppUrl
  };

  root.BoloCard.router = router;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = router;
  }
})();
