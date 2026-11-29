/**
 * BoloCard - Hindi Spoken Numbers Parser
 * Pure functional engine: tokenization, canonicalization, Devanagari digit conversion,
 * spoken Hindi numbers (0-99, fractions, multipliers, Roman/Hinglish), and span extraction.
 * Zero DOM, zero network, zero dependencies.
 */

(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window : ((typeof global !== 'undefined') ? global : this);
  root.BoloCard = root.BoloCard || {};

  // Unicode Devanagari nukta and digit constants
  var DEVA_DIGIT_START = 0x0966; // '०'
  var DEVA_DIGIT_END = 0x096F;   // '९'

  // Converts Devanagari digits (०-९) to ASCII (0-9)
  function toAsciiDigits(text) {
    if (typeof text !== 'string') {
      return '';
    }
    return text.replace(/[\u0966-\u096F]/g, function (ch) {
      return String.fromCharCode(ch.charCodeAt(0) - DEVA_DIGIT_START + 48);
    });
  }

  // Precomposed Devanagari nukta mappings
  var NUKTA_MAP = {
    '\u0958': '\u0915', // क़ -> क
    '\u0959': '\u0916', // ख़ -> ख
    '\u095A': '\u0917', // ग़ -> ग
    '\u095B': '\u091c', // ज़ -> ज
    '\u095C': '\u0921', // ड़ -> ड
    '\u095D': '\u0922', // ढ़ -> ढ
    '\u095E': '\u092b', // फ़ -> फ
    '\u095F': '\u092f'  // य़ -> य
  };

  // Normalizes a single token: NFC, nukta strip, chandrabindu to anusvara, lowercase Roman
  function canonicalizeToken(token) {
    if (!token || typeof token !== 'string') {
      return '';
    }
    var norm = token;
    if (typeof norm.normalize === 'function') {
      norm = norm.normalize('NFC');
    }

    // Replace precomposed nukta
    norm = norm.replace(/[\u0958-\u095F]/g, function (m) {
      return NUKTA_MAP[m] || m;
    });

    // Remove combining nukta (\u093C)
    norm = norm.replace(/\u093C/g, '');

    // Normalize chandrabindu (\u0901) to anusvara (\u0902)
    norm = norm.replace(/\u0901/g, '\u0902');

    return norm.toLowerCase();
  }

  // Raw vocabulary dictionary for numerals 0-99
  var RAW_NUM_WORDS = {
    // 0-9
    'शून्य': 0, 'shunya': 0, 'zero': 0,
    'एक': 1, 'ek': 1,
    'दो': 2, 'do': 2,
    'तीन': 3, 'teen': 3, 'tin': 3,
    'चार': 4, 'char': 4, 'chaar': 4,
    'पांच': 5, 'पाँच': 5, 'पाच': 5, 'paanch': 5, 'panch': 5,
    'छह': 6, 'छः': 6, 'छे': 6, 'chhe': 6, 'chhah': 6, 'che': 6,
    'सात': 7, 'saat': 7, 'sat': 7,
    'आठ': 8, 'aath': 8, 'ath': 8,
    'नौ': 9, 'nau': 9,

    // 10-19
    'दस': 10, 'das': 10,
    'ग्यारह': 11, 'gyarah': 11, 'gyara': 11,
    'बारह': 12, 'barah': 12, 'bara': 12,
    'तेरह': 13, 'terah': 13, 'tera': 13,
    'चौदह': 14, 'chaudah': 14, 'chauda': 14,
    'पंद्रह': 15, 'पन्द्रह': 15, 'pandrah': 15, 'pandra': 15,
    'सोलह': 16, 'solah': 16, 'sola': 16,
    'सत्रह': 17, 'satrah': 17, 'satra': 17,
    'अठारह': 18, 'atharah': 18, 'athara': 18,
    'उन्नीस': 19, 'unnis': 19,

    // 20-29
    'बीस': 20, 'bees': 20, 'bis': 20,
    'इक्कीस': 21, 'ikkis': 21,
    'बाईस': 22, 'bais': 22,
    'तेईस': 23, 'teis': 23,
    'चौबीस': 24, 'chaubis': 24,
    'पच्चीस': 25, 'pachis': 25, 'pachchees': 25,
    'छब्बीस': 26, 'chhabis': 26,
    'सत्ताईस': 27, 'sattais': 27,
    'अट्ठाईस': 28, 'अठाईस': 28, 'atthais': 28,
    'उनतीस': 29, 'untis': 29,

    // 30-39
    'तीस': 30, 'tees': 30, 'tis': 30,
    'इकत्तीस': 31, 'ikattis': 31,
    'बत्तीस': 32, 'battis': 32,
    'तैंतीस': 33, 'तैतीस': 33, 'taintis': 33,
    'चौंतीस': 34, 'चौतीस': 34, 'chauntis': 34,
    'पैंतीस': 35, 'पैतीस': 35, 'paintis': 35,
    'छत्तीस': 36, 'chhattis': 36,
    'सैंतीस': 37, 'सैतीस': 37, 'saintis': 37,
    'अड़तीस': 38, 'अडतीस': 38, 'adtis': 38, 'artis': 38,
    'उनतालीस': 39, 'untalis': 39,

    // 40-49
    'चालीस': 40, 'chaalis': 40, 'chalis': 40,
    'इकतालीस': 41, 'iktalis': 41,
    'बयालीस': 42, 'bayalis': 42,
    'तैंतालीस': 43, 'तैतालीस': 43, 'taintalis': 43,
    'चवालीस': 44, 'चौवालीस': 44, 'chawalis': 44,
    'पैंतालीस': 45, 'पैतालीस': 45, 'paintalis': 45,
    'छियालीस': 46, 'chhiyalis': 46,
    'सैंतालीस': 47, 'सैतालीस': 47, 'saintalis': 47,
    'अड़तालीस': 48, 'अडतालीस': 48, 'adtalis': 48, 'artalis': 48,
    'उनचास': 49, 'unchas': 49,

    // 50-59
    'पचास': 50, 'pachaas': 50, 'pachas': 50,
    'इक्यावन': 51, 'ikyawan': 51, 'ikyavan': 51,
    'बावन': 52, 'bawan': 52, 'bavan': 52,
    'तिरपन': 53, 'tirpan': 53,
    'चौवन': 54, 'chauwan': 54, 'chauvan': 54,
    'पचपन': 55, 'pachpan': 55,
    'छप्पन': 56, 'chhappan': 56,
    'सत्तावन': 57, 'sattawan': 57, 'sattavan': 57,
    'अट्ठावन': 58, 'अठावन': 58, 'atthawan': 58, 'atthavan': 58,
    'उनसठ': 59, 'unsath': 59,

    // 60-69
    'साठ': 60, 'saath': 60, 'sath': 60,
    'इकसठ': 61, 'iksath': 61,
    'बासठ': 62, 'basath': 62,
    'तिरसठ': 63, 'tirsath': 63,
    'चौंसठ': 64, 'चौसठ': 64, 'chaunsath': 64,
    'पैंसठ': 65, 'पैसठ': 65, 'painsath': 65,
    'छियासठ': 66, 'chhiyasath': 66,
    'सरसठ': 67, 'sarsath': 67,
    'अड़सठ': 68, 'अडसठ': 68, 'adsath': 68, 'arsath': 68,
    'उनहत्तर': 69, 'unhattar': 69,

    // 70-79
    'सत्तर': 70, 'sattar': 70,
    'इकहत्तर': 71, 'ikhattar': 71,
    'बहत्तर': 72, 'bahattar': 72,
    'तिहत्तर': 73, 'tihattar': 73,
    'चौहत्तर': 74, 'chauhattar': 74,
    'पचहत्तर': 75, 'pachhattar': 75,
    'छिहत्तर': 76, 'chhihattar': 76,
    'सतहत्तर': 77, 'sathattar': 77,
    'अठहत्तर': 78, 'athhattar': 78,
    'उन्यासी': 79, 'unyasi': 79,

    // 80-89
    'अस्सी': 80, 'assi': 80,
    'इक्यासी': 81, 'ikyasi': 81,
    'बयासी': 82, 'bayasi': 82,
    'तिरासी': 83, 'tirasi': 83,
    'चौरासी': 84, 'chaurasi': 84,
    'पचासी': 85, 'pachasi': 85,
    'छियासी': 86, 'chhiyasi': 86,
    'सत्तासी': 87, 'sattasi': 87,
    'अट्ठासी': 88, 'अठासी': 88, 'atthasi': 88,
    'नवासी': 89, 'nawasi': 89, 'navasi': 89,

    // 90-99
    'नब्बे': 90, 'nabbe': 90,
    'इक्यानवे': 91, 'ikyanwe': 91, 'ikyanve': 91,
    'बानवे': 92, 'banwe': 92, 'banve': 92,
    'तिरानवे': 93, 'tiranwe': 93, 'tiranve': 93,
    'चौरानवे': 94, 'chauranwe': 94, 'chauranve': 94,
    'पचानवे': 95, 'pachanwe': 95, 'pachanve': 95,
    'छियानवे': 96, 'chhiyanwe': 96, 'chhiyanve': 96,
    'सत्तानवे': 97, 'सत्ताणवे': 97, 'sattanwe': 97, 'sattanve': 97,
    'अट्ठानवे': 98, 'अठानवे': 98, 'atthanwe': 98, 'atthanve': 98,
    'निन्यानवे': 99, 'ninyanwe': 99, 'ninyanve': 99
  };

  // Canonicalize all keys for robust dictionary lookup
  var NUM_WORDS = {};
  for (var kw in RAW_NUM_WORDS) {
    if (Object.prototype.hasOwnProperty.call(RAW_NUM_WORDS, kw)) {
      NUM_WORDS[canonicalizeToken(kw)] = RAW_NUM_WORDS[kw];
    }
  }

  // Stand-alone fractions
  var RAW_STANDALONE = {
    'डेढ़': 1.5, 'डेढ': 1.5, 'dedh': 1.5,
    'ढाई': 2.5, 'अढ़ाई': 2.5, 'अढाई': 2.5, 'dhai': 2.5, 'dhaai': 2.5, 'adhai': 2.5
  };
  var STANDALONE_FRACTIONS = {};
  for (var kf in RAW_STANDALONE) {
    if (Object.prototype.hasOwnProperty.call(RAW_STANDALONE, kf)) {
      STANDALONE_FRACTIONS[canonicalizeToken(kf)] = RAW_STANDALONE[kf];
    }
  }

  // Prefix fraction modifiers
  var RAW_PREFIX_FRACTIONS = {
    'सवा': { delta: 0.25, defaultBase: 1 },
    'sawa': { delta: 0.25, defaultBase: 1 },
    'sava': { delta: 0.25, defaultBase: 1 },

    'साढ़े': { delta: 0.5, defaultBase: null },
    'साढे': { delta: 0.5, defaultBase: null },
    'sadhe': { delta: 0.5, defaultBase: null },
    'saadhe': { delta: 0.5, defaultBase: null },
    'sade': { delta: 0.5, defaultBase: null },

    'पौने': { delta: -0.25, defaultBase: null },
    'paune': { delta: -0.25, defaultBase: null },
    'poune': { delta: -0.25, defaultBase: null }
  };
  var PREFIX_FRACTIONS = {};
  for (var kp in RAW_PREFIX_FRACTIONS) {
    if (Object.prototype.hasOwnProperty.call(RAW_PREFIX_FRACTIONS, kp)) {
      PREFIX_FRACTIONS[canonicalizeToken(kp)] = RAW_PREFIX_FRACTIONS[kp];
    }
  }

  // Multipliers with hierarchical magnitude levels
  // Lakh (level 3) > Thousand (level 2) > Hundred (level 1)
  var RAW_MULTIPLIERS = {
    'सौ': { value: 100, level: 1 },
    'sau': { value: 100, level: 1 },

    'हज़ार': { value: 1000, level: 2 },
    'हजार': { value: 1000, level: 2 },
    'hazaar': { value: 1000, level: 2 },
    'hazar': { value: 1000, level: 2 },
    'hajar': { value: 1000, level: 2 },
    'hajaar': { value: 1000, level: 2 },

    'लाख': { value: 100000, level: 3 },
    'lakh': { value: 100000, level: 3 },
    'lac': { value: 100000, level: 3 }
  };
  var MULTIPLIERS = {};
  for (var km in RAW_MULTIPLIERS) {
    if (Object.prototype.hasOwnProperty.call(RAW_MULTIPLIERS, km)) {
      MULTIPLIERS[canonicalizeToken(km)] = RAW_MULTIPLIERS[km];
    }
  }

  // Words that definitely stop a number sequence
  var STOP_WORDS = {
    'और': true, 'aur': true
  };

  /**
   * Check if token is purely digits (ASCII or Devanagari) with optional comma separators or decimals.
   * Rejects tokens mixing digits and letters (e.g. '6G', '7312B', '4521MX').
   */
  function parseDigitToken(token) {
    if (!token || typeof token !== 'string') {
      return null;
    }
    // Strip leading currency marks if attached
    var clean = token;
    var leadingPrefixes = ['₹', 'rs.', 'rs', 'रु.', 'रु'];
    var lower = clean.toLowerCase();
    for (var i = 0; i < leadingPrefixes.length; i++) {
      var p = leadingPrefixes[i];
      if (lower.indexOf(p) === 0) {
        clean = clean.slice(p.length);
        lower = lower.slice(p.length);
        break;
      }
    }

    // Strip trailing '/-'
    if (clean.slice(-2) === '/-') {
      clean = clean.slice(0, -2);
    }

    if (!clean) {
      return null;
    }

    // Convert Devanagari digits to ASCII
    var ascii = toAsciiDigits(clean);

    // If it contains both letters and digits -> REJECT (e.g. '6G', 'MX4521')
    if (/[a-zA-Z]/.test(ascii) && /[0-9]/.test(ascii)) {
      return null;
    }

    // Allow comma grouping like '1,200'
    var numStr = ascii.replace(/,/g, '');

    // Must be a valid numeric token
    if (/^-?[0-9]+(\.[0-9]+)?$/.test(numStr)) {
      var n = parseFloat(numStr);
      if (Number.isFinite(n)) {
        return n;
      }
    }

    return null;
  }

  /**
   * Tokenizes text into word/symbol tokens with exact start and end offsets in the original string.
   * Strips out punctuation and currency prefixes from token bounds.
   */
  function tokenize(text) {
    var tokens = [];
    var i = 0;
    var len = text.length;

    var isCommaBetweenDigits = function (idx) {
      if (idx > 0 && idx + 1 < len) {
        var prev = text.charAt(idx - 1);
        var next = text.charAt(idx + 1);
        if (/[0-9\u0966-\u096F]/.test(prev) && /[0-9\u0966-\u096F]/.test(next)) {
          return true;
        }
      }
      return false;
    };

    var isDotBetweenDigits = function (idx) {
      if (idx > 0 && idx + 1 < len) {
        var prev = text.charAt(idx - 1);
        var next = text.charAt(idx + 1);
        if (/[0-9\u0966-\u096F]/.test(prev) && /[0-9\u0966-\u096F]/.test(next)) {
          return true;
        }
      }
      return false;
    };

    var isDelim = function (c, idx) {
      if (c === ',' && isCommaBetweenDigits(idx)) {
        return false;
      }
      if (c === '.' && isDotBetweenDigits(idx)) {
        return false;
      }
      return /\s/.test(c) || c === '।' || c === '॥' || c === ',' || c === ';' ||
             c === '!' || c === '?' || c === '(' || c === ')' || c === '[' ||
             c === ']' || c === '{' || c === '}' || c === '"' || c === '\'' ||
             c === '“' || c === '”' || c === '‘' || c === '’';
    };

    while (i < len) {
      // Skip delimiters
      while (i < len && isDelim(text.charAt(i), i)) {
        i++;
      }
      if (i >= len) {
        break;
      }

      var start = i;
      while (i < len && !isDelim(text.charAt(i), i)) {
        i++;
      }
      var end = i;

      var rawSlice = text.slice(start, end);

      // Strip leading currency symbols if attached to digits/words
      var strippedStart = start;
      var strippedEnd = end;

      if (rawSlice.charAt(0) === '₹') {
        strippedStart += 1;
        rawSlice = rawSlice.slice(1);
      } else if (rawSlice.slice(0, 3).toLowerCase() === 'rs.') {
        strippedStart += 3;
        rawSlice = rawSlice.slice(3);
      } else if (rawSlice.slice(0, 2).toLowerCase() === 'rs' && rawSlice.length > 2 && /[\d\u0966-\u096F]/.test(rawSlice.charAt(2))) {
        strippedStart += 2;
        rawSlice = rawSlice.slice(2);
      } else if (rawSlice.slice(0, 3) === 'रु.') {
        strippedStart += 3;
        rawSlice = rawSlice.slice(3);
      } else if (rawSlice.slice(0, 2) === 'रु' && rawSlice.length > 2 && /[\d\u0966-\u096F]/.test(rawSlice.charAt(2))) {
        strippedStart += 2;
        rawSlice = rawSlice.slice(2);
      }

      // Handle trailing '/-'
      if (rawSlice.slice(-2) === '/-') {
        strippedEnd -= 2;
        rawSlice = rawSlice.slice(0, -2);
      }

      // Handle trailing periods or commas if not inside digits
      while (rawSlice.length > 0 && (rawSlice.slice(-1) === '.' || rawSlice.slice(-1) === ',' || rawSlice.slice(-1) === '।')) {
        strippedEnd -= 1;
        rawSlice = rawSlice.slice(0, -1);
      }

      if (rawSlice.length > 0) {
        tokens.push({
          raw: rawSlice,
          canon: canonicalizeToken(rawSlice),
          start: strippedStart,
          end: strippedEnd
        });
      }
    }

    return tokens;
  }

  /**
   * Evaluates a single unit phrase starting at token index `idx`.
   * Returns { value, nextIdx, hasMultiplier, hasFraction } or null.
   */
  function parseGroup(tokens, idx) {
    if (idx >= tokens.length) {
      return null;
    }
    var tok = tokens[idx];
    var canon = tok.canon;

    // Check stop words
    if (STOP_WORDS[canon]) {
      return null;
    }

    var baseValue = null;
    var curIdx = idx;
    var hasFraction = false;
    var fractionDelta = 0;
    var isPrefixFractionWithDefault = false;

    // 1. Check for standalone fraction: डेढ़ (1.5) or ढाई (2.5)
    if (STANDALONE_FRACTIONS[canon] !== undefined) {
      baseValue = STANDALONE_FRACTIONS[canon];
      hasFraction = true;
      curIdx++;
    }
    // 2. Check for prefix fraction: सवा, साढ़े, पौने
    else if (PREFIX_FRACTIONS[canon] !== undefined) {
      var fracDef = PREFIX_FRACTIONS[canon];
      fractionDelta = fracDef.delta;
      hasFraction = true;
      curIdx++;

      if (curIdx < tokens.length) {
        var nextCanon = tokens[curIdx].canon;
        var nextDigitVal = parseDigitToken(tokens[curIdx].raw);

        if (nextDigitVal !== null) {
          baseValue = nextDigitVal + fractionDelta;
          curIdx++;
        } else if (NUM_WORDS[nextCanon] !== undefined) {
          baseValue = NUM_WORDS[nextCanon] + fractionDelta;
          curIdx++;
        } else if (fracDef.defaultBase !== null && MULTIPLIERS[nextCanon] !== undefined) {
          // e.g. 'सवा सौ' -> base is 1 + 0.25 = 1.25, but ONLY when followed by multiplier
          baseValue = fracDef.defaultBase + fractionDelta;
          isPrefixFractionWithDefault = true;
        } else {
          return null; // invalid prefix fraction without base
        }
      } else {
        return null;
      }
    }
    // 3. Regular number word or digit token
    else {
      var digitVal = parseDigitToken(tok.raw);
      if (digitVal !== null) {
        baseValue = digitVal;
        curIdx++;
      } else if (NUM_WORDS[canon] !== undefined) {
        baseValue = NUM_WORDS[canon];
        curIdx++;
      }
    }

    // 4. Multiplier lookup after base (or bare multiplier if baseValue is null)
    if (curIdx < tokens.length) {
      var multCanon = tokens[curIdx].canon;
      if (MULTIPLIERS[multCanon] !== undefined) {
        var multDef = MULTIPLIERS[multCanon];
        var multBase = (baseValue !== null) ? baseValue : 1;
        var groupVal = multBase * multDef.value;

        return {
          value: groupVal,
          level: multDef.level,
          hasMultiplier: true,
          hasFraction: hasFraction,
          startIdx: idx,
          endIdx: curIdx + 1,
          isDigits: false
        };
      }
    }

    // If it was a default base prefix fraction without an actual multiplier (e.g. standalone 'सवा'), it is invalid
    if (isPrefixFractionWithDefault) {
      return null;
    }

    // Bare multiplier without base token before it (e.g. 'सौ', 'हज़ार')
    if (baseValue === null && MULTIPLIERS[canon] !== undefined) {
      var bareMult = MULTIPLIERS[canon];
      return {
        value: bareMult.value,
        level: bareMult.level,
        hasMultiplier: true,
        hasFraction: false,
        startIdx: idx,
        endIdx: idx + 1,
        isDigits: false
      };
    }

    // Single standalone base value without multiplier
    if (baseValue !== null) {
      var isSingleDigit = (curIdx === idx + 1 && parseDigitToken(tok.raw) !== null);
      return {
        value: baseValue,
        level: 0,
        hasMultiplier: false,
        hasFraction: hasFraction,
        startIdx: idx,
        endIdx: curIdx,
        isDigits: isSingleDigit
      };
    }

    return null;
  }

  /**
   * Scans text to find all valid, non-overlapping number spans.
   */
  function findNumbers(text, options) {
    if (typeof text !== 'string' || text.length === 0) {
      return [];
    }

    var skipAmbiguous = Boolean(options && options.skipAmbiguous);
    var tokens = tokenize(text);
    var spans = [];
    var tIdx = 0;

    while (tIdx < tokens.length) {
      var firstGroup = parseGroup(tokens, tIdx);
      if (!firstGroup) {
        tIdx++;
        continue;
      }

      var currentVal = firstGroup.value;
      var lastLevel = firstGroup.level;
      var hasMultiplier = firstGroup.hasMultiplier;
      var isDigits = firstGroup.isDigits;
      var hasFraction = firstGroup.hasFraction;
      var startToken = tokens[firstGroup.startIdx];
      var endToken = tokens[firstGroup.endIdx - 1];
      var curIdx = firstGroup.endIdx;

      // Compound group accumulation in strictly decreasing magnitude
      // [lakh:3] -> [thousand:2] -> [hundred:1] -> [remainder word 0-99:0]
      while (curIdx < tokens.length) {
        var nextGroup = parseGroup(tokens, curIdx);
        if (!nextGroup) {
          break;
        }

        // Remainder digit tokens are never combined into compound phrases (e.g. '350 400')
        if (nextGroup.level === 0 && nextGroup.isDigits) {
          break;
        }

        // Strictly decreasing magnitude check
        if (nextGroup.level < lastLevel) {
          currentVal += nextGroup.value;
          lastLevel = nextGroup.level;
          if (nextGroup.hasMultiplier) {
            hasMultiplier = true;
          }
          if (nextGroup.hasFraction) {
            hasFraction = true;
          }
          endToken = tokens[nextGroup.endIdx - 1];
          curIdx = nextGroup.endIdx;
          isDigits = false;
        } else {
          break;
        }
      }

      // Check ambiguity: bare single word token 'एक', 'दो', 'ek', 'do'
      var tokenCount = endToken === startToken ? 1 : (curIdx - tIdx);
      var isAmbiguous = false;
      if (tokenCount === 1 && !hasMultiplier && (currentVal === 1 || currentVal === 2)) {
        var c = startToken.canon;
        if (c === 'एक' || c === 'दो' || c === 'ek' || c === 'do') {
          isAmbiguous = true;
        }
      }

      // Invariant: text.slice(start, end) === raw
      var spanRaw = text.slice(startToken.start, endToken.end);

      // Fractions are allowed only when there is no multiplier (e.g. 1.5, 3.5)
      // When multipliers are present, output integer value
      var finalVal = hasMultiplier ? Math.round(currentVal) : currentVal;

      if (!skipAmbiguous || !isAmbiguous) {
        spans.push({
          value: finalVal,
          raw: spanRaw,
          start: startToken.start,
          end: endToken.end,
          hasMultiplier: hasMultiplier,
          isDigits: isDigits,
          ambiguous: isAmbiguous
        });
      }

      tIdx = curIdx;
    }

    return spans;
  }

  /**
   * Replaces every non-ambiguous number span with String(value).
   * Ambiguous words and surrounding text stay unchanged.
   */
  function replaceNumbers(text) {
    if (typeof text !== 'string') {
      return '';
    }

    var spans = findNumbers(text, { skipAmbiguous: false });
    if (spans.length === 0) {
      return text;
    }

    var out = '';
    var lastIdx = 0;

    for (var i = 0; i < spans.length; i++) {
      var span = spans[i];
      out += text.slice(lastIdx, span.start);
      if (span.ambiguous) {
        // Keep ambiguous bare word as original
        out += span.raw;
      } else {
        out += String(span.value);
      }
      lastIdx = span.end;
    }

    out += text.slice(lastIdx);
    return out;
  }

  /**
   * Parses the ENTIRE string as exactly one number phrase.
   * Returns numeric value or null. Never throws.
   */
  function parse(text) {
    if (typeof text !== 'string') {
      return null;
    }

    var trimmed = text.trim();
    if (!trimmed) {
      return null;
    }

    var spans = findNumbers(trimmed, { skipAmbiguous: false });
    if (spans.length !== 1) {
      return null;
    }

    var span = spans[0];

    // Must cover the full trimmed string (ignoring permissible currency marks and punctuation)
    var remainderBefore = trimmed.slice(0, span.start);
    var remainderAfter = trimmed.slice(span.end);

    var isPermittedPunct = function (str) {
      var s = str.trim();
      if (!s) {
        return true;
      }
      // Allowed prefixes: ₹, Rs, Rs., रु, रु.
      // Allowed suffixes: /-, ।, ., ,
      var cleaned = s.replace(/^(₹|rs\.|rs|रु\.|रु|\/|-|,|\.|।)+/i, '');
      cleaned = cleaned.replace(/(\/|-|,|\.|।)+$/i, '');
      return cleaned.trim().length === 0;
    };

    if (!isPermittedPunct(remainderBefore) || !isPermittedPunct(remainderAfter)) {
      return null;
    }

    return span.value;
  }

  var numbers = {
    parse: parse,
    findNumbers: findNumbers,
    replaceNumbers: replaceNumbers,
    toAsciiDigits: toAsciiDigits
  };

  root.BoloCard.numbers = numbers;

  // Node.js test environment export
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = numbers;
  }
})();
