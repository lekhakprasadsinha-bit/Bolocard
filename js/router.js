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

  function matchCardsByCustomerName(cards, explicitName, normText, dict) {
    var matches = [];
    var targetNorm = explicitName ? normalizeText(explicitName, dict) : '';

    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var cNameNorm = normalizeText(c.customerName || '', dict);
      if (!cNameNorm) {
        continue;
      }
      if (targetNorm) {
        if (cNameNorm === targetNorm || cNameNorm.indexOf(targetNorm) !== -1 || targetNorm.indexOf(cNameNorm) !== -1) {
          matches.push(c);
        }
      } else if (normText && cNameNorm.length >= 3 && normText.indexOf(cNameNorm) !== -1) {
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

    // Parse for ADD_ON vs NEW_CARD
    var parsed = parser.parse(text);
    var hasParts = parsed && Array.isArray(parsed.items) && parsed.items.length > 0;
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
