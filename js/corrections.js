/**
 * BoloCard - Self-Correction and Strike-Through Module
 * Pure client-side correction engine for voice-first job-cards.
 * Supports REPLACE price, ADD item, and REMOVE item with Live Transcript strike-through.
 * Zero DOM in data logic, zero network, zero external libraries.
 */

(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window : ((typeof global !== 'undefined') ? global : this);
  root.BoloCard = root.BoloCard || {};

  /**
   * Lazy dependency resolution
   */
  function getNumbers() {
    if (root.BoloCard && root.BoloCard.numbers) {
      return root.BoloCard.numbers;
    }
    if (typeof require === 'function') {
      try {
        return require('./numbers.js');
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  function getDictionary() {
    if (root.BoloCard && root.BoloCard.dictionary) {
      return root.BoloCard.dictionary;
    }
    if (typeof require === 'function') {
      try {
        return require('./dictionary.js');
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  function getStore() {
    if (root.BoloCard && root.BoloCard.store) {
      return root.BoloCard.store;
    }
    if (typeof require === 'function') {
      try {
        return require('./store.js');
      } catch (e) {
        return null;
      }
    }
    return null;
  }

  // Operation marker lists
  var RAW_REPLACE_MARKERS = [
    'नहीं रुको', 'नहीं नहीं', 'की जगह', 'बदल कर', 'बदलकर', 'बदल दो', 'बदलो',
    'नहीं', 'रुको', 'रुकिए', 'रुकिये', 'मतलब', 'सॉरी', 'sorry',
    'nahi ruko', 'nahin ruko', 'ki jagah', 'ke jagah', 'badal kar', 'badalkar', 'badal do', 'badlo',
    'instead of', 'change to', 'replace with', 'nahi', 'nahin', 'ruko', 'matlab', 'wait'
  ];

  var RAW_ADD_MARKERS = [
    'जोड़ो', 'जोड़ दो', 'जोड़ दीजिए', 'जोड़िए', 'जोड़िये',
    'भी जोड़ो', 'और जोड़ो', 'ऐड करो', 'jodo', 'jod do',
    'bhi jodo', 'add karo', 'add'
  ];

  var RAW_REMOVE_MARKERS = [
    'हटा दो', 'हटादो', 'हटाओ', 'हटा दीजिए', 'हटाइए',
    'निकाल दो', 'निकालो', 'मत लो', 'कैंसिल', 'cancel', 'hata do',
    'hatao', 'nikal do', 'nikalo', 'mat lo', 'remove'
  ];

  var COMPILED_REPLACE = null;
  var COMPILED_ADD = null;
  var COMPILED_REMOVE = null;

  function compileMarkers(dict) {
    if (COMPILED_REPLACE) {
      return;
    }
    var normFn = dict ? dict.normalize : function (s) { return s.toLowerCase().trim(); };

    var compileList = function (list) {
      var res = [];
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        var norm = normFn(m);
        var toks = norm.split(' ');
        res.push({
          marker: m,
          norm: norm,
          tokens: toks,
          tokenCount: toks.length
        });
      }
      res.sort(function (a, b) {
        if (b.tokenCount !== a.tokenCount) {
          return b.tokenCount - a.tokenCount;
        }
        return b.norm.length - a.norm.length;
      });
      return res;
    };

    COMPILED_REPLACE = compileList(RAW_REPLACE_MARKERS);
    COMPILED_ADD = compileList(RAW_ADD_MARKERS);
    COMPILED_REMOVE = compileList(RAW_REMOVE_MARKERS);
  }

  // In-memory tracking of last touched item per cardId
  var lastTouchedByCardId = {};

  function clearLastTouched(cardId) {
    if (cardId) {
      delete lastTouchedByCardId[cardId];
    } else {
      lastTouchedByCardId = {};
    }
  }

  function isTokenDelim(c) {
    return /\s/.test(c) || c === '-' || c === '।' || c === '॥' || c === ',' ||
           c === ';' || c === ':' || c === '.' || c === '/' || c === '!' ||
           c === '?' || c === '(' || c === ')' || c === '[' || c === ']' ||
           c === '{' || c === '}' || c === '"' || c === '\'' || c === '“' ||
           c === '”' || c === '‘' || c === '’';
  }

  function tokenizeText(text, dict) {
    var tokens = [];
    var i = 0;
    var len = text.length;
    var normFn = dict ? dict.normalize : function (s) { return s.toLowerCase().trim(); };

    while (i < len) {
      while (i < len && isTokenDelim(text.charAt(i))) {
        i++;
      }
      if (i >= len) {
        break;
      }
      var start = i;
      while (i < len && !isTokenDelim(text.charAt(i))) {
        i++;
      }
      var end = i;
      var rawSlice = text.slice(start, end);
      tokens.push({
        raw: rawSlice,
        norm: normFn(rawSlice),
        start: start,
        end: end
      });
    }

    return tokens;
  }

  /**
   * Matches tokens against pre-compiled markers efficiently
   */
  function matchTokensAgainstMarkers(tokens, compiledList) {
    var matches = [];
    var tIdx = 0;
    while (tIdx < tokens.length) {
      var matched = false;
      for (var m = 0; m < compiledList.length; m++) {
        var markerObj = compiledList[m];
        var reqLen = markerObj.tokenCount;

        if (tIdx + reqLen <= tokens.length) {
          var eq = true;
          for (var k = 0; k < reqLen; k++) {
            if (tokens[tIdx + k].norm !== markerObj.tokens[k]) {
              eq = false;
              break;
            }
          }
          if (eq) {
            matches.push({
              marker: markerObj.marker,
              start: tokens[tIdx].start,
              end: tokens[tIdx + reqLen - 1].end,
              tokenIndex: tIdx,
              tokenCount: reqLen
            });
            tIdx += reqLen;
            matched = true;
            break;
          }
        }
      }
      if (!matched) {
        tIdx++;
      }
    }
    return matches;
  }

  /**
   * Pure Detection Function: BoloCard.corrections.detect(text)
   */
  function detect(text) {
    var defaultRes = {
      type: 'none',
      partKey: null,
      amount: null,
      reason: 'none'
    };

    if (typeof text !== 'string' || text.trim().length === 0 || text.length > 2000) {
      return defaultRes;
    }

    var dict = getDictionary();
    var numbersHelper = getNumbers();

    if (!dict || !numbersHelper) {
      defaultRes.reason = 'dependency_missing';
      return defaultRes;
    }

    compileMarkers(dict);
    var tokens = tokenizeText(text, dict);

    // Fast matching using pre-compiled token patterns
    var repMatches = matchTokensAgainstMarkers(tokens, COMPILED_REPLACE);
    var addMatches = matchTokensAgainstMarkers(tokens, COMPILED_ADD);
    var remMatches = matchTokensAgainstMarkers(tokens, COMPILED_REMOVE);

    var hasReplace = repMatches.length > 0;
    var hasAdd = addMatches.length > 0;
    var hasRemove = remMatches.length > 0;

    var activeCatCount = (hasReplace ? 1 : 0) + (hasAdd ? 1 : 0) + (hasRemove ? 1 : 0);

    // Rule 1: Precedence: if markers of more than one operation appear in one sentence -> do NOTHING
    if (activeCatCount > 1) {
      return {
        type: 'multiple',
        partKey: null,
        amount: null,
        reason: 'multiple_operations'
      };
    }

    if (activeCatCount === 0) {
      return defaultRes;
    }

    // Part detection
    var partsFound = dict.findParts(text);
    var detectedPartKey = (partsFound.length > 0) ? partsFound[0].key : null;

    // Amount extraction
    var allNumbers = numbersHelper.findNumbers(text, { skipAmbiguous: true });

    // 1. OPERATION: REPLACE
    if (hasReplace) {
      var rep = repMatches[repMatches.length - 1];
      var oldAmount = null;
      var newAmount = null;
      var newAmountSpan = null;

      // Classify numbers before and after the final replace marker
      for (var n = 0; n < allNumbers.length; n++) {
        var num = allNumbers[n];
        if (num.end <= rep.start) {
          oldAmount = num.value;
        } else if (num.start >= rep.end) {
          newAmount = num.value;
          newAmountSpan = num;
        }
      }

      // Clarification A1: newAmount MUST follow the marker
      if (newAmount === null) {
        return {
          type: 'replace',
          partKey: detectedPartKey,
          amount: null,
          oldAmount: oldAmount,
          reason: 'no_amount'
        };
      }

      // Check amount plausibility: integer between 10 and 500,000
      if (!Number.isInteger(newAmount) || newAmount < 10 || newAmount > 500000) {
        return {
          type: 'replace',
          partKey: detectedPartKey,
          amount: newAmount,
          oldAmount: oldAmount,
          reason: 'amount_implausible'
        };
      }

      return {
        type: 'replace',
        partKey: detectedPartKey,
        amount: newAmount,
        oldAmount: oldAmount,
        newAmountSpan: newAmountSpan,
        markerSpan: rep,
        reason: null
      };
    }

    // 2. OPERATION: ADD
    if (hasAdd) {
      var addAmount = null;
      var addAmountSpan = null;
      for (var a = 0; a < allNumbers.length; a++) {
        var aNum = allNumbers[a];
        if (addAmount === null) {
          addAmount = aNum.value;
          addAmountSpan = aNum;
        }
      }

      if (detectedPartKey === null) {
        return {
          type: 'add',
          partKey: null,
          amount: addAmount,
          reason: 'unknown_part'
        };
      }

      if (addAmount === null) {
        return {
          type: 'add',
          partKey: detectedPartKey,
          amount: null,
          reason: 'needs_price'
        };
      }

      if (!Number.isInteger(addAmount) || addAmount < 10 || addAmount > 500000) {
        return {
          type: 'add',
          partKey: detectedPartKey,
          amount: addAmount,
          reason: 'amount_implausible'
        };
      }

      return {
        type: 'add',
        partKey: detectedPartKey,
        amount: addAmount,
        amountSpan: addAmountSpan,
        markerSpan: addMatches[0],
        reason: null
      };
    }

    // 3. OPERATION: REMOVE
    if (hasRemove) {
      if (detectedPartKey === null) {
        return {
          type: 'remove',
          partKey: null,
          amount: null,
          reason: 'no_target'
        };
      }

      return {
        type: 'remove',
        partKey: detectedPartKey,
        amount: null,
        markerSpan: remMatches[0],
        reason: null
      };
    }

    return defaultRes;
  }

  /**
   * Helper to find a matching item on a card by partKey or name synonym
   * Satisfies Clarification A3: Match by partKey first; if no item matches,
   * fall back to BoloCard.dictionary.findPartKey(item.name).
   * Also supports generic category matching (e.g. brake_pad matching front_brake_pad).
   */
  function findCardItem(card, targetPartKey, dict) {
    if (!card || !Array.isArray(card.items) || card.items.length === 0) {
      return null;
    }

    var matchingItems = [];

    // 1. Match by partKey or synonym
    for (var i = 0; i < card.items.length; i++) {
      var item = card.items[i];
      if (item.partKey === targetPartKey) {
        matchingItems.push(item);
      } else if (dict && typeof dict.findPartKey === 'function') {
        var derivedKey = dict.findPartKey(item.name);
        if (derivedKey === targetPartKey) {
          matchingItems.push(item);
        }
      }
    }

    // 2. Generic category matching fallback
    if (matchingItems.length === 0 && targetPartKey === 'brake_pad') {
      for (var k = 0; k < card.items.length; k++) {
        var itm = card.items[k];
        if (itm.partKey === 'front_brake_pad' || itm.partKey === 'rear_brake_pad') {
          matchingItems.push(itm);
        }
      }
    }

    if (matchingItems.length > 0) {
      // Return the most recent matching item
      return matchingItems[matchingItems.length - 1];
    }

    return null;
  }

  /**
   * Main Apply Function: BoloCard.corrections.apply(cardId, text, options)
   */
  function apply(cardId, text, options) {
    var store = getStore();
    var dict = getDictionary();

    var failureRes = function (type, reason, msg) {
      return {
        ok: false,
        type: type,
        reason: reason,
        message: msg,
        itemId: null,
        partKey: null,
        name: null,
        oldAmount: null,
        newAmount: null,
        totalBefore: 0,
        totalAfter: 0,
        strike: null
      };
    };

    if (!store) {
      return failureRes('none', 'dependency_missing', 'सुधार समझ नहीं आया, फिर से बोलिए');
    }

    // Resolve card from store
    var card = store.getCardById(cardId);
    if (!card) {
      return failureRes('none', 'no_card', 'कार्ड नहीं मिला');
    }

    var totalBefore = store.computeTotal(card);

    // Run detect
    var det = detect(text);

    // Handle reasons
    if (det.reason === 'multiple_operations') {
      var resMult = failureRes('multiple', 'multiple_operations', 'एक बार में एक ही सुधार बोलिए');
      resMult.totalBefore = totalBefore;
      resMult.totalAfter = totalBefore;
      return resMult;
    }

    if (det.reason === 'unknown_part') {
      var resUnk = failureRes('add', 'unknown_part', 'यह पार्ट पहचान नहीं आया');
      resUnk.totalBefore = totalBefore;
      resUnk.totalAfter = totalBefore;
      return resUnk;
    }

    if (det.reason === 'amount_implausible') {
      var resImp = failureRes(det.type, 'amount_implausible', 'रेट साफ़ नहीं सुना, दोबारा बोलिए');
      resImp.totalBefore = totalBefore;
      resImp.totalAfter = totalBefore;
      return resImp;
    }

    if (det.type === 'none') {
      var resNone = failureRes('none', 'none', 'सुधार समझ नहीं आया, फिर से बोलिए');
      resNone.totalBefore = totalBefore;
      resNone.totalAfter = totalBefore;
      return resNone;
    }

    // 1. APPLY REPLACE
    if (det.type === 'replace') {
      if (det.reason === 'no_amount') {
        var resNoAmt = failureRes('replace', 'no_amount', 'इसका रेट बोलिए');
        resNoAmt.totalBefore = totalBefore;
        resNoAmt.totalAfter = totalBefore;
        return resNoAmt;
      }

      var targetItem = null;

      // Part named in sentence
      if (det.partKey) {
        targetItem = findCardItem(card, det.partKey, dict);
        if (!targetItem) {
          var resNotFound = failureRes('replace', 'not_found', 'यह आइटम कार्ड में नहीं मिला');
          resNotFound.totalBefore = totalBefore;
          resNotFound.totalAfter = totalBefore;
          resNotFound.partKey = det.partKey;
          return resNotFound;
        }
      } else {
        // Fallback to last-touched item
        var lastId = lastTouchedByCardId[card.id] || lastTouchedByCardId[card.jobNo];
        if (lastId) {
          for (var j = 0; j < card.items.length; j++) {
            if (card.items[j].id === lastId) {
              targetItem = card.items[j];
              break;
            }
          }
        }
        if (!targetItem && card.items.length > 0) {
          targetItem = card.items[card.items.length - 1];
        }
        if (!targetItem) {
          var resEmpty = failureRes('replace', 'not_found', 'यह आइटम कार्ड में नहीं मिला');
          resEmpty.totalBefore = totalBefore;
          resEmpty.totalAfter = totalBefore;
          return resEmpty;
        }
      }

      var oldAmt = targetItem.amount;
      var newAmt = det.amount;

      // Update store
      store.updateItem(card.id, targetItem.id, { amount: newAmt, lowConfidence: false });
      lastTouchedByCardId[card.id] = targetItem.id;
      lastTouchedByCardId[card.jobNo] = targetItem.id;

      var updatedCard = store.getCardById(card.id);
      var totalAfter = store.computeTotal(updatedCard);

      var strikeInfo = {
        type: 'replace',
        partKey: targetItem.partKey,
        name: targetItem.name,
        oldAmount: det.oldAmount !== null ? det.oldAmount : oldAmt,
        newAmount: newAmt
      };

      return {
        ok: true,
        type: 'replace',
        reason: null,
        message: 'रेट बदलकर ₹' + newAmt + ' किया',
        itemId: targetItem.id,
        partKey: targetItem.partKey,
        name: targetItem.name,
        oldAmount: oldAmt,
        newAmount: newAmt,
        totalBefore: totalBefore,
        totalAfter: totalAfter,
        strike: strikeInfo
      };
    }

    // 2. APPLY ADD
    if (det.type === 'add') {
      if (det.reason === 'needs_price') {
        var resNeed = failureRes('add', 'needs_price', 'इसका रेट बोलिए');
        resNeed.totalBefore = totalBefore;
        resNeed.totalAfter = totalBefore;
        resNeed.partKey = det.partKey;
        return resNeed;
      }

      // Check if already on card
      var existingItem = findCardItem(card, det.partKey, dict);
      if (existingItem) {
        var resExist = failureRes('add', 'already_exists', 'यह पहले से कार्ड में है। रेट बदलना हो तो नहीं रुको बोलिए');
        resExist.totalBefore = totalBefore;
        resExist.totalAfter = totalBefore;
        resExist.partKey = det.partKey;
        resExist.name = existingItem.name;
        return resExist;
      }

      var partDef = dict ? dict.getPart(det.partKey) : null;
      var partName = partDef ? partDef.nameHi : det.partKey;
      var partBadge = partDef ? partDef.badge : 'general';

      var newItemObj = {
        name: partName,
        amount: det.amount,
        partKey: det.partKey,
        badge: partBadge,
        approval: 'approved',
        lowConfidence: false
      };

      var added = store.addItem(card.id, newItemObj);
      if (!added) {
        return failureRes('add', 'store_error', 'सुधार समझ नहीं आया, फिर से बोलिए');
      }

      lastTouchedByCardId[card.id] = added.id;
      lastTouchedByCardId[card.jobNo] = added.id;

      var updatedCardAdd = store.getCardById(card.id);
      var totalAfterAdd = store.computeTotal(updatedCardAdd);

      return {
        ok: true,
        type: 'add',
        reason: null,
        message: 'जोड़ दिया: ' + partName + ' ₹' + det.amount,
        itemId: added.id,
        partKey: det.partKey,
        name: partName,
        oldAmount: null,
        newAmount: det.amount,
        totalBefore: totalBefore,
        totalAfter: totalAfterAdd,
        strike: null
      };
    }

    // 3. APPLY REMOVE
    if (det.type === 'remove') {
      if (det.reason === 'no_target') {
        var resNoTarget = failureRes('remove', 'no_target', 'कौन सा आइटम हटाना है, बताइए');
        resNoTarget.totalBefore = totalBefore;
        resNoTarget.totalAfter = totalBefore;
        return resNoTarget;
      }

      var remItem = findCardItem(card, det.partKey, dict);
      if (!remItem) {
        var resNotFoundRem = failureRes('remove', 'not_found', 'यह आइटम कार्ड में नहीं मिला');
        resNotFoundRem.totalBefore = totalBefore;
        resNotFoundRem.totalAfter = totalBefore;
        resNotFoundRem.partKey = det.partKey;
        return resNotFoundRem;
      }

      var remId = remItem.id;
      var remName = remItem.name;
      var remAmount = remItem.amount;

      store.removeItem(card.id, remId);

      if (lastTouchedByCardId[card.id] === remId) {
        delete lastTouchedByCardId[card.id];
      }
      if (lastTouchedByCardId[card.jobNo] === remId) {
        delete lastTouchedByCardId[card.jobNo];
      }

      var updatedCardRem = store.getCardById(card.id);
      var totalAfterRem = store.computeTotal(updatedCardRem);

      var strikeRemove = {
        type: 'remove',
        partKey: det.partKey,
        name: remName,
        amount: remAmount
      };

      return {
        ok: true,
        type: 'remove',
        reason: null,
        message: 'हटा दिया: ' + remName,
        itemId: remId,
        partKey: det.partKey,
        name: remName,
        oldAmount: remAmount,
        newAmount: null,
        totalBefore: totalBefore,
        totalAfter: totalAfterRem,
        strike: strikeRemove
      };
    }

    return defaultRes;
  }

  /**
   * Strike-Through: buildTranscriptSegments(transcriptText, result)
   * Invariant: segments.map(s => s.text).join('') === transcriptText.
   */
  function buildTranscriptSegments(transcriptText, result) {
    if (typeof transcriptText !== 'string' || transcriptText.length === 0) {
      return [];
    }

    var defaultSegments = [{ text: transcriptText, struck: false }];

    if (!result || !result.ok || !result.strike) {
      return defaultSegments;
    }

    try {
      var dict = getDictionary();
      var numbersHelper = getNumbers();
      var strike = result.strike;

      var strikeStart = -1;
      var strikeEnd = -1;

      if (strike.type === 'replace') {
        var targetPartKey = strike.partKey;
        var oldAmt = strike.oldAmount;

        // Search for part spans in transcriptText
        var partsInText = dict ? dict.findParts(transcriptText) : [];
        var matchingPart = null;
        for (var p = 0; p < partsInText.length; p++) {
          if (partsInText[p].key === targetPartKey ||
              (targetPartKey === 'front_brake_pad' && partsInText[p].key === 'brake_pad') ||
              (targetPartKey === 'brake_pad' && partsInText[p].key === 'front_brake_pad')) {
            matchingPart = partsInText[p];
            break;
          }
        }

        var numbersInText = numbersHelper ? numbersHelper.findNumbers(transcriptText, { skipAmbiguous: true }) : [];

        if (matchingPart) {
          var bestNum = null;
          var bestDist = Infinity;
          for (var ni = 0; ni < numbersInText.length; ni++) {
            var nCand = numbersInText[ni];
            if (nCand.value === oldAmt) {
              var dist = Math.abs(nCand.start - matchingPart.end);
              if (dist < bestDist) {
                bestDist = dist;
                bestNum = nCand;
              }
            }
          }
          if (bestNum) {
            strikeStart = bestNum.start;
            strikeEnd = bestNum.end;
          }
        } else if (oldAmt !== null) {
          var strikeSpans = [];
          var lastNewIdx = -1;
          for (var nl = numbersInText.length - 1; nl >= 0; nl--) {
            if (numbersInText[nl].value !== oldAmt) {
              lastNewIdx = nl;
              break;
            }
          }
          for (var nj = 0; nj < numbersInText.length; nj++) {
            if (lastNewIdx >= 0 && nj >= lastNewIdx) {
              break;
            }
            if (numbersInText[nj].value === oldAmt) {
              strikeSpans.push({ start: numbersInText[nj].start, end: numbersInText[nj].end });
            }
          }
          if (strikeSpans.length === 1) {
            strikeStart = strikeSpans[0].start;
            strikeEnd = strikeSpans[0].end;
          } else if (strikeSpans.length > 1) {
            var multiSegs = [];
            var cursor = 0;
            for (var ss = 0; ss < strikeSpans.length; ss++) {
              var sp = strikeSpans[ss];
              if (sp.start > cursor) {
                multiSegs.push({ text: transcriptText.slice(cursor, sp.start), struck: false });
              }
              multiSegs.push({ text: transcriptText.slice(sp.start, sp.end), struck: true });
              cursor = sp.end;
            }
            if (cursor < transcriptText.length) {
              multiSegs.push({ text: transcriptText.slice(cursor), struck: false });
            }
            return multiSegs;
          }
        }
      } else if (strike.type === 'remove') {
        var remPartKey = strike.partKey;
        var partsRem = dict ? dict.findParts(transcriptText) : [];
        var partHit = null;
        for (var pr = 0; pr < partsRem.length; pr++) {
          if (partsRem[pr].key === remPartKey ||
              (remPartKey === 'front_brake_pad' && partsRem[pr].key === 'brake_pad') ||
              (remPartKey === 'brake_pad' && partsRem[pr].key === 'front_brake_pad')) {
            partHit = partsRem[pr];
            break;
          }
        }

        if (partHit) {
          strikeStart = partHit.start;
          strikeEnd = partHit.end;

          var numsAfter = numbersHelper ? numbersHelper.findNumbers(transcriptText.slice(partHit.end), { skipAmbiguous: true }) : [];
          if (numsAfter.length > 0) {
            var firstNum = numsAfter[0];
            var gap = transcriptText.slice(partHit.end, partHit.end + firstNum.start);
            if (/^\s*(रुपये|रुपए|rupaye|rupees|rs|₹)?\s*$/i.test(gap)) {
              strikeEnd = partHit.end + firstNum.end;
            }
          }

          var postSlice = transcriptText.slice(strikeEnd);
          var mRup = postSlice.match(/^\s*(रुपये|रुपए|rupaye|rupees|rs|₹)/i);
          if (mRup) {
            strikeEnd += mRup[0].length;
          }
        }
      }

      if (strikeStart >= 0 && strikeEnd > strikeStart && strikeEnd <= transcriptText.length) {
        var segments = [];
        if (strikeStart > 0) {
          segments.push({
            text: transcriptText.slice(0, strikeStart),
            struck: false
          });
        }
        segments.push({
          text: transcriptText.slice(strikeStart, strikeEnd),
          struck: true
        });
        if (strikeEnd < transcriptText.length) {
          segments.push({
            text: transcriptText.slice(strikeEnd),
            struck: false
          });
        }
        return segments;
      }
    } catch (e) {
      return defaultSegments;
    }

    return defaultSegments;
  }

  /**
   * DOM Renderer: BoloCard.corrections.renderTranscript(containerEl, segments)
   * Clears with replaceChildren(), renders spans with textContent. Zero innerHTML.
   */
  function renderTranscript(containerEl, segments) {
    if (!containerEl || typeof containerEl.replaceChildren !== 'function') {
      return;
    }

    containerEl.replaceChildren();

    if (!Array.isArray(segments) || segments.length === 0) {
      return;
    }

    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i];
      var span = document.createElement('span');
      span.textContent = seg.text;
      if (seg.struck) {
        span.className = 'struck';
      }
      containerEl.appendChild(span);
    }
  }

  // Public API
  var corrections = {
    detect: detect,
    apply: apply,
    buildTranscriptSegments: buildTranscriptSegments,
    renderTranscript: renderTranscript,
    clearLastTouched: clearLastTouched
  };

  root.BoloCard.corrections = corrections;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = corrections;
  }
})();
