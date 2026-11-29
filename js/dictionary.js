/**
 * BoloCard - Automotive Parts Dictionary & Matcher
 * 59 standard Indian garage 2W/4W parts, phonetic normalization,
 * greedy longest-match token resolution, and local rate cards.
 * Pure functional IIFE, zero DOM, zero network, zero dependencies.
 */

(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window : ((typeof global !== 'undefined') ? global : this);
  root.BoloCard = root.BoloCard || {};

  // Badge metadata (must match index.html / app.js)
  var INTERNAL_BADGES = [
    { key: 'engine', label: 'Engine & Oil' },
    { key: 'brakes', label: 'Brakes' },
    { key: 'clutch', label: 'Clutch & Chain' },
    { key: 'filters', label: 'Filters' },
    { key: 'general', label: 'General Service' }
  ];

  // Precomposed Devanagari nukta mappings
  var NUKTA_MAP = {
    '\u0958': '\u0915', // क़ -> क
    '\u0959': '\u0916', // ख़ -> ख
    '\u095A': '\u0917', // ग़ -> ग
    '\u095B': '\u091C', // ज़ -> ज
    '\u095C': '\u0921', // ड़ -> ड
    '\u095D': '\u0922', // ढ़ -> ढ
    '\u095E': '\u092B', // फ़ -> फ
    '\u095F': '\u092F'  // य़ -> य
  };

  /**
   * Pure normalization function for both dictionary synonyms and input text
   */
  function normalize(text) {
    if (typeof text !== 'string') {
      return '';
    }
    var s = text;
    if (typeof s.normalize === 'function') {
      s = s.normalize('NFC');
    }
    s = s.toLowerCase();

    // Remove zero-width joiner / non-joiner
    s = s.replace(/[\u200C\u200D]/g, '');

    // Devanagari folds:
    // 1. Precomposed nukta to base char
    s = s.replace(/[\u0958-\u095F]/g, function (m) {
      return NUKTA_MAP[m] || m;
    });

    // 2. Combining nukta (\u093C)
    s = s.replace(/\u093C/g, '');

    // 3. Chandrabindu (\u0901) and Anusvara (\u0902)
    s = s.replace(/[\u0901\u0902]/g, '');

    // 4. Candra-O vowel sign \u0949 -> \u094B, independent \u0911 -> \u0913
    s = s.replace(/\u0949/g, '\u094B');
    s = s.replace(/\u0911/g, '\u0913');

    // 5. Long/Short vowel folds:
    // \u0940 (ी) -> \u093F (ि)
    // \u0942 (ू) -> \u0941 (ु)
    // \u0908 (ई) -> \u0907 (इ)
    // \u090A (ऊ) -> \u0909 (उ)
    s = s.replace(/\u0940/g, '\u093F');
    s = s.replace(/\u0942/g, '\u0941');
    s = s.replace(/\u0908/g, '\u0907');
    s = s.replace(/\u090A/g, '\u0909');

    // 6. Normalize whitespace
    s = s.replace(/\s+/g, ' ').trim();

    return s;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Raw Parts Table: 59 canonical garage parts
  var RAW_PARTS = [
    // ENGINE (16 parts)
    {
      key: 'engine_oil', nameHi: 'इंजन ऑयल', badge: 'engine', vehicleType: 'both',
      defaultRate: 350, rate4W: 1800,
      synonyms: ['engine oil', 'इंजन ऑयल', 'इंजन आयल', 'इंजन का तेल', 'mobil oil', 'mobil', 'मोबिल ऑयल', 'मोबिल', 'मोबाइल ऑयल', 'oil change', 'ऑयल चेंज', 'oil', 'ऑयल', 'आयल']
    },
    {
      key: 'gear_oil', nameHi: 'गियर ऑयल', badge: 'engine', vehicleType: 'both',
      defaultRate: 80, rate4W: 350,
      synonyms: ['gear oil', 'गियर ऑयल', 'गेयर ऑयल', 'gear oil change', 'गियर ऑयल चेंज']
    },
    {
      key: 'spark_plug', nameHi: 'स्पार्क प्लग', badge: 'engine', vehicleType: 'both',
      defaultRate: 150, rate4W: 600,
      synonyms: ['spark plug', 'स्पार्क प्लग', 'plug', 'प्लग']
    },
    {
      key: 'piston_kit', nameHi: 'पिस्टन किट', badge: 'engine', vehicleType: 'both',
      defaultRate: 1200, rate4W: 3500,
      synonyms: ['piston kit', 'पिस्टन किट', 'piston', 'पिस्टन']
    },
    {
      key: 'piston_ring', nameHi: 'पिस्टन रिंग', badge: 'engine', vehicleType: 'both',
      defaultRate: 450, rate4W: 1500,
      synonyms: ['piston ring', 'पिस्टन रिंग', 'ring set', 'रिंग सेट']
    },
    {
      key: 'head_gasket', nameHi: 'हेड गैस्केट', badge: 'engine', vehicleType: 'both',
      defaultRate: 250, rate4W: 900,
      synonyms: ['head gasket', 'हेड गैस्केट', 'हेड गैसकेट', 'gasket', 'गैस्केट', 'गैसकेट', 'packing', 'पैकिंग']
    },
    {
      key: 'carburetor_service', nameHi: 'कार्बोरेटर सर्विस', badge: 'engine', vehicleType: '2W',
      defaultRate: 250, rate4W: 250,
      synonyms: ['carburetor service', 'carburetor cleaning', 'carburetor', 'carburettor', 'carb cleaning', 'कार्बोरेटर सर्विस', 'कार्बोरेटर सफाई', 'कार्बोरेटर', 'कार्ब सफाई']
    },
    {
      key: 'self_starter', nameHi: 'सेल्फ स्टार्टर', badge: 'engine', vehicleType: 'both',
      defaultRate: 450, rate4W: 1500,
      synonyms: ['self starter', 'सेल्फ स्टार्टर', 'self motor', 'सेल्फ मोटर', 'starter motor', 'स्टार्टर मोटर', 'starter', 'स्टार्टर']
    },
    {
      key: 'battery', nameHi: 'बैटरी', badge: 'engine', vehicleType: 'both',
      defaultRate: 1400, rate4W: 4500,
      synonyms: ['battery', 'बैटरी', 'battery change', 'बैटरी चेंज']
    },
    {
      key: 'coolant', nameHi: 'कूलेंट', badge: 'engine', vehicleType: 'both',
      defaultRate: 250, rate4W: 600,
      synonyms: ['coolant', 'कूलेंट', 'कूलैंट', 'radiator coolant', 'रेडिएटर कूलेंट']
    },
    {
      key: 'radiator', nameHi: 'रेडिएटर', badge: 'engine', vehicleType: '4W',
      defaultRate: 3500, rate4W: 3500,
      synonyms: ['radiator', 'रेडिएटर']
    },
    {
      key: 'fan_belt', nameHi: 'फैन बेल्ट', badge: 'engine', vehicleType: '4W',
      defaultRate: 600, rate4W: 600,
      synonyms: ['fan belt', 'फैन बेल्ट', 'alternator belt', 'अल्टरनेटर बेल्ट']
    },
    {
      key: 'kick_rod', nameHi: 'किक रॉड', badge: 'engine', vehicleType: '2W',
      defaultRate: 250, rate4W: 250,
      synonyms: ['kick rod', 'किक रॉड', 'kick lever', 'किक लीवर', 'kick', 'किक']
    },
    {
      key: 'ignition_coil', nameHi: 'इग्निशन कॉइल', badge: 'engine', vehicleType: 'both',
      defaultRate: 450, rate4W: 1200,
      synonyms: ['ignition coil', 'इग्निशन कॉइल', 'coil', 'कॉइल']
    },
    {
      key: 'cdi_unit', nameHi: 'सीडीआई', badge: 'engine', vehicleType: '2W',
      defaultRate: 600, rate4W: 600,
      synonyms: ['cdi', 'सीडीआई', 'cdi unit', 'सीडीआई यूनिट']
    },
    {
      key: 'rectifier', nameHi: 'रेक्टिफायर', badge: 'engine', vehicleType: '2W',
      defaultRate: 500, rate4W: 500,
      synonyms: ['rectifier', 'रेक्टिफायर', 'regulator', 'रेगुलेटर', 'regulator rectifier', 'रेगुलेटर रेक्टिफायर']
    },

    // BRAKES (10 parts)
    {
      key: 'front_brake_pad', nameHi: 'फ्रंट ब्रेक पैड', badge: 'brakes', vehicleType: 'both',
      defaultRate: 350, rate4W: 1200,
      synonyms: ['front brake pad', 'फ्रंट ब्रेक पैड', 'front pad', 'फ्रंट पैड', 'disc pad', 'डिस्क पैड', 'आगे का ब्रेक पैड']
    },
    {
      key: 'rear_brake_pad', nameHi: 'रियर ब्रेक पैड', badge: 'brakes', vehicleType: 'both',
      defaultRate: 300, rate4W: 1000,
      synonyms: ['rear brake pad', 'रियर ब्रेक पैड', 'rear pad', 'रियर पैड', 'पीछे का ब्रेक पैड']
    },
    {
      key: 'brake_pad', nameHi: 'ब्रेक पैड', badge: 'brakes', vehicleType: 'both',
      defaultRate: 350, rate4W: 1200,
      synonyms: ['brake pad', 'ब्रेक पैड', 'ब्रेक पेड', 'pad', 'पैड']
    },
    {
      key: 'brake_shoe', nameHi: 'ब्रेक शू', badge: 'brakes', vehicleType: 'both',
      defaultRate: 220, rate4W: 800,
      synonyms: ['brake shoe', 'brake shoes', 'ब्रेक शू', 'ब्रेक शूज', 'shoe', 'शू']
    },
    {
      key: 'brake_oil', nameHi: 'ब्रेक ऑयल', badge: 'brakes', vehicleType: 'both',
      defaultRate: 120, rate4W: 450,
      synonyms: ['brake oil', 'ब्रेक ऑयल', 'brake fluid', 'ब्रेक फ्लूइड']
    },
    {
      key: 'brake_cable', nameHi: 'ब्रेक वायर', badge: 'brakes', vehicleType: '2W',
      defaultRate: 100, rate4W: 100,
      synonyms: ['brake wire', 'ब्रेक वायर', 'brake cable', 'ब्रेक केबल', 'ब्रेक तार']
    },
    {
      key: 'brake_disc', nameHi: 'ब्रेक डिस्क', badge: 'brakes', vehicleType: 'both',
      defaultRate: 1100, rate4W: 2500,
      synonyms: ['brake disc', 'ब्रेक डिस्क', 'disc plate', 'डिस्क प्लेट', 'brake rotor', 'रोटर']
    },
    {
      key: 'brake_lever', nameHi: 'ब्रेक लीवर', badge: 'brakes', vehicleType: '2W',
      defaultRate: 150, rate4W: 150,
      synonyms: ['brake lever', 'ब्रेक लीवर']
    },
    {
      key: 'brake_service', nameHi: 'ब्रेक सर्विस', badge: 'brakes', vehicleType: 'both',
      defaultRate: 250, rate4W: 800,
      synonyms: ['brake service', 'ब्रेक सर्विस', 'ब्रेक सेटिंग', 'brake setting', 'ब्रेक एडजस्ट', 'brake adjust', 'ब्रेक सेट']
    },
    {
      key: 'brake_caliper', nameHi: 'ब्रेक कैलिपर', badge: 'brakes', vehicleType: 'both',
      defaultRate: 900, rate4W: 2200,
      synonyms: ['brake caliper', 'ब्रेक कैलिपर', 'caliper', 'कैलिपर']
    },

    // CLUTCH AND CHAIN (9 parts)
    {
      key: 'clutch_wire', nameHi: 'क्लच वायर', badge: 'clutch', vehicleType: '2W',
      defaultRate: 180, rate4W: 180,
      synonyms: ['clutch wire', 'क्लच वायर', 'clutch cable', 'क्लच केबल', 'क्लच तार']
    },
    {
      key: 'clutch_plate', nameHi: 'क्लच प्लेट', badge: 'clutch', vehicleType: 'both',
      defaultRate: 650, rate4W: 2800,
      synonyms: ['clutch plate', 'क्लच प्लेट', 'clutch plates', 'clutch set', 'क्लच सेट', 'clutch kit', 'क्लच किट']
    },
    {
      key: 'clutch_lever', nameHi: 'क्लच लीवर', badge: 'clutch', vehicleType: '2W',
      defaultRate: 150, rate4W: 150,
      synonyms: ['clutch lever', 'क्लच लीवर', 'क्लच लिवर']
    },
    {
      key: 'clutch_setting', nameHi: 'क्लच सेटिंग', badge: 'clutch', vehicleType: 'both',
      defaultRate: 100, rate4W: 300,
      synonyms: ['clutch setting', 'क्लच सेटिंग', 'clutch adjust', 'क्लच एडजस्ट']
    },
    {
      key: 'chain_set', nameHi: 'चेन सेट', badge: 'clutch', vehicleType: '2W',
      defaultRate: 950, rate4W: 950,
      synonyms: ['chain set', 'चेन सेट', 'chain kit', 'चेन किट', 'chain sprocket set', 'चेन स्प्रोकेट सेट', 'chain', 'चेन']
    },
    {
      key: 'chain_adjust', nameHi: 'चेन सेटिंग', badge: 'clutch', vehicleType: '2W',
      defaultRate: 50, rate4W: 50,
      synonyms: ['chain setting', 'चेन सेटिंग', 'chain adjust', 'चेन एडजस्ट', 'chain tight', 'चेन टाइट']
    },
    {
      key: 'chain_lube', nameHi: 'चेन लुब', badge: 'clutch', vehicleType: '2W',
      defaultRate: 80, rate4W: 80,
      synonyms: ['chain lube', 'चेन लुब', 'चेन ल्यूब', 'chain lubricant', 'chain spray', 'चेन स्प्रे']
    },
    {
      key: 'sprocket', nameHi: 'स्प्रोकेट', badge: 'clutch', vehicleType: '2W',
      defaultRate: 350, rate4W: 350,
      synonyms: ['sprocket', 'स्प्रोकेट', 'front sprocket', 'फ्रंट स्प्रोकेट']
    },
    {
      key: 'v_belt', nameHi: 'वी बेल्ट', badge: 'clutch', vehicleType: '2W',
      defaultRate: 700, rate4W: 700,
      synonyms: ['v belt', 'वी बेल्ट', 'cvt belt', 'सीवीटी बेल्ट', 'drive belt', 'ड्राइव बेल्ट']
    },

    // FILTERS (4 parts)
    {
      key: 'air_filter', nameHi: 'एयर फिल्टर', badge: 'filters', vehicleType: 'both',
      defaultRate: 180, rate4W: 450,
      synonyms: ['air filter', 'एयर फिल्टर', 'एअर फिल्टर', 'air cleaner', 'एयर क्लीनर']
    },
    {
      key: 'oil_filter', nameHi: 'ऑयल फिल्टर', badge: 'filters', vehicleType: 'both',
      defaultRate: 120, rate4W: 350,
      synonyms: ['oil filter', 'ऑयल फिल्टर', 'आयल फिल्टर']
    },
    {
      key: 'fuel_filter', nameHi: 'फ्यूल फिल्टर', badge: 'filters', vehicleType: 'both',
      defaultRate: 150, rate4W: 600,
      synonyms: ['fuel filter', 'फ्यूल फिल्टर', 'petrol filter', 'पेट्रोल फिल्टर', 'diesel filter', 'डीजल फिल्टर']
    },
    {
      key: 'cabin_filter', nameHi: 'केबिन फिल्टर', badge: 'filters', vehicleType: '4W',
      defaultRate: 450, rate4W: 450,
      synonyms: ['cabin filter', 'केबिन फिल्टर', 'ac filter', 'एसी फिल्टर']
    },

    // GENERAL SERVICE (20 parts)
    {
      key: 'general_service', nameHi: 'जनरल सर्विस', badge: 'general', vehicleType: 'both',
      defaultRate: 200, rate4W: 1500,
      synonyms: ['general service', 'जनरल सर्विस', 'general servicing', 'जनरल सर्विसिंग', 'service', 'सर्विस', 'servicing', 'सर्विसिंग']
    },
    {
      key: 'full_service', nameHi: 'फुल सर्विस', badge: 'general', vehicleType: 'both',
      defaultRate: 450, rate4W: 3000,
      synonyms: ['full service', 'फुल सर्विस', 'complete service', 'कंप्लीट सर्विस', 'major service', 'मेजर सर्विस']
    },
    {
      key: 'washing', nameHi: 'वाशिंग', badge: 'general', vehicleType: 'both',
      defaultRate: 100, rate4W: 300,
      synonyms: ['washing', 'वाशिंग', 'वॉशिंग', 'धुलाई', 'wash', 'वाश', 'water wash', 'वाटर वाश', 'bike wash', 'बाइक वाश', 'car wash', 'कार वाश']
    },
    {
      key: 'polish', nameHi: 'पॉलिश', badge: 'general', vehicleType: 'both',
      defaultRate: 250, rate4W: 800,
      synonyms: ['polish', 'पॉलिश', 'polishing', 'पॉलिशिंग']
    },
    {
      key: 'tyre', nameHi: 'टायर', badge: 'general', vehicleType: 'both',
      defaultRate: 1400, rate4W: 3500,
      synonyms: ['tyre', 'tire', 'टायर', 'tyre change', 'टायर चेंज', 'नया टायर']
    },
    {
      key: 'tube', nameHi: 'ट्यूब', badge: 'general', vehicleType: '2W',
      defaultRate: 250, rate4W: 250,
      synonyms: ['tube', 'ट्यूब', 'tyre tube', 'टायर ट्यूब']
    },
    {
      key: 'puncture', nameHi: 'पंक्चर', badge: 'general', vehicleType: 'both',
      defaultRate: 80, rate4W: 150,
      synonyms: ['puncture', 'पंक्चर', 'पंचर', 'puncture repair']
    },
    {
      key: 'headlight', nameHi: 'हेडलाइट', badge: 'general', vehicleType: 'both',
      defaultRate: 120, rate4W: 350,
      synonyms: ['headlight', 'head light', 'हेडलाइट', 'हेड लाइट', 'headlight bulb', 'हेडलाइट बल्ब']
    },
    {
      key: 'indicator', nameHi: 'इंडिकेटर', badge: 'general', vehicleType: 'both',
      defaultRate: 150, rate4W: 400,
      synonyms: ['indicator', 'इंडिकेटर', 'indicator light', 'इंडिकेटर लाइट', 'winker', 'विंकर']
    },
    {
      key: 'horn', nameHi: 'हॉर्न', badge: 'general', vehicleType: 'both',
      defaultRate: 180, rate4W: 450,
      synonyms: ['horn', 'हॉर्न', 'हार्न']
    },
    {
      key: 'side_mirror', nameHi: 'साइड मिरर', badge: 'general', vehicleType: 'both',
      defaultRate: 200, rate4W: 800,
      synonyms: ['side mirror', 'साइड मिरर', 'mirror', 'मिरर', 'शीशा']
    },
    {
      key: 'wiper_blade', nameHi: 'वाइपर ब्लेड', badge: 'general', vehicleType: '4W',
      defaultRate: 300, rate4W: 300,
      synonyms: ['wiper', 'वाइपर', 'wiper blade', 'वाइपर ब्लेड']
    },
    {
      key: 'fork_oil', nameHi: 'फोर्क ऑयल', badge: 'general', vehicleType: '2W',
      defaultRate: 200, rate4W: 200,
      synonyms: ['fork oil', 'फोर्क ऑयल', 'front fork oil', 'फ्रंट फोर्क ऑयल']
    },
    {
      key: 'shock_absorber', nameHi: 'शॉक अब्जॉर्बर', badge: 'general', vehicleType: 'both',
      defaultRate: 1400, rate4W: 3500,
      synonyms: ['shock absorber', 'शॉक अब्जॉर्बर', 'shocker', 'शॉकर', 'shocks', 'शॉक्स']
    },
    {
      key: 'tuning', nameHi: 'ट्यूनिंग', badge: 'general', vehicleType: 'both',
      defaultRate: 300, rate4W: 1000,
      synonyms: ['tuning', 'ट्यूनिंग', 'engine tuning', 'इंजन ट्यूनिंग']
    },
    {
      key: 'wheel_balancing', nameHi: 'व्हील बैलेंसिंग', badge: 'general', vehicleType: '4W',
      defaultRate: 600, rate4W: 600,
      synonyms: ['wheel balancing', 'व्हील बैलेंसिंग', 'balancing', 'बैलेंसिंग']
    },
    {
      key: 'ac_service', nameHi: 'एसी सर्विस', badge: 'general', vehicleType: '4W',
      defaultRate: 1500, rate4W: 1500,
      synonyms: ['ac service', 'एसी सर्विस', 'ac gas', 'एसी गैस']
    },
    {
      key: 'stand', nameHi: 'स्टैंड', badge: 'general', vehicleType: '2W',
      defaultRate: 150, rate4W: 150,
      synonyms: ['stand', 'स्टैंड', 'side stand', 'साइड स्टैंड', 'center stand', 'सेंटर स्टैंड']
    },
    {
      key: 'wheel_bearing', nameHi: 'व्हील बेयरिंग', badge: 'general', vehicleType: 'both',
      defaultRate: 250, rate4W: 700,
      synonyms: ['wheel bearing', 'व्हील बेयरिंग', 'bearing', 'बेयरिंग']
    },
    {
      key: 'race_wire', nameHi: 'रेस वायर', badge: 'general', vehicleType: '2W',
      defaultRate: 120, rate4W: 120,
      synonyms: ['race wire', 'रेस वायर', 'accelerator wire', 'एक्सीलरेटर वायर', 'accelerator cable', 'throttle cable', 'थ्रॉटल केबल']
    }
  ];

  // Frozen / Deep copy of parts table
  var PARTS_BY_KEY = {};
  var EXACT_SYNONYM_MAP = {}; // normalized full phrase -> partKey
  var COMPILED_SYNONYMS = []; // sorted list of multi/single token rules for findParts

  /**
   * Build-time table compilation and collision detection
   */
  (function buildTables() {
    for (var i = 0; i < RAW_PARTS.length; i++) {
      var p = RAW_PARTS[i];
      PARTS_BY_KEY[p.key] = p;

      var seenInPart = {};

      for (var j = 0; j < p.synonyms.length; j++) {
        var rawSyn = p.synonyms[j];
        var normSyn = normalize(rawSyn);
        if (!normSyn) {
          continue;
        }

        // Deduplicate inside the same part
        if (seenInPart[normSyn]) {
          continue;
        }
        seenInPart[normSyn] = true;

        // Collision check across different parts
        if (EXACT_SYNONYM_MAP[normSyn] && EXACT_SYNONYM_MAP[normSyn] !== p.key) {
          throw new Error('Collision in parts dictionary: "' + normSyn + '" mapped to ' + EXACT_SYNONYM_MAP[normSyn] + ' and ' + p.key);
        }
        EXACT_SYNONYM_MAP[normSyn] = p.key;

        // Tokenize synonym
        var synTokens = normSyn.split(' ');
        COMPILED_SYNONYMS.push({
          key: p.key,
          synonym: rawSyn,
          norm: normSyn,
          tokens: synTokens,
          tokenCount: synTokens.length,
          charLength: normSyn.length
        });

        // Generate joined variant for multi-word synonyms (e.g. 'brake pad' -> 'brakepad')
        if (synTokens.length > 1) {
          var joined = synTokens.join('');
          if (!seenInPart[joined]) {
            seenInPart[joined] = true;
            if (EXACT_SYNONYM_MAP[joined] && EXACT_SYNONYM_MAP[joined] !== p.key) {
              throw new Error('Collision in joined synonym: "' + joined + '" mapped to ' + EXACT_SYNONYM_MAP[joined] + ' and ' + p.key);
            }
            EXACT_SYNONYM_MAP[joined] = p.key;

            COMPILED_SYNONYMS.push({
              key: p.key,
              synonym: rawSyn,
              norm: joined,
              tokens: [joined],
              tokenCount: 1,
              charLength: joined.length
            });
          }
        }
      }
    }

    // Sort compiled synonyms: longest token count first, then longest character length
    COMPILED_SYNONYMS.sort(function (a, b) {
      if (b.tokenCount !== a.tokenCount) {
        return b.tokenCount - a.tokenCount;
      }
      return b.charLength - a.charLength;
    });
  })();

  /**
   * Tokenizes text into word tokens, recording exact start/end indices in the original text,
   * and whether the trailing delimiter is soft (whitespace / hyphen) or breaking (punctuation).
   */
  function tokenizeText(text) {
    var tokens = [];
    var i = 0;
    var len = text.length;

    var isDelim = function (c) {
      return /\s/.test(c) || c === '-' || c === '।' || c === '॥' || c === ',' ||
             c === ';' || c === ':' || c === '.' || c === '/' || c === '!' ||
             c === '?' || c === '(' || c === ')' || c === '[' || c === ']' ||
             c === '{' || c === '}' || c === '"' || c === '\'' || c === '“' ||
             c === '”' || c === '‘' || c === '’';
    };

    var isBreakingDelim = function (c) {
      return c === '।' || c === '॥' || c === ',' || c === ';' || c === ':' ||
             c === '.' || c === '!' || c === '?' || c === '(' || c === ')' ||
             c === '[' || c === ']' || c === '{' || c === '}' || c === '"' ||
             c === '“' || c === '”';
    };

    while (i < len) {
      while (i < len && isDelim(text.charAt(i))) {
        i++;
      }
      if (i >= len) {
        break;
      }

      var start = i;
      while (i < len && !isDelim(text.charAt(i))) {
        i++;
      }
      var end = i;

      var rawSlice = text.slice(start, end);
      var normSlice = normalize(rawSlice);

      // Check trailing separator between this token and the next
      var hasBreakingSep = false;
      var sepIdx = end;
      while (sepIdx < len && isDelim(text.charAt(sepIdx))) {
        if (isBreakingDelim(text.charAt(sepIdx))) {
          hasBreakingSep = true;
        }
        sepIdx++;
      }

      tokens.push({
        raw: rawSlice,
        norm: normSlice,
        start: start,
        end: end,
        hasBreakingSep: hasBreakingSep
      });
    }

    return tokens;
  }

  /**
   * Public API Implementation
   */
  var dictionary = {
    normalize: normalize,

    getParts: function () {
      return deepClone(RAW_PARTS);
    },

    getPart: function (key) {
      if (!key || typeof key !== 'string') {
        return null;
      }
      if (Object.prototype.hasOwnProperty.call(PARTS_BY_KEY, key)) {
        return deepClone(PARTS_BY_KEY[key]);
      }
      return null;
    },

    getBadge: function (key) {
      if (!key || typeof key !== 'string') {
        return null;
      }
      if (Object.prototype.hasOwnProperty.call(PARTS_BY_KEY, key)) {
        return PARTS_BY_KEY[key].badge;
      }
      return null;
    },

    getRate: function (key, vehicleType) {
      if (!key || typeof key !== 'string') {
        return null;
      }
      if (Object.prototype.hasOwnProperty.call(PARTS_BY_KEY, key)) {
        var part = PARTS_BY_KEY[key];
        return (vehicleType === '4W') ? part.rate4W : part.defaultRate;
      }
      return null;
    },

    partsForBadge: function (badgeKey) {
      if (!badgeKey || typeof badgeKey !== 'string') {
        return [];
      }
      var list = [];
      for (var i = 0; i < RAW_PARTS.length; i++) {
        if (RAW_PARTS[i].badge === badgeKey) {
          list.push(deepClone(RAW_PARTS[i]));
        }
      }
      return list;
    },

    findPartKey: function (text) {
      if (typeof text !== 'string') {
        return null;
      }
      var norm = normalize(text);
      if (!norm) {
        return null;
      }
      if (Object.prototype.hasOwnProperty.call(EXACT_SYNONYM_MAP, norm)) {
        return EXACT_SYNONYM_MAP[norm];
      }
      return null;
    },

    findParts: function (text) {
      if (typeof text !== 'string' || text.length === 0) {
        return [];
      }

      var tokens = tokenizeText(text);
      var matches = [];
      var tIdx = 0;

      while (tIdx < tokens.length) {
        var matched = false;

        // Try longest compiled synonyms first
        for (var s = 0; s < COMPILED_SYNONYMS.length; s++) {
          var rule = COMPILED_SYNONYMS[s];
          var reqLen = rule.tokenCount;

          if (tIdx + reqLen <= tokens.length) {
            // Check token match
            var tokensMatch = true;
            for (var k = 0; k < reqLen; k++) {
              if (tokens[tIdx + k].norm !== rule.tokens[k]) {
                tokensMatch = false;
                break;
              }
              // If not the last token of the rule, ensure no breaking delimiter (comma, danda) separates them
              if (k < reqLen - 1 && tokens[tIdx + k].hasBreakingSep) {
                tokensMatch = false;
                break;
              }
            }

            if (tokensMatch) {
              var startPos = tokens[tIdx].start;
              var endPos = tokens[tIdx + reqLen - 1].end;
              matches.push({
                key: rule.key,
                start: startPos,
                end: endPos,
                raw: text.slice(startPos, endPos),
                synonym: rule.synonym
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
  };

  // Expose BADGES via getter returning deep clone on every access
  Object.defineProperty(dictionary, 'BADGES', {
    get: function () {
      return deepClone(INTERNAL_BADGES);
    },
    enumerable: true,
    configurable: false
  });

  root.BoloCard.dictionary = dictionary;

  // Node.js test environment export
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = dictionary;
  }
})();
