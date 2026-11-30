/**
 * BoloCard - Main UI Application Module
 * Renders job cards, Live Daily Galla strip, Rate-Card quick add, bilingual toggle,
 * overflow menu modals, and Estimate Slip modal using pure DOM APIs.
 * 100% textContent & createElement - zero unsanitized sinks.
 */

(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var LANG_STORAGE_KEY = 'bolocard_lang';
  var activeCardId = null;
  var activeSlipCardId = null;
  var currentLang = 'hi';
  var activePage = 'home';
  var activeRateCat = 'all';
  var activeGallaFilter = 'all';

  var RATE_CARD_KEYS = [
    { key: 'engine_oil', en: 'Engine Oil', sub: '20W40' },
    { key: 'front_brake_pad', en: 'Front Brake Pad', sub: 'Disc/Drum' },
    { key: 'clutch_wire', en: 'Clutch Wire', sub: 'OEM Cable' },
    { key: 'air_filter', en: 'Air Filter', sub: 'Clean/New' },
    { key: 'general_service', en: 'General Service', sub: 'Tuning+Wash' },
    { key: 'spark_plug', en: 'Spark Plug', sub: 'Standard' }
  ];

  var I18N = {
    hi: {
      brand_tagline: 'बोलो, जॉब-कार्ड तैयार',
      badge_offline_text: 'OFFLINE READY',
      btn_demo: '▶ Live Demo',
      menu_heading: 'गैराज टूल्स व जानकारी',
      menu_reset: 'डेमो डेटा रीसेट करें',
      menu_clear: 'सारे कार्ड साफ़ करें',
      menu_tips: 'बोलने के टिप्स',
      menu_workshop: 'वर्कशॉप व रेट-कार्ड जानकारी',
      galla_badge: 'गल्ला / DAILY SUMMARY',
      galla_sub: 'आज की कुल गाड़ियां व वसूली विवरण',
      kpi_vehicles: 'कुल गाड़ियां',
      kpi_work: 'कुल काम',
      kpi_paid: 'मिला (Paid)',
      kpi_due: 'बाकी (Due)',
      voice_title: 'आपने बोला (Voice Console)',
      mic_ready: 'MIC READY',
      mic_listening: 'सुन रहा हूँ... बोलिए',
      btn_speak: 'बोलकर लिखें',
      btn_listening: 'सुन रहा हूँ... (सुनना बंद करें)',
      transcript_header: 'सुनाई दिया (Live Text)',
      btn_clear: 'साफ़ करें',
      transcript_placeholder: 'यहाँ आपकी बोली हुई बात दिखेगी...',
      quick_examples_title: 'जल्दी बोलने के उदाहरण (टैप करें):',
      typed_label: 'यहाँ लिखकर भी भेज सकते हैं:',
      typed_placeholder: 'यहाँ लिखकर भी भेज सकते हैं...',
      btn_send: 'भेजें',
      rate_card_title: 'दुकान रेट-कार्ड (1-Tap Add)',
      rate_card_tag: 'मानक दरें',
      btn_all_rates: 'सभी 59 दरें',
      btn_hide_rates: 'बंद करें',
      btn_add_custom_rate: '+ जोड़ें',
      rate_card_sub: 'पार्ट पर टैप करें, वह सीधे सक्रिय जॉब-कार्ड में जुड़ जाएगा:',
      active_cards_title: 'सक्रिय जॉब-कार्ड्स (ACTIVE CARDS)',
      guide_title: 'बोलने के टिप्स व कमांड',
      guide_sub: 'गैराज के काम बोलते समय ये आसान वाक्य बोलें:',
      guide_ex1_title: '1. नया जॉब कार्ड बनाना:',
      guide_ex1_text: '"गाड़ी Activa 6G, नंबर CG 04 RT 2468, कस्टमर नाम... इंजन ऑयल 420, ब्रेक पैड 350"',
      guide_ex2_title: '2. बोलते-बोलते सुधार (Self-Correction):',
      guide_ex2_text: '"फ्रंट ब्रेक पैड 350 नहीं रुको 400" या "जनरल सर्विस हटा दो"',
      guide_ex3_title: '3. आज का गल्ला हिसाब:',
      guide_ex3_text: '"आज का हिसाब बताओ"',
      btn_understood: 'समझ गया / बंद करें',
      workshop_title: 'वर्कशॉप व रेट-कार्ड जानकारी',
      workshop_name_label: 'वर्कशॉप का नाम (पर्ची और हेडर पर दिखेगा):',
      workshop_note: 'सभी डेटा आपके ब्राउज़र (localStorage) में सुरक्षित रहता है। 59 ऑटोमोबाइल पार्ट्स की मानक दरें पहले से लोड हैं।',
      btn_save_close: 'सेव करें व बंद करें',
      btn_cancel: 'रद्द करें',
      dock_cards: 'कार्ड्स',
      dock_galla: 'गल्ला',
      dock_speak: 'बोलें',
      dock_slip: 'पर्ची',
      dock_tips: 'टिप्स',
      bottom_live_demo: '▶ लाइव डेमो',
      bottom_view_slip: 'पर्ची देखें',
      empty_cards: 'कोई जॉब-कार्ड नहीं है। ऊपर बोलकर लिखें या डेमो डेटा लोड करें।',
      health_label: 'व्हीकल हेल्थ सिस्टम',
      prev_visit_today: 'पिछली विज़िट: आज',
      prev_visit_days: ' दिन पहले',
      prev_visit_prefix: 'पिछली विज़िट: ',
      delivery_prefix: 'डिलीवरी: ',
      pending_tag: 'Pending Customer Approval',
      btn_approve: 'मंज़ूर',
      btn_wa_approve: 'WhatsApp मंज़ूरी',
      total_label: 'कुल बिल ',
      status_label_paid: 'Paid',
      status_label_due: 'बाकी ₹',
      btn_slip: 'पर्ची भेजें',
      btn_card_speak: 'बोलकर सुनाएं',
      galla_heading: 'आज का गल्ला (हिसाब)',
      galla_m_vehicles: 'कुल गाड़ियाँ',
      galla_m_work: 'कुल काम',
      galla_m_paid: 'मिला (Paid)',
      galla_m_due: 'बाकी (Due)',
      slip_pay_full: 'पूरा पैसा मिला',
      slip_pay_due: 'फिर से बाकी करें',
      slip_wa: 'WhatsApp पर भेजें',
      slip_png: 'PNG डाउनलोड',
      slip_listen: 'एस्टीमेट सुनें 🔊',
      slip_print: 'प्रिंट करें',
      slip_close: 'बंद करें',
      msg_empty_input: 'पहले कुछ लिखिए।',
      msg_reset_done: 'डेमो डेटा रीसेट हो गया।',
      msg_cleared: 'सारे जॉब-कार्ड साफ़ कर दिए गए।',
      msg_shop_saved: 'वर्कशॉप नाम सेव हो गया।',
      msg_status_updated: 'स्टेटस अपडेट किया गया।',
      msg_rate_added: 'जुड़ा: ',
      msg_no_card_slip: 'पर्ची दिखाने के लिए कोई कार्ड उपलब्ध नहीं है।',
      status_opt_working: 'काम चालू',
      status_opt_ready: 'Ready for Pickup',
      status_opt_delivered: 'Delivered',
      vehicles_unit: ' वाहन',
      cards_badge_unit: ' CARDS',
      nav_home: 'होम / जॉब-कार्ड',
      nav_rates: 'दुकान रेट-कार्ड',
      nav_slip: 'पर्ची / बिल',
      nav_galla: 'गल्ला / हिसाब',
      nav_settings: 'सेटिंग्स व मदद',
      mob_home: 'होम',
      mob_rates: 'रेट-कार्ड',
      mob_galla: 'गल्ला हिसाब',
      mob_settings: 'सेटिंग्स',
      mic_cta_sub: 'साफ आवाज में बोलें — गाड़ी नंबर, पार्ट और कारीगरी की लागत',
      kpi_paid_short: 'मिला:',
      kpi_due_sub: 'बकाया वसूली',
      rates_page_title: 'दुकान रेट-कार्ड मैनेजर (Rate Card & Parts)',
      rates_page_sub: 'सभी मानक दरें — टैप करके सीधे सक्रिय जॉब-कार्ड में जोड़ें या रेट संपादित करें',
      rates_total_lbl: 'कुल आइटम्स',
      cat_all: 'सभी',
      cat_engine: 'इंजन व ऑयल',
      cat_brakes: 'ब्रेक्स',
      cat_clutch: 'क्लच व चेन',
      cat_filters: 'फिल्टर',
      cat_general: 'जनरल सर्विस',
      custom_rate_heading: 'नया आइटम जोड़ें',
      custom_name_lbl: 'पार्ट / सर्विस का नाम *',
      custom_cat_lbl: 'श्रेणी चुनें',
      custom_price_lbl: 'कीमत (₹) *',
      btn_save_custom_rate: 'रेट-कार्ड में सेव करें',
      btn_back_cards: '← वापस जॉब-कार्ड पर',
      galla_page_title: 'आज का गल्ला व दैनिक हिसाब',
      galla_page_sub: 'सभी जॉब-कार्ड, भुगतान इतिहास और बाकी उधारी विवरण',
      gf_all: 'सभी',
      gf_working: 'काम चालू',
      gf_ready: 'तैयार',
      gf_paid: 'भुगतान पूर्ण',
      gf_due: 'उधारी / बाकी',
      settings_title: 'दुकान जानकारी व बिल हैडर',
      workshop_city_label: 'शहर / पता',
      settings_lang_lbl: 'भाषा प्राथमिकता (Language)',
      slip_preview_lbl: 'थर्मल पर्ची प्रीव्यू (SLIP HEADER)',
      btn_save_settings: 'दुकान प्रोफाइल सेव करें',
      data_utils_title: 'गैराज डेटा यूटिलिटी',
      guide_ex4_title: '4. गल्ला व हिसाब पूछना:',
      guide_ex4_text: '"आज का हिसाब बताओ"'
    },
    en: {
      brand_tagline: 'Speak & Job-Card is Ready',
      badge_offline_text: 'OFFLINE READY',
      btn_demo: '▶ Live Demo',
      menu_heading: 'Workshop Tools & Info',
      menu_reset: 'Load / Reset Demo Data',
      menu_clear: 'Clear All Cards',
      menu_tips: 'Quick Voice Tips',
      menu_workshop: 'Workshop & Rate Info',
      galla_badge: 'GALLA / DAILY SUMMARY',
      galla_sub: "Today's total vehicles and collection ledger",
      kpi_vehicles: 'Total Vehicles',
      kpi_work: 'Total Work',
      kpi_paid: 'Received (Paid)',
      kpi_due: 'Pending (Due)',
      voice_title: 'Spoken Stream (Voice Console)',
      mic_ready: 'MIC READY',
      mic_listening: 'Listening... Speak Now',
      btn_speak: 'Tap to Speak',
      btn_listening: 'Listening... (Stop Listening)',
      transcript_header: 'Live Recognized Text',
      btn_clear: 'Clear',
      transcript_placeholder: 'Your spoken workshop commands will appear here...',
      quick_examples_title: 'Quick Voice Examples (Tap to Run):',
      typed_label: 'Or type manually here (Keyboard Fallback):',
      typed_placeholder: 'Type parts, vehicle, or command (e.g. Honda oil 350)...',
      btn_send: 'Send',
      rate_card_title: 'Shop Rate-Card (1-Tap Add)',
      rate_card_tag: 'STANDARD RATES',
      btn_all_rates: 'All 59 Rates',
      btn_hide_rates: 'Hide List',
      btn_add_custom_rate: '+ Add',
      rate_card_sub: 'Tap any standard part to add directly to the active job card:',
      active_cards_title: 'ACTIVE WORKSHOP JOB CARDS',
      guide_title: 'Quick Voice Commands Guide',
      guide_sub: 'Speak natural Hindi/English phrases for fast job-card entry:',
      guide_ex1_title: '1. Create New Job Card:',
      guide_ex1_text: '"गाड़ी Activa 6G, नंबर CG 04 RT 2468, customer name... engine oil 420, brake pad 350"',
      guide_ex2_title: '2. Live Self-Correction:',
      guide_ex2_text: '"फ्रंट ब्रेक पैड 350 नहीं रुको 400" or "जनरल सर्विस हटा दो"',
      guide_ex3_title: '3. Daily Galla Summary:',
      guide_ex3_text: '"आज का हिसाब बताओ"',
      btn_understood: 'Got It / Close',
      workshop_title: 'Workshop & Rate-Card Info',
      workshop_name_label: 'Workshop Name (shown on header & slips):',
      workshop_note: 'All job cards stay saved locally in browser storage (localStorage). 59 standard parts & rates are preloaded.',
      btn_save_close: 'Save & Close',
      btn_cancel: 'Cancel',
      dock_cards: 'Cards',
      dock_galla: 'Galla',
      dock_speak: 'Speak',
      dock_slip: 'Slip',
      dock_tips: 'Tips',
      bottom_live_demo: '▶ Live Demo',
      bottom_view_slip: 'View Slip',
      empty_cards: 'No job cards yet. Tap Speak, type above, or load demo data from menu.',
      health_label: 'Vehicle Health System',
      prev_visit_today: 'Previous Visit: Today',
      prev_visit_days: ' days ago',
      prev_visit_prefix: 'Previous Visit: ',
      delivery_prefix: 'Delivery: ',
      pending_tag: 'Pending Customer Approval',
      btn_approve: 'Approve',
      btn_wa_approve: 'Ask on WhatsApp',
      total_label: 'Approved Total ',
      status_label_paid: 'Paid',
      status_label_due: 'Due ₹',
      btn_slip: 'Send / View Slip',
      btn_card_speak: 'Read Aloud',
      galla_heading: "Today's Galla Summary",
      galla_m_vehicles: 'Total Vehicles',
      galla_m_work: 'Total Work',
      galla_m_paid: 'Paid',
      galla_m_due: 'Due',
      slip_pay_full: 'Mark Paid',
      slip_pay_due: 'Mark Due',
      slip_wa: 'Share on WhatsApp',
      slip_png: 'Download PNG',
      slip_listen: 'Listen Estimate 🔊',
      slip_print: 'Print Slip',
      slip_close: 'Close',
      msg_empty_input: 'Please type something first.',
      msg_reset_done: 'Demo data restored.',
      msg_cleared: 'All job cards cleared.',
      msg_shop_saved: 'Workshop name updated.',
      msg_status_updated: 'Job card status updated.',
      msg_rate_added: 'Added: ',
      msg_no_card_slip: 'No job card available to open slip.',
      status_opt_working: 'In Progress',
      status_opt_ready: 'Ready for Pickup',
      status_opt_delivered: 'Delivered',
      vehicles_unit: ' Vehicles',
      cards_badge_unit: ' CARDS',
      nav_home: 'Home / Job Cards',
      nav_rates: 'Shop Rate-Card',
      nav_slip: 'Estimate Slip',
      nav_galla: 'Daily Galla',
      nav_settings: 'Settings & Help',
      mob_home: 'Home',
      mob_rates: 'Rates',
      mob_galla: 'Galla',
      mob_settings: 'Settings',
      mic_cta_sub: 'Speak clearly — vehicle number, parts and labour charge',
      kpi_paid_short: 'Paid:',
      kpi_due_sub: 'Pending Recovery',
      rates_page_title: 'Shop Rate-Card Manager (Rate Card & Parts)',
      rates_page_sub: 'All standard rates — tap to add directly to active job card or edit price',
      rates_total_lbl: 'Total Items',
      cat_all: 'All',
      cat_engine: 'Engine & Oil',
      cat_brakes: 'Brakes',
      cat_clutch: 'Clutch & Chain',
      cat_filters: 'Filters',
      cat_general: 'General Service',
      custom_rate_heading: 'Add Custom Item',
      custom_name_lbl: 'Part / Service Name *',
      custom_cat_lbl: 'Select Category',
      custom_price_lbl: 'Price (₹) *',
      btn_save_custom_rate: 'Save to Rate Card',
      btn_back_cards: '← Back to Job Cards',
      galla_page_title: 'Today Galla & Daily Ledger',
      galla_page_sub: 'All job cards, payment history and pending dues summary',
      gf_all: 'All',
      gf_working: 'Working',
      gf_ready: 'Ready',
      gf_paid: 'Fully Paid',
      gf_due: 'Due / Udhaari',
      settings_title: 'Workshop Info & Bill Header',
      workshop_city_label: 'City / Address',
      settings_lang_lbl: 'Language Preference',
      slip_preview_lbl: 'THERMAL SLIP PREVIEW (SLIP HEADER)',
      btn_save_settings: 'Save Shop Profile',
      data_utils_title: 'Garage Data Utilities',
      guide_ex4_title: '4. Ask Daily Galla:',
      guide_ex4_text: '"आज का हिसाब बताओ"'
    }
  };

  window.BoloCard = window.BoloCard || {};

  function t(key) {
    var dict = I18N[currentLang] || I18N.hi;
    if (Object.prototype.hasOwnProperty.call(dict, key)) {
      return dict[key];
    }
    return (I18N.hi && I18N.hi[key]) || key;
  }

  function loadSavedLang() {
    try {
      var saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'en' || saved === 'hi') {
        currentLang = saved;
      }
    } catch (e) {
      currentLang = 'hi';
    }
  }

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

  function getTargetCardForQuickAdd() {
    var store = BoloCard.store;
    if (!store) {
      return null;
    }
    var cards = store.getCards();
    if (!cards || cards.length === 0) {
      return null;
    }
    if (activeCardId) {
      for (var i = 0; i < cards.length; i++) {
        if (cards[i].id === activeCardId && cards[i].status !== 'Delivered') {
          return cards[i];
        }
      }
    }
    for (var j = cards.length - 1; j >= 0; j--) {
      if (cards[j].status !== 'Delivered') {
        return cards[j];
      }
    }
    return cards[cards.length - 1];
  }

  function updateGallaAndHeaderCounts() {
    var store = BoloCard.store;
    if (!store) {
      return;
    }

    var shopName = (typeof store.getShopName === 'function') ? store.getShopName() : 'विश्वकर्मा ऑटो वर्क्स, रायपुर';
    var shopCity = (typeof store.getShopCity === 'function') ? store.getShopCity() : 'रायपुर, छत्तीसगढ़';

    var shopEl = document.getElementById('shop-name-display');
    if (shopEl) {
      shopEl.textContent = shopName;
    }
    var shopMobEl = document.getElementById('shop-name-mobile');
    if (shopMobEl) {
      shopMobEl.textContent = shopName;
    }
    var footerShopEl = document.getElementById('footer-shop-name');
    if (footerShopEl) {
      footerShopEl.textContent = shopName;
    }
    var shopCityEl = document.getElementById('shop-city-display');
    if (shopCityEl) {
      shopCityEl.textContent = shopCity + ' • ' + (currentLang === 'en' ? 'Offline Ready' : 'ऑफलाइन रेडी');
    }

    var summary = (typeof store.getTodaySummary === 'function')
      ? store.getTodaySummary()
      : { vehicleCount: 0, totalWork: 0, received: 0, pending: 0 };

    var vehEl = document.getElementById('galla-kpi-vehicles');
    var workEl = document.getElementById('galla-kpi-work');
    var paidEl = document.getElementById('galla-kpi-paid');
    var dueEl = document.getElementById('galla-kpi-due');

    if (vehEl) {
      vehEl.textContent = summary.vehicleCount + t('vehicles_unit');
    }
    if (workEl) {
      workEl.textContent = '₹' + summary.totalWork;
    }
    if (paidEl) {
      paidEl.textContent = '₹' + summary.received;
    }
    if (dueEl) {
      dueEl.textContent = '₹' + summary.pending;
    }

    var lVeh = document.getElementById('ledger-kpi-vehicles');
    var lWork = document.getElementById('ledger-kpi-work');
    var lPaid = document.getElementById('ledger-kpi-paid');
    var lDue = document.getElementById('ledger-kpi-due');
    if (lVeh) { lVeh.textContent = String(summary.vehicleCount); }
    if (lWork) { lWork.textContent = '₹' + summary.totalWork; }
    if (lPaid) { lPaid.textContent = '₹' + summary.received; }
    if (lDue) { lDue.textContent = '₹' + summary.pending; }

    var cards = store.getCards();
    var activeCards = cards.filter(function (c) {
      return c && c.status !== 'Delivered' && c.status !== 'Cancelled';
    });
    var countBadge = document.getElementById('cards-count-badge');
    if (countBadge) {
      countBadge.textContent = (cards.length === 0)
        ? '0 CARDS'
        : (activeCards.length + (currentLang === 'en' ? ' ACTIVE' : ' सक्रिय'));
    }

    var target = getTargetCardForQuickAdd();
    var activeHint = document.getElementById('cards-active-hint');
    var desktopLabel = document.getElementById('desktop-active-card-label');
    if (target) {
      var labelText = target.jobNo + ' • ' + (target.customerName || '') + (target.vehicleModel ? (' (' + target.vehicleModel + ')') : '');
      if (activeHint) {
        activeHint.textContent = target.jobNo;
      }
      if (desktopLabel) {
        desktopLabel.textContent = labelText;
      }
    } else {
      if (activeHint) {
        activeHint.textContent = '';
      }
      if (desktopLabel) {
        desktopLabel.textContent = currentLang === 'en' ? 'No Active Card' : 'कोई सक्रिय कार्ड नहीं';
      }
    }
  }

  var lastRateAdd = null;

  function getEffectiveRate(partKey, fallbackRate) {
    if (BoloCard.store && typeof BoloCard.store.getCustomRates === 'function') {
      var overrides = BoloCard.store.getCustomRates();
      if (Object.prototype.hasOwnProperty.call(overrides, partKey) && typeof overrides[partKey] === 'number') {
        return overrides[partKey];
      }
    }
    return fallbackRate;
  }

  function renderRateCardGrid() {
    var grid = document.getElementById('rate-card-grid');
    var dict = BoloCard.dictionary;
    if (!grid || !dict || typeof dict.getPart !== 'function') {
      return;
    }

    var fragment = document.createDocumentFragment();

    for (var i = 0; i < RATE_CARD_KEYS.length; i++) {
      (function (entry) {
        var part = dict.getPart(entry.key);
        if (!part) {
          return;
        }
        var baseRate = (typeof dict.getRate === 'function') ? dict.getRate(entry.key, '2W') : part.defaultRate;
        var rate = getEffectiveRate(entry.key, baseRate);
        if (typeof rate !== 'number' || !Number.isFinite(rate)) {
          return;
        }

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rate-chip';
        btn.setAttribute('data-part-key', entry.key);

        var infoDiv = document.createElement('div');
        infoDiv.className = 'rate-chip-info';

        var nameSpan = document.createElement('span');
        nameSpan.className = 'rate-chip-name';
        nameSpan.textContent = (currentLang === 'en') ? entry.en : part.nameHi;

        var subSpan = document.createElement('span');
        subSpan.className = 'rate-chip-sub';
        subSpan.textContent = (currentLang === 'en') ? part.nameHi : entry.sub;

        infoDiv.appendChild(nameSpan);
        infoDiv.appendChild(subSpan);

        var priceSpan = document.createElement('span');
        priceSpan.className = 'rate-chip-price';
        priceSpan.textContent = '₹' + rate;

        btn.appendChild(infoDiv);
        btn.appendChild(priceSpan);

        btn.addEventListener('click', function () {
          handleQuickRateAdd(part, rate, entry);
        });

        fragment.appendChild(btn);
      })(RATE_CARD_KEYS[i]);
    }

    grid.replaceChildren(fragment);

    var drawer = document.getElementById('all-rates-drawer');
    if (drawer && !drawer.hidden) {
      var searchInput = document.getElementById('rate-search-input');
      renderAllRatesList(searchInput ? searchInput.value : '');
    }
  }

  function renderAllRatesList(filterText) {
    var listEl = document.getElementById('all-rates-list');
    var dict = BoloCard.dictionary;
    var store = BoloCard.store;
    if (!listEl || !dict || typeof dict.getParts !== 'function') {
      return;
    }

    var q = (typeof filterText === 'string') ? filterText.trim().toLowerCase() : '';
    var parts = dict.getParts();
    var customItems = (store && typeof store.getCustomRateItems === 'function') ? store.getCustomRateItems() : [];
    var combined = [];

    for (var c = 0; c < customItems.length; c++) {
      combined.push({
        key: customItems[c].key,
        nameHi: customItems[c].nameHi,
        badge: customItems[c].badge || 'general',
        rate: getEffectiveRate(customItems[c].key, customItems[c].rate),
        synonyms: []
      });
    }
    for (var p = 0; p < parts.length; p++) {
      var part = parts[p];
      var baseR = dict.getRate(part.key, '2W');
      combined.push({
        key: part.key,
        nameHi: part.nameHi,
        badge: part.badge,
        rate: getEffectiveRate(part.key, baseR),
        synonyms: part.synonyms || []
      });
    }

    var totalCountEl = document.getElementById('rates-total-count');
    if (totalCountEl) {
      totalCountEl.textContent = String(combined.length);
    }

    var fragment = document.createDocumentFragment();
    for (var i = 0; i < combined.length; i++) {
      (function (item) {
        if (activeRateCat !== 'all') {
          var itemCat = (item.badge || 'general').toLowerCase();
          if (itemCat !== activeRateCat) {
            return;
          }
        }
        if (q) {
          var hay = (item.nameHi + ' ' + item.key + ' ' + item.synonyms.join(' ')).toLowerCase();
          if (hay.indexOf(q) === -1) {
            return;
          }
        }
        var row = document.createElement('div');
        row.className = 'rate-row-item';
        row.setAttribute('data-rate-key', item.key);

        var addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'rate-row-add';

        var lblSpan = document.createElement('span');
        lblSpan.textContent = item.nameHi;

        var prSpan = document.createElement('span');
        prSpan.className = 'rate-chip-price';
        prSpan.textContent = '₹' + item.rate;

        addBtn.appendChild(lblSpan);
        addBtn.appendChild(prSpan);
        addBtn.addEventListener('click', function () {
          handleQuickRateAdd(item, item.rate, { en: item.nameHi });
        });

        var editWrap = document.createElement('div');
        editWrap.className = 'rate-row-edit-wrap';

        var rateInput = document.createElement('input');
        rateInput.type = 'number';
        rateInput.min = '1';
        rateInput.max = '500000';
        rateInput.className = 'rate-edit-input';
        rateInput.value = String(item.rate);
        rateInput.setAttribute('aria-label', item.nameHi + ' rate');

        var saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'btn-save-rate';
        saveBtn.textContent = currentLang === 'en' ? 'Save' : 'सेव';
        saveBtn.addEventListener('click', function () {
          var val = parseInt(rateInput.value, 10);
          if (!Number.isFinite(val) || val <= 0) {
            return;
          }
          if (store && typeof store.setCustomRate === 'function') {
            store.setCustomRate(item.key, val);
            renderRateCardGrid();
            renderFeedback((currentLang === 'en' ? 'Rate saved: ' : 'रेट सेव हुआ: ') + item.nameHi + ' ₹' + val, false);
          }
        });

        editWrap.appendChild(rateInput);
        editWrap.appendChild(saveBtn);
        row.appendChild(addBtn);
        row.appendChild(editWrap);
        fragment.appendChild(row);
      })(combined[i]);
    }

    listEl.replaceChildren(fragment);
  }

  function handleQuickRateAdd(part, rate, entry) {
    var store = BoloCard.store;
    if (!store) {
      return;
    }
    var target = getTargetCardForQuickAdd();
    var nowMs = Date.now();
    if (target && lastRateAdd && lastRateAdd.key === part.key && lastRateAdd.cardId === target.id && (nowMs - lastRateAdd.ts) < 400) {
      return;
    }

    if (!target) {
      target = store.createCard({
        customerName: currentLang === 'en' ? 'Walk-in Customer' : 'वॉक-इन ग्राहक',
        vehicleModel: '2W Vehicle',
        vehicleNumber: '',
        status: 'काम चालू'
      });
    }

    lastRateAdd = { key: part.key, cardId: target.id, ts: nowMs };
    activeCardId = target.id;
    store.addItem(target.id, {
      name: part.nameHi,
      amount: rate,
      partKey: part.key,
      badge: part.badge || 'general',
      approval: 'approved',
      lowConfidence: false
    });

    var displayName = (currentLang === 'en' && entry && entry.en) ? entry.en : part.nameHi;
    renderFeedback(t('msg_rate_added') + displayName + ' (₹' + rate + ') -> ' + target.jobNo, false);
    app.renderAll();
  }

  function renderCardElement(card) {
    var store = BoloCard.store;
    var totalAmount = store.computeTotal(card);
    var activeBadges = store.computeBadges(card);
    var selectedTarget = getTargetCardForQuickAdd();

    var cardEl = document.createElement('article');
    cardEl.className = 'card';
    cardEl.setAttribute('data-card-id', card.id);
    if (card.status === 'Delivered') {
      cardEl.classList.add('card-status-delivered');
    } else if (card.status === 'काम चालू') {
      cardEl.classList.add('card-status-working');
    }
    if (selectedTarget && selectedTarget.id === card.id) {
      cardEl.classList.add('is-selected-card');
    }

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
    vehicleRow.appendChild(modelSpan);

    if (card.vehicleNumber && typeof card.vehicleNumber === 'string' && card.vehicleNumber.trim().length > 0) {
      var plateSpan = document.createElement('span');
      plateSpan.className = 'vehicle-plate vehicle-number';
      plateSpan.textContent = card.vehicleNumber.trim();
      vehicleRow.appendChild(plateSpan);
    }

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
          ? t('prev_visit_today')
          : (t('prev_visit_prefix') + latestOlder.daysAgo + t('prev_visit_days'));
        cardEl.appendChild(prevEl);
      }
    }

    // 4. Delivery Note Row
    if (card.deliveryNote) {
      var noteEl = document.createElement('div');
      noteEl.className = 'card-note-row';
      noteEl.textContent = t('delivery_prefix') + card.deliveryNote;
      cardEl.appendChild(noteEl);
    }

    // 5. Five Health Badges
    var badgeLabel = document.createElement('div');
    badgeLabel.className = 'health-badges-label';
    badgeLabel.textContent = t('health_label');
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

    // 6. Line Items Table with Dotted Leaders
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
            tagSpan.textContent = t('pending_tag');
            actionsRow.appendChild(tagSpan);

            var btnGroup = document.createElement('div');
            btnGroup.className = 'pending-btn-group';

            var approveBtn = document.createElement('button');
            approveBtn.type = 'button';
            approveBtn.className = 'btn-approve';
            approveBtn.textContent = t('btn_approve');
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
              waLink.textContent = t('btn_wa_approve');
              btnGroup.appendChild(waLink);
            }

            actionsRow.appendChild(btnGroup);
            itemsTable.appendChild(actionsRow);
          }
        })(card.items[i]);
      }
    }
    cardEl.appendChild(itemsTable);

    // 7. Summary Row (Total + Paid/Due Badge)
    var summaryRow = document.createElement('div');
    summaryRow.className = 'card-summary-row';

    var totalEl = document.createElement('div');
    totalEl.className = 'card-total';
    totalEl.appendChild(document.createTextNode(t('total_label')));

    var amountSpan = document.createElement('span');
    amountSpan.className = 'amount';
    amountSpan.textContent = '₹' + totalAmount;
    totalEl.appendChild(amountSpan);

    var paySpan = document.createElement('span');
    paySpan.className = 'pay-status';
    if (card.payment && card.payment.status === 'paid') {
      paySpan.classList.add('pay-paid');
      paySpan.textContent = t('status_label_paid');
    } else {
      paySpan.classList.add('pay-due');
      var paidAmt = (card.payment && typeof card.payment.paidAmount === 'number') ? card.payment.paidAmount : 0;
      var remaining = Math.max(0, totalAmount - paidAmt);
      paySpan.textContent = t('status_label_due') + remaining;
    }

    summaryRow.appendChild(totalEl);
    summaryRow.appendChild(paySpan);
    cardEl.appendChild(summaryRow);

    // 8. Card Bottom Action Bar (Slip, Read Aloud, Status Switcher)
    var actionsBar = document.createElement('div');
    actionsBar.className = 'card-actions-bar';

    var btnPair = document.createElement('div');
    btnPair.className = 'card-action-btns';

    var slipBtn = document.createElement('button');
    slipBtn.className = 'btn btn-slip';
    slipBtn.type = 'button';
    slipBtn.textContent = t('btn_slip');
    slipBtn.addEventListener('click', function () {
      activeCardId = card.id;
      openSlipPanel(card.id);
    });
    btnPair.appendChild(slipBtn);

    var readBtn = document.createElement('button');
    readBtn.className = 'btn btn-card-speak';
    readBtn.type = 'button';
    readBtn.textContent = t('btn_card_speak');
    readBtn.addEventListener('click', function () {
      speakCardEstimate(card);
    });
    btnPair.appendChild(readBtn);

    var statusSelect = document.createElement('select');
    statusSelect.className = 'card-status-select';
    statusSelect.setAttribute('aria-label', card.jobNo + ' Status');

    var statusOpts = [
      { value: 'काम चालू', label: t('status_opt_working') },
      { value: 'Ready for Pickup', label: t('status_opt_ready') },
      { value: 'Delivered', label: t('status_opt_delivered') }
    ];
    for (var s = 0; s < statusOpts.length; s++) {
      var optEl = document.createElement('option');
      optEl.value = statusOpts[s].value;
      optEl.textContent = statusOpts[s].label;
      if (card.status === statusOpts[s].value) {
        optEl.selected = true;
      }
      statusSelect.appendChild(optEl);
    }
    statusSelect.addEventListener('change', function () {
      if (store && typeof store.updateCard === 'function') {
        store.updateCard(card.id, { status: statusSelect.value });
        renderFeedback(card.jobNo + ': ' + t('msg_status_updated'), false);
        app.renderAll();
      }
    });

    var delBtn = document.createElement('button');
    delBtn.className = 'btn-delete-card';
    delBtn.type = 'button';
    delBtn.textContent = '✕';
    delBtn.setAttribute('aria-label', (currentLang === 'en' ? 'Delete ' : 'हटाएँ ') + card.jobNo);
    delBtn.addEventListener('click', function () {
      if (store && typeof store.deleteCard === 'function') {
        store.deleteCard(card.id);
        if (activeCardId === card.id) {
          activeCardId = null;
        }
        if (activeSlipCardId === card.id) {
          closeSlipPanel();
        }
        renderFeedback(card.jobNo + (currentLang === 'en' ? ' deleted.' : ' हटाया गया।'), false);
        app.renderAll();
      }
    });

    actionsBar.appendChild(btnPair);
    actionsBar.appendChild(statusSelect);
    actionsBar.appendChild(delBtn);
    cardEl.appendChild(actionsBar);

    return cardEl;
  }

  function speakCardEstimate(card) {
    if (!BoloCard.slip || !BoloCard.speech || typeof BoloCard.speech.speak !== 'function') {
      var micEl = document.getElementById('mic-status');
      if (micEl) {
        micEl.textContent = 'इस डिवाइस में हिंदी आवाज़ नहीं है। जवाब स्क्रीन पर पढ़ें।';
      }
      return;
    }
    var model = BoloCard.slip.buildSlip(card);
    var ttsRes = BoloCard.speech.speak(BoloCard.slip.buildSpokenText(model));
    if (ttsRes && !ttsRes.ok && ttsRes.message) {
      var micStatusEl = document.getElementById('mic-status');
      if (micStatusEl) {
        micStatusEl.textContent = ttsRes.message;
      }
    }
  }

  function renderVoiceGallaPanel(summary, spokenText) {
    var panel = document.getElementById('voice-galla-panel');
    if (!panel || !summary) {
      return;
    }

    var heading = document.createElement('div');
    heading.className = 'galla-heading';
    heading.textContent = t('galla_heading');

    var grid = document.createElement('div');
    grid.className = 'galla-grid';

    var metrics = [
      { label: t('galla_m_vehicles'), val: String(summary.vehicleCount) },
      { label: t('galla_m_work'), val: '₹' + summary.totalWork },
      { label: t('galla_m_paid'), val: '₹' + summary.received },
      { label: t('galla_m_due'), val: '₹' + summary.pending }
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

  function closeSlipPanel() {
    var panel = document.getElementById('slip-panel');
    activeSlipCardId = null;
    if (panel) {
      panel.replaceChildren();
      panel.hidden = true;
    }
  }

  function buildSlipSheet(card, includeClose) {
    var model = BoloCard.slip.buildSlip(card);

    var sheet = document.createElement('div');
    sheet.className = includeClose ? 'slip-modal-sheet' : 'slip-page-inner';

    var bodyEl = document.createElement('div');
    bodyEl.className = 'slip-body';
    BoloCard.slip.renderSlip(bodyEl, model, document, currentLang);

    var actionsEl = document.createElement('div');
    actionsEl.className = 'slip-actions';

    if (model.ok && model.approvedTotal > 0) {
      var payToggleBusy = false;
      var payToggleBtn = document.createElement('button');
      payToggleBtn.type = 'button';
      payToggleBtn.className = 'btn-slip-action btn-pay-toggle';
      if (model.due > 0) {
        payToggleBtn.textContent = t('slip_pay_full');
        payToggleBtn.addEventListener('click', function () {
          if (payToggleBusy) {
            return;
          }
          payToggleBusy = true;
          BoloCard.store.setPayment(model.cardId, { status: 'paid', paidAmount: model.approvedTotal });
          app.renderAll();
        });
      } else {
        payToggleBtn.textContent = t('slip_pay_due');
        payToggleBtn.addEventListener('click', function () {
          if (payToggleBusy) {
            return;
          }
          payToggleBusy = true;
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
      waLink.textContent = t('slip_wa');
      actionsEl.appendChild(waLink);

      var pngBtn = document.createElement('button');
      pngBtn.type = 'button';
      pngBtn.className = 'btn-slip-action btn-png-slip';
      pngBtn.textContent = t('slip_png');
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
      listenBtn.textContent = t('slip_listen');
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

      var printBtn = document.createElement('button');
      printBtn.type = 'button';
      printBtn.className = 'btn-slip-action btn-print-slip';
      printBtn.textContent = t('slip_print');
      printBtn.addEventListener('click', function () {
        if (typeof window.print === 'function') {
          window.print();
        }
      });
      actionsEl.appendChild(printBtn);
    }

    if (includeClose) {
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'btn-slip-action btn-close-slip';
      closeBtn.textContent = t('slip_close');
      closeBtn.addEventListener('click', function () {
        closeSlipPanel();
      });
      actionsEl.appendChild(closeBtn);
    }

    sheet.appendChild(bodyEl);
    sheet.appendChild(actionsEl);
    return sheet;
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
    panel.replaceChildren(buildSlipSheet(card, true));
    panel.hidden = false;
  }

  function renderSlipPage(selectedId) {
    var container = document.getElementById('slip-page-content');
    var selectEl = document.getElementById('slip-card-select');
    if (!container || !BoloCard.store || !BoloCard.slip) {
      return;
    }

    var cards = BoloCard.store.getCards();
    if (selectEl) {
      selectEl.replaceChildren();
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = (c.jobNo || ('#' + (i + 1))) + ' — ' + (c.customerName || 'ग्राहक') + (c.vehicleModel ? (' (' + c.vehicleModel + ')') : '');
        selectEl.appendChild(opt);
      }
    }

    if (cards.length === 0) {
      var emptyMsg = document.createElement('div');
      emptyMsg.className = 'empty-cards-box';
      emptyMsg.textContent = t('msg_no_card_slip');
      container.replaceChildren(emptyMsg);
      return;
    }

    var targetId = selectedId || activeCardId || cards[cards.length - 1].id;
    var chosen = BoloCard.store.getCardById(targetId) || cards[cards.length - 1];
    if (selectEl) {
      selectEl.value = chosen.id;
    }
    container.replaceChildren(buildSlipSheet(chosen, false));
  }

  function renderGallaLedger() {
    var listEl = document.getElementById('galla-ledger-list');
    var searchEl = document.getElementById('galla-search-input');
    if (!listEl || !BoloCard.store) {
      return;
    }

    var q = (searchEl && typeof searchEl.value === 'string') ? searchEl.value.trim().toLowerCase() : '';
    var cards = BoloCard.store.getCards();
    var frag = document.createDocumentFragment();
    var count = 0;

    for (var i = cards.length - 1; i >= 0; i--) {
      (function (card) {
        var total = BoloCard.store.computeTotal(card);
        var paidAmt = (card.payment && typeof card.payment.paidAmount === 'number') ? card.payment.paidAmount : 0;
        var dueAmt = Math.max(0, total - paidAmt);
        var isPaid = (card.payment && card.payment.status === 'paid') || (total > 0 && dueAmt === 0);

        if (activeGallaFilter === 'working' && card.status !== 'काम चालू') { return; }
        if (activeGallaFilter === 'ready' && card.status !== 'Ready for Pickup') { return; }
        if (activeGallaFilter === 'paid' && !isPaid) { return; }
        if (activeGallaFilter === 'due' && dueAmt <= 0) { return; }

        if (q) {
          var hay = ((card.jobNo || '') + ' ' + (card.customerName || '') + ' ' + (card.vehicleModel || '') + ' ' + (card.vehicleNumber || '')).toLowerCase();
          if (hay.indexOf(q) === -1) {
            return;
          }
        }

        count++;
        var row = document.createElement('div');
        row.className = 'ledger-card';

        var left = document.createElement('div');
        left.className = 'ledger-card-left';

        var title = document.createElement('strong');
        title.textContent = (card.jobNo || '') + ' • ' + (card.customerName || 'ग्राहक') + (card.vehicleModel ? (' — ' + card.vehicleModel) : '');
        left.appendChild(title);

        if (card.vehicleNumber && card.vehicleNumber.trim()) {
          var plate = document.createElement('span');
          plate.className = 'vehicle-plate';
          plate.textContent = card.vehicleNumber.trim();
          left.appendChild(plate);
        }

        var meta = document.createElement('span');
        meta.className = 'shop-sub';
        meta.textContent = (card.status || 'काम चालू') + ' • ' + (card.items ? card.items.length : 0) + (currentLang === 'en' ? ' items' : ' आइटम्स');
        left.appendChild(meta);

        var right = document.createElement('div');
        right.className = 'ledger-card-right';

        var amts = document.createElement('div');
        amts.className = 'ledger-amt-group';

        var totEl = document.createElement('div');
        totEl.className = 'ledger-total';
        totEl.textContent = '₹' + total;
        amts.appendChild(totEl);

        var subAmt = document.createElement('div');
        if (isPaid) {
          subAmt.className = 'ledger-paid';
          subAmt.textContent = (currentLang === 'en' ? 'Paid: ₹' : 'मिला: ₹') + paidAmt;
        } else {
          subAmt.className = 'ledger-due';
          subAmt.textContent = (currentLang === 'en' ? 'Due: ₹' : 'बाकी: ₹') + dueAmt;
        }
        amts.appendChild(subAmt);

        var slipBtn = document.createElement('button');
        slipBtn.type = 'button';
        slipBtn.className = 'btn btn-secondary-paper';
        slipBtn.textContent = t('btn_slip');
        slipBtn.addEventListener('click', function () {
          navigateToPage('slip', card.id);
        });

        right.appendChild(amts);
        right.appendChild(slipBtn);
        row.appendChild(left);
        row.appendChild(right);
        frag.appendChild(row);
      })(cards[i]);
    }

    if (count === 0) {
      var emptyBox = document.createElement('div');
      emptyBox.className = 'empty-cards-box';
      emptyBox.textContent = t('empty_cards');
      frag.appendChild(emptyBox);
    }

    listEl.replaceChildren(frag);
  }

  function syncSettingsPage() {
    var store = BoloCard.store;
    if (!store) {
      return;
    }
    var nameInput = document.getElementById('settings-shop-name');
    var cityInput = document.getElementById('settings-shop-city');
    var prevShop = document.getElementById('settings-preview-shop');
    var prevCity = document.getElementById('settings-preview-city');
    var sName = (typeof store.getShopName === 'function') ? store.getShopName() : 'विश्वकर्मा ऑटो वर्क्स, रायपुर';
    var sCity = (typeof store.getShopCity === 'function') ? store.getShopCity() : 'रायपुर, छत्तीसगढ़';

    if (nameInput) { nameInput.value = sName; }
    if (cityInput) { cityInput.value = sCity; }
    if (prevShop) { prevShop.textContent = sName; }
    if (prevCity) { prevCity.textContent = sCity; }
  }

  function navigateToPage(pageName, slipCardId) {
    var valid = { home: true, rates: true, slip: true, galla: true, settings: true };
    if (!valid[pageName]) {
      pageName = 'home';
    }
    activePage = pageName;

    var pages = document.querySelectorAll('.app-page');
    for (var i = 0; i < pages.length; i++) {
      var view = pages[i].getAttribute('data-page-view');
      if (view === pageName) {
        pages[i].hidden = false;
        pages[i].classList.add('is-active');
      } else {
        pages[i].hidden = true;
        pages[i].classList.remove('is-active');
      }
    }

    var navBtns = document.querySelectorAll('.desktop-nav .nav-tab, .mobile-bottom-nav .mob-nav-btn');
    for (var n = 0; n < navBtns.length; n++) {
      var target = navBtns[n].getAttribute('data-page');
      if (target === pageName) {
        navBtns[n].classList.add('is-active');
      } else {
        navBtns[n].classList.remove('is-active');
      }
    }

    if (pageName === 'rates') {
      var rateSearch = document.getElementById('rate-search-input');
      renderAllRatesList(rateSearch ? rateSearch.value : '');
    } else if (pageName === 'slip') {
      renderSlipPage(slipCardId);
    } else if (pageName === 'galla') {
      updateGallaAndHeaderCounts();
      renderGallaLedger();
    } else if (pageName === 'settings') {
      syncSettingsPage();
    }

    if (typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }

  function applyLanguage(lang) {
    currentLang = (lang === 'en') ? 'en' : 'hi';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch (e) {
      // Ignore storage errors
    }

    document.documentElement.lang = currentLang;

    var hiBtn = document.getElementById('lang-hi-btn');
    var enBtn = document.getElementById('lang-en-btn');
    if (hiBtn && enBtn) {
      if (currentLang === 'hi') {
        hiBtn.classList.add('is-active');
        enBtn.classList.remove('is-active');
      } else {
        enBtn.classList.add('is-active');
        hiBtn.classList.remove('is-active');
      }
    }

    var i18nNodes = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < i18nNodes.length; i++) {
      var key = i18nNodes[i].getAttribute('data-i18n');
      if (key) {
        i18nNodes[i].textContent = t(key);
      }
    }

    var textInput = document.getElementById('text-input');
    if (textInput) {
      textInput.placeholder = t('typed_placeholder');
    }

    var speakBtn = document.getElementById('speak-btn');
    var speakLabel = document.getElementById('speak-btn-label');
    var speakSr = document.getElementById('speak-btn-sr');
    if (speakBtn) {
      var listeningNow = BoloCard.speech && BoloCard.speech.isListening();
      var lblText = listeningNow ? t('btn_listening') : t('btn_speak');
      if (speakLabel) {
        speakLabel.textContent = lblText;
      }
      if (speakSr) {
        speakSr.textContent = lblText;
      }
      speakBtn.setAttribute('aria-label', lblText);
    }

    var gallaPanel = document.getElementById('voice-galla-panel');
    if (gallaPanel && !gallaPanel.hidden && BoloCard.store && typeof BoloCard.store.getTodaySummary === 'function') {
      var spokenNode = gallaPanel.querySelector('.galla-spoken');
      var existingSpoken = spokenNode ? spokenNode.textContent : '';
      renderVoiceGallaPanel(BoloCard.store.getTodaySummary(), existingSpoken);
    }

    renderRateCardGrid();
    app.renderAll();
  }

  function closeOverflowMenu() {
    var menu = document.getElementById('more-menu-dropdown');
    var btn = document.getElementById('more-menu-btn');
    if (menu) {
      menu.hidden = true;
    }
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
    }
  }

  function syncDockButtonStates() {
    var speakBtn = document.getElementById('speak-btn');
    var dockSpeakBtn = document.getElementById('dock-speak-btn');
    var demoBtn = document.getElementById('demo-btn');
    var dockDemoBtn = document.getElementById('dock-demo-btn');

    if (speakBtn && dockSpeakBtn) {
      dockSpeakBtn.disabled = Boolean(speakBtn.disabled);
      if (speakBtn.classList.contains('is-listening')) {
        dockSpeakBtn.classList.add('is-listening');
      } else {
        dockSpeakBtn.classList.remove('is-listening');
      }
    }
    if (demoBtn && dockDemoBtn) {
      dockDemoBtn.disabled = Boolean(demoBtn.disabled);
    }
  }

  var app = {
    setLanguage: function (lang) {
      applyLanguage(lang);
    },

    getLanguage: function () {
      return currentLang;
    },

    renderAll: function () {
      var listContainer = document.getElementById('card-list');
      if (!listContainer || !BoloCard.store) {
        return;
      }

      var cards = BoloCard.store.getCards();
      var fragment = document.createDocumentFragment();

      if (cards.length === 0) {
        var emptyBox = document.createElement('div');
        emptyBox.className = 'empty-cards-box';
        emptyBox.textContent = t('empty_cards');
        fragment.appendChild(emptyBox);
      } else {
        for (var i = 0; i < cards.length; i++) {
          fragment.appendChild(renderCardElement(cards[i]));
        }
      }

      listContainer.replaceChildren(fragment);
      updateGallaAndHeaderCounts();

      if (activePage === 'rates') {
        var rSearch = document.getElementById('rate-search-input');
        renderAllRatesList(rSearch ? rSearch.value : '');
      } else if (activePage === 'slip') {
        var sSelect = document.getElementById('slip-card-select');
        renderSlipPage(sSelect ? sSelect.value : activeCardId);
      } else if (activePage === 'galla') {
        renderGallaLedger();
      } else if (activePage === 'settings') {
        syncSettingsPage();
      }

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

      if (res.segments && BoloCard.corrections) {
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
        renderFeedback(t('msg_empty_input'), true);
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
      loadSavedLang();

      if (BoloCard.store) {
        BoloCard.store.load();
      }

      applyLanguage(currentLang);

      var textInput = document.getElementById('text-input');
      var sendBtn = document.getElementById('send-btn');
      var speakBtn = document.getElementById('speak-btn');
      var demoBtn = document.getElementById('demo-btn');
      var micStatus = document.getElementById('mic-status');
      var micBadge = document.getElementById('mic-status-badge');
      var transcriptBox = document.getElementById('transcript-box');

      var hiBtn = document.getElementById('lang-hi-btn');
      var enBtn = document.getElementById('lang-en-btn');
      if (hiBtn) {
        hiBtn.addEventListener('click', function () {
          applyLanguage('hi');
        });
      }
      if (enBtn) {
        enBtn.addEventListener('click', function () {
          applyLanguage('en');
        });
      }

      var toggleRatesBtn = document.getElementById('toggle-all-rates-btn');
      var ratesDrawer = document.getElementById('all-rates-drawer');
      var rateSearchInput = document.getElementById('rate-search-input');
      var addCustomRateBtn = document.getElementById('add-custom-rate-btn');
      var customRateName = document.getElementById('custom-rate-name');
      var customRatePrice = document.getElementById('custom-rate-price');

      if (toggleRatesBtn && ratesDrawer) {
        toggleRatesBtn.addEventListener('click', function () {
          var opening = ratesDrawer.hidden;
          ratesDrawer.hidden = !opening;
          toggleRatesBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
          toggleRatesBtn.textContent = opening ? t('btn_hide_rates') : t('btn_all_rates');
          if (opening) {
            renderAllRatesList(rateSearchInput ? rateSearchInput.value : '');
          }
        });
      }
      if (rateSearchInput) {
        rateSearchInput.addEventListener('input', function () {
          renderAllRatesList(rateSearchInput.value);
        });
      }
      if (addCustomRateBtn && customRateName && customRatePrice) {
        addCustomRateBtn.addEventListener('click', function () {
          var cName = customRateName.value.trim();
          var cPrice = parseInt(customRatePrice.value, 10);
          var cCatEl = document.getElementById('custom-rate-cat');
          var cCat = (cCatEl && cCatEl.value) ? cCatEl.value : 'general';
          if (!cName || !Number.isFinite(cPrice) || cPrice <= 0) {
            renderFeedback(currentLang === 'en' ? 'Enter custom item name and valid ₹ rate.' : 'कस्टम काम का नाम और सही ₹ रेट लिखें।', true);
            return;
          }
          if (BoloCard.store && typeof BoloCard.store.addCustomRateItem === 'function') {
            var createdRate = BoloCard.store.addCustomRateItem(cName, cPrice, cCat);
            customRateName.value = '';
            customRatePrice.value = '';
            renderRateCardGrid();
            renderAllRatesList(rateSearchInput ? rateSearchInput.value : '');
            if (createdRate) {
              renderFeedback((currentLang === 'en' ? 'Custom rate saved: ' : 'कस्टम रेट सेव हुआ: ') + createdRate.nameHi + ' ₹' + createdRate.rate, false);
            }
          }
        });
      }

      // 5-Page Navigation & Stitch Controls
      var pageNavBtns = document.querySelectorAll('.desktop-nav .nav-tab, .mobile-bottom-nav .mob-nav-btn');
      for (var pIdx = 0; pIdx < pageNavBtns.length; pIdx++) {
        (function (navBtn) {
          navBtn.addEventListener('click', function () {
            var targetPage = navBtn.getAttribute('data-page');
            if (targetPage) {
              navigateToPage(targetPage);
            }
          });
        })(pageNavBtns[pIdx]);
      }

      var homeGotoRatesBtn = document.getElementById('toggle-all-rates-btn');
      if (homeGotoRatesBtn) {
        homeGotoRatesBtn.addEventListener('click', function () {
          navigateToPage('rates');
        });
      }

      var slipBackHomeBtn = document.getElementById('slip-back-home-btn');
      if (slipBackHomeBtn) {
        slipBackHomeBtn.addEventListener('click', function () {
          navigateToPage('home');
        });
      }

      var slipCardSelect = document.getElementById('slip-card-select');
      if (slipCardSelect) {
        slipCardSelect.addEventListener('change', function () {
          renderSlipPage(slipCardSelect.value);
        });
      }

      var rateCatPills = document.querySelectorAll('#rate-category-pills .cat-pill');
      for (var rcIdx = 0; rcIdx < rateCatPills.length; rcIdx++) {
        (function (pill) {
          pill.addEventListener('click', function () {
            activeRateCat = pill.getAttribute('data-cat') || 'all';
            for (var j = 0; j < rateCatPills.length; j++) {
              rateCatPills[j].classList.toggle('is-active', rateCatPills[j] === pill);
            }
            renderAllRatesList(rateSearchInput ? rateSearchInput.value : '');
          });
        })(rateCatPills[rcIdx]);
      }

      var gallaSearchInput = document.getElementById('galla-search-input');
      if (gallaSearchInput) {
        gallaSearchInput.addEventListener('input', function () {
          renderGallaLedger();
        });
      }

      var gallaFilterPills = document.querySelectorAll('#galla-filter-pills .cat-pill');
      for (var gfIdx = 0; gfIdx < gallaFilterPills.length; gfIdx++) {
        (function (pill) {
          pill.addEventListener('click', function () {
            activeGallaFilter = pill.getAttribute('data-gfilter') || 'all';
            for (var j = 0; j < gallaFilterPills.length; j++) {
              gallaFilterPills[j].classList.toggle('is-active', gallaFilterPills[j] === pill);
            }
            renderGallaLedger();
          });
        })(gallaFilterPills[gfIdx]);
      }

      var settingsShopInput = document.getElementById('settings-shop-name');
      var settingsCityInput = document.getElementById('settings-shop-city');
      var settingsPreviewShop = document.getElementById('settings-preview-shop');
      var settingsPreviewCity = document.getElementById('settings-preview-city');
      if (settingsShopInput && settingsPreviewShop) {
        settingsShopInput.addEventListener('input', function () {
          settingsPreviewShop.textContent = settingsShopInput.value.trim() || 'विश्वकर्मा ऑटो वर्क्स, रायपुर';
        });
      }
      if (settingsCityInput && settingsPreviewCity) {
        settingsCityInput.addEventListener('input', function () {
          settingsPreviewCity.textContent = settingsCityInput.value.trim() || 'रायपुर, छत्तीसगढ़';
        });
      }

      var settingsSaveBtn = document.getElementById('settings-save-btn');
      if (settingsSaveBtn) {
        settingsSaveBtn.addEventListener('click', function () {
          if (BoloCard.store) {
            if (settingsShopInput && typeof BoloCard.store.setShopName === 'function') {
              BoloCard.store.setShopName(settingsShopInput.value);
            }
            if (settingsCityInput && typeof BoloCard.store.setShopCity === 'function') {
              BoloCard.store.setShopCity(settingsCityInput.value);
            }
          }
          updateGallaAndHeaderCounts();
          syncSettingsPage();
          renderFeedback(t('msg_shop_saved'), false);
        });
      }

      var settingsLangHi = document.getElementById('settings-lang-hi');
      var settingsLangEn = document.getElementById('settings-lang-en');
      if (settingsLangHi) {
        settingsLangHi.addEventListener('click', function () { applyLanguage('hi'); });
      }
      if (settingsLangEn) {
        settingsLangEn.addEventListener('click', function () { applyLanguage('en'); });
      }

      var settingsDemoBtn = document.getElementById('settings-demo-btn');
      if (settingsDemoBtn && BoloCard.demo && typeof BoloCard.demo.run === 'function') {
        settingsDemoBtn.addEventListener('click', function () {
          navigateToPage('home');
          BoloCard.demo.run();
        });
      }

      var settingsResetBtn = document.getElementById('settings-reset-demo-btn');
      if (settingsResetBtn) {
        settingsResetBtn.addEventListener('click', function () {
          if (BoloCard.store && typeof BoloCard.store.resetToSeed === 'function') {
            BoloCard.store.resetToSeed();
            activeCardId = null;
            app.renderAll();
            renderFeedback(t('msg_reset_done'), false);
          }
        });
      }

      var settingsClearBtn = document.getElementById('settings-clear-cards-btn');
      if (settingsClearBtn) {
        settingsClearBtn.addEventListener('click', function () {
          if (BoloCard.store && typeof BoloCard.store.clearCards === 'function') {
            BoloCard.store.clearCards();
            activeCardId = null;
            app.renderAll();
            renderFeedback(t('msg_cleared'), false);
          }
        });
      }

      if (demoBtn && BoloCard.demo && typeof BoloCard.demo.run === 'function') {
        demoBtn.addEventListener('click', function () {
          BoloCard.demo.run();
        });
      }

      var dockDemoBtn = document.getElementById('dock-demo-btn');
      if (dockDemoBtn && demoBtn) {
        dockDemoBtn.addEventListener('click', function () {
          demoBtn.click();
        });
      }

      var dockSlipBtn = document.getElementById('dock-slip-btn');
      var dockSlipMobileBtn = document.getElementById('dock-slip-mobile-btn');
      function handleOpenActiveSlip() {
        var target = getTargetCardForQuickAdd();
        if (!target) {
          renderFeedback(t('msg_no_card_slip'), true);
          return;
        }
        openSlipPanel(target.id);
      }
      if (dockSlipBtn) {
        dockSlipBtn.addEventListener('click', handleOpenActiveSlip);
      }
      if (dockSlipMobileBtn) {
        dockSlipMobileBtn.addEventListener('click', handleOpenActiveSlip);
      }

      var dockCardsBtn = document.getElementById('dock-cards-btn');
      if (dockCardsBtn) {
        dockCardsBtn.addEventListener('click', function () {
          var cardList = document.getElementById('card-list');
          if (cardList && typeof cardList.scrollIntoView === 'function') {
            cardList.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      }

      var dockGallaBtn = document.getElementById('dock-galla-btn');
      if (dockGallaBtn) {
        dockGallaBtn.addEventListener('click', function () {
          var gallaStrip = document.getElementById('galla-strip');
          if (gallaStrip && typeof gallaStrip.scrollIntoView === 'function') {
            gallaStrip.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      }

      var clearTransBtn = document.getElementById('clear-transcript-btn');
      if (clearTransBtn && transcriptBox) {
        clearTransBtn.addEventListener('click', function () {
          var ph = document.createElement('span');
          ph.className = 'transcript-placeholder';
          ph.setAttribute('data-i18n', 'transcript_placeholder');
          ph.textContent = t('transcript_placeholder');
          transcriptBox.replaceChildren(ph);
          renderFeedback('', false);
          if (micStatus) {
            micStatus.textContent = '';
          }
        });
      }

      var quickChips = document.querySelectorAll('.quick-chip');
      for (var q = 0; q < quickChips.length; q++) {
        (function (chipBtn) {
          chipBtn.addEventListener('click', function () {
            var phrase = chipBtn.getAttribute('data-phrase');
            if (phrase) {
              app.submitText(phrase, false);
            }
          });
        })(quickChips[q]);
      }

      // Three-dot overflow menu & secondary modals
      var moreBtn = document.getElementById('more-menu-btn');
      var moreMenu = document.getElementById('more-menu-dropdown');
      var moreContainer = document.getElementById('more-menu-container');
      if (moreBtn && moreMenu) {
        moreBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var opening = moreMenu.hidden;
          moreMenu.hidden = !opening;
          moreBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
        });
      }

      document.addEventListener('click', function (ev) {
        if (moreContainer && !moreContainer.contains(ev.target)) {
          closeOverflowMenu();
        }
      });

      var slipPanelEl = document.getElementById('slip-panel');
      if (slipPanelEl) {
        slipPanelEl.addEventListener('click', function (ev) {
          if (ev.target === slipPanelEl) {
            closeSlipPanel();
          }
        });
      }

      var resetDemoMenuBtn = document.getElementById('menu-reset-demo');
      if (resetDemoMenuBtn) {
        resetDemoMenuBtn.addEventListener('click', function () {
          closeOverflowMenu();
          if (BoloCard.store && typeof BoloCard.store.resetToSeed === 'function') {
            BoloCard.store.resetToSeed();
            app.resetSession();
            app.renderAll();
            renderFeedback(t('msg_reset_done'), false);
          }
        });
      }

      var clearCardsMenuBtn = document.getElementById('menu-clear-cards');
      if (clearCardsMenuBtn) {
        clearCardsMenuBtn.addEventListener('click', function () {
          closeOverflowMenu();
          if (BoloCard.store && typeof BoloCard.store.clearCards === 'function') {
            BoloCard.store.clearCards();
            app.resetSession();
            app.renderAll();
            renderFeedback(t('msg_cleared'), false);
          }
        });
      }

      var guideModal = document.getElementById('voice-guide-modal');
      var guideMenuBtn = document.getElementById('menu-voice-tips');
      var dockTipsBtn = document.getElementById('dock-tips-btn');
      var closeGuideX = document.getElementById('close-guide-x');
      var closeGuideBtn = document.getElementById('close-guide-btn');

      function openGuideModal() {
        closeOverflowMenu();
        if (guideModal) {
          guideModal.hidden = false;
        }
      }
      function closeGuideModal() {
        if (guideModal) {
          guideModal.hidden = true;
        }
      }
      if (guideMenuBtn) {
        guideMenuBtn.addEventListener('click', openGuideModal);
      }
      if (dockTipsBtn) {
        dockTipsBtn.addEventListener('click', openGuideModal);
      }
      if (closeGuideX) {
        closeGuideX.addEventListener('click', closeGuideModal);
      }
      if (closeGuideBtn) {
        closeGuideBtn.addEventListener('click', closeGuideModal);
      }
      if (guideModal) {
        guideModal.addEventListener('click', function (ev) {
          if (ev.target === guideModal) {
            closeGuideModal();
          }
        });
      }

      var workshopModal = document.getElementById('workshop-info-modal');
      var workshopMenuBtn = document.getElementById('menu-workshop-info');
      var workshopInput = document.getElementById('workshop-name-input');
      var saveWorkshopBtn = document.getElementById('save-workshop-btn');
      var cancelWorkshopBtn = document.getElementById('cancel-workshop-btn');
      var closeWorkshopX = document.getElementById('close-workshop-x');

      function openWorkshopModal() {
        closeOverflowMenu();
        if (workshopInput && BoloCard.store && typeof BoloCard.store.getShopName === 'function') {
          workshopInput.value = BoloCard.store.getShopName();
        }
        if (workshopModal) {
          workshopModal.hidden = false;
        }
      }
      function closeWorkshopModal() {
        if (workshopModal) {
          workshopModal.hidden = true;
        }
      }
      if (workshopMenuBtn) {
        workshopMenuBtn.addEventListener('click', openWorkshopModal);
      }
      if (cancelWorkshopBtn) {
        cancelWorkshopBtn.addEventListener('click', closeWorkshopModal);
      }
      if (closeWorkshopX) {
        closeWorkshopX.addEventListener('click', closeWorkshopModal);
      }
      if (workshopModal) {
        workshopModal.addEventListener('click', function (ev) {
          if (ev.target === workshopModal) {
            closeWorkshopModal();
          }
        });
      }
      if (saveWorkshopBtn) {
        saveWorkshopBtn.addEventListener('click', function () {
          if (BoloCard.store && typeof BoloCard.store.setShopName === 'function' && workshopInput) {
            BoloCard.store.setShopName(workshopInput.value);
            closeWorkshopModal();
            app.renderAll();
            renderFeedback(t('msg_shop_saved'), false);
          }
        });
      }

      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') {
          closeOverflowMenu();
          closeGuideModal();
          closeWorkshopModal();
          closeSlipPanel();
        }
      });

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
          var speechCapturedInSession = false;
          BoloCard.speech.startListening({
            manual: true,
            lang: (currentLang === 'en') ? 'en-IN' : 'hi-IN',
            onStart: function () {
              speechCapturedInSession = false;
              var listenLabel = t('btn_listening');
              if (micStatus) {
                micStatus.textContent = t('mic_listening');
              }
              if (micBadge) {
                micBadge.textContent = 'LIVE STT';
                micBadge.classList.add('is-live');
              }
              speakBtn.classList.add('is-listening');
              var spkLbl = document.getElementById('speak-btn-label');
              var spkSr = document.getElementById('speak-btn-sr');
              if (spkLbl) {
                spkLbl.textContent = listenLabel;
              }
              if (spkSr) {
                spkSr.textContent = listenLabel;
              }
              speakBtn.setAttribute('aria-label', listenLabel);
              syncDockButtonStates();
            },
            onInterim: function (interimText) {
              if (interimText && interimText.trim().length > 0) {
                speechCapturedInSession = true;
              }
              if (transcriptBox) {
                var sp = document.createElement('span');
                sp.textContent = interimText;
                transcriptBox.replaceChildren(sp);
              }
            },
            onFinal: function (finalText) {
              speechCapturedInSession = true;
              if (micStatus) {
                micStatus.textContent = '';
              }
              app.submitText(finalText, false);
            },
            onError: function (errMsg) {
              if (speechCapturedInSession) {
                return;
              }
              if (micStatus) {
                micStatus.textContent = errMsg;
              }
            },
            onEnd: function () {
              speakBtn.classList.remove('is-listening');
              var readyLbl = t('btn_speak');
              var spkLbl = document.getElementById('speak-btn-label');
              var spkSr = document.getElementById('speak-btn-sr');
              if (spkLbl) {
                spkLbl.textContent = readyLbl;
              }
              if (spkSr) {
                spkSr.textContent = readyLbl;
              }
              speakBtn.setAttribute('aria-label', readyLbl);
              if (micBadge) {
                micBadge.textContent = t('mic_ready');
                micBadge.classList.remove('is-live');
              }
              syncDockButtonStates();
            }
          });
        });
      }

      var dockSpeakBtn = document.getElementById('dock-speak-btn');
      if (dockSpeakBtn && speakBtn) {
        dockSpeakBtn.addEventListener('click', function () {
          speakBtn.click();
        });
      }

      // Sync mobile dock buttons whenever demo.js disables/enables speak-btn/demo-btn
      if (typeof MutationObserver === 'function') {
        var syncObserver = new MutationObserver(syncDockButtonStates);
        if (speakBtn) {
          syncObserver.observe(speakBtn, { attributes: true, attributeFilter: ['disabled', 'class'] });
        }
        if (demoBtn) {
          syncObserver.observe(demoBtn, { attributes: true, attributeFilter: ['disabled', 'class'] });
        }
      }
      syncDockButtonStates();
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
