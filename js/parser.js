/**
 * BoloCard - Main Voice Command Parser
 * Pure functional parser: text -> structured job-card data object.
 * Zero DOM, zero network, zero client storage, zero external dependencies.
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

  // Model Table: canonical name, vehicle type (2W/4W), synonyms
  var RAW_MODELS = [
    { canonical: 'Activa 6G', type: '2W', synonyms: ['activa 6g', 'activa 6 g', 'एक्टिवा 6g', 'एक्टिवा 6जी', 'एक्टिवा 6 जी'] },
    { canonical: 'Activa', type: '2W', synonyms: ['activa', 'एक्टिवा'] },
    { canonical: 'Splendor Plus', type: '2W', synonyms: ['splendor plus', 'स्प्लेंडर प्लस'] },
    { canonical: 'Splendor', type: '2W', synonyms: ['splendor', 'स्प्लेंडर'] },
    { canonical: 'HF Deluxe', type: '2W', synonyms: ['hf deluxe', 'एचएफ डीलक्स'] },
    { canonical: 'Passion Pro', type: '2W', synonyms: ['passion pro', 'पैशन प्रो'] },
    { canonical: 'Glamour', type: '2W', synonyms: ['glamour', 'ग्लैमर'] },
    { canonical: 'Platina', type: '2W', synonyms: ['platina', 'प्लेटिना'] },
    { canonical: 'CT 100', type: '2W', synonyms: ['ct 100', 'ct100', 'सीटी 100'] },
    { canonical: 'Pulsar', type: '2W', synonyms: ['pulsar', 'पल्सर'] },
    { canonical: 'Apache', type: '2W', synonyms: ['apache', 'अपाचे'] },
    { canonical: 'Shine', type: '2W', synonyms: ['shine', 'शाइन'] },
    { canonical: 'Unicorn', type: '2W', synonyms: ['unicorn', 'यूनिकॉर्न'] },
    { canonical: 'Jupiter', type: '2W', synonyms: ['jupiter', 'जुपिटर'] },
    { canonical: 'Access 125', type: '2W', synonyms: ['access 125', 'एक्सेस 125'] },
    { canonical: 'Maestro', type: '2W', synonyms: ['maestro', 'मेस्ट्रो'] },
    { canonical: 'Dio', type: '2W', synonyms: ['dio', 'डियो'] },
    { canonical: 'Pleasure', type: '2W', synonyms: ['pleasure', 'प्लेज़र', 'प्लेजर'] },
    { canonical: 'Fascino', type: '2W', synonyms: ['fascino', 'फैसिनो'] },
    { canonical: 'Bullet', type: '2W', synonyms: ['bullet', 'बुलेट'] },
    { canonical: 'Classic 350', type: '2W', synonyms: ['classic 350', 'क्लासिक 350'] },
    { canonical: 'Meteor', type: '2W', synonyms: ['meteor', 'मीटियोर'] },
    { canonical: 'Himalayan', type: '2W', synonyms: ['himalayan', 'हिमालयन'] },
    { canonical: 'FZ', type: '2W', synonyms: ['fz', 'एफजेड'] },
    { canonical: 'R15', type: '2W', synonyms: ['r15', 'आर15'] },
    { canonical: 'Duke', type: '2W', synonyms: ['duke', 'ड्यूक'] },
    { canonical: 'Swift', type: '4W', synonyms: ['swift', 'स्विफ्ट'] },
    { canonical: 'Alto', type: '4W', synonyms: ['alto', 'ऑल्टो'] },
    { canonical: 'WagonR', type: '4W', synonyms: ['wagonr', 'wagon r', 'वैगनआर', 'वैगन आर'] },
    { canonical: 'Baleno', type: '4W', synonyms: ['baleno', 'बलेनो'] },
    { canonical: 'Dzire', type: '4W', synonyms: ['dzire', 'डिज़ायर', 'डिजायर'] },
    { canonical: 'Ertiga', type: '4W', synonyms: ['ertiga', 'अर्टिगा', 'एर्टिगा'] },
    { canonical: 'Brezza', type: '4W', synonyms: ['brezza', 'ब्रेज़ा', 'ब्रेजा'] },
    { canonical: 'Eeco', type: '4W', synonyms: ['eeco', 'ईको'] },
    { canonical: 'i10', type: '4W', synonyms: ['i10', 'आई10'] },
    { canonical: 'i20', type: '4W', synonyms: ['i20', 'आई20'] },
    { canonical: 'Creta', type: '4W', synonyms: ['creta', 'क्रेटा'] },
    { canonical: 'Venue', type: '4W', synonyms: ['venue', 'वेन्यू'] },
    { canonical: 'Verna', type: '4W', synonyms: ['verna', 'वरना'] },
    { canonical: 'Innova', type: '4W', synonyms: ['innova', 'इनोवा'] },
    { canonical: 'Fortuner', type: '4W', synonyms: ['fortuner', 'फॉर्च्यूनर'] },
    { canonical: 'Bolero', type: '4W', synonyms: ['bolero', 'बोलेरो'] },
    { canonical: 'Scorpio', type: '4W', synonyms: ['scorpio', 'स्कॉर्पियो'] },
    { canonical: 'Thar', type: '4W', synonyms: ['thar', 'थार'] },
    { canonical: 'Nexon', type: '4W', synonyms: ['nexon', 'नेक्सॉन'] },
    { canonical: 'Tiago', type: '4W', synonyms: ['tiago', 'टियागो'] },
    { canonical: 'Seltos', type: '4W', synonyms: ['seltos', 'सेल्टोस'] },
    { canonical: 'Amaze', type: '4W', synonyms: ['amaze', 'अमेज़', 'अमेज'] }
  ];

  // Pre-compiled models list for token matching
  var COMPILED_MODELS = [];

  function compileModels(dict) {
    if (COMPILED_MODELS.length > 0) {
      return;
    }
    var normFn = dict ? dict.normalize : function (s) { return s.toLowerCase().trim(); };
    for (var i = 0; i < RAW_MODELS.length; i++) {
      var m = RAW_MODELS[i];
      for (var j = 0; j < m.synonyms.length; j++) {
        var syn = m.synonyms[j];
        var normSyn = normFn(syn);
        var tokens = normSyn.split(' ');
        COMPILED_MODELS.push({
          canonical: m.canonical,
          type: m.type,
          tokens: tokens,
          tokenCount: tokens.length,
          charLength: normSyn.length
        });
      }
    }
    // Sort: longest token count first, then character length
    COMPILED_MODELS.sort(function (a, b) {
      if (b.tokenCount !== a.tokenCount) {
        return b.tokenCount - a.tokenCount;
      }
      return b.charLength - a.charLength;
    });
  }

  // Brands recognized near part names (case-insensitive Roman)
  var KNOWN_BRANDS = [
    'Castrol', 'Servo', 'Shell', 'Motul', 'Valvoline',
    'Gulf', 'Veedol', 'NGK', 'Bosch', 'Exide', 'Amaron',
    'MRF', 'CEAT', 'Apollo'
  ];

  var VEHICLE_KEYWORDS = [
    'गाड़ी', 'गाडी', 'नंबर', 'number', 'no', 'gaadi', 'gadi',
    'vehicle', 'वाहन', 'बाइक', 'bike', 'car', 'कार', 'स्कूटर', 'scooter'
  ];

  var STOP_WORDS_MODEL = [
    'नंबर', 'number', 'no', 'कस्टमर', 'customer', 'ग्राहक', 'नाम', 'name'
  ];

  var STOP_WORDS_CUSTOMER = [
    'गाड़ी', 'गाडी', 'नंबर', 'number', 'gaadi', 'vehicle', 'कस्टमर', 'customer'
  ];

  var DAY_PART_WORDS = [
    'सुबह', 'दोपहर', 'शाम', 'रात', 'आज', 'कल', 'परसों',
    'subah', 'dopahar', 'shaam', 'raat', 'aaj', 'kal', 'parso'
  ];

  /**
   * Checks if character is a token delimiter
   */
  function isTokenDelim(c) {
    return /\s/.test(c) || c === '-' || c === '।' || c === '॥' || c === ',' ||
           c === ';' || c === ':' || c === '.' || c === '/' || c === '!' ||
           c === '?' || c === '(' || c === ')' || c === '[' || c === ']' ||
           c === '{' || c === '}' || c === '"' || c === '\'' || c === '“' ||
           c === '”' || c === '‘' || c === '’';
  }

  function isDigitChar(c) {
    var code = c.charCodeAt(0);
    return (code >= 48 && code <= 57) || (code >= 2406 && code <= 2415);
  }

  /**
   * Tokenize text into words, preserving exact character indices.
   * Full stop between two digits is NOT a separator.
   */
  function tokenizeText(text, dict) {
    var tokens = [];
    var i = 0;
    var len = text.length;
    var normFn = dict ? dict.normalize : function (s) { return s.toLowerCase().trim(); };

    while (i < len) {
      while (i < len) {
        var c = text.charAt(i);
        if ((c === '.' || c === ',') && i > 0 && i + 1 < len && isDigitChar(text.charAt(i - 1)) && isDigitChar(text.charAt(i + 1))) {
          break;
        }
        if (!isTokenDelim(c)) {
          break;
        }
        i++;
      }
      if (i >= len) {
        break;
      }

      var start = i;
      while (i < len) {
        var ch = text.charAt(i);
        if ((ch === '.' || ch === ',') && i > 0 && i + 1 < len && isDigitChar(text.charAt(i - 1)) && isDigitChar(text.charAt(i + 1))) {
          i++;
          continue;
        }
        if (isTokenDelim(ch)) {
          break;
        }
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
   * Splits text into clauses at comma, danda, semicolon, newline, ?, !, and full stop (except decimal).
   */
  function splitClauses(text, tokens) {
    var clauses = [];
    var i = 0;
    var len = text.length;
    var clauseStart = 0;

    var isClauseSep = function (idx) {
      var c = text.charAt(idx);
      if (c === '।' || c === '॥' || c === ';' || c === '\n' ||
          c === '\r' || c === '?' || c === '!') {
        return true;
      }
      if (c === ',' || c === '.') {
        if (idx > 0 && idx + 1 < len && isDigitChar(text.charAt(idx - 1)) && isDigitChar(text.charAt(idx + 1))) {
          return false;
        }
        return true;
      }
      return false;
    };

    while (i < len) {
      if (isClauseSep(i)) {
        if (i > clauseStart) {
          clauses.push({
            start: clauseStart,
            end: i,
            text: text.slice(clauseStart, i)
          });
        }
        while (i < len && isClauseSep(i)) {
          i++;
        }
        clauseStart = i;
      } else {
        i++;
      }
    }

    if (clauseStart < len) {
      clauses.push({
        start: clauseStart,
        end: len,
        text: text.slice(clauseStart, len)
      });
    }

    // Attach tokens to clauses
    for (var cIdx = 0; cIdx < clauses.length; cIdx++) {
      var cl = clauses[cIdx];
      cl.tokens = [];
      for (var tIdx = 0; tIdx < tokens.length; tIdx++) {
        var t = tokens[tIdx];
        if (t.start >= cl.start && t.end <= cl.end) {
          cl.tokens.push(t);
        }
      }
    }

    return clauses;
  }

  /**
   * Helper to check if a range [start, end] overlaps with any mask span in list
   */
  function isOverlapping(start, end, maskList) {
    for (var m = 0; m < maskList.length; m++) {
      var mask = maskList[m];
      if (start < mask.end && end > mask.start) {
        return true;
      }
    }
    return false;
  }

  /**
   * Normalize full vehicle number string to "CG 04 MX 4521" format
   */
  function normalizeVehicleNumber(text) {
    if (typeof text !== 'string') {
      return null;
    }
    var cleaned = text.trim();
    var match = cleaned.match(/^([A-Za-z]{2})[\s\-]?([0-9]{1,2})[\s\-]?([A-Za-z]{1,3})[\s\-]?([0-9]{4})$/);
    if (!match) {
      return null;
    }
    var state = match[1].toUpperCase();
    var district = match[2];
    if (district.length === 1) {
      district = '0' + district;
    }
    var series = match[3].toUpperCase();
    var num = match[4];
    return state + ' ' + district + ' ' + series + ' ' + num;
  }

  /**
   * Rule 1 & 2: Vehicle Number Extraction (Full plate or Last-4)
   */
  function extractVehicleNumber(text, tokens, numbersHelper, dictHelper) {
    var result = {
      vehicleNumber: null,
      vehicleLast4: null,
      vehicleNumberKind: null,
      start: -1,
      end: -1
    };

    if (typeof text !== 'string' || text.length === 0) {
      return result;
    }

    var normFn = dictHelper ? dictHelper.normalize : function (s) { return s.toLowerCase().trim(); };

    // 1. Search for Full Plate
    var fullRegex = /([A-Za-z]{2})[\s\-]?([0-9]{1,2})[\s\-]?([A-Za-z]{1,3})[\s\-]?([0-9]{4})/g;
    var m;
    while ((m = fullRegex.exec(text)) !== null) {
      var start = m.index;
      var end = start + m[0].length;

      // Manual boundary check: character before start and after end must not be Roman letter or digit
      var prevChar = (start > 0) ? text.charAt(start - 1) : ' ';
      var nextChar = (end < text.length) ? text.charAt(end) : ' ';
      var isAlphanumeric = function (c) {
        var code = c.charCodeAt(0);
        return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
      };

      if (!isAlphanumeric(prevChar) && !isAlphanumeric(nextChar)) {
        var state = m[1].toUpperCase();
        var district = m[2];
        if (district.length === 1) {
          district = '0' + district;
        }
        var series = m[3].toUpperCase();
        var num = m[4];

        result.vehicleNumber = state + ' ' + district + ' ' + series + ' ' + num;
        result.vehicleLast4 = num;
        result.vehicleNumberKind = 'full';
        result.start = start;
        result.end = end;
        return result;
      }
    }

    // 2. Fallback: Search for Last-4 Only
    for (var i = 0; i < tokens.length; i++) {
      var tok = tokens[i];
      var asciiDigits = numbersHelper ? numbersHelper.toAsciiDigits(tok.raw) : tok.raw;

      if (/^[0-9]{4}$/.test(asciiDigits)) {
        var isLast4 = false;

        // Check preceding token (or token before that)
        if (i > 0) {
          var prev1Norm = normFn(tokens[i - 1].raw);
          for (var k = 0; k < VEHICLE_KEYWORDS.length; k++) {
            if (prev1Norm === normFn(VEHICLE_KEYWORDS[k])) {
              isLast4 = true;
              break;
            }
          }
        }
        if (!isLast4 && i > 1) {
          var prev2Norm = normFn(tokens[i - 2].raw);
          for (var k2 = 0; k2 < VEHICLE_KEYWORDS.length; k2++) {
            if (prev2Norm === normFn(VEHICLE_KEYWORDS[k2])) {
              isLast4 = true;
              break;
            }
          }
        }

        // Check following token
        if (!isLast4 && i + 1 < tokens.length) {
          var nextNorm = tokens[i + 1].norm;
          if (nextNorm === normFn('गाड़ी') || nextNorm === normFn('गाडी') || nextNorm === normFn('gaadi')) {
            isLast4 = true;
          }
        }

        if (isLast4) {
          result.vehicleNumber = null;
          result.vehicleLast4 = asciiDigits;
          result.vehicleNumberKind = 'last4';
          result.start = tok.start;
          result.end = tok.end;
          return result;
        }
      }
    }

    return result;
  }

  /**
   * Rule 3: Vehicle Model Extraction
   */
  function extractVehicleModel(text, tokens, dictHelper, maskedSpans) {
    var result = {
      vehicleModel: null,
      vehicleType: null,
      start: -1,
      end: -1,
      tokenSpans: []
    };

    if (typeof text !== 'string' || text.length === 0) {
      return result;
    }

    compileModels(dictHelper);
    var normFn = dictHelper ? dictHelper.normalize : function (s) { return s.toLowerCase().trim(); };

    // 1. Try table match (longest match first)
    for (var i = 0; i < tokens.length; i++) {
      if (isOverlapping(tokens[i].start, tokens[i].end, maskedSpans)) {
        continue;
      }

      for (var mIdx = 0; mIdx < COMPILED_MODELS.length; mIdx++) {
        var model = COMPILED_MODELS[mIdx];
        var reqLen = model.tokenCount;

        if (i + reqLen <= tokens.length) {
          var match = true;
          var modelTokens = [];
          for (var k = 0; k < reqLen; k++) {
            var tok = tokens[i + k];
            if (isOverlapping(tok.start, tok.end, maskedSpans) || tok.norm !== model.tokens[k]) {
              match = false;
              break;
            }
            modelTokens.push({ start: tok.start, end: tok.end });
          }

          if (match) {
            result.vehicleModel = model.canonical;
            result.vehicleType = model.type;
            result.start = tokens[i].start;
            result.end = tokens[i + reqLen - 1].end;
            result.tokenSpans = modelTokens;
            return result;
          }
        }
      }
    }

    // 2. Fallback: tokens right after गाड़ी/गाडी/gaadi/gadi/vehicle in the same clause
    for (var tIdx = 0; tIdx < tokens.length; tIdx++) {
      var tNorm = tokens[tIdx].norm;
      if (tNorm === normFn('गाड़ी') || tNorm === normFn('गाडी') || tNorm === normFn('gaadi') || tNorm === normFn('gadi') || tNorm === normFn('vehicle')) {
        var collected = [];
        var curr = tIdx + 1;
        while (curr < tokens.length && collected.length < 3) {
          var cand = tokens[curr];
          if (isOverlapping(cand.start, cand.end, maskedSpans)) {
            break;
          }
          // Stop at digits-only token
          if (/^[0-9]+$/.test(cand.raw)) {
            break;
          }
          // Stop at stop words
          var isStop = false;
          for (var s = 0; s < STOP_WORDS_MODEL.length; s++) {
            if (cand.norm === normFn(STOP_WORDS_MODEL[s])) {
              isStop = true;
              break;
            }
          }
          if (isStop) {
            break;
          }
          // Stop at part match
          if (dictHelper && dictHelper.findPartKey(cand.raw)) {
            break;
          }

          collected.push(cand);
          curr++;
        }

        if (collected.length > 0) {
          var rawJoined = text.slice(collected[0].start, collected[collected.length - 1].end);
          result.vehicleModel = rawJoined;
          result.vehicleType = null;
          result.start = collected[0].start;
          result.end = collected[collected.length - 1].end;
          result.tokenSpans = collected.map(function (cTok) { return { start: cTok.start, end: cTok.end }; });
          return result;
        }
      }
    }

    return result;
  }

  var EXTRA_NON_NAME_WORDS = [
    'ये', 'यह', 'वह', 'वो', 'आज', 'कल', 'अभी', 'नया', 'नई', 'पुराना', 'कार्ड', 'जॉब',
    'बिल', 'पेमेंट', 'पेंडिंग', 'बाकी', 'उधार', 'रुपये', 'रुपए', 'पैसे', 'लड़का', 'लड़की',
    'आदमी', 'नाम', 'का', 'की', 'के', 'ने', 'को', 'से', 'में', 'पर', 'है', 'हैं', 'था', 'थे',
    'कर', 'करो', 'किया', 'दो', 'दिया', 'दिए', 'दिऐ', 'मिला', 'मिले', 'जमा', 'काट', 'माइनस',
    'क्लियर', 'हटा', 'जोड़ो', 'बनाओ', 'अपडेट', 'तैयार', 'रेडी', 'डिलीवर', 'नहीं', 'सॉरी',
    'ye', 'yeh', 'woh', 'wo', 'aaj', 'kal', 'abhi', 'naya', 'new', 'card', 'job', 'bill',
    'payment', 'pending', 'baaki', 'baki', 'udhar', 'rupaye', 'rupees', 'rs', 'ladka', 'naam',
    'ka', 'ki', 'ke', 'ne', 'ko', 'se', 'me', 'mein', 'par', 'hai', 'hain', 'tha', 'kar',
    'karo', 'kiya', 'chuka', 'do', 'diya', 'diye', 'de', 'mila', 'jama', 'kaat', 'minus',
    'clear', 'hatao', 'jodo', 'banao', 'update', 'ready', 'taiyar', 'deliver', 'delivered',
    'nahi', 'sorry', 'please', 'advance', 'pay', 'paid', 'gaadi', 'gadi', 'bike', 'car',
    'scooty', 'scooter', 'vehicle', 'service', 'oil', 'change', 'repair', 'charge', 'work',
    'cash', 'कैश', 'online', 'ऑनलाइन', 'upi', 'me', 'मुझे', 'mujhe', 'from', 'से', 'se',
    'gave', 'received', 'receive', 'रिसीव', 'gaya', 'gaye', 'gayi', 'गया', 'गए', 'गई', 'ho', 'हो'
  ];

  function isNonNameToken(cand, text, tokens, idx, dictHelper, maskedSpans, normFn) {
    if (!cand || !cand.raw) {
      return true;
    }
    if (isOverlapping(cand.start, cand.end, maskedSpans)) {
      return true;
    }
    if (/[0-9]/.test(cand.raw)) {
      return true;
    }
    var numbersHelper = getNumbers();
    if (numbersHelper) {
      var nums = numbersHelper.findNumbers(cand.raw, { skipAmbiguous: false });
      if (nums && nums.length > 0) {
        return true;
      }
    }
    for (var s = 0; s < STOP_WORDS_CUSTOMER.length; s++) {
      if (cand.norm === normFn(STOP_WORDS_CUSTOMER[s])) {
        return true;
      }
    }
    for (var e = 0; e < EXTRA_NON_NAME_WORDS.length; e++) {
      if (cand.norm === normFn(EXTRA_NON_NAME_WORDS[e])) {
        return true;
      }
    }
    compileModels(dictHelper);
    for (var m = 0; m < COMPILED_MODELS.length; m++) {
      var modelTok = COMPILED_MODELS[m].tokens[0];
      if (modelTok && cand.norm === modelTok) {
        return true;
      }
    }
    if (dictHelper) {
      var partsHere = dictHelper.findParts(text.slice(cand.start));
      if (partsHere.length > 0 && partsHere[0].start === 0) {
        return true;
      }
    }
    return false;
  }

  /**
   * Rule 4: Customer Name Extraction
   */
  function extractCustomerName(text, tokens, dictHelper, maskedSpans) {
    var result = {
      customerName: null,
      start: -1,
      end: -1,
      tokenSpans: []
    };

    if (typeof text !== 'string' || text.length === 0) {
      return result;
    }

    var normFn = dictHelper ? dictHelper.normalize : function (s) { return s.toLowerCase().trim(); };

    // 1. Explicit customer keyword: कस्टमर / customer / ग्राहक
    for (var i = 0; i < tokens.length; i++) {
      var tokNorm = tokens[i].norm;
      if (tokNorm === normFn('कस्टमर') || tokNorm === normFn('customer') || tokNorm === normFn('ग्राहक')) {
        var startIdx = i + 1;
        if (startIdx < tokens.length && (tokens[startIdx].norm === normFn('नाम') || tokens[startIdx].norm === normFn('name'))) {
          startIdx++;
        }

        var collected = [];
        var curr = startIdx;
        while (curr < tokens.length && collected.length < 3) {
          var cand = tokens[curr];
          if (isNonNameToken(cand, text, tokens, curr, dictHelper, maskedSpans, normFn)) {
            break;
          }
          collected.push(cand);
          curr++;
        }

        if (collected.length > 0) {
          result.customerName = text.slice(collected[0].start, collected[collected.length - 1].end).trim();
          result.start = collected[0].start;
          result.end = collected[collected.length - 1].end;
          result.tokenSpans = collected.map(function (cTok) { return { start: cTok.start, end: cTok.end }; });
          return result;
        }
      }
    }

    // 2. Natural Hindi/Hinglish pattern: "<Name> naam ka..." / "<Name> नाम का..."
    var naamNorm = normFn('नाम');
    var naamEnNorm = normFn('naam');
    for (var nIdx = 1; nIdx < tokens.length; nIdx++) {
      if (tokens[nIdx].norm === naamNorm || tokens[nIdx].norm === naamEnNorm) {
        var nameStart = Math.max(0, nIdx - 2);
        var collectedNaam = [];
        for (var k = nIdx - 1; k >= nameStart; k--) {
          if (isNonNameToken(tokens[k], text, tokens, k, dictHelper, maskedSpans, normFn)) {
            break;
          }
          collectedNaam.unshift(tokens[k]);
        }
        if (collectedNaam.length > 0) {
          result.customerName = text.slice(collectedNaam[0].start, collectedNaam[collectedNaam.length - 1].end).trim();
          result.start = collectedNaam[0].start;
          result.end = collectedNaam[collectedNaam.length - 1].end;
          result.tokenSpans = collectedNaam.map(function (cTok) { return { start: cTok.start, end: cTok.end }; });
          return result;
        }
      }
    }

    // 3. Natural customer subject before ne/se/ka/ki/ke/paid/gave/number (e.g. "Rohit ne 300...", "Raju se 600...", "Raju gave me 600")
    var subjectMarkers = {
      'ने': true, 'से': true, 'का': true, 'की': true, 'के': true, 'को': true,
      'ne': true, 'se': true, 'ka': true, 'ki': true, 'ke': true, 'ko': true,
      'paid': true, 'gave': true
    };
    var yeMarkers = { 'ये': true, 'यह': true, 'ye': true, 'yeh': true };
    var scanStart = (tokens.length > 1 && yeMarkers[tokens[0].norm]) ? 1 : 0;

    if (tokens.length > scanStart + 1) {
      var firstCand = tokens[scanStart];
      var secondTok = tokens[scanStart + 1];
      var secondIsMarker = Boolean(subjectMarkers[secondTok.norm]);
      var secondIsAmountWithPay = /^[0-9]+$/.test(secondTok.raw) && /\b(pay|paid|diye|diya|baaki|baki|pending|mil|cash|online)\b/i.test(text);

      if (!isNonNameToken(firstCand, text, tokens, scanStart, dictHelper, maskedSpans, normFn) &&
          (secondIsMarker || secondIsAmountWithPay)) {
        result.customerName = firstCand.raw.trim();
        result.start = firstCand.start;
        result.end = firstCand.end;
        result.tokenSpans = [{ start: firstCand.start, end: firstCand.end }];
        return result;
      }

      // Two-word name before marker (e.g. "Rajesh Verma ne 300 diya")
      if (tokens.length > scanStart + 2 && subjectMarkers[tokens[scanStart + 2].norm]) {
        var c1 = tokens[scanStart];
        var c2 = tokens[scanStart + 1];
        if (!isNonNameToken(c1, text, tokens, scanStart, dictHelper, maskedSpans, normFn) &&
            !isNonNameToken(c2, text, tokens, scanStart + 1, dictHelper, maskedSpans, normFn)) {
          result.customerName = text.slice(c1.start, c2.end).trim();
          result.start = c1.start;
          result.end = c2.end;
          result.tokenSpans = [{ start: c1.start, end: c1.end }, { start: c2.start, end: c2.end }];
          return result;
        }
      }
    }

    // 4. English "from <Name>" pattern (e.g. "Received 600 from Raju.")
    for (var fIdx = 0; fIdx < tokens.length - 1; fIdx++) {
      if (tokens[fIdx].norm === 'from') {
        var fromCand = tokens[fIdx + 1];
        if (!isNonNameToken(fromCand, text, tokens, fIdx + 1, dictHelper, maskedSpans, normFn)) {
          result.customerName = fromCand.raw.trim();
          result.start = fromCand.start;
          result.end = fromCand.end;
          result.tokenSpans = [{ start: fromCand.start, end: fromCand.end }];
          return result;
        }
      }
    }

    return result;
  }

  /**
   * Rule 5: Delivery Note Extraction
   */
  function extractDelivery(text, tokens, numbersHelper, dictHelper) {
    var result = {
      deliveryNote: null,
      start: -1,
      end: -1
    };

    if (typeof text !== 'string' || text.length === 0) {
      return result;
    }

    var normFn = dictHelper ? dictHelper.normalize : function (s) { return s.toLowerCase().trim(); };

    // 1. Time-based: check for 'बजे' or 'baje'
    for (var i = 0; i < tokens.length; i++) {
      var tokNorm = tokens[i].norm;
      if (tokNorm === 'बजे' || tokNorm === 'baje') {
        var bajeEnd = tokens[i].end;
        var startPos = tokens[i].start;

        // Find number token immediately preceding
        if (i > 0) {
          var numTok = tokens[i - 1];
          startPos = numTok.start;

          // Check up to 2 day-part words preceding the number
          var pIdx = i - 2;
          var count = 0;
          while (pIdx >= 0 && count < 2) {
            var prevTokNorm = tokens[pIdx].norm;
            var isDayWord = false;
            for (var d = 0; d < DAY_PART_WORDS.length; d++) {
              if (prevTokNorm === normFn(DAY_PART_WORDS[d])) {
                isDayWord = true;
                break;
              }
            }
            if (isDayWord) {
              startPos = tokens[pIdx].start;
              count++;
              pIdx--;
            } else {
              break;
            }
          }

          result.deliveryNote = text.slice(startPos, bajeEnd).trim();
          result.start = startPos;
          result.end = bajeEnd;
          return result;
        }
      }
    }

    // 2. Day-only: check if day word is adjacent to डिलीवरी/delivery/तक
    for (var j = 0; j < tokens.length; j++) {
      var jNorm = tokens[j].norm;
      var isDay = false;
      for (var d2 = 0; d2 < DAY_PART_WORDS.length; d2++) {
        if (jNorm === normFn(DAY_PART_WORDS[d2])) {
          isDay = true;
          break;
        }
      }

      if (isDay) {
        var isAdjacentToTrigger = false;
        if (j + 1 < tokens.length) {
          var nextNorm = tokens[j + 1].norm;
          if (nextNorm === normFn('डिलीवरी') || nextNorm === normFn('delivery') || nextNorm === normFn('तक')) {
            isAdjacentToTrigger = true;
          }
        }
        if (!isAdjacentToTrigger && j > 0) {
          var prevNorm = tokens[j - 1].norm;
          if (prevNorm === normFn('डिलीवरी') || prevNorm === normFn('delivery') || prevNorm === normFn('तक')) {
            isAdjacentToTrigger = true;
          }
        }

        if (isAdjacentToTrigger) {
          result.deliveryNote = tokens[j].raw;
          result.start = tokens[j].start;
          result.end = tokens[j].end;
          return result;
        }
      }
    }

    return result;
  }

  /**
   * Rule 6: Detect Brand for Part Span
   */
  function detectBrand(text, partSpan, clause) {
    var beforeSlice = text.slice(clause.start, partSpan.start);
    var afterSlice = text.slice(partSpan.end, clause.end);

    for (var b = 0; b < KNOWN_BRANDS.length; b++) {
      var brandName = KNOWN_BRANDS[b];
      var bLen = brandName.length;

      // Check immediately before (separated only by whitespace)
      var trimmedBefore = beforeSlice.replace(/\s+$/, '');
      if (trimmedBefore.length >= bLen) {
        var tailBefore = trimmedBefore.slice(-bLen);
        if (tailBefore.toLowerCase() === brandName.toLowerCase()) {
          var preChar = (trimmedBefore.length > bLen) ? trimmedBefore.charAt(trimmedBefore.length - bLen - 1) : ' ';
          if (!/[A-Za-z0-9]/.test(preChar)) {
            return brandName;
          }
        }
      }

      // Check immediately after (separated only by whitespace)
      var trimmedAfter = afterSlice.replace(/^\s+/, '');
      if (trimmedAfter.length >= bLen) {
        var headAfter = trimmedAfter.slice(0, bLen);
        if (headAfter.toLowerCase() === brandName.toLowerCase()) {
          var postChar = (trimmedAfter.length > bLen) ? trimmedAfter.charAt(bLen) : ' ';
          if (!/[A-Za-z0-9]/.test(postChar)) {
            return brandName;
          }
        }
      }
    }

    return null;
  }

  /**
   * Main Parsing Function: BoloCard.parser.parse(text)
   */
  function parse(text) {
    var emptyResult = {
      raw: (typeof text === 'string') ? text : '',
      vehicleModel: null,
      vehicleType: null,
      vehicleNumber: null,
      vehicleLast4: null,
      vehicleNumberKind: null,
      customerName: null,
      deliveryNote: null,
      items: [],
      total: 0,
      unassignedAmounts: [],
      warnings: []
    };

    if (typeof text !== 'string' || text.trim().length === 0) {
      return emptyResult;
    }

    var numbersHelper = getNumbers();
    var dictHelper = getDictionary();

    if (!numbersHelper || !dictHelper) {
      emptyResult.warnings.push('dependency missing');
      return emptyResult;
    }

    var tokens = tokenizeText(text, dictHelper);
    var clauses = splitClauses(text, tokens);
    var warnings = [];

    // 1. Vehicle Number Extraction
    var vehNumRes = extractVehicleNumber(text, tokens, numbersHelper, dictHelper);
    var maskedSpans = [];
    if (vehNumRes.start >= 0 && vehNumRes.end > vehNumRes.start) {
      maskedSpans.push({ start: vehNumRes.start, end: vehNumRes.end });
    }

    // 2. Vehicle Model Extraction
    var vehModelRes = extractVehicleModel(text, tokens, dictHelper, maskedSpans);
    if (vehModelRes.tokenSpans && vehModelRes.tokenSpans.length > 0) {
      for (var ms = 0; ms < vehModelRes.tokenSpans.length; ms++) {
        maskedSpans.push(vehModelRes.tokenSpans[ms]);
      }
    }

    // 3. Customer Name Extraction
    var custRes = extractCustomerName(text, tokens, dictHelper, maskedSpans);
    if (custRes.tokenSpans && custRes.tokenSpans.length > 0) {
      for (var cs = 0; cs < custRes.tokenSpans.length; cs++) {
        maskedSpans.push(custRes.tokenSpans[cs]);
      }
    }

    // 4. Delivery Note Extraction
    var delivRes = extractDelivery(text, tokens, numbersHelper, dictHelper);
    if (delivRes.start >= 0 && delivRes.end > delivRes.start) {
      maskedSpans.push({ start: delivRes.start, end: delivRes.end });
    }

    // 5. Parts Extraction
    var allParts = dictHelper.findParts(text);
    var partItems = [];

    for (var p = 0; p < allParts.length; p++) {
      var rawPart = allParts[p];
      var partDef = dictHelper.getPart(rawPart.key);
      var badge = dictHelper.getBadge(rawPart.key) || (partDef ? partDef.badge : '');

      // Find clause containing this part
      var hostClause = null;
      for (var c = 0; c < clauses.length; c++) {
        if (rawPart.start >= clauses[c].start && rawPart.end <= clauses[c].end) {
          hostClause = clauses[c];
          break;
        }
      }
      if (!hostClause) {
        hostClause = { start: 0, end: text.length };
      }

      var brand = detectBrand(text, rawPart, hostClause);
      var name = (partDef ? partDef.nameHi : rawPart.key) + (brand ? (' ' + brand) : '');

      partItems.push({
        partKey: rawPart.key,
        name: name,
        brand: brand,
        amount: null,
        badge: badge,
        raw: rawPart.raw,
        start: rawPart.start,
        end: rawPart.end,
        clauseIdx: hostClause ? clauses.indexOf(hostClause) : 0
      });
    }

    // 6. Number Spans & Filtering
    var allNumbers = numbersHelper.findNumbers(text, { skipAmbiguous: true });
    var validNumbers = [];

    for (var n = 0; n < allNumbers.length; n++) {
      var num = allNumbers[n];
      if (!isOverlapping(num.start, num.end, maskedSpans)) {
        validNumbers.push(num);
      }
    }

    // 7. Amount Association within Clauses & Cross-Clause Fallback
    var unassignedAmounts = [];

    // Group parts and numbers by clause
    for (var clIdx = 0; clIdx < clauses.length; clIdx++) {
      var clause = clauses[clIdx];
      var cParts = [];
      for (var pi = 0; pi < partItems.length; pi++) {
        if (partItems[pi].clauseIdx === clIdx) {
          cParts.push(partItems[pi]);
        }
      }

      var cNums = [];
      for (var ni = 0; ni < validNumbers.length; ni++) {
        var numObj = validNumbers[ni];
        if (numObj.start >= clause.start && numObj.end <= clause.end) {
          cNums.push(numObj);
        }
      }

      // Clause has parts: associate amounts within clause
      if (cParts.length > 0) {
        for (var numI = 0; numI < cNums.length; numI++) {
          var curNum = cNums[numI];
          var attached = false;

          // 1. Nearest preceding part in clause
          for (var pBack = cParts.length - 1; pBack >= 0; pBack--) {
            var candPart = cParts[pBack];
            if (candPart.amount === null && candPart.end <= curNum.start) {
              candPart.amount = curNum.value;
              attached = true;
              break;
            }
          }

          // 2. Nearest following part in clause
          if (!attached) {
            for (var pFwd = 0; pFwd < cParts.length; pFwd++) {
              var candFwd = cParts[pFwd];
              if (candFwd.amount === null && candFwd.start >= curNum.end) {
                candFwd.amount = curNum.value;
                attached = true;
                break;
              }
            }
          }

          if (!attached) {
            unassignedAmounts.push({
              value: curNum.value,
              raw: curNum.raw,
              start: curNum.start,
              end: curNum.end
            });
          }
        }
      } else {
        // Mandatory Fix #2: Cross-Clause Fallback
        // Clause has NO parts of its own: attach unassigned amount to nearest preceding part
        // in previous non-empty clause ONLY IF that part still has amount === null.
        for (var numJ = 0; numJ < cNums.length; numJ++) {
          var isolatedNum = cNums[numJ];
          var crossAttached = false;

          for (var prevCl = clIdx - 1; prevCl >= 0; prevCl--) {
            // Find parts in previous clause
            var prevParts = [];
            for (var pk = 0; pk < partItems.length; pk++) {
              if (partItems[pk].clauseIdx === prevCl) {
                prevParts.push(partItems[pk]);
              }
            }

            if (prevParts.length > 0) {
              var lastPrevPart = prevParts[prevParts.length - 1];
              if (lastPrevPart.amount === null) {
                lastPrevPart.amount = isolatedNum.value;
                crossAttached = true;
              }
              break; // Stop at immediately previous non-empty clause
            }
          }

          if (!crossAttached) {
            unassignedAmounts.push({
              value: isolatedNum.value,
              raw: isolatedNum.raw,
              start: isolatedNum.start,
              end: isolatedNum.end
            });
          }
        }
      }
    }

    // 8. Total & Invariant Formatting
    var total = 0;
    var seenParts = {};
    var cleanItems = [];

    for (var f = 0; f < partItems.length; f++) {
      var finalItem = partItems[f];
      var lowConfidence = false;

      if (finalItem.amount === null) {
        var rateVehicleType = (vehModelRes.vehicleType === '4W') ? '4W' : '2W';
        var rateVal = dictHelper.getRate(finalItem.partKey, rateVehicleType);
        if (rateVal === null || rateVal === undefined) {
          var partDefForRate = dictHelper.getPart(finalItem.partKey);
          rateVal = (partDefForRate && typeof partDefForRate.defaultRate === 'number') ? partDefForRate.defaultRate : null;
        }
        if (typeof rateVal === 'number' && Number.isFinite(rateVal)) {
          finalItem.amount = rateVal;
          lowConfidence = true;
        }
      }

      if (finalItem.amount !== null && typeof finalItem.amount === 'number') {
        total += finalItem.amount;
      }
      if (seenParts[finalItem.partKey]) {
        warnings.push('duplicate part: ' + finalItem.partKey);
      }
      seenParts[finalItem.partKey] = true;

      cleanItems.push({
        partKey: finalItem.partKey,
        name: finalItem.name,
        brand: finalItem.brand,
        amount: finalItem.amount,
        badge: finalItem.badge,
        lowConfidence: lowConfidence,
        raw: finalItem.raw,
        start: finalItem.start,
        end: finalItem.end
      });
    }

    return {
      raw: text,
      vehicleModel: vehModelRes.vehicleModel,
      vehicleType: vehModelRes.vehicleType,
      vehicleNumber: vehNumRes.vehicleNumber,
      vehicleLast4: vehNumRes.vehicleLast4,
      vehicleNumberKind: vehNumRes.vehicleNumberKind,
      customerName: custRes.customerName,
      deliveryNote: delivRes.deliveryNote,
      items: cleanItems,
      total: total,
      unassignedAmounts: unassignedAmounts,
      warnings: warnings
    };
  }

  // Public API
  var parser = {
    parse: parse,
    normalizeVehicleNumber: normalizeVehicleNumber,
    extractVehicleNumber: function (text) {
      var dictHelper = getDictionary();
      var numbersHelper = getNumbers();
      var tokens = tokenizeText(text || '', dictHelper);
      return extractVehicleNumber(text || '', tokens, numbersHelper, dictHelper);
    },
    extractVehicleModel: function (text) {
      var dictHelper = getDictionary();
      var tokens = tokenizeText(text || '', dictHelper);
      return extractVehicleModel(text || '', tokens, dictHelper, []);
    },
    extractCustomerName: function (text) {
      var dictHelper = getDictionary();
      var tokens = tokenizeText(text || '', dictHelper);
      return extractCustomerName(text || '', tokens, dictHelper, []);
    },
    extractDelivery: function (text) {
      var dictHelper = getDictionary();
      var numbersHelper = getNumbers();
      var tokens = tokenizeText(text || '', dictHelper);
      return extractDelivery(text || '', tokens, numbersHelper, dictHelper);
    }
  };

  root.BoloCard.parser = parser;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = parser;
  }
})();
