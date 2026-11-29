/**
 * BoloCard - No-Mic Live Demo Mode (3 Cases through the real pipeline)
 * 100% client-side, zero microphone/TTS dependency, uses setTimeout with function callbacks only.
 */

(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window : ((typeof global !== 'undefined') ? global : this);
  root.BoloCard = root.BoloCard || {};

  var RAW_CASES = [
    {
      id: 'case_1',
      title: 'Activa 6G: नया कार्ड और लाइव सुधार',
      steps: [
        { text: 'गाड़ी Activa 6G, नंबर CG 04 RT 2468, कस्टमर सुनीता यादव। इंजन ऑयल 420 रुपये, फ्रंट ब्रेक पैड 350 रुपये, जनरल सर्विस 200 रुपये' },
        { text: 'फ्रंट ब्रेक पैड 350 नहीं रुको 400' },
        { text: 'जनरल सर्विस हटा दो' }
      ]
    },
    {
      id: 'case_2',
      title: 'Splendor Plus: बीच काम में नया पार्ट और WhatsApp मंज़ूरी',
      steps: [
        { text: 'CG 04 KD 7312 में क्लच वायर 180 भी खराब है' }
      ]
    },
    {
      id: 'case_3',
      title: 'रेडी स्टेटस और आज का गल्ला',
      steps: [
        { text: 'Splendor तैयार हो गई' },
        { text: 'आज का हिसाब बताओ' }
      ]
    }
  ];

  function deepFreeze(obj) {
    if (obj && typeof obj === 'object') {
      Object.freeze(obj);
      var keys = Object.keys(obj);
      for (var i = 0; i < keys.length; i++) {
        deepFreeze(obj[keys[i]]);
      }
    }
    return obj;
  }

  var CASES = deepFreeze([
    {
      id: RAW_CASES[0].id,
      title: RAW_CASES[0].title,
      steps: [
        { text: RAW_CASES[0].steps[0].text },
        { text: RAW_CASES[0].steps[1].text },
        { text: RAW_CASES[0].steps[2].text }
      ]
    },
    {
      id: RAW_CASES[1].id,
      title: RAW_CASES[1].title,
      steps: [
        { text: RAW_CASES[1].steps[0].text }
      ]
    },
    {
      id: RAW_CASES[2].id,
      title: RAW_CASES[2].title,
      steps: [
        { text: RAW_CASES[2].steps[0].text },
        { text: RAW_CASES[2].steps[1].text }
      ]
    }
  ]);

  function buildCases() {
    var copy = [];
    for (var i = 0; i < CASES.length; i++) {
      var c = CASES[i];
      var stepsCopy = [];
      for (var j = 0; j < c.steps.length; j++) {
        stepsCopy.push({ text: c.steps[j].text });
      }
      copy.push({ id: c.id, title: c.title, steps: stepsCopy });
    }
    return copy;
  }

  var running = false;
  var activeTimers = [];

  function isRunning() {
    return running;
  }

  function defaultSchedule(fn, ms) {
    return setTimeout(fn, ms);
  }

  function defaultCancelSchedule(id) {
    clearTimeout(id);
  }

  function defaultSetTranscript(text) {
    if (root.BoloCard && root.BoloCard.app && typeof root.BoloCard.app.setTranscriptText === 'function') {
      root.BoloCard.app.setTranscriptText(text);
      return;
    }
    if (typeof document !== 'undefined') {
      var box = document.getElementById('transcript-box');
      if (box) {
        var sp = document.createElement('span');
        sp.textContent = text;
        box.replaceChildren(sp);
      }
    }
  }

  function defaultSetStatus(text) {
    if (typeof document !== 'undefined') {
      var el = document.getElementById('demo-status');
      if (el) {
        el.textContent = text;
      }
    }
  }

  function lockControls(lockStateStore) {
    if (typeof document === 'undefined') {
      return;
    }
    var ids = ['demo-btn', 'text-input', 'send-btn', 'speak-btn'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) {
        lockStateStore[ids[i]] = Boolean(el.disabled);
        el.disabled = true;
        if (ids[i] === 'demo-btn') {
          el.classList.add('is-running');
        }
      }
    }
  }

  function restoreControls(lockStateStore) {
    if (typeof document === 'undefined') {
      return;
    }
    var ids = ['demo-btn', 'text-input', 'send-btn', 'speak-btn'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) {
        el.disabled = Boolean(lockStateStore[ids[i]]);
        if (ids[i] === 'demo-btn') {
          el.classList.remove('is-running');
        }
      }
    }
  }

  function run(options) {
    if (running) {
      return { ok: false, reason: 'already_running' };
    }

    var opts = (options && typeof options === 'object') ? options : {};
    var store = root.BoloCard ? root.BoloCard.store : null;
    var app = root.BoloCard ? root.BoloCard.app : null;
    var router = root.BoloCard ? root.BoloCard.router : null;

    var submitFn = (typeof opts.submit === 'function')
      ? opts.submit
      : (app && typeof app.submitText === 'function' ? function (t) { return app.submitText(t, false); } : null);
    var setTranscript = (typeof opts.setTranscript === 'function') ? opts.setTranscript : defaultSetTranscript;
    var setStatus = (typeof opts.setStatus === 'function') ? opts.setStatus : defaultSetStatus;
    var schedule = (typeof opts.schedule === 'function') ? opts.schedule : defaultSchedule;
    var cancelSchedule = (typeof opts.cancelSchedule === 'function') ? opts.cancelSchedule : defaultCancelSchedule;
    var delayMs = (typeof opts.delayMs === 'number' && opts.delayMs >= 0) ? opts.delayMs : 320;
    var pauseMs = (typeof opts.pauseMs === 'number' && opts.pauseMs >= 0) ? opts.pauseMs : 1500;
    var onComplete = (typeof opts.onComplete === 'function') ? opts.onComplete : null;

    if (!store || typeof store.resetToSeed !== 'function' || !submitFn || (!router && !(app && typeof app.submitText === 'function'))) {
      setStatus('डेमो रुक गया: ज़रूरी मॉड्यूल नहीं मिले।');
      return { ok: false, reason: 'dependency_missing' };
    }

    running = true;
    activeTimers = [];
    var prevDisabled = {};
    lockControls(prevDisabled);

    function clearPendingTimers() {
      for (var t = 0; t < activeTimers.length; t++) {
        try {
          cancelSchedule(activeTimers[t]);
        } catch (e) {
          // Ignore timer cleanup errors
        }
      }
      activeTimers = [];
    }

    function finishRun(finalOk, finalMsg, stepResults) {
      clearPendingTimers();
      running = false;
      restoreControls(prevDisabled);
      setStatus(finalMsg);
      if (onComplete) {
        onComplete({ ok: finalOk, message: finalMsg, results: stepResults });
      }
    }

    function addTimer(fn, ms) {
      var id = schedule(function () {
        if (!running) {
          return;
        }
        fn();
      }, ms);
      if (id !== undefined && id !== null) {
        activeTimers.push(id);
      }
    }

    // Start from clean seed state
    store.resetToSeed();
    if (app && typeof app.resetSession === 'function') {
      app.resetSession();
    } else if (typeof opts.resetSession === 'function') {
      opts.resetSession();
    }
    if (app && typeof app.renderAll === 'function') {
      app.renderAll();
    }
    setStatus('डेमो के लिए डेटा शुरुआती हालत में किया गया।');

    // Flatten cases into sequential steps
    var queue = [];
    for (var c = 0; c < CASES.length; c++) {
      var cs = CASES[c];
      for (var s = 0; s < cs.steps.length; s++) {
        queue.push({
          caseNumber: c + 1,
          totalCases: CASES.length,
          caseTitle: cs.title,
          text: cs.steps[s].text
        });
      }
    }

    var results = [];
    var qIdx = 0;

    function runNextStep() {
      if (!running) {
        return;
      }
      if (qIdx >= queue.length) {
        finishRun(true, 'डेमो पूरा हुआ।', results);
        return;
      }

      var item = queue[qIdx];
      qIdx += 1;
      setStatus('डेमो चल रहा है: केस ' + item.caseNumber + '/' + item.totalCases + ' — ' + item.caseTitle);

      var words = item.text.split(' ');
      var wIdx = 0;

      function streamNextWord() {
        if (!running) {
          return;
        }
        wIdx += 1;
        setTranscript(words.slice(0, wIdx).join(' '));

        if (wIdx < words.length) {
          addTimer(streamNextWord, delayMs);
        } else {
          var subRes = null;
          try {
            subRes = submitFn(item.text);
          } catch (err) {
            finishRun(false, 'डेमो रुक गया: चलाने में त्रुटि आई।', results);
            return;
          }
          results.push(subRes);
          if (!subRes || !subRes.ok) {
            var errText = (subRes && subRes.message) ? subRes.message : 'अज्ञात त्रुटि';
            finishRun(false, 'डेमो रुक गया: ' + errText, results);
            return;
          }
          addTimer(runNextStep, pauseMs);
        }
      }

      addTimer(streamNextWord, delayMs);
    }

    addTimer(runNextStep, pauseMs);
    return { ok: true, started: true };
  }

  var demo = {
    CASES: CASES,
    buildCases: buildCases,
    isRunning: isRunning,
    run: run
  };

  root.BoloCard.demo = demo;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = demo;
  }
})();
