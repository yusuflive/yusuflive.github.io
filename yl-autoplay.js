/* يوسف لايف: وحدة التشغيل التلقائي المركزية المشتركة (Global Autoplay Controller).
   تستخدمها كل أقسام الموقع التي تعتمد مشغّل يوتيوب المضمّن (حاليا: البرامج المصرية وYouTube العربي).
   - إعداد واحد لكل الموقع في LocalStorage (مفتاح ylv:autoplay) مع ترحيل القيمة القديمة egtv:autoplay.
   - الانتقال يحدث فقط بعد حدث ENDED حقيقي يسبقه PLAYING حقيقي، بلا مؤقتات لتخمين نهاية الفيديو.
   - منع تكرار أحداث END ومنع الحلقات: لا انتقال جديد قبل PLAYING جديد، وحد أقصى للمحاولات في كل قسم.
   لا مفاتيح ولا أسرار هنا. */
window.YLAP = (function () {
  'use strict';
  var KEY = 'ylv:autoplay';
  var LEGACY_KEYS = ['egtv:autoplay'];

  function isOn() {
    try {
      var v = localStorage.getItem(KEY);
      if (v === null) {
        for (var i = 0; i < LEGACY_KEYS.length; i++) {
          var lv = null;
          try { lv = localStorage.getItem(LEGACY_KEYS[i]); } catch (e) {}
          if (lv !== null) { v = lv; try { localStorage.setItem(KEY, lv); } catch (e) {} break; }
        }
      }
      return v !== '0'; /* مفعّل افتراضيا */
    } catch (e) { return true; }
  }
  function setOn(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} }

  /* جلسة مشغّل واحدة: تغلّف iframe يوتيوب (بـ enablejsapi=1) وترسل أحداثه لأصحاب القسم.
     opts: {
       onPlaying(wasAutoAdvance),          // بدأ التشغيل فعلا
       onEnded(),                          // انتهاء حقيقي والتشغيل التلقائي مفعّل: على القسم تحميل التالي عبر session.load
       onEndedBlocked(),                   // انتهاء حقيقي والتشغيل التلقائي متوقف
       shouldAdvance() -> bool,            // يسمح للقسم بمنع الانتقال (مثلا أثناء بث مباشر)
       onError(code)                       // خطأ من مشغّل يوتيوب
     } */
  function createSession(opts) {
    opts = opts || {};
    var S = { frame: null, saw: false, advancing: false, dead: false, timer: null };
    function clearTimer() { if (S.timer) { clearTimeout(S.timer); S.timer = null; } }
    function onLoad() {
      try { S.frame.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1 }), '*'); } catch (e) {}
    }
    function onMsg(ev) {
      if (S.dead || !S.frame) return;
      if (!ev.origin || ev.origin.indexOf('youtube') === -1) return;
      if (ev.source && S.frame.contentWindow && ev.source !== S.frame.contentWindow) return;
      var d = ev.data;
      try { if (typeof d === 'string') d = JSON.parse(d); } catch (e) { return; }
      if (!d || !d.event) return;
      var st = null;
      if (d.event === 'onStateChange') st = d.info;
      else if (d.event === 'infoDelivery' && d.info && typeof d.info.playerState === 'number') st = d.info.playerState;
      if (st === 1) { /* PLAYING */
        var wasAuto = S.advancing;
        S.saw = true; S.advancing = false; clearTimer();
        if (opts.onPlaying) opts.onPlaying(wasAuto);
        return;
      }
      if (st === 0) { /* ENDED */
        if (!S.saw || S.advancing) { S.saw = false; return; } /* لا END مكرر ولا END دون تشغيل حقيقي */
        S.saw = false;
        if (!isOn()) { if (opts.onEndedBlocked) opts.onEndedBlocked(); return; }
        if (opts.shouldAdvance && !opts.shouldAdvance()) return;
        S.advancing = true;
        if (opts.onEnded) opts.onEnded();
        return;
      }
      if (d.event === 'onError' && opts.onError) opts.onError(d.info);
    }
    window.addEventListener('message', onMsg);
    return {
      attach: function (frame) {
        S.frame = frame; S.saw = false; S.advancing = false; clearTimer();
        frame.addEventListener('load', onLoad);
      },
      detach: function () {
        S.dead = true; clearTimer(); S.frame = null;
        window.removeEventListener('message', onMsg);
      },
      /* تحميل فيديو في نفس المشغّل دون إعادة تحميل الصفحة. auto=true يعني انتقالا تلقائيا. */
      load: function (id, auto) {
        if (!S.frame || !S.frame.contentWindow) return false;
        S.saw = false; S.advancing = !!auto; clearTimer();
        try {
          S.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'loadVideoById', args: [id] }), '*');
          return true;
        } catch (e) { S.advancing = false; return false; }
      },
      command: function (func, args) {
        if (!S.frame || !S.frame.contentWindow) return false;
        try { S.frame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); return true; }
        catch (e) { return false; }
      },
      /* إن لم يصل PLAYING خلال ms بعد تحميل تلقائي، نفّذ cb (منع تشغيل تلقائي، إعلان، مصدر غير متاح…). */
      watchdog: function (ms, cb) {
        clearTimer();
        S.timer = setTimeout(function () { if (!S.saw) cb(); }, ms);
      },
      cancelWatchdog: clearTimer,
      state: S
    };
  }

  return { isOn: isOn, setOn: setOn, createSession: createSession, KEY: KEY };
})();
