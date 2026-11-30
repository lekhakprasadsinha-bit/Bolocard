/**
 * BoloCard - Speech Input (STT) & Hindi Voice Output (TTS)
 * 100% client-side, reads browser Web Speech APIs at call time so tests can inject fakes.
 */

(function () {
  'use strict';

  var root = (typeof window !== 'undefined') ? window : ((typeof global !== 'undefined') ? global : this);
  root.BoloCard = root.BoloCard || {};

  var MSG_LISTENING = 'सुन रहा हूँ... बोलिए';
  var MSG_UNSUPPORTED = 'इस ब्राउज़र में आवाज़ पहचान नहीं है। Chrome में खोलें या नीचे लिखकर भेजें।';
  var MSG_NO_HINDI_TTS = 'इस डिवाइस में हिंदी आवाज़ नहीं है। जवाब स्क्रीन पर पढ़ें।';

  var ERROR_MESSAGES = {
    'not-allowed': 'माइक की अनुमति नहीं मिली। ब्राउज़र में माइक को अनुमति दें या नीचे लिखकर भेजें।',
    'service-not-allowed': 'माइक की अनुमति नहीं मिली। ब्राउज़र में माइक को अनुमति दें या नीचे लिखकर भेजें।',
    'no-speech': 'कुछ सुनाई नहीं दिया। माइक दबाकर फिर से बोलें।',
    'network': 'इंटरनेट नहीं है। आवाज़ पहचान के लिए इंटरनेट चाहिए। नीचे लिखकर भेजें।',
    'audio-capture': 'माइक नहीं मिला। माइक जोड़ें या नीचे लिखकर भेजें।',
    'aborted': ''
  };
  var MSG_UNKNOWN_ERROR = 'आवाज़ पहचान में दिक्कत आई। नीचे लिखकर भेजें।';

  var activeRec = null;
  var listening = false;
  var safetyTimer = null;

  function getRecognitionCtor() {
    if (!root) {
      return null;
    }
    if (typeof root.SpeechRecognition === 'function') {
      return root.SpeechRecognition;
    }
    if (typeof root.webkitSpeechRecognition === 'function') {
      return root.webkitSpeechRecognition;
    }
    return null;
  }

  function getSynthesis() {
    if (root && root.speechSynthesis && typeof root.speechSynthesis.speak === 'function') {
      return root.speechSynthesis;
    }
    return null;
  }

  function getUtteranceCtor() {
    if (root && typeof root.SpeechSynthesisUtterance === 'function') {
      return root.SpeechSynthesisUtterance;
    }
    return null;
  }

  function isSupported() {
    return getRecognitionCtor() !== null;
  }

  function isListening() {
    return listening;
  }

  function messageForError(code) {
    if (typeof code === 'string' && Object.prototype.hasOwnProperty.call(ERROR_MESSAGES, code)) {
      return ERROR_MESSAGES[code];
    }
    return MSG_UNKNOWN_ERROR;
  }

  function clearSafetyTimer() {
    if (safetyTimer !== null) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  }

  function cancelSpeech() {
    var synth = getSynthesis();
    if (synth && typeof synth.cancel === 'function') {
      try {
        synth.cancel();
      } catch (e) {
        // Ignore synthesis cancel errors
      }
    }
  }

  function speak(text) {
    if (typeof text !== 'string' || text.trim().length === 0) {
      return { ok: false, reason: 'empty_text', message: '' };
    }

    var synth = getSynthesis();
    var UtteranceCtor = getUtteranceCtor();
    if (!synth || !UtteranceCtor) {
      return { ok: false, reason: 'tts_unsupported', message: MSG_NO_HINDI_TTS };
    }

    cancelSpeech();

    var voices = [];
    if (typeof synth.getVoices === 'function') {
      try {
        voices = synth.getVoices() || [];
      } catch (e) {
        voices = [];
      }
    }

    var hiVoice = null;
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      if (v && typeof v.lang === 'string' && v.lang.toLowerCase().indexOf('hi') === 0) {
        hiVoice = v;
        break;
      }
    }

    if (voices.length > 0 && !hiVoice) {
      return { ok: false, reason: 'no_hindi_voice', message: MSG_NO_HINDI_TTS };
    }

    var utt = new UtteranceCtor(text);
    utt.lang = 'hi-IN';
    if (hiVoice) {
      utt.voice = hiVoice;
    }

    try {
      synth.speak(utt);
    } catch (e) {
      return { ok: false, reason: 'tts_error', message: MSG_NO_HINDI_TTS };
    }

    return {
      ok: true,
      voiceListEmpty: voices.length === 0,
      voiceName: hiVoice ? (hiVoice.name || '') : null
    };
  }

  function stopListening() {
    clearSafetyTimer();
    if (!listening || !activeRec) {
      listening = false;
      activeRec = null;
      return;
    }
    try {
      if (typeof activeRec.stop === 'function') {
        activeRec.stop();
      }
    } catch (e) {
      listening = false;
      activeRec = null;
    }
  }

  function startListening(handlers) {
    var cb = (handlers && typeof handlers === 'object') ? handlers : {};

    if (listening) {
      return { ok: false, reason: 'already_listening' };
    }

    cancelSpeech();

    var RecCtor = getRecognitionCtor();
    if (!RecCtor) {
      if (typeof cb.onError === 'function') {
        cb.onError(MSG_UNSUPPORTED);
      }
      return { ok: false, reason: 'unsupported', message: MSG_UNSUPPORTED };
    }

    listening = true;
    var initialLang = (cb && typeof cb.lang === 'string' && cb.lang.trim()) ? cb.lang.trim() : 'hi-IN';
    var triedFallbackLang = false;
    var finalSent = false;
    var lastInterim = '';
    var startNotified = false;
    var endedNotified = false;

    clearSafetyTimer();
    safetyTimer = setTimeout(function () {
      stopListening();
    }, 15000);

    function flushInterimAsFinal() {
      if (!finalSent && lastInterim && lastInterim.trim().length > 0) {
        finalSent = true;
        if (typeof cb.onFinal === 'function') {
          cb.onFinal(lastInterim.trim());
        }
        return true;
      }
      return false;
    }

    function finishSession() {
      clearSafetyTimer();
      flushInterimAsFinal();
      listening = false;
      activeRec = null;
      if (!endedNotified) {
        endedNotified = true;
        if (typeof cb.onEnd === 'function') {
          cb.onEnd();
        }
      }
    }

    function launchRecognition(langCode) {
      var rec = new RecCtor();
      activeRec = rec;
      rec.lang = langCode;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      rec.onstart = function () {
        if (!startNotified) {
          startNotified = true;
          if (typeof cb.onStart === 'function') {
            cb.onStart(MSG_LISTENING);
          }
        }
      };

      rec.onresult = function (ev) {
        if (!ev || !ev.results) {
          return;
        }
        var interim = '';
        var finalTxt = '';
        var hasFinal = false;
        var startIdx = (typeof ev.resultIndex === 'number') ? ev.resultIndex : 0;

        for (var i = startIdx; i < ev.results.length; i++) {
          var res = ev.results[i];
          if (!res || !res[0]) {
            continue;
          }
          var transcript = (typeof res[0].transcript === 'string') ? res[0].transcript : '';
          if (res.isFinal) {
            hasFinal = true;
            finalTxt += transcript;
          } else {
            interim += transcript;
          }
        }

        if (interim && !finalSent) {
          if (interim.trim().length > 0) {
            lastInterim = interim;
          }
          if (typeof cb.onInterim === 'function') {
            cb.onInterim(interim);
          }
        }

        if (hasFinal && !finalSent) {
          finalSent = true;
          if (finalTxt.trim().length === 0) {
            if (lastInterim.trim().length > 0) {
              if (typeof cb.onFinal === 'function') {
                cb.onFinal(lastInterim.trim());
              }
            } else if (typeof cb.onError === 'function') {
              cb.onError(messageForError('no-speech'));
            }
          } else if (typeof cb.onFinal === 'function') {
            cb.onFinal(finalTxt);
          }
        }
      };

      rec.onerror = function (ev) {
        var code = (ev && typeof ev.error === 'string') ? ev.error : 'unknown';
        if (code === 'language-not-supported' && !triedFallbackLang) {
          triedFallbackLang = true;
          var nextLang = (langCode === 'hi-IN') ? 'en-IN' : ((langCode === 'en-IN') ? 'en-US' : 'hi-IN');
          launchRecognition(nextLang);
          return;
        }
        // Never overwrite already-captured speech with a trailing network/no-speech error
        if (finalSent || flushInterimAsFinal()) {
          return;
        }
        var errMsg = messageForError(code);
        if (errMsg && typeof cb.onError === 'function') {
          cb.onError(errMsg);
        }
      };

      rec.onend = function () {
        if (activeRec !== rec) {
          return;
        }
        finishSession();
      };

      try {
        rec.start();
        if (!startNotified) {
          startNotified = true;
          if (typeof cb.onStart === 'function') {
            cb.onStart(MSG_LISTENING);
          }
        }
      } catch (e) {
        if (!finalSent && !flushInterimAsFinal() && typeof cb.onError === 'function') {
          cb.onError(MSG_UNKNOWN_ERROR);
        }
        finishSession();
      }
    }

    launchRecognition(initialLang);
    return { ok: true, message: MSG_LISTENING };
  }

  var speech = {
    isSupported: isSupported,
    isListening: isListening,
    startListening: startListening,
    stopListening: stopListening,
    speak: speak,
    cancelSpeech: cancelSpeech,
    messageForError: messageForError
  };

  root.BoloCard.speech = speech;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = speech;
  }
})();
