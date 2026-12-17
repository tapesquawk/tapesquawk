// ==UserScript==
// @name         TapeSquawk for Vest
// @namespace    tapesquawk
// @version      0.10
// @description  Stop watching. Start listening. Sound, voice, sweep, absorption and delta calls, session callouts and price alerts for the Vest Markets Trades list. Free. It never places, changes or cancels orders.
// @author       TapeSquawk
// @copyright    2026, TapeSquawk (https://github.com/tapesquawk/tapesquawk)
// @license      All rights reserved. Free for personal use only. See the LICENSE file in the repository.
// @homepageURL  https://github.com/tapesquawk/tapesquawk
// @supportURL   https://github.com/tapesquawk/tapesquawk/issues
// @updateURL    https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/tapesquawk-vest.user.js
// @downloadURL  https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/tapesquawk-vest.user.js
// @match        https://next.vestmarkets.com/*
// @noframes
// @grant        none
// ==/UserScript==

/*
 * TapeSquawk for Vest, copyright (c) 2026 TapeSquawk. All rights reserved.
 *
 * Free to install and use for your own trading. Without written permission you may
 * not copy, republish, redistribute, resell, sublicense, host, modify, or build other
 * works from this script or any part of it, and you may not remove this notice or the
 * TapeSquawk name and credits. Full terms: the LICENSE file at
 * https://github.com/tapesquawk/tapesquawk
 *
 * Provided as is, with no warranty. Not trading advice. Not affiliated with Vest Markets.
 */

(function () {
  'use strict';
  if (document.getElementById('sqBox')) return; // never run two boxes

  // ===== DISCOUNT: your Vest affiliate offer. Change it only here =====
  // This script runs on Vest's own trading page, so it shows Vest's offer and no other firm's.
  // firm = name shown, off = the green badge, line = one short sentence, code = promo code, link = your affiliate link
  const DEALS = [
    { firm: 'Vest Markets', off: '2.5% OFF', line: '2.5% off evaluation purchases with the code below.',
      code: 'ELTAPESQUAWK', link: 'https://next.vestmarkets.com/r/eltapesquawk' }
  ];
  const CONTACT = 'tapesquawk@gmail.com'; // where people write
  const COFFEE = 'https://buymeacoffee.com/tapesquawk'; // the other way to support the app

  const VERSION = '0.10';
  const KEY = 'tapeSquawkVest', LKEY = 'tapeSquawkVestLevels';
  // one word of a Trades row: a clock time, or an amount such as "$26,274.25", "$22.08K" or "$10.51"
  const TIME = /^\d{1,2}:\d{2}:\d{2}(\.\d{1,3})?$/;
  const MONEY = /^\$?\d[\d,]*(\.\d+)?[KMB]?$/i;
  const UNIT = { K: 1e3, M: 1e6, B: 1e9 };

  // ---------- dollar sizes ----------
  // Vest shows size in dollars, so every size in this script is a dollar amount
  // "$22.08K" or "25k" becomes 22080 or 25000; anything that is not an amount becomes NaN
  function money(text) {
    const m = String(text).replace(/[$,\s]/g, '').match(/^(\d*\.?\d+)([KMB])?$/i);
    return m ? +m[1] * (m[2] ? UNIT[m[2].toUpperCase()] : 1) : NaN;
  }
  const trim = (n, d) => String(+n.toFixed(d));
  function kmb(n, d) {
    n = Math.abs(n);
    return n >= 1e9 ? trim(n / 1e9, d) + 'B' : n >= 1e6 ? trim(n / 1e6, d) + 'M' : n >= 1e3 ? trim(n / 1e3, d) + 'K' : trim(n, n < 100 ? 2 : 0);
  }
  const usd = n => '$' + kmb(n, 1);   // on screen: "$22.1K"
  const inBox = n => kmb(n, 3);       // in a settings box: "22.08K"
  // out loud: "22 K", "1.3 million", "263"
  const spk = n => { n = Math.abs(n); return n >= 999500 ? trim(n / 1e6, 1) + ' million' : n >= 1000 ? Math.round(n / 1000) + ' K' : String(Math.round(n)); };

  // ---------- settings ----------
  const DEF = {
    on: true, voice: true, sayPrice: true, step: 10, min: 25000, big: 250000, vol: 0.2, rate: 1.5,
    voiceName: '', buyVoice: '', sellVoice: '', buyPitch: 1, sellPitch: 1, sayWord: true,
    words: { buy: 'Buy', sell: 'Sell', sweep: 'sweep', alert: 'Alert' },
    theme: 'classic', synth: { type: 'sine', buy: 1100, sell: 330, ms: 50 },
    sweeps: true, sweepMin: 250000, sweepMs: 1000, speed: true, fastMult: 3,
    absorb: true, absMin: 250000, absSec: 5, delta: true, deltaMin: 5, deltaBig: 0,
    sessions: true, lead: 5, hourDone: false, evOff: {},
    rearm: false, rearmPts: 10, nearPts: 0, orbMin: 15,
    alerts: [], pos: null, myPreset: null, offer: true, line2: true, dock: true, auto: true, open: false, v: 3
  };
  const cfg = JSON.parse(JSON.stringify(DEF));
  try { Object.assign(cfg, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  cfg.words = Object.assign({}, DEF.words, cfg.words);
  cfg.synth = Object.assign({}, DEF.synth, cfg.synth);
  cfg.evOff = cfg.evOff || {};
  cfg.alerts = (Array.isArray(cfg.alerts) ? cfg.alerts : []).filter(a => a && a.p > 0);
  // settings saved by the first test builds: move the three sizes to the values chosen from a real Vest tape, once
  try {
    const old = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (old && !(old.v >= 3)) { cfg.min = DEF.min; cfg.big = DEF.big; cfg.sweepMin = DEF.sweepMin; cfg.v = 3; }
  } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };

  // levels seen on the tape while the script is running, kept per trade date
  let lv = { date: '', asia: {}, london: {}, orb: {}, day: {}, pd: {} };
  try { Object.assign(lv, JSON.parse(localStorage.getItem(LKEY) || '{}')); } catch (e) {}
  ['asia', 'london', 'orb', 'day', 'pd'].forEach(k => { lv[k] = lv[k] || {}; });
  let lvDirty = false;
  const saveLv = () => { try { localStorage.setItem(LKEY, JSON.stringify(lv)); } catch (e) {} lvDirty = false; };

  let ctx = null, root = null, obs = null, picking = false, pickTimer = 0, timer = 0, muted = false;
  let prev = [], newestOnTop = true, lastPrice = null, lastSide = 1, nextAt = 0;
  let lastLevel = null, lastMark = null, alertPrev = null;
  let stamps = [], listenSince = 0, lastFast = 0, lastQuiet = 0, tickN = 0;
  const nearSet = new Set();
  let dTot = 0, dInt = 0, dBucket = null;
  let pend = [], pendT = 0, pendAt = 0, docked = false, bootWait = 3;

  // ---------- sound ----------
  // buy / sell are note sequences, so a theme can be one beep or a little melody
  const THEMES = {
    classic: { name: 'Classic beeps', buy: [1100], sell: [330], type: 'sine', bigType: 'square', dur: 0.05, bigDur: 0.16 },
    soft:    { name: 'Soft pings',    buy: [784],  sell: [392], type: 'triangle', bigType: 'triangle', dur: 0.07, bigDur: 0.2 },
    arcade:  { name: 'Arcade',        buy: [660, 990], sell: [660, 330], type: 'square', bigType: 'square', dur: 0.04, bigDur: 0.09 },
    ticks:   { name: 'Geiger ticks',  buy: [2200], sell: [700], type: 'square', bigType: 'sawtooth', dur: 0.015, bigDur: 0.1 }
  };
  function themeOf(k) {
    if (k === 'mine') {
      const s = cfg.synth;
      return { buy: [s.buy], sell: [s.sell], type: s.type, bigType: s.type, dur: s.ms / 1000, bigDur: s.ms * 3 / 1000 };
    }
    return THEMES[k] || THEMES.classic;
  }

  // your own files, kept in the browser (IndexedDB), decoded when first needed
  const SLOTS = [['buy', 'Buy'], ['sell', 'Sell'], ['bigBuy', 'Big buy'], ['bigSell', 'Big sell'], ['sweep', 'Sweep'], ['alert', 'Price alert']];
  const raw = {}, bufs = {};
  const idb = () => idb.p || (idb.p = new Promise((ok, no) => {
    const r = indexedDB.open('tapeSquawk', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('sounds');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));
  const idbDo = (mode, fn) => idb().then(db => new Promise((ok, no) => {
    const tx = db.transaction('sounds', mode);
    const req = fn(tx.objectStore('sounds'));
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => no(tx.error);
  }));

  function audio() {
    if (!ctx) { ctx = new AudioContext(); warm(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function warm() {
    return Promise.all(Object.keys(raw).filter(k => !bufs[k]).map(k =>
      ctx.decodeAudioData(raw[k].data.slice(0)).then(b => { bufs[k] = b; })
        .catch(() => { status('Could not read ' + raw[k].name); clearSlot(k); })));
  }

  function tone(freq, type, t, dur, vol) {
    const a = audio();
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(Math.max(0.001, vol), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  // plays a loaded file, cut off after `max` seconds; returns how long it will run
  function playBuf(buf, t, vol, max) {
    const a = audio();
    const src = a.createBufferSource();
    const g = a.createGain();
    const d = Math.min(buf.duration, max);
    vol = Math.max(0.001, Math.min(1, vol));
    src.buffer = buf;
    g.gain.setValueAtTime(vol, t);
    if (buf.duration > max) {
      g.gain.setValueAtTime(vol, Math.max(t, t + d - 0.03));
      g.gain.linearRampToValueAtTime(0.0001, t + d);
    }
    src.connect(g).connect(a.destination);
    src.start(t);
    src.stop(t + d + 0.01);
    return d;
  }

  function customBuf(side, big) {
    if (cfg.theme !== 'custom') return null;
    return (big && bufs[side > 0 ? 'bigBuy' : 'bigSell']) || bufs[side > 0 ? 'buy' : 'sell'] || null;
  }

  function beep(side, size) {
    const a = audio();
    const big = size >= cfg.big;
    const t = Math.max(a.currentTime, nextAt);
    if (t - a.currentTime > (big ? 0.6 : 0.4)) return; // never lag behind the tape
    const level = big ? cfg.vol : cfg.vol * Math.min(1, 0.5 + 0.5 * size / cfg.big);
    const buf = customBuf(side, big);
    if (buf) {
      nextAt = t + Math.min(playBuf(buf, t, level, big ? 1.5 : 0.4), 0.3) + 0.01;
      return;
    }
    const th = themeOf(cfg.theme);
    const notes = side > 0 ? th.buy : th.sell;
    const dur = big ? th.bigDur : th.dur;
    const type = big ? th.bigType : th.type;
    const harsh = type === 'square' || type === 'sawtooth';
    const vol = big ? cfg.vol * 0.6 : level * (harsh ? 0.5 : 1);
    notes.forEach((f, i) => tone(f, type, t + i * (dur + 0.01), dur, vol));
    nextAt = t + notes.length * (dur + 0.01) + 0.015;
  }

  function sweepSound(side) {
    const a = audio();
    const t = Math.max(a.currentTime, nextAt);
    if (t - a.currentTime > 0.8) return; // never lag behind the tape
    if (cfg.theme === 'custom' && bufs.sweep) { nextAt = t + playBuf(bufs.sweep, t, cfg.vol, 1.5); return; }
    const osc = a.createOscillator();
    const g = a.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(side > 0 ? 300 : 1400, t);
    osc.frequency.exponentialRampToValueAtTime(side > 0 ? 1400 : 300, t + 0.3);
    g.gain.setValueAtTime(0.001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, cfg.vol * 0.5), t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(g).connect(a.destination);
    osc.start(t);
    osc.stop(t + 0.34);
    nextAt = t + 0.36;
  }

  function chime() {
    const a = audio();
    const t = Math.max(a.currentTime, nextAt);
    tone(523, 'triangle', t, 0.12, cfg.vol);
    tone(784, 'triangle', t + 0.13, 0.18, cfg.vol);
    nextAt = t + 0.35;
  }

  // chime, then speak (session and tape-speed calls)
  function announce(text) {
    if (muted) return;
    chime();
    setTimeout(() => say(text, true), 380);
    status(text);
  }

  function alarm(hits) {
    const a = audio();
    const t = Math.max(a.currentTime, nextAt);
    let wait = 1000;
    if (bufs.alert) {
      const d = playBuf(bufs.alert, t, cfg.vol * 1.5, 3);
      nextAt = t + d;
      wait = d * 1000 + 100;
    } else {
      for (let i = 0; i < 6; i++) tone(i % 2 ? 660 : 990, 'square', t + i * 0.16, 0.14, cfg.vol * 0.7);
      nextAt = t + 6 * 0.16 + 0.05;
    }
    const h = hits[0];
    const text = wd('alert') + ' ' + (h.tag ? h.tag + ' ' : '') + spoken(h.p) +
      (hits.length > 1 ? ', and ' + (hits.length - 1) + ' more' : '');
    setTimeout(() => say(text, true), wait);
  }

  function headsUp(a) {
    const t = Math.max(audio().currentTime, nextAt);
    tone(880, 'triangle', t, 0.1, cfg.vol * 0.8);
    nextAt = t + 0.15;
    say('Approaching ' + (a.tag ? a.tag + ' ' : '') + spoken(a.p), true);
    status('Near ' + a.p.toFixed(2));
  }

  // side picks the buy or sell voice and pitch; no side uses the main voice.
  // A call is never cut off mid-word by the next one: while one is spoken, only the newest call waits its turn,
  // so on a fast tape some calls are skipped but every call you hear is whole. Urgent ones (alerts) still cut in.
  let talkId = 0, talking = false, talkT = 0, waiting = null;
  function say(text, urgent, side) {
    if (!cfg.voice) return;
    if (urgent) { waiting = null; speechSynthesis.cancel(); }
    else if (talking) { waiting = { text, side, at: Date.now() }; return; }
    const u = new SpeechSynthesisUtterance(text);
    u.rate = cfg.rate;
    u.pitch = side > 0 ? cfg.buyPitch : side < 0 ? cfg.sellPitch : 1;
    u.volume = Math.min(1, cfg.vol * 2);
    const name = (side > 0 && cfg.buyVoice) || (side < 0 && cfg.sellVoice) || cfg.voiceName;
    const v = name && speechSynthesis.getVoices().find(x => x.name === name);
    if (v) u.voice = v;
    const id = ++talkId;
    const done = () => {
      if (id !== talkId) return; // an older call that was cut off
      clearTimeout(talkT);
      talking = false;
      const w = waiting;
      waiting = null;
      if (w && !muted && Date.now() - w.at < 2500) say(w.text, false, w.side);
    };
    u.onend = u.onerror = done;
    talking = true;
    clearTimeout(talkT);
    talkT = setTimeout(done, 6000); // some browsers never report the end of a call
    speechSynthesis.speak(u);
  }

  // the words for buy, sell, sweep and alert can be changed in Settings
  const wd = k => cfg.words[k];

  // 26274.25 is spoken as "2 7 4"
  const spoken = price => String(Math.floor(price)).slice(-3).split('').join(' ');

  // "Buy 128 K at 2 7 4", or "Buy 300 K sweep to 2 7 6" when mid is given
  function phrase(side, size, price, mid) {
    return (cfg.sayWord ? (side > 0 ? wd('buy') : wd('sell')) + ' ' : '') + spk(size) + (mid || '') +
      (cfg.sayPrice ? (mid ? ' to ' : ' at ') + spoken(price) : '');
  }

  // speaks each time price crosses a new level
  function priceCall(price) {
    if (!(cfg.step > 0)) return;
    const level = Math.floor(price / cfg.step);
    if (lastLevel !== null && level !== lastLevel) {
      const mark = (level > lastLevel ? level : level + 1) * cfg.step;
      if (mark !== lastMark) {
        lastMark = mark;
        if (cfg.on && !muted) say(spoken(mark));
      }
    }
    lastLevel = level;
  }

  // ---------- price alerts ----------
  // fires when a print crosses a saved level; one-shot, or re-arms once price moves away
  function checkAlerts(p) {
    // a jump of more than 2% between two prints means the tape now shows another market, not a real move
    if (alertPrev !== null && Math.abs(p - alertPrev) > alertPrev * 0.02) {
      alertPrev = p;
      nearSet.clear();
      status('Price jumped. Different market? Check your alerts and levels.');
      return;
    }
    if (alertPrev !== null && cfg.alerts.length) {
      const hit = [];
      cfg.alerts.forEach(a => {
        const d = Math.abs(p - a.p);
        if (a.armed === false) { if (d >= cfg.rearmPts) a.armed = true; return; }
        if ((alertPrev < a.p && p >= a.p) || (alertPrev > a.p && p <= a.p)) { hit.push(a); nearSet.delete(a.p); return; }
        if (cfg.nearPts > 0) {
          if (!nearSet.has(a.p) && d <= cfg.nearPts) { nearSet.add(a.p); headsUp(a); }
          else if (nearSet.has(a.p) && d > cfg.nearPts * 1.5) nearSet.delete(a.p);
        }
      });
      if (hit.length) {
        if (cfg.rearm) hit.forEach(a => { a.armed = false; });
        else cfg.alerts = cfg.alerts.filter(a => !hit.includes(a));
        save();
        drawAlerts();
        alarm(hit);
        status('ALERT ' + hit[0].p.toFixed(2));
      }
    }
    alertPrev = p;
  }

  // ---------- session levels (from prints seen while running, in New York time) ----------
  const nyFmt = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', hourCycle: 'h23', weekday: 'short',
    year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'
  });
  function nyNow() {
    const p = {};
    nyFmt.formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    return { y: +p.year, mo: +p.month, d: +p.day, dow: p.weekday, sec: ((+p.hour) % 24) * 3600 + (+p.minute) * 60 + (+p.second) };
  }
  // the futures day starts at 6 pm New York time
  const tradeDate = n => new Date(Date.UTC(n.y, n.mo - 1, n.d + (n.sec >= 64800 ? 1 : 0))).toISOString().slice(0, 10);
  const touch = (o, p) => { o.hi = o.hi > p ? o.hi : p; o.lo = o.lo < p ? o.lo : p; };

  // new trade date: the range seen yesterday becomes the previous day, but only if it really
  // was the trade day right before this one (Friday counts for Monday); otherwise it is cleared
  function rollDay(n) {
    const td = tradeDate(n);
    if (lv.date === td) return;
    if (lv.date) {
      const gap = Math.round((Date.parse(td) - Date.parse(lv.date)) / 86400000);
      const next = gap === 1 || (gap > 1 && gap <= 3 && new Date(td).getUTCDay() === 1);
      lv.pd = next && lv.day.hi > 0 ? { hi: lv.day.hi, lo: lv.day.lo } : {};
    }
    lv.date = td; lv.asia = {}; lv.london = {}; lv.orb = {}; lv.day = {};
    lvDirty = true;
  }

  function trackLevels(p, n) {
    rollDay(n);
    const s = n.sec;
    if (s >= 72000) touch(lv.asia, p);                                   // Asia 8 pm to midnight
    if (s >= 7200 && s < 18000) touch(lv.london, p);                     // London 2 to 5 am
    if (s >= 34200 && s < 34200 + cfg.orbMin * 60) touch(lv.orb, p);     // opening range from 9:30
    touch(lv.day, p);
    lvDirty = true;
  }

  const LV_ROWS = [
    ['pd', 'Prev day', 'P D high', 'P D low', 'PDH', 'PDL'],
    ['asia', 'Asia', 'Asia high', 'Asia low', 'AH', 'AL'],
    ['london', 'London', 'London high', 'London low', 'LH', 'LL'],
    ['orb', 'Opening range', 'Opening range high', 'Opening range low', 'ORH', 'ORL']
  ];

  // one click: replaces the old level alerts with the current levels
  function armLevels() {
    cfg.alerts = cfg.alerts.filter(a => !a.pack);
    let n = 0;
    LV_ROWS.forEach(([k, , hiTag, loTag, hiAb, loAb]) => {
      [['hi', hiTag, hiAb], ['lo', loTag, loAb]].forEach(([s, tag, ab]) => {
        const p = lv[k] && lv[k][s];
        if (p > 0) { cfg.alerts.push({ p, armed: true, tag, ab, pack: true }); n++; }
      });
    });
    audio();
    save();
    drawAlerts();
    keepOnScreen();
    status(n ? 'Armed ' + n + ' level alerts' : 'No levels yet. They fill in as prints arrive, or type them in Settings.');
  }

  // ---------- session callouts (New York time) ----------
  const EVENTS = [
    { id: 'asia',   h: 20, m: 0,  say: 'Asia open',              label: 'Asia open (8:00 pm)' },
    { id: 'lonkz',  h: 2,  m: 0,  say: 'London killzone',        label: 'London killzone (2:00 am)' },
    { id: 'lonsb',  h: 3,  m: 0,  say: 'London silver bullet',   label: 'London silver bullet (3:00 am)' },
    { id: 'nykz',   h: 7,  m: 0,  say: 'New York killzone',      label: 'New York killzone (7:00 am)' },
    { id: 'news',   h: 8,  m: 30, say: 'Eight thirty news',      label: '8:30 news' },
    { id: 'nyopen', h: 9,  m: 30, say: 'New York open',          label: 'New York open (9:30 am)' },
    { id: 'nysb',   h: 10, m: 0,  say: 'New York silver bullet', label: 'NY AM silver bullet (10:00 am)' },
    { id: 'pmsb',   h: 14, m: 0,  say: 'P M silver bullet',      label: 'NY PM silver bullet (2:00 pm)' },
    { id: 'close',  h: 16, m: 0,  say: 'Cash close',             label: 'Cash close (4:00 pm)' }
  ];
  let firedDay = '', fired = new Set();

  function marketOpen(n) {
    if (n.dow === 'Sat') return false;
    if (n.dow === 'Sun') return n.sec >= 64800;
    return !(n.sec >= 61200 && (n.dow === 'Fri' || n.sec < 64800));
  }

  function sessionCalls(n) {
    if (!cfg.sessions || muted || !marketOpen(n)) return;
    const day = n.y + '-' + n.mo + '-' + n.d;
    if (day !== firedDay) { firedDay = day; fired = new Set(); }
    // true once per day within 90 s after the moment, so a slow background timer still catches it
    const due = (key, sec) => {
      const d = (((n.sec - sec) % 86400) + 86400) % 86400;
      if (d >= 90 || fired.has(key)) return false;
      fired.add(key);
      return true;
    };
    EVENTS.forEach(ev => {
      if (cfg.evOff[ev.id]) return;
      const at = ev.h * 3600 + ev.m * 60;
      if (cfg.lead > 0 && due(ev.id + 'L', at - cfg.lead * 60)) announce(ev.say + ' in ' + cfg.lead + (cfg.lead === 1 ? ' minute' : ' minutes'));
      if (due(ev.id, at)) announce(ev.say);
    });
    if (cfg.hourDone) {
      const h = Math.floor(n.sec / 3600);
      if (due('h' + h, h * 3600)) announce((((h + 23) % 24) % 12 || 12) + " o'clock hour done");
    }
  }

  // ---------- tape speed ----------
  function speedCheck() {
    if (!cfg.speed || muted || !root) return;
    const now = Date.now();
    while (stamps.length && now - stamps[0] > 310000) stamps.shift();
    if (now - listenSince < 90000) return; // need some history first
    let n5 = 0, n10 = 0, nb = 0;
    for (let i = stamps.length - 1; i >= 0; i--) {
      const age = now - stamps[i];
      if (age <= 5000) n5++;
      if (age <= 10000) n10++;
      else nb++;
    }
    const base = nb / Math.max(30, Math.min(290, (now - listenSince) / 1000 - 10)); // prints per second, normal
    if (base >= 0.3 && n5 / 5 >= 3 && n5 / 5 >= cfg.fastMult * base && now - lastFast > 45000) {
      lastFast = now;
      announce('Tape fast');
    } else if (base >= 1 && n10 / 10 <= base * 0.15 && now - lastQuiet > 90000) {
      lastQuiet = now;
      announce('Tape quiet');
    }
  }

  // ---------- absorption ----------
  // heavy selling (or buying) at one price that fails to trade through it.
  // An estimate from the tape: the script cannot see resting or hidden orders.
  const absMap = new Map(), absCool = new Map();

  function absPrint(r, now) {
    // a print through a level means that level did not hold
    absMap.forEach((c, k) => { if (c.side < 0 ? r.price < c.price : r.price > c.price) absMap.delete(k); });
    const k = r.side + '|' + r.price;
    if ((absCool.get(k) || 0) > now) return;
    let c = absMap.get(k);
    if (!c || (!c.hit && now - c.t0 > cfg.absSec * 1000)) {
      c = { side: r.side, price: r.price, vol: 0, n: 0, t0: now, hit: 0 };
      absMap.set(k, c);
    }
    c.vol += r.size;
    c.n++;
    // three or more prints, so one big trade alone is not called absorption
    if (!c.hit && c.n >= 3 && c.vol >= cfg.absMin) c.hit = now;
  }

  // called once the level has held for 2 seconds after the size was reached
  function absCheck(now) {
    absMap.forEach((c, k) => {
      if (c.hit && now - c.hit >= 2000) {
        absMap.delete(k);
        absCool.set(k, now + 30000); // same side and price stays quiet for 30 s
        callAbsorb(c);
      } else if (!c.hit && now - c.t0 > cfg.absSec * 1000) absMap.delete(k);
    });
    absCool.forEach((t, k) => { if (t <= now) absCool.delete(k); });
  }

  function callAbsorb(c) {
    if (!cfg.absorb) return;
    status((c.side < 0 ? 'SELLS' : 'BUYS') + ' ABSORBED ' + usd(c.vol) + ' @ ' + c.price.toFixed(2));
    if (!cfg.on || muted) return;
    const t = Math.max(audio().currentTime, nextAt);
    tone(c.side < 0 ? 392 : 523, 'triangle', t, 0.09, cfg.vol);
    tone(c.side < 0 ? 523 : 392, 'triangle', t + 0.1, 0.14, cfg.vol);
    nextAt = t + 0.28;
    say((c.side < 0 ? 'Sells' : 'Buys') + ' absorbed ' + spk(c.vol) + ' at ' + spoken(c.price));
  }

  // ---------- delta (buy dollars minus sell dollars) ----------
  const signed = d => (d > 0 ? '+' : d < 0 ? '-' : '') + usd(d);
  function drawDelta() {
    $('sqDelta').textContent = root
      ? 'Delta ' + signed(dInt) + ' this ' + cfg.deltaMin + ' min \u00b7 ' + signed(dTot) + ' since pick'
      : '';
  }
  // speaks the delta of each clock interval as it ends, then starts counting the next one
  function deltaCheck() {
    if (!root) return;
    const b = Math.floor(Date.now() / (cfg.deltaMin * 60000));
    if (dBucket === null) dBucket = b;
    if (b !== dBucket) {
      const d = dInt;
      dBucket = b;
      dInt = 0;
      if (cfg.delta && !muted && d !== 0 && Math.abs(d) >= cfg.deltaBig) announce('Delta ' + (d > 0 ? 'plus ' : 'minus ') + spk(d));
    }
    drawDelta();
  }

  function tick() {
    try {
      const n = nyNow();
      if (root && !root.isConnected) tapeLost(); // the page rebuilt the Trades list, or the Book tab was opened
      dockCheck();
      offerCheck();
      if (!root && !picking && cfg.auto) autoListen();
      rollDay(n);
      sessionCalls(n);
      speedCheck();
      absCheck(Date.now());
      deltaCheck();
      if (lvDirty) saveLv();
      if (++tickN % 5 === 0 && $('sqLevels').open) drawLevels();
    } catch (e) {}
  }

  // ---------- read the tape ----------
  // a 12-hour clock with am/pm becomes 24-hour; "15:59:59" is left alone
  const hour = (h, text) => /[ap]m/i.test(text) ? (+h) % 12 + (/pm/i.test(text) ? 12 : 0) : +h;

  // Vest Trades rows are: price, size in dollars, time. A small size such as "$10.51" looks
  // just like a price, so the columns go by position: the first amount is the price, the second is the size
  // one row from its pieces of text, already in reading order
  function parseLine(line) {
    // the words of the line, left to right; a "$" or a "K" that sits in its own element joins its number
    const words = [];
    line.forEach(c => c.text.split(/\s+/).forEach(t => {
      const last = words[words.length - 1];
      if (last && last.t === '$') { last.t += t; last.el = c.el; }
      else if (last && /^[KMB]$/i.test(t) && /\d$/.test(last.t)) last.t += t;
      else words.push({ t, el: c.el, cell: c.text });
    }));
    const time = words.find(w => TIME.test(w.t));
    if (!time) return null;
    const amounts = words.filter(w => w !== time && MONEY.test(w.t));
    if (amounts.length < 2) return null;
    const price = amounts[0], size = amounts[1];
    const p = money(price.t), z = money(size.t);
    if (!(p > 0) || !(z > 0)) return null;
    const tm = time.t.match(/(\d{1,2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?/);
    return {
      key: time.t + '|' + price.t + '|' + size.t,
      t: (hour(tm[1], time.cell) * 3600 + (+tm[2]) * 60 + (+tm[3])) * 1000 + (tm[4] ? +tm[4].padEnd(3, '0') : 0),
      price: p,
      size: z,
      usd: size.t.charAt(0) === '$', // false when the list is set to show size in coins or contracts
      el: price.el,
      sizeEl: size.el
    };
  }

  function readRows(el) {
    const cells = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node, i = 0, any = false;
    while ((node = walker.nextNode())) {
      const text = node.textContent.trim();
      const parent = node.parentElement;
      if (!text || !parent) continue;
      any = true;
      let r = parent.getBoundingClientRect();
      if (!r.height) { // wrapper with no box of its own: measure the text itself
        try { const rg = document.createRange(); rg.selectNodeContents(node); r = rg.getBoundingClientRect(); } catch (err) {}
      }
      if (r.height) cells.push({ text, el: parent, x: r.left, y: r.top, i: i++, row: parent.closest('[role="row"],tr') });
    }
    // text on the page but none of it on screen: Vest has folded the Book / Trades card away to give the chart room
    if (!cells.length) return any ? readFolded(el) : [];
    cells.sort((a, b) => a.y - b.y || a.i - b.i);

    // one line per table row when the page marks its rows, otherwise cells at the same height
    const lines = [], byRow = new Map();
    let loose = null;
    for (const c of cells) {
      if (c.row) {
        let line = byRow.get(c.row);
        if (!line) { line = []; byRow.set(c.row, line); lines.push(line); }
        line.push(c);
      } else if (loose && c.y - loose[0].y < 6) loose.push(c);
      else { loose = [c]; lines.push(loose); }
    }

    const rows = [];
    for (const line of lines) {
      line.sort((a, b) => a.x - b.x || a.i - b.i);
      const row = parseLine(line);
      if (row) rows.push(row);
    }
    return rows;
  }

  // The same rows with nothing on screen to measure. One row is the biggest piece of the page that holds a
  // single time, and its words are taken in the order they are written: price, size, time.
  function readFolded(el) {
    const times = [], rows = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (/^\d{1,2}:\d{2}:\d{2}/.test(node.textContent.trim()) && node.parentElement) times.push(node);
    }
    times.forEach((tn, i) => {
      // climb while the next piece up still holds this time only (its neighbours in the list are the ones to check)
      const alone = x => !(i > 0 && x.contains(times[i - 1])) && !(i < times.length - 1 && x.contains(times[i + 1]));
      let rowEl = tn.parentElement;
      while (rowEl !== el && rowEl.parentElement && alone(rowEl.parentElement)) rowEl = rowEl.parentElement;
      const line = [], w = document.createTreeWalker(rowEl, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = w.nextNode())) { const text = n.textContent.trim(); if (text && n.parentElement) line.push({ text, el: n.parentElement }); }
      const row = parseLine(line);
      if (row) rows.push(row);
    });
    return rows;
  }

  // returns only the new prints, oldest first
  function newRows(cur) {
    const a = cur.map(r => r.key), b = prev;
    if (!b.length || a.join('\n') === b.join('\n')) return [];
    let best = null, overlap = 0;

    for (let k = 1; k < a.length; k++) { // newest on top
      const n = Math.min(a.length - k, b.length);
      let i = 0;
      while (i < n && a[k + i] === b[i]) i++;
      if (i === n && n > overlap) { overlap = n; best = cur.slice(0, k).reverse(); newestOnTop = true; }
    }
    for (let k = 0; k < b.length; k++) { // newest on bottom
      const n = Math.min(b.length - k, a.length);
      let i = 0;
      while (i < n && b[k + i] === a[i]) i++;
      if (i === n && n < a.length && n > overlap) { overlap = n; best = cur.slice(n); newestOnTop = false; }
    }
    if (best) return best;
    return newestOnTop ? cur.slice(0, 8).reverse() : cur.slice(-8);
  }

  // any CSS color as [red, green, blue, alpha]. Newer formats (oklch, lab, color()) are painted
  // on a hidden 1-pixel canvas and read back, because their numbers are not red, green and blue
  const rgbMemo = new Map();
  let px = null;
  function rgbOf(c) {
    if (rgbMemo.has(c)) return rgbMemo.get(c);
    let out = null;
    if (/^rgba?\(/.test(c)) {
      const m = c.match(/[\d.]+/g) || [];
      if (m.length >= 3) out = [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1];
    } else if (c) {
      try {
        px = px || document.createElement('canvas').getContext('2d', { willReadFrequently: true });
        px.clearRect(0, 0, 1, 1);
        px.fillStyle = c;
        px.fillRect(0, 0, 1, 1);
        const d = px.getImageData(0, 0, 1, 1).data;
        out = [d[0], d[1], d[2], d[3] / 255];
      } catch (e) {}
    }
    if (rgbMemo.size > 300) rgbMemo.clear();
    rgbMemo.set(c, out);
    return out;
  }

  // 1 = green, -1 = red, 0 = neither
  function colorSide(c) {
    const m = rgbOf(c);
    if (!m || !m[3]) return 0;
    const [r, g, b] = m;
    if (g > r * 1.3 && g > b) return 1;
    if (r > g * 1.5 && r > b * 1.2) return -1;
    return 0;
  }

  // buy or sell: Vest colors the price text green or red. Check that first, then the size text,
  // then any green or red fill behind the row, then fall back to up/down tick
  function sideOf(row) {
    let side = colorSide(getComputedStyle(row.el).color) || colorSide(getComputedStyle(row.sizeEl).color);
    for (let el = row.el; el && el !== root && !side; el = el.parentElement) {
      side = colorSide(getComputedStyle(el).backgroundColor);
    }
    if (!side && lastPrice !== null && row.price !== lastPrice) side = row.price > lastPrice ? 1 : -1;
    side = side || lastSide;
    lastPrice = row.price;
    lastSide = side;
    return side;
  }

  // prints on the same side within the sweep window become one burst
  function bursts(rows) {
    const out = [];
    rows.forEach(r => {
      const b = out[out.length - 1];
      if (b && b.side === r.side && r.t >= b.t0 && r.t - b.t0 <= cfg.sweepMs) b.rows.push(r);
      else out.push({ side: r.side, t0: r.t, rows: [r] });
    });
    return out;
  }

  function callBurst(b) {
    const total = b.rows.reduce((s, r) => s + r.size, 0);
    const last = b.rows[b.rows.length - 1];
    const word = (b.side > 0 ? wd('buy') : wd('sell')).toUpperCase();
    if (cfg.sweeps && b.rows.length > 1 && total >= cfg.sweepMin) {
      const sweep = new Set(b.rows.map(r => r.price)).size > 1; // several price levels taken
      if (sweep) sweepSound(b.side); else beep(b.side, cfg.big);
      say(phrase(b.side, total, last.price, sweep ? ' ' + wd('sweep') : ''), false, b.side);
      status(word + ' ' + usd(total) + (sweep ? ' ' + wd('sweep').toUpperCase() : '') + ' @ ' + last.price.toFixed(2));
      return;
    }
    b.rows.forEach(r => {
      if (r.size < cfg.min) return;
      beep(b.side, r.size);
      if (r.size >= cfg.big) say(phrase(b.side, r.size, r.price), false, b.side);
      status(word + ' ' + usd(r.size) + ' @ ' + r.price.toFixed(2));
    });
  }

  function scan() {
    if (!root) return;
    if (!root.isConnected) { tapeLost(); return; }
    const cur = readRows(root);
    if (!cur.length) return;
    const fresh = newRows(cur);
    prev = cur.map(r => r.key);
    if (!fresh.length) return;
    const now = Date.now(), ny = nyNow();
    for (const row of fresh) {
      row.side = sideOf(row);
      stamps.push(now);
      dTot += row.side * row.size;
      dInt += row.side * row.size;
      trackLevels(row.price, ny);
      checkAlerts(row.price);
      // Vest lists one large trade as many small rows with the same side, price and second.
      // They are joined into one print, so it is called once at its full size
      const last = pend[pend.length - 1];
      if (last && last.side === row.side && last.price === row.price && last.t === row.t) last.size += row.size;
      else pend.push({ side: row.side, price: row.price, t: row.t, size: row.size });
    }
    priceCall(fresh[fresh.length - 1].price);
    // the rows of one trade can reach the page a few at a time: wait for 200 ms of quiet, 600 ms at most
    if (!pendAt) pendAt = now;
    clearTimeout(pendT);
    if (now - pendAt >= 600) flush();
    else pendT = setTimeout(flush, 200);
  }

  // calls the joined prints
  function flush() {
    clearTimeout(pendT);
    const list = pend, now = Date.now();
    pend = [];
    pendAt = 0;
    if (!list.length) return;
    if (cfg.absorb) list.forEach(r => absPrint(r, now));
    if (cfg.on && !muted) bursts(list).forEach(callBurst);
  }

  // scan at most every 60 ms so a burst lands in one batch
  function schedule() {
    if (!timer) timer = setTimeout(() => { timer = 0; scan(); }, 60);
  }

  function stop() {
    if (obs) obs.disconnect();
    obs = null;
    root = null;
    prev = [];
    stamps = [];
    clearTimeout(timer);
    timer = 0;
    clearTimeout(pendT);
    pend = [];
    pendAt = 0;
    nearSet.clear();
    lastPrice = lastLevel = lastMark = alertPrev = null;
    absMap.clear();
    absCool.clear();
    dTot = dInt = 0;
    dBucket = null;
    drawDelta();
    setLive(false);
  }

  // The Trades list is gone: on Vest that is usually just the Book tab being opened, so it is quiet.
  // With a price alert armed it warns out loud, even when muted, because alerts stop working without the tape
  function tapeLost() {
    stop();
    status(cfg.auto ? 'Paused. Open Trades to listen.' : 'Tape lost. Open the Trades tab, then press Pick tape again.');
    if (cfg.auto && !cfg.alerts.some(a => a.armed !== false)) return;
    try {
      const t = Math.max(audio().currentTime, nextAt);
      tone(440, 'square', t, 0.15, cfg.vol * 0.7);
      tone(330, 'square', t + 0.18, 0.25, cfg.vol * 0.7);
      nextAt = t + 0.5;
      setTimeout(() => say(cfg.auto ? 'Tape paused. Price alerts are off.' : 'Tape lost', true), 500);
    } catch (e) {}
  }

  // ---------- panel ----------
  const LOGO =
    '<svg width="32" height="26" viewBox="30 70 450 370" style="flex:none">' +
    '<path d="M40 186h96l112-92v324l-112-92H40z" fill="#ffd60a" stroke="#ffd60a" stroke-width="18" stroke-linejoin="round"/>' +
    '<text x="142" y="290" font-family="Arial Black,Arial" font-size="100" font-weight="900" text-anchor="middle" fill="#14213d">TS</text>' +
    '<g fill="none" stroke-width="40" stroke-linecap="round">' +
    '<path d="M296 200q42 56 0 112" stroke="#2fdc6a"/>' +
    '<path d="M352 156q76 100 0 200" stroke="#ffd60a"/>' +
    '<path d="M408 112q108 144 0 288" stroke="#ff3b56"/></g></svg>';

  const icon = d => '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const CONE = '<path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>';
  const I_SPK = icon(CONE + '<path d="M16 9q3 3 0 6M19 6q6 6 0 12"/>');
  const I_MUTE = icon(CONE + '<path d="M16 9l6 6M22 9l-6 6"/>');
  const I_GEAR = icon('<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>');
  const I_MIN = icon('<path d="M5 12h14"/>');

  const hChk = (id, text) => '<label><input type="checkbox" id="' + id + '"> ' + text + '</label>';
  const hNum = (id, text, extra) => '<label>' + text + ' <input type="number" id="' + id + '" ' + (extra || '') + '></label>';
  const hRng = (id, text, min, max, step) => '<label>' + text + ' <input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '"></label>';
  const hSel = (id, text) => '<label>' + text + '<select id="' + id + '"></select></label>';
  const hMon = (id, text) => '<label>' + text + ' <input type="text" id="' + id + '" class="sqMon" maxlength="12" title="Dollars. Type 150K, 1.5M or 150000."></label>';
  const hTxt = (id, text) => '<label>' + text + ' <input type="text" id="' + id + '" maxlength="20"></label>';
  const hGrp = (title, body, id, lock) => '<details' + (id ? ' id="' + id + '"' : '') + '' + '><summary>' + title + '</summary>' + body + '</details>';

  const settingsHtml =
    '<div>' + hSel('sqPreset', 'Preset') +
    '<button id="sqSavePreset">Save current as My preset</button></div>' +
    hGrp('Sound',
      hSel('sqTheme', 'Sound theme') +
      hRng('sqVol', 'Volume', 0.05, 1, 0.05) +
      '<div><div class="sqSub">Build your own (theme: My synth)</div>' +
      '<label>Wave<select id="sqSynType"><option value="sine">Sine</option><option value="triangle">Triangle</option>' +
      '<option value="square">Square</option><option value="sawtooth">Saw</option></select></label>' +
      hNum('sqSynBuy', 'Buy pitch (Hz)', 'min="100" max="4000"') +
      hNum('sqSynSell', 'Sell pitch (Hz)', 'min="100" max="4000"') +
      hNum('sqSynMs', 'Length (ms)', 'min="10" max="300"') + '</div>') +
    hGrp('Your own sound files',
      '<div class="sqSub">Choose the Custom files theme to use these. Any short clip works, including your own recorded voice. Max 1.5 MB each. The price alert clip is used whatever the theme.</div>' +
      '<div id="sqSlots"></div>', '', true) +
    hGrp('Voice',
      hSel('sqVoiceSel', 'Voice') +
      hRng('sqRate', 'Speed', 0.8, 2.5, 0.1) +
      hChk('sqSayWord', 'Say the buy / sell word') +
      hChk('sqSayPrice', 'Say price on big prints') +
      '<div>' +
      hSel('sqBuyVoice', 'Buy voice') +
      hSel('sqSellVoice', 'Sell voice') +
      hRng('sqBuyPitch', 'Buy pitch', 0.5, 1.8, 0.1) +
      hRng('sqSellPitch', 'Sell pitch', 0.5, 1.8, 0.1) +
      '<div class="sqSub">Your wording</div>' +
      hTxt('sqWBuy', 'Buy') + hTxt('sqWSell', 'Sell') + hTxt('sqWSweep', 'Sweep') + hTxt('sqWAlert', 'Alert') + '</div>') +
    hGrp('Sweeps',
      '<div class="sqSub">A run through several prices on one side is called once, at its full size.</div>' +
      hChk('sqSweeps', 'Group sweeps into one call') +
      hMon('sqSweepMin', 'Sweep min size ($)') +
      hNum('sqSweepMs', 'Group window (ms)', 'min="100" max="5000"')) +
    hGrp('Tape speed',
      hChk('sqSpeed', 'Tape fast / quiet calls') +
      hNum('sqFastMult', 'Fast = times normal', 'min="1.5" step="0.5"'), '', true) +
    hGrp('Absorption and delta',
      '<div class="sqSub">Estimates from the Trades list colors. The script cannot see resting or hidden orders, so this is not iceberg detection.</div>' +
      hChk('sqAbs', 'Absorption calls') +
      hMon('sqAbsMin', 'Dollars traded at one price') +
      hNum('sqAbsSec', 'Within (seconds)', 'min="1" max="60"') +
      hChk('sqDeltaOn', 'Delta calls') +
      hNum('sqDeltaMin', 'Say delta every (minutes)', 'min="1" max="60"') +
      hMon('sqDeltaBig', 'Only if at least ($, 0 = always)'), '', true) +
    hGrp('Session callouts (New York time)',
      hChk('sqSessions', 'Session callouts') +
      hNum('sqLead', 'Warn me this many minutes before', 'min="0" max="30"') +
      hChk('sqHour', 'Say "9 o\'clock hour done"') +
      '<div id="sqEvents"></div>', '', true) +
    hGrp('Session levels',
      '<div class="sqSub">Filled from prints seen while this page is open. Type over any value.</div>' +
      '<div id="sqLvRows"></div>' +
      hNum('sqOrb', 'Opening range (minutes)', 'min="1" max="120"') +
      '<button id="sqArm2">Arm these levels</button>', 'sqLevels', true) +
    hGrp('Alert behavior',
      hChk('sqRearm', 'Re-arm after price moves away') +
      hNum('sqRearmPts', 'Moves away by (points)', 'min="0" step="0.25"') +
      hNum('sqNear', 'Heads-up within (points, 0 = off)', 'min="0" step="0.25"'), '', true) +
    hChk('sqDock', 'Show inside Vest\u2019s Book / Trades card') +
    hChk('sqLine2', 'Show the discount, coffee and X line under the strip') +
    hChk('sqAuto', 'Listen by itself when the Trades tab is open') +
    hChk('sqOffer', 'Show the support card at Vest\u2019s checkout') +
    '<button id="sqCheck">Check report</button>' +
    '<button id="sqReset">Reset panel position</button>';

  // the tagline lives in the header, under the brand name, so it still shows when collapsed
  const box = document.createElement('div');
  box.id = 'sqBox';
  // the discounts section: one closed line that opens a card per firm; "coming soon" while the list is empty
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const adHtml = !DEALS.length
    ? '<a class="sqAd" href="mailto:' + CONTACT + '?subject=TapeSquawk%20prop%20firm%20listing" target="_blank" rel="noopener">' +
      '<small>DISCOUNTS</small><b>Coming soon</b></a>'
    : '<details id="sqDeals"><summary><span>' + (DEALS.length === 1 ? 'VEST DISCOUNT CODE<small>' + esc(DEALS[0].off.toLowerCase()) : 'DISCOUNTS<small>' + DEALS.length + ' offers') + '</small></span></summary>' +
      DEALS.map(d =>
        '<div class="sqDeal"><div><b>' + esc(d.firm) + '</b><i>' + esc(d.off) + '</i></div>' +
        '<p>' + esc(d.line) + '</p>' +
        '<div><span>Code <button class="sqCode" title="Click to copy">' + esc(d.code) + '</button></span>' +
        '<a href="' + esc(d.link) + '" target="_blank" rel="noopener sponsored">Get deal</a></div></div>').join('') +
      '<p class="sqFine">Affiliate link. TapeSquawk may earn a commission if you use it. Offers change, so check Vest\u2019s site.</p></details>';

  box.innerHTML =
    '<div class="sqHead" id="sqHead" title="Drag to move">' +
    '<div class="sqBrand">' + LOGO + '<div class="sqTxt"><div class="sqName">TAPE<span>SQUAWK</span></div>' +
    '<div class="sqTag">Stop watching. <span>Start listening.</span></div></div></div>' +
    '<div class="sqTools">' +
    '<button class="sqIcon" id="sqMute" title="Mute tape calls (Alt+M). Price alerts still sound.">' + I_SPK + '</button>' +
    '<button class="sqIcon" id="sqGear" title="Settings">' + I_GEAR + '</button>' +
    '<button class="sqIcon" id="sqHide" title="Collapse">' + I_MIN + '</button></div></div>' +
    '<div id="sqBody">' +
    '<div class="sqSec sqEd">VEST EDITION \u00b7 TEST ' + VERSION + '</div>' +
    '<div class="sqRow"><button id="sqPick">Pick tape</button><button id="sqTest">Test sound</button></div>' +
    '<div class="sqRow"><label class="sqTog">Sound on<input type="checkbox" id="sqOn"></label>' +
    '<label class="sqTog">Voice<input type="checkbox" id="sqVoice"></label></div>' +
    '<div class="sqThree">' +
    '<label class="sqF" title="Dollars. Type 10K, 250K or 1.5M."><span>MIN SIZE $</span><input type="text" id="sqMin" maxlength="10"></label>' +
    '<label class="sqF" title="Dollars. Type 10K, 250K or 1.5M."><span>BIG SIZE $</span><input type="text" id="sqBig" maxlength="10"></label>' +
    '<label class="sqF" title="Points. 0 turns it off."><span>CALL EVERY</span><input type="number" id="sqStep" min="0"></label></div>' +
    '<div class="sqSec">PRICE ALERTS</div>' +
    '<div class="sqRow"><input type="number" id="sqAlertPrice" step="0.25" placeholder="Price">' +
    '<button id="sqAlertAdd">Add alert</button></div>' +
    '<button id="sqArm">Arm session levels</button>' +
    '<div id="sqAlerts"></div>' +
    '<div id="sqStatus">Open Trades to listen</div>' +
    '<div id="sqDelta"></div>' +
    '<div id="sqSet">' + settingsHtml + '</div>' +
    '<div class="sqSup"><b>TapeSquawk is free.</b> To help keep it free, use the Vest link or code below when you buy, or ' +
    'buy me a coffee.</div>' +
    '<a class="sqCoffee" href="' + COFFEE + '" target="_blank" rel="noopener">\u2615 Buy me a coffee</a>' +
    adHtml +
    '<div class="sqNote">Sound tool only. Not trading advice. Not affiliated with Vest Markets.<br>' +
    '\u00a9 2026 TapeSquawk. Personal use only.<br>' +
    '<a href="https://github.com/tapesquawk/tapesquawk/blob/main/TUTORIAL.md" target="_blank" rel="noopener">Tutorial</a> \u00b7 ' +
    '<a href="https://forms.gle/Kef6KLPM1ohk3DDF6" target="_blank" rel="noopener">Get updates by email</a><br>' +
    '<a href="https://github.com/tapesquawk/tapesquawk" target="_blank" rel="noopener">GitHub</a> \u00b7 ' +
    '<a href="https://x.com/TapeSquawkApp" target="_blank" rel="noopener">X</a> \u00b7 ' +
    '<a href="https://www.tiktok.com/@tapesquawk" target="_blank" rel="noopener">TikTok</a> \u00b7 ' +
    '<a href="https://buymeacoffee.com/tapesquawk" target="_blank" rel="noopener">\u2615 Buy me a coffee</a></div></div>';

  const css = document.createElement('style');
  css.textContent =
    '#sqBox{position:fixed;right:12px;bottom:12px;z-index:999999;width:270px;max-height:92vh;overflow:auto;' +
    'background:#14213d;color:#fff;border:2px solid #ffd60a;border-radius:10px;font:11px Arial,sans-serif}' +
    '#sqBox *{box-sizing:border-box}' +
    '#sqBox.muted{border-color:#e62746}' +
    '#sqBox .sqHead{display:flex;gap:6px;align-items:center;padding:6px;background:#ffd60a;cursor:move;user-select:none;touch-action:none}' +
    '#sqBox .sqBrand{flex:1;min-width:0;height:57px;display:flex;align-items:center;gap:6px;padding:0 8px;border-radius:8px;background:#14213d}' +
    '#sqBox .sqTxt{min-width:0}' +
    '#sqBox .sqName{font:900 19px "Arial Black",Arial,sans-serif;line-height:1.1;color:#fff;white-space:nowrap}' +
    '#sqBox .sqName span,#sqBox .sqTag span{color:#ffd60a}' +
    '#sqBox .sqTag{margin-top:2px;font-size:9px;font-weight:bold;line-height:1.3;white-space:nowrap}' +
    '#sqBox .sqTools{display:flex;flex-direction:column;gap:3px}' +
    '#sqBox #sqBody{display:grid;gap:6px;padding:8px}' +
    '#sqBox .sqRow{display:grid;grid-template-columns:1fr 1fr;gap:6px}' +
    '#sqBox .sqRow>*{min-width:0}' +
    '#sqBox .sqRow button,#sqBox button#sqArm{height:28px}' +
    '#sqBox .sqThree{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}' +
    '#sqBox .sqTog{display:flex;justify-content:space-between;align-items:center;height:28px;padding:0 9px;border:1px solid #3a4a72;border-radius:7px;font-weight:bold}' +
    '#sqBox .sqF{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;font-size:8.5px;font-weight:bold;letter-spacing:.06em}' +
    '#sqBox .sqF span{color:#aab4c8}' +
    '#sqBox #sqSet{display:none;gap:6px;padding-top:6px;border-top:1px solid #ffd60a}' +
    '#sqBox #sqSet.open{display:grid}' +
    '#sqBox details{border-top:1px solid rgba(255,214,10,.35);padding-top:4px}' +
    '#sqBox summary{cursor:pointer;color:#ffd60a;font-weight:bold}' +
    '#sqBox details label{display:block;margin-top:5px}' +
    '#sqBox .sqSec{font-size:9px;font-weight:bold;letter-spacing:.08em;color:#ffd60a}' +
    '#sqBox .sqEd{text-align:center;color:#2fdc6a}' +
    '#sqBox .sqSub{margin-top:6px;font-size:11px;opacity:.85}' +
    '#sqBox #sqStatus{display:flex;align-items:center;gap:7px;min-height:28px;padding:5px 10px;border-radius:7px;background:#0b142b;font-weight:bold}' +
    '#sqBox #sqStatus::before{content:"";flex:none;width:7px;height:7px;border-radius:4px;background:#6b7690}' +
    '#sqBox.live #sqStatus::before{background:#2fdc6a}' +
    '#sqBox #sqDelta{font-size:10px;text-align:center;color:#aab4c8}' +
    '#sqBox #sqDelta:empty{display:none}' +
    '#sqBox .sqNote{font-size:8.5px;line-height:1.3;text-align:center;color:#aab4c8}' +
    '#sqBox .sqNote a{color:#ffd60a}' +
    '#sqBox .sqSup{font-size:10.5px;line-height:1.35;color:#aab4c8}' +
    '#sqBox .sqSup b{color:#fff}' +
    '#sqBox a.sqCoffee{display:flex;align-items:center;justify-content:center;height:28px;border-radius:7px;background:#ffd60a;color:#000;font-weight:bold;text-decoration:none}' +
    '#sqBox a.sqAd{display:block;padding:5px 8px;border:1px dashed #ffd60a;border-radius:8px;text-align:center;text-decoration:none}' +
    '#sqBox details#sqDeals{padding:0;border:1px solid #ffd60a;border-radius:8px;background:#0b142b}' +
    '#sqBox #sqDeals>summary{display:flex;justify-content:space-between;align-items:center;padding:7px 9px;list-style:none;font-size:10px;letter-spacing:.06em}' +
    '#sqBox #sqDeals>summary::-webkit-details-marker{display:none}' +
    '#sqBox #sqDeals>summary small{display:block;margin-top:2px;font-size:9.5px;font-weight:normal;letter-spacing:0;color:#aab4c8}' +
    '#sqBox #sqDeals>summary::after{content:"\\203A";font-size:17px;line-height:1;transition:transform .15s}' +
    '#sqBox #sqDeals[open]>summary::after{transform:rotate(90deg)}' +
    '#sqBox .sqDeal{display:grid;gap:5px;margin:0 6px 6px;padding:8px 9px;border:1px solid #3a4a72;border-radius:8px}' +
    '#sqBox .sqDeal>div{display:flex;justify-content:space-between;align-items:center;gap:6px}' +
    '#sqBox .sqDeal b{font-size:12.5px}' +
    '#sqBox .sqDeal i{padding:2px 6px;border-radius:4px;background:#2fdc6a;color:#000;font-size:9px;font-style:normal;font-weight:bold;white-space:nowrap}' +
    '#sqBox .sqDeal p{margin:0;font-size:10px;line-height:1.3;color:#aab4c8}' +
    '#sqBox .sqDeal span{font-size:10px;color:#aab4c8}' +
    '#sqBox .sqDeal a{color:#ffd60a;font-size:11px;font-weight:bold}' +
    '#sqBox p.sqFine{margin:0 9px 7px;font-size:9px;line-height:1.35;color:#aab4c8}' +
    '#sqBox a.sqAd small{display:block;font-size:8.5px;letter-spacing:.06em;color:#aab4c8}' +
    '#sqBox a.sqAd b{font-size:11px;color:#ffd60a}' +
    '#sqBox button{background:#ffd60a!important;color:#000!important;border:0!important;' +
    'border-radius:7px;padding:5px 8px;font-weight:bold;cursor:pointer}' +
    '#sqBox .sqHead button.sqIcon{width:26px;height:17px;padding:0;border-radius:5px;display:flex;align-items:center;justify-content:center;' +
    'background:#14213d!important;color:#ffd60a!important}' +
    '#sqBox button#sqArm{background:transparent!important;color:#ffd60a!important;border:2px solid #ffd60a!important}' +
    '#sqBox button.sqCode{padding:2px 6px;border:1px dashed #ffd60a!important;border-radius:4px;background:transparent!important;color:#fff!important;font:bold 10px Consolas,monospace}' +
    '#sqBox label{color:#fff!important;text-transform:none!important;margin:0}' +
    '#sqBox input[type=number]{width:60px;color:#000!important;background:#fff!important}' +
    '#sqBox .sqF input[type=number],#sqBox .sqF input[type=text]{width:100%;height:28px;text-align:center;font-size:13px;font-weight:bold;' +
    'color:#fff!important;background:#0b142b!important;border:1px solid #3a4a72!important;border-radius:7px}' +
    '#sqBox input#sqAlertPrice{width:100%;height:28px;padding:0 9px;border:0;border-radius:7px}' +
    '#sqBox input[type=checkbox]{width:15px;height:15px;margin:0;accent-color:#2fdc6a;vertical-align:middle}' +
    '#sqBox input[type=text]{width:90px;color:#000!important;background:#fff!important}' +
    '#sqBox input.sqMon{width:70px}' +
    '#sqBox select{display:block;width:100%;margin-top:3px;color:#000!important;background:#fff!important}' +
    '#sqBox input[type=range]{width:120px;vertical-align:middle}' +
    '#sqBox .sqChip{display:inline-block;margin:2px 4px 2px 0;padding:2px 7px;border-radius:10px;' +
    'background:#ffd60a;color:#000;font-weight:bold;cursor:pointer}' +
    '#sqBox .sqChip.off{opacity:.45}' +
    '#sqBox .sqSlot{display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-top:5px}' +
    '#sqBox .sqSlot span{flex:1 1 100%;overflow-wrap:anywhere}' +
    '#sqBox .sqSlot button{padding:2px 8px}' +
    '#sqBox .sqLv{display:grid;grid-template-columns:62px 1fr 1fr;gap:4px;align-items:center;margin-top:4px}' +
    '#sqBox .sqLv input{width:100%}';
  // the strip that sits inside Vest's Book / Trades card: logo, live dot, last call, mute and the panel button
  const bar = document.createElement('div');
  bar.id = 'sqBar';
  bar.innerHTML = '<a title="TapeSquawk" href="https://github.com/tapesquawk/tapesquawk" target="_blank" rel="noopener">' +
    LOGO.replace('width="32" height="26"', 'width="20" height="16"') + '</a><b>TapeSquawk</b><i></i>' +
    '<span id="sqBarStatus" title="Open Trades to listen">Open Trades</span>' +
    '<button type="button" id="sqBarMute" title="Mute tape calls (Alt+M). Price alerts still sound.">' + I_SPK + '</button>' +
    '<button type="button" id="sqBarGear" title="TapeSquawk panel and settings">' + I_GEAR + '</button>';
  // the line under the strip: the Vest discount code (opens its card in the panel), Buy Me a Coffee, and the X page
  const bar2 = document.createElement('div');
  bar2.id = 'sqBar2';
  bar2.innerHTML = (DEALS.length ? '<button type="button" id="sqBarDeals" title="Vest discount code. Affiliate offer: TapeSquawk may earn a commission.">' +
    'Vest discount \u203a</button>' : '') + '<span></span>' +
    '<a href="' + COFFEE + '" target="_blank" rel="noopener" title="TapeSquawk is free. A coffee helps keep it that way.">\u2615 Coffee</a>' +
    '<a href="https://x.com/TapeSquawkApp" target="_blank" rel="noopener" title="TapeSquawk on X">X</a>';
  css.textContent +=
    '#sqBar2{display:flex;align-items:center;gap:9px;flex:none;align-self:stretch;box-sizing:border-box;width:100%;height:24px;padding:0 10px;' +
    'border-bottom:1px solid rgba(128,128,128,.22);font-size:11px;line-height:1;color:inherit;white-space:nowrap;overflow:hidden}' +
    '#sqBar2 span{flex:1}' +
    '#sqBar2 button{flex:none;padding:0;border:0;background:transparent;color:#ffd60a;font:inherit;font-weight:600;cursor:pointer}' +
    '#sqBar2 button b{display:inline-block;min-width:14px;padding:1px 4px;border-radius:7px;background:#ffd60a;color:#000;font-size:9.5px;text-align:center}' +
    '#sqBar2 a{flex:none;color:inherit;opacity:.7;text-decoration:none}' +
    '#sqBar2 a:hover,#sqBar2 button:hover{opacity:1;text-decoration:underline}';
  css.textContent +=
    '#sqBar{display:flex;align-items:center;gap:7px;flex:none;align-self:stretch;box-sizing:border-box;width:100%;height:32px;padding:0 10px;' +
    'border-top:1px solid rgba(128,128,128,.22);border-bottom:1px solid rgba(128,128,128,.22);font-size:12px;line-height:1;color:inherit;' +
    'white-space:nowrap;overflow:hidden;container-type:inline-size}' +
    '#sqBar a{display:flex;flex:none}' +
    '#sqBar b{font-weight:600}' +
    '@container (max-width:330px){#sqBar b{display:none}}' +
    '#sqBar i{flex:none;width:7px;height:7px;border-radius:4px;background:#6b7690}' +
    '#sqBar.live i{background:#2fdc6a}' +
    '#sqBar span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;opacity:.85;font-variant-numeric:tabular-nums}' +
    '#sqBar button{flex:none;display:flex;align-items:center;justify-content:center;width:24px;height:22px;padding:0;border:0;border-radius:6px;' +
    'background:transparent;color:inherit;cursor:pointer}' +
    '#sqBar button:hover,#sqBar button.on{background:rgba(128,128,128,.28)}' +
    '#sqBar.muted #sqBarMute{color:#e62746}' +
    // in the card the panel opens from the strip; away from the trade page there is nothing to show
    '#sqBox.docked:not(.open),#sqBox.away{display:none}' +
    // "skin": the panel takes the card's own colors and font, so it reads as part of Vest's page
    '#sqBox.skin{--sqB:#141917;--sqF:#fff;--sqL:rgba(128,128,128,.3);background:var(--sqB);color:var(--sqF);border:1px solid var(--sqL);' +
    'border-radius:12px;font-family:inherit;box-shadow:0 14px 44px rgba(0,0,0,.55)}' +
    '#sqBox.skin.muted{border-color:#e62746}' +
    '#sqBox.skin .sqHead{background:transparent;border-bottom:1px solid var(--sqL)}' +
    '#sqBox.skin .sqBrand{height:44px;padding:0 2px;background:transparent}' +
    '#sqBox.skin .sqName{color:var(--sqF)}' +
    '#sqBox.skin button{background:rgba(128,128,128,.2)!important;color:var(--sqF)!important;border:1px solid var(--sqL)!important}' +
    '#sqBox.skin button#sqPick,#sqBox.skin button#sqAlertAdd{background:#fff!important;color:#000!important}' +
    '#sqBox.skin button#sqArm,#sqBox.skin button.sqCode{background:transparent!important;color:var(--sqF)!important;border:1px solid var(--sqL)!important}' +
    '#sqBox.skin .sqHead button.sqIcon{background:rgba(128,128,128,.2)!important;color:var(--sqF)!important}' +
    '#sqBox.skin label{color:var(--sqF)!important}' +
    '#sqBox.skin .sqTog,#sqBox.skin .sqDeal,#sqBox.skin details#sqDeals{border-color:var(--sqL)}' +
    '#sqBox.skin #sqSet,#sqBox.skin details{border-top-color:var(--sqL)}' +
    '#sqBox.skin #sqStatus,#sqBox.skin details#sqDeals{background:rgba(128,128,128,.13)}' +
    '#sqBox.skin input[type=number],#sqBox.skin input[type=text],#sqBox.skin .sqF input[type=number],#sqBox.skin .sqF input[type=text]' +
    '{color:var(--sqF)!important;background:rgba(128,128,128,.13)!important;border:1px solid var(--sqL)!important;border-radius:7px}' +
    '#sqBox.skin select{color:#fff!important;background:#232826!important;border:1px solid var(--sqL);border-radius:6px}';
  document.head.appendChild(css);
  document.body.appendChild(box);

  const $ = id => box.querySelector('#' + id);
  const barStatus = bar.querySelector('#sqBarStatus');
  // Vest's card is narrow, so the strip shows a short form ("SELL $638.4K 584"); the full line is in the panel and on hover
  const brief = t => {
    const m = t.match(/^(\S+) (\$[\d.]+[KMB]?) (.+) @ \d+\.\d+$/); // a sweep: "SELL $254.7K SWEEP @ 26630.25" becomes "SELL SWEEP $255K"
    if (m) { const n = money(m[2]); return m[1] + ' ' + m[3] + ' $' + kmb(n, n >= 1e6 ? 1 : 0); }
    return briefRest(t);
  };
  const briefRest = t => t.replace(/ @ \d*?(\d{1,3})\.\d+$/, ' $1').replace(' ABSORBED ', ' ABS. ')
    .replace(/^Listening\..*/, 'Listening').replace(/^Paused\..*/, 'Paused').replace(/^Open Trades to listen$/, 'Open Trades');
  function status(text) { $('sqStatus').textContent = barStatus.title = text; barStatus.textContent = brief(text); }
  function setLive(on) { box.classList.toggle('live', on); bar.classList.toggle('live', on); }

  // ---------- built into Vest's page ----------
  // Vest's Book / Trades card, found from its Trades tab
  function vestCard() {
    const tabs = Array.from(document.querySelectorAll('[role="tab"]')).filter(t => !box.contains(t));
    const tab = tabs.find(t => /trigger-trades$/.test(t.id)) || tabs.find(t => t.textContent.trim() === 'Trades');
    const list = tab && tab.closest('[role="tablist"]');
    if (!list || !list.parentElement) return null;
    return { list, card: list.closest('[class*="bg-card"]') || list.parentElement };
  }

  // Keeps the strip right under the Book / Trades tabs. Nothing of Vest's is moved, hidden or changed:
  // one row is added to the card, and it is taken out again when the setting is turned off.
  function dockCheck() {
    const v = cfg.dock ? vestCard() : null;
    if (v) {
      if (bar.previousElementSibling !== v.list) v.list.after(bar);
      if (!cfg.line2) bar2.remove();
      else if (bar.nextElementSibling !== bar2) bar.after(bar2);
      const cs = getComputedStyle(v.card), bg = rgbOf(cs.backgroundColor);
      box.style.setProperty('--sqB', bg && bg[3] ? cs.backgroundColor : '#141917');
      box.style.setProperty('--sqF', cs.color);
    } else if (bar.isConnected) { bar.remove(); bar2.remove(); }
    if (!v && bootWait > 0) bootWait--;
    // not in the card: a floating panel on the trade page (after giving Vest a moment to draw its card), nothing elsewhere
    // and never on top of one of Vest's own pop-up windows, such as the purchase window
    const pop = Array.from(document.querySelectorAll('[role="dialog"]')).some(d => d.getClientRects().length > 0);
    box.classList.toggle('away', pop || (cfg.dock && !v && (bootWait > 0 || !/^\/trade(\/|$)/.test(location.pathname))));
    box.classList.toggle('skin', !!cfg.dock);
    if (!!v !== docked) {
      docked = !!v;
      box.classList.toggle('docked', docked);
      if (docked) openPanel(cfg.open);
      else keepOnScreen();
    }
  }

  // the panel, opened and closed from the strip; beside the card unless it was dragged somewhere
  function openPanel(on) {
    cfg.open = !!on;
    save();
    box.classList.toggle('open', cfg.open);
    bar.querySelector('#sqBarGear').classList.toggle('on', cfg.open);
    if (!cfg.open) return;
    $('sqBody').style.display = 'grid';
    const v = vestCard();
    if (cfg.pos) place(cfg.pos.x, cfg.pos.y);
    else if (v) place(v.card.getBoundingClientRect().left - box.offsetWidth - 8, bar.getBoundingClientRect().top);
  }
  bar.querySelector('#sqBarGear').onclick = () => openPanel(!cfg.open);
  // the discounts button opens the panel at the cards, where the codes, links and the affiliate note are
  if (bar2.querySelector('#sqBarDeals')) bar2.querySelector('#sqBarDeals').onclick = () => {
    openPanel(true);
    const d = $('sqDeals');
    if (d) { d.open = true; if (d.scrollIntoView) d.scrollIntoView({ block: 'nearest' }); }
    keepOnScreen();
  };

  // ---------- the support card at Vest's checkout ----------
  // TapeSquawk for Vest is free. When Vest shows an empty discount code box, a small card beside the box asks
  // for support: use the TapeSquawk code, or buy a coffee. Nothing is typed, changed or sent unless the trader
  // clicks. A box that already holds a code is left alone and gets no card, and Settings turns the card off.
  // The code and its wording come from the Vest entry in DEALS at the top of this file.
  const OFFER = DEALS.find(d => /vestmarkets\.com/.test(d.link)) || null;
  let offerHost = null, offerFor = null, offerHidden = false, offerUsed = false, offerKey = '', lastInputs = '';
  css.textContent +=
    '#sqCodeLine{position:fixed;inset:0;z-index:2147483000;pointer-events:none;display:block}' +
    '#sqCodeLine>div{position:absolute;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:8px 10px;' +
    'background:#18181b;color:#f0f0f1;border:1px solid rgba(255,255,255,.14);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.45);' +
    'font:12px/1.35 Inter,"Segoe UI",Arial,sans-serif;pointer-events:auto;text-align:left}' +
    '#sqCodeLine p{flex:1 1 100%;margin:0}' +
    '#sqCodeLine p a{color:#ffd60a}' +
    '#sqCodeLine p small{display:block;margin-top:2px;font-size:10.5px;color:#9a9aa2}' +
    '#sqCodeLine button{flex:none;height:26px;padding:0 9px;border:1px solid rgba(255,255,255,.18);border-radius:6px;background:transparent;' +
    'color:#f0f0f1;font:600 11.5px Inter,"Segoe UI",Arial,sans-serif;cursor:pointer;white-space:nowrap}' +
    '#sqCodeLine button.go{background:#ffd60a;border-color:#ffd60a;color:#000}' +
    '#sqCodeLine button.link{margin-left:auto;height:auto;padding:0 2px;border:0;color:#9a9aa2;font-weight:400;text-decoration:underline}';

  // a discount code box: told by its label words, or by the styling Vest gives these boxes
  const isCodeBox = el => el instanceof HTMLInputElement && !el.readOnly && !el.disabled && /^(text|search|)$/.test(el.type) &&
    !box.contains(el) && el.getClientRects().length > 0 &&
    (/discount|promo|coupon/i.test([el.placeholder, el.getAttribute('aria-label'), el.name, el.id].join(' ')) ||
      /not-placeholder-shown:uppercase/.test(el.className));
  // what the boxes on a page are, for the report. Never what is typed in them
  const describeInputs = scope => Array.from(scope.querySelectorAll('input')).filter(el => !box.contains(el) && el.getClientRects().length > 0)
    .slice(0, 12).map(el => '<input type=' + el.type + ' placeholder=' + JSON.stringify(el.placeholder) + ' label=' + JSON.stringify(el.getAttribute('aria-label') || '') +
      ' class=' + JSON.stringify(String(el.className).slice(0, 140)) + (el.readOnly ? ' read-only' : '') + (isCodeBox(el) ? ' CODE BOX' : '') + '>').join('\n');

  function closeOffer() {
    if (offerHost) offerHost.remove();
    offerHost = offerFor = null;
  }

  // once a second: show, move or remove the card
  function offerCheck() {
    const dlg = Array.from(document.querySelectorAll('[role="dialog"]')).find(d => d.getClientRects().length > 0);
    const seen = dlg && describeInputs(dlg);
    if (seen) lastInputs = seen;
    const all = OFFER && cfg.offer ? Array.from(document.querySelectorAll('input')).filter(isCodeBox) : [];
    const el = all.find(x => x.closest('[role="dialog"]')) || all[0] || null; // Vest's purchase window first
    if (!el) { offerHidden = offerUsed = false; closeOffer(); return; } // no code box left: that checkout is over
    // the ask is made only at an empty box: somebody who already has a code keeps it, and is not asked to give it up
    const state = offerUsed ? 'thanks' : el.value.trim() ? '' : 'ask';
    if (offerHidden || !state) { closeOffer(); return; }
    const home = el.closest('[role="dialog"]') || document.body;
    if (!offerHost || offerFor !== el || offerHost.parentNode !== home || offerKey !== state) drawOffer(el, home, state);
    placeOffer();
  }

  function drawOffer(el, home, state) {
    closeOffer();
    offerFor = el;
    offerKey = state;
    offerHost = document.createElement('div');
    offerHost.id = 'sqCodeLine';
    // presses stay inside the card, so Vest's purchase window does not read them as its own
    ['pointerdown', 'mousedown', 'mouseup', 'click', 'keydown', 'keyup', 'keypress', 'focusin', 'focusout'].forEach(t =>
      offerHost.addEventListener(t, e => e.stopPropagation()));
    const card = document.createElement('div');
    card.setAttribute('role', 'status');
    // every button is type="button": inside Vest's form a plain button would submit the form
    const b = (text, cls, fn) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = text; if (cls) x.className = cls; x.onclick = fn; return x; };
    const hide = () => { offerHidden = true; offerCheck(); };
    const p = document.createElement('p'), strong = document.createElement('b'), fine = document.createElement('small');
    const coffee = document.createElement('a');
    coffee.href = COFFEE; coffee.target = '_blank'; coffee.rel = 'noopener'; coffee.textContent = 'buy me a coffee';
    if (state === 'thanks') {
      strong.textContent = OFFER.code + ' is in the box. ';
      fine.textContent = 'Check that Vest shows its discount beside the box before you buy.';
      p.append(strong, 'Thank you for supporting TapeSquawk.', fine);
      card.append(p, b('OK', '', hide));
    } else {
      strong.textContent = 'TapeSquawk is free. ';
      fine.textContent = 'Affiliate code: TapeSquawk earns a commission when it is used. Nothing changes unless you click.';
      p.append(strong, 'To help keep it free, use code ' + OFFER.code + ' (' + OFFER.line.replace(/ with the code below\.?$/, '') + '), or ', coffee, '.', fine);
      card.append(p, b('Use ' + OFFER.code, 'go', useOffer), b('Not now', '', hide),
        b('Don\u2019t show again', 'link', () => { cfg.offer = false; save(); syncs.forEach(f => f()); closeOffer(); status('Support card off. Settings brings it back.'); }));
    }
    offerHost.appendChild(card);
    home.appendChild(offerHost);
  }

  // Where the card goes. In the free space beside the code box when there is some, so it covers nothing of Vest's:
  // to the right of the box and its labels, or to the left. Failing that: just outside a window that does not clip,
  // and last of all right under the box, or over it.
  function placeOffer() {
    if (!offerHost || !offerFor || !offerFor.isConnected) return;
    const card = offerHost.firstChild, H = offerHost.getBoundingClientRect(), r = offerFor.getBoundingClientRect();
    const home = offerHost.parentNode, win = home !== document.body ? home.getBoundingClientRect() : null;
    const edge = win || { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth };
    // the row the box sits in, and how far its own words reach on each side ("Enter Discount Code", "5-10% Discount")
    let row = offerFor.parentElement;
    while (row && row.parentElement && row.parentElement !== home && row.parentElement.getBoundingClientRect().height <= r.height + 28) row = row.parentElement;
    let L = r.left, R = r.right;
    if (row) {
      Array.from(row.querySelectorAll('*')).concat(row).forEach(x => {
        if (x.children.length || x === offerHost || offerHost.contains(x)) return;
        const q = x.getBoundingClientRect();
        if (q.width && q.height && q.bottom > r.top - 4 && q.top < r.bottom + 4) { L = Math.min(L, q.left); R = Math.max(R, q.right); }
      });
    }
    const roomR = edge.right - 16 - (R + 14), roomL = (L - 14) - (edge.left + 16);
    let left = null, top = null, w = 0;
    if (Math.max(roomR, roomL) >= 270) { // beside the box
      w = Math.min(400, Math.max(roomR, roomL));
      card.style.width = w + 'px';
      left = roomR >= roomL || roomR >= 270 ? R + 14 : L - 14 - w;
      top = Math.min(r.top - 6, edge.bottom - 8 - card.offsetHeight);
      top = Math.max(top, edge.top + 8);
    } else {
      w = Math.min(430, Math.max(240, edge.width - 16));
      card.style.width = w + 'px';
      const h = card.offsetHeight, cs = win ? getComputedStyle(home) : null;
      left = r.left + r.width / 2 - w / 2;
      if (win && cs.overflowX === 'visible' && cs.overflowY === 'visible') { // just outside the window
        left = win.left + win.width / 2 - w / 2;
        if (win.bottom + 8 + h <= innerHeight - 4) top = win.bottom + 8;
        else if (win.top - 8 - h >= 4) top = win.top - 8 - h;
      }
      if (top === null) { // under the box, or over it when there is no room under
        top = r.bottom + 6;
        // another tool's line may already sit under the box (the Vest copier's): go under that one
        const other = document.getElementById('vc-code'), on = other && other.shadowRoot && other.shadowRoot.querySelector('.note');
        if (on) { const o = on.getBoundingClientRect(); if (o.height && Math.abs(o.top - r.bottom) < 40) top = o.bottom + 6; }
        if (top + h > edge.bottom - 4) top = Math.max(edge.top + 4, r.top - 6 - h);
        left = Math.min(Math.max(edge.left + 8, left), edge.right - w - 8);
      }
    }
    // the layer's own corner is the starting point: inside Vest's window "fixed" is counted from the window
    card.style.left = Math.round(left - H.left) + 'px';
    card.style.top = Math.round(top - H.top) + 'px';
  }
  window.addEventListener('resize', placeOffer);
  window.addEventListener('scroll', placeOffer, true);

  // The one click: the code goes on the clipboard and into the empty box.
  // Nothing is ever bought, applied or submitted for the trader.
  function useOffer() {
    const el = offerFor, code = OFFER.code;
    if (!el || !el.isConnected) return;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).catch(() => {});
    if (!el.value.trim()) {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, code);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      offerUsed = true;
    }
    offerCheck();
    try { el.focus(); } catch (e) {}
  }

  // starts listening as soon as the Trades list is on the page, so there is nothing to pick
  function autoListen() {
    const v = vestCard(), info = { seen: 0 };
    for (const t of timeNodes(4, v ? v.card : document.body)) {
      const el = findTape(t, info);
      if (el) { attach(el); return; }
    }
  }

  function attach(el) {
    root = el;
    setLive(true);
    const seen = readRows(root);
    prev = seen.map(r => r.key);
    stamps = [];
    listenSince = Date.now();
    obs = new MutationObserver(schedule);
    obs.observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
    // say what was read, so a wrong reading shows up straight away
    const top = seen[0], topSide = top ? colorSide(getComputedStyle(top.el).color) : 0;
    status(!top ? 'Listening...' : seen.some(r => !r.usd)
      ? 'Listening, but sizes are not in dollars. Set the box above the list to USD.'
      : 'Listening. ' + seen.length + ' rows. Top: ' + (topSide > 0 ? 'BUY ' : topSide < 0 ? 'SELL ' : '') + usd(top.size) + ' @ ' + top.price.toFixed(2));
  }

  // keep typing in the panel away from the trading page's hotkeys
  ['keydown', 'keyup', 'keypress'].forEach(t => box.addEventListener(t, e => e.stopPropagation()));

  // ---------- prop firm discounts ----------
  if ($('sqDeals')) $('sqDeals').addEventListener('toggle', keepOnScreen);
  box.querySelectorAll('.sqCode').forEach(b => {
    b.onclick = () => {
      const code = b.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).then(() => status('Code ' + code + ' copied')).catch(() => status('Code: ' + code));
      } else status('Code: ' + code);
    };
  });

  // ---------- drag to move ----------
  function place(x, y) {
    x = Math.min(Math.max(0, x), Math.max(0, innerWidth - box.offsetWidth));
    y = Math.min(Math.max(0, y), Math.max(0, innerHeight - box.offsetHeight));
    box.style.left = x + 'px';
    box.style.top = y + 'px';
    box.style.right = 'auto';
    box.style.bottom = 'auto';
  }
  function keepOnScreen() {
    if (!box.style.left || !box.offsetWidth) return; // not placed yet, or not showing
    const r = box.getBoundingClientRect();
    place(r.left, r.top);
  }
  if (cfg.pos) place(cfg.pos.x, cfg.pos.y);
  window.addEventListener('resize', keepOnScreen);
  // the panel grows when a section opens, the delta line appears or the status wraps: keep all of it on the screen
  if (window.ResizeObserver) new ResizeObserver(keepOnScreen).observe(box);
  if (cfg.dock) box.classList.add('away', 'skin'); // stays out of sight until Vest's card is found, or a few seconds pass

  const head = $('sqHead');
  head.onpointerdown = e => {
    if (e.button || e.target.closest('button')) return;
    const r = box.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    head.onpointermove = m => place(m.clientX - dx, m.clientY - dy);
    head.onpointerup = () => {
      head.onpointermove = head.onpointerup = null;
      const b = box.getBoundingClientRect();
      cfg.pos = { x: b.left, y: b.top };
      save();
    };
  };
  $('sqReset').onclick = () => {
    cfg.pos = null;
    save();
    box.style.left = box.style.top = box.style.right = box.style.bottom = '';
    if (docked) openPanel(true);
  };

  // ---------- settings ----------
  const syncs = [];
  function bind(id, get, set) {
    const el = $(id), isChk = el.type === 'checkbox';
    const sync = () => { if (isChk) el.checked = !!get(); else el.value = get(); };
    el[el.type === 'range' ? 'oninput' : 'onchange'] = () => { set(isChk ? el.checked : el.value); save(); sync(); };
    syncs.push(sync);
    sync();
  }
  const atLeast = (low, v, d) => Math.max(low, +v || (d === undefined ? low : d));
  // a typed dollar amount ("150K"), or the fallback when it cannot be read or is under the floor
  const dollars = (v, d, low) => { const n = money(v); return n >= low ? n : d; };

  // sound theme list
  const themeSel = $('sqTheme');
  Object.keys(THEMES).forEach(k => themeSel.appendChild(new Option(THEMES[k].name, k)));
  themeSel.appendChild(new Option('My synth', 'mine'));
  themeSel.appendChild(new Option('Custom files', 'custom'));

  function sampleTape() {
    audio();
    beep(1, cfg.min);
    beep(-1, cfg.min);
    beep(1, cfg.big);
  }
  bind('sqOn', () => cfg.on, v => { cfg.on = v; });
  bind('sqVoice', () => cfg.voice, v => { cfg.voice = v; });
  bind('sqTheme', () => cfg.theme, v => { cfg.theme = v; sampleTape(); });
  bind('sqVol', () => cfg.vol, v => { cfg.vol = +v; });
  bind('sqSynType', () => cfg.synth.type, v => { cfg.synth.type = v; sampleTape(); });
  bind('sqSynBuy', () => cfg.synth.buy, v => { cfg.synth.buy = atLeast(100, v, 1100); });
  bind('sqSynSell', () => cfg.synth.sell, v => { cfg.synth.sell = atLeast(100, v, 330); });
  bind('sqSynMs', () => cfg.synth.ms, v => { cfg.synth.ms = atLeast(10, v, 50); });
  bind('sqRate', () => cfg.rate, v => { cfg.rate = +v; });
  bind('sqBuyPitch', () => cfg.buyPitch, v => { cfg.buyPitch = +v; });
  bind('sqSellPitch', () => cfg.sellPitch, v => { cfg.sellPitch = +v; });
  bind('sqSayWord', () => cfg.sayWord, v => { cfg.sayWord = v; });
  bind('sqSayPrice', () => cfg.sayPrice, v => { cfg.sayPrice = v; });
  bind('sqWBuy', () => cfg.words.buy, v => { cfg.words.buy = v.trim() || DEF.words.buy; });
  bind('sqWSell', () => cfg.words.sell, v => { cfg.words.sell = v.trim() || DEF.words.sell; });
  bind('sqWSweep', () => cfg.words.sweep, v => { cfg.words.sweep = v.trim() || DEF.words.sweep; });
  bind('sqWAlert', () => cfg.words.alert, v => { cfg.words.alert = v.trim() || DEF.words.alert; });
  bind('sqMin', () => inBox(cfg.min), v => { cfg.min = dollars(v, cfg.min, 1); });
  bind('sqBig', () => inBox(cfg.big), v => { cfg.big = dollars(v, cfg.big, 1); });
  bind('sqStep', () => cfg.step, v => { cfg.step = atLeast(0, v, 0); lastLevel = lastMark = null; });
  bind('sqSweeps', () => cfg.sweeps, v => { cfg.sweeps = v; });
  bind('sqSweepMin', () => inBox(cfg.sweepMin), v => { cfg.sweepMin = dollars(v, cfg.sweepMin, 1); });
  bind('sqSweepMs', () => cfg.sweepMs, v => { cfg.sweepMs = atLeast(100, v, 1000); });
  bind('sqSpeed', () => cfg.speed, v => { cfg.speed = v; });
  bind('sqFastMult', () => cfg.fastMult, v => { cfg.fastMult = atLeast(1.5, v, 3); });
  bind('sqAbs', () => cfg.absorb, v => { cfg.absorb = v; absMap.clear(); });
  bind('sqAbsMin', () => inBox(cfg.absMin), v => { cfg.absMin = dollars(v, cfg.absMin, 1); });
  bind('sqAbsSec', () => cfg.absSec, v => { cfg.absSec = Math.min(60, atLeast(1, v, 5)); });
  bind('sqDeltaOn', () => cfg.delta, v => { cfg.delta = v; });
  bind('sqDeltaMin', () => cfg.deltaMin, v => { cfg.deltaMin = Math.min(60, Math.round(atLeast(1, v, 5))); dBucket = null; dInt = 0; drawDelta(); });
  bind('sqDeltaBig', () => inBox(cfg.deltaBig), v => { cfg.deltaBig = dollars(v, cfg.deltaBig, 0); });
  bind('sqSessions', () => cfg.sessions, v => { cfg.sessions = v; });
  bind('sqLead', () => cfg.lead, v => { cfg.lead = atLeast(0, v, 0); });
  bind('sqHour', () => cfg.hourDone, v => { cfg.hourDone = v; });
  bind('sqOrb', () => cfg.orbMin, v => { cfg.orbMin = atLeast(1, v, 15); });
  bind('sqRearm', () => cfg.rearm, v => { cfg.rearm = v; });
  bind('sqRearmPts', () => cfg.rearmPts, v => { cfg.rearmPts = atLeast(0, v, 10); });
  bind('sqNear', () => cfg.nearPts, v => { cfg.nearPts = atLeast(0, v, 0); nearSet.clear(); });
  bind('sqDock', () => cfg.dock, v => { cfg.dock = v; bootWait = 0; dockCheck(); });
  bind('sqLine2', () => cfg.line2, v => { cfg.line2 = v; dockCheck(); });
  bind('sqOffer', () => cfg.offer, v => { cfg.offer = v; offerHidden = false; offerCheck(); });
  bind('sqAuto', () => cfg.auto, v => { cfg.auto = v; if (!v && !root) status('Press Pick tape'); });

  // which session callouts are on
  EVENTS.forEach(ev => {
    const lab = document.createElement('label');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.onchange = () => { if (cb.checked) delete cfg.evOff[ev.id]; else cfg.evOff[ev.id] = true; save(); };
    lab.append(cb, ' ' + ev.label);
    $('sqEvents').appendChild(lab);
    syncs.push(() => { cb.checked = !cfg.evOff[ev.id]; });
    cb.checked = !cfg.evOff[ev.id];
  });

  // presets change how it behaves, not how it sounds
  const PRESETS = {
    scalper: { label: 'Scalper', on: true, min: 10000, big: 100000, step: 5, sweeps: true, sweepMin: 150000, speed: true, absorb: true, delta: true },
    calm:    { label: 'Calm', on: true, min: 100000, big: 500000, step: 25, sweeps: true, sweepMin: 500000, speed: false, absorb: true, delta: false },
    alerts:  { label: 'Alerts only', on: false, step: 0, sweeps: false, speed: false, absorb: false, delta: false }
  };
  const PRESET_KEYS = ['on', 'min', 'big', 'step', 'sweeps', 'sweepMin', 'speed', 'sessions', 'sayPrice', 'absorb', 'delta'];
  function fillPresets() {
    const s = $('sqPreset');
    s.innerHTML = '<option value="">Choose a preset</option>';
    Object.keys(PRESETS).forEach(k => s.appendChild(new Option(PRESETS[k].label, k)));
    if (cfg.myPreset) s.appendChild(new Option('My preset', 'mine'));
  }
  fillPresets();
  $('sqPreset').onchange = e => {
    const k = e.target.value;
    const label = e.target.selectedOptions[0].textContent;
    e.target.value = '';
    const p = k === 'mine' ? cfg.myPreset : PRESETS[k];
    if (!p) return;
    PRESET_KEYS.concat(['sweepMin']).forEach(key => { if (key in p) cfg[key] = p[key]; });
    lastLevel = lastMark = null;
    save();
    syncs.forEach(f => f());
    status('Preset: ' + label);
  };
  $('sqSavePreset').onclick = () => {
    cfg.myPreset = {};
    PRESET_KEYS.forEach(k => { cfg.myPreset[k] = cfg[k]; });
    save();
    fillPresets();
    status('Saved as My preset');
  };

  // voices: the list depends on the browser and operating system
  const voiceIds = [['sqVoiceSel', 'voiceName', 'Default voice'], ['sqBuyVoice', 'buyVoice', 'Same as main voice'], ['sqSellVoice', 'sellVoice', 'Same as main voice']];
  function fillVoices() {
    const list = speechSynthesis.getVoices().slice().sort((a, b) =>
      (b.lang.startsWith('en') - a.lang.startsWith('en')) || a.name.localeCompare(b.name));
    voiceIds.forEach(([id, key, first]) => {
      const s = $(id);
      s.innerHTML = '';
      s.appendChild(new Option(first, ''));
      // online voices are made on the browser maker's servers, not on this computer
      list.forEach(v => s.appendChild(new Option(v.name + ' (' + v.lang + ')' + (v.localService === false ? ' (online)' : ''), v.name)));
      s.value = cfg[key];
    });
  }
  fillVoices();
  speechSynthesis.onvoiceschanged = fillVoices;
  const sampleVoice = side => say(phrase(side < 0 ? -1 : 1, cfg.big, 26274.25), true, side);
  voiceIds.forEach(([id, key], i) => bind(id, () => cfg[key], v => { cfg[key] = v; sampleVoice(i === 0 ? 0 : i === 1 ? 1 : -1); }));

  // ---------- mute ----------
  function toggleMute() {
    muted = !muted;
    $('sqMute').innerHTML = bar.querySelector('#sqBarMute').innerHTML = muted ? I_MUTE : I_SPK;
    box.classList.toggle('muted', muted);
    bar.classList.toggle('muted', muted);
    if (muted) { waiting = null; speechSynthesis.cancel(); }
    status(muted ? 'Muted. Price alerts still sound.' : 'Unmuted');
  }
  $('sqMute').onclick = bar.querySelector('#sqBarMute').onclick = toggleMute;
  window.addEventListener('keydown', e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyM') {
      e.preventDefault();
      e.stopPropagation();
      toggleMute();
    }
  }, true);

  $('sqGear').onclick = () => { $('sqSet').classList.toggle('open'); keepOnScreen(); };
  // the \u2212 button: in Vest's card it closes the panel (the strip stays), floating it folds the panel
  $('sqHide').onclick = () => {
    if (docked) { openPanel(false); return; }
    $('sqBody').style.display = $('sqBody').style.display === 'none' ? 'grid' : 'none';
    keepOnScreen();
  };

  $('sqTest').onclick = () => {
    sampleTape();
    say(phrase(1, cfg.big, 26274.25), false, 1);
    setTimeout(() => say(phrase(-1, cfg.big, 26274.25), false, -1), 2200);
  };

  // ---------- your own sound files ----------
  const btn = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; return b; };

  function drawSlots() {
    const wrap = $('sqSlots');
    wrap.innerHTML = '';
    SLOTS.forEach(([k, label]) => {
      const row = document.createElement('div');
      row.className = 'sqSlot';
      const name = document.createElement('span');
      name.textContent = label + ': ' + (raw[k] ? raw[k].name : 'none');
      const file = document.createElement('input');
      file.type = 'file';
      file.accept = 'audio/*';
      file.style.display = 'none';
      file.onchange = () => { if (file.files[0]) loadFile(k, file.files[0]); };
      row.append(name, file, btn('Load', () => file.click()), btn('\u25b6', () => previewSlot(k)), btn('\u00d7', () => clearSlot(k)));
      wrap.appendChild(row);
    });
  }

  function loadFile(k, f) {
    if (f.size > 1.5e6) { status('That file is over 1.5 MB. Try a shorter clip.'); return; }
    f.arrayBuffer().then(data => {
      raw[k] = { name: f.name, data };
      delete bufs[k];
      drawSlots();
      audio();
      warm().then(() => previewSlot(k));
      return idbDo('readwrite', s => s.put(raw[k], k));
    }).catch(() => status('Could not save that file. It will work until you reload.'));
  }

  function previewSlot(k) {
    if (!raw[k]) { status('No file loaded for ' + k); return; }
    audio();
    warm().then(() => { if (bufs[k]) playBuf(bufs[k], audio().currentTime, cfg.vol * 1.5, 2); });
  }

  function clearSlot(k) {
    delete raw[k];
    delete bufs[k];
    idbDo('readwrite', s => s.delete(k)).catch(() => {});
    drawSlots();
  }

  // ---------- price alerts ----------
  function drawAlerts() {
    const wrap = $('sqAlerts');
    wrap.innerHTML = '';
    cfg.alerts.slice().sort((a, b) => b.p - a.p).forEach(a => {
      const chip = document.createElement('span');
      chip.className = 'sqChip' + (a.armed === false ? ' off' : '');
      chip.textContent = (a.ab ? a.ab + ' ' : '') + a.p.toFixed(2) + ' \u00d7';
      chip.title = (a.armed === false ? 'Waiting to re-arm. ' : '') + 'Click to remove';
      chip.onclick = () => {
        cfg.alerts = cfg.alerts.filter(x => x !== a);
        nearSet.delete(a.p);
        save();
        drawAlerts();
        keepOnScreen();
      };
      wrap.appendChild(chip);
    });
  }
  $('sqAlertAdd').onclick = () => {
    const p = parseFloat($('sqAlertPrice').value);
    if (!(p > 0)) return;
    if (!cfg.alerts.some(a => a.p === p && !a.tag)) cfg.alerts.push({ p, armed: true });
    $('sqAlertPrice').value = '';
    audio();
    save();
    drawAlerts();
    keepOnScreen();
    if (!root) status('Alert set. Pick the tape so it can watch price.');
  };
  $('sqAlertPrice').onkeydown = e => { if (e.key === 'Enter') $('sqAlertAdd').click(); };
  $('sqArm').onclick = armLevels;
  $('sqArm2').onclick = armLevels;
  drawAlerts();

  // ---------- session levels panel ----------
  $('sqLvRows').innerHTML = LV_ROWS.map(([k, name]) =>
    '<div class="sqLv"><span>' + name + '</span>' +
    '<input type="number" step="0.25" data-k="' + k + '" data-s="hi" placeholder="high">' +
    '<input type="number" step="0.25" data-k="' + k + '" data-s="lo" placeholder="low"></div>').join('');
  box.querySelectorAll('#sqLvRows input').forEach(i => {
    i.onchange = () => {
      const v = parseFloat(i.value), o = lv[i.dataset.k];
      if (v > 0) o[i.dataset.s] = v; else delete o[i.dataset.s];
      saveLv();
    };
  });
  function drawLevels() {
    box.querySelectorAll('#sqLvRows input').forEach(i => {
      if (document.activeElement === i) return;
      const v = lv[i.dataset.k] && lv[i.dataset.k][i.dataset.s];
      i.value = v > 0 ? v : '';
    });
  }
  $('sqLevels').addEventListener('toggle', drawLevels);
  drawLevels();

  // ---------- pick the tape ----------
  // climbs from a clicked element to the smallest parent that holds 3+ prints
  function findTape(start, info) {
    for (let el = start; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      const n = readRows(el).length;
      if (n >= 3) return el;
      info.seen = Math.max(info.seen, n);
    }
    return null;
  }

  // timestamp-looking text anywhere on the page (the Trades list, wherever it sits)
  function timeNodes(max, scope) {
    const out = [], w = document.createTreeWalker(scope || document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode()) && out.length < max) {
      const p = n.parentElement;
      if (p && !box.contains(p) && /^\d{1,2}:\d{2}:\d{2}(\.\d{1,3})?(\s|$)/.test(n.textContent.trim())) out.push(p);
    }
    return out;
  }

  // what the script can see on the page, shown on screen when no tape is found
  const nameOf = el => !el ? '-' : el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') +
    (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
  function countKinds(el) {
    const c = { time: 0, amount: 0 };
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      n.textContent.trim().split(/\s+/).forEach(x => {
        if (TIME.test(x)) c.time++;
        else if (MONEY.test(x)) c.amount++;
      });
    }
    return c;
  }
  function around(start, out) {
    let rowEl = null, listEl = null;
    for (let el = start; el && el !== document.body; el = el.parentElement) {
      const c = countKinds(el);
      if (c.time === 1) rowEl = el;
      if (c.time >= 2) { listEl = el; break; }
    }
    if (listEl) {
      out.push('list ' + nameOf(listEl) + ' in ' + nameOf(listEl.parentElement) + ' ' + JSON.stringify(countKinds(listEl)));
      const w = document.createTreeWalker(listEl, NodeFilter.SHOW_TEXT), cells = [];
      let n;
      while ((n = w.nextNode()) && cells.length < 14) {
        const x = n.textContent.trim();
        if (!x) continue;
        const r = n.parentElement.getBoundingClientRect();
        cells.push(JSON.stringify(x) + ' @' + Math.round(r.left) + ',' + Math.round(r.top) + ' h' + Math.round(r.height) + ' <' + nameOf(n.parentElement) + '>');
      }
      out.push('cells: ' + cells.join(' | '));
    }
    if (rowEl) {
      // the color of each piece of text in the row, which is how buy and sell are told apart
      const w = document.createTreeWalker(rowEl, NodeFilter.SHOW_TEXT), paint = [];
      let n;
      while ((n = w.nextNode()) && paint.length < 8) {
        if (n.textContent.trim()) paint.push(JSON.stringify(n.textContent.trim()) + ' ' + getComputedStyle(n.parentElement).color);
      }
      out.push('row colors: ' + paint.join(' | '));
      out.push('row html: ' + rowEl.outerHTML.slice(0, 1500));
    }
    return !!(rowEl || listEl);
  }
  function debugDump(e, under) {
    const found = timeNodes(3);
    const out = ['TapeSquawk for Vest ' + VERSION + ' debug on ' + location.host + location.pathname, 'clicked ' + nameOf(e.target) + ' at ' + e.clientX + ',' + e.clientY + ' dpr ' + devicePixelRatio,
      'under click: ' + under.slice(0, 6).map(nameOf).join(' > '),
      'page: ' + JSON.stringify(countKinds(document.body)) + ' iframes ' + document.querySelectorAll('iframe').length +
        ' canvases ' + document.querySelectorAll('canvas').length +
        ' shadowRoots ' + Array.from(document.querySelectorAll('*')).filter(x => x.shadowRoot).length,
      'timestamps found on page: ' + found.length + (found[0] ? ' (first in ' + nameOf(found[0]) + ')' : '')];
    if (!around(found[0] || e.target, out)) out.push('no timestamp text found to inspect');
    return out.join('\n');
  }

  // a box with the report in it: copy it with Ctrl+C, or just screenshot it
  function showReport(text) {
    const old = document.getElementById('sqReport');
    if (old) old.remove();
    const d = document.createElement('div');
    d.id = 'sqReport';
    d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:1000000;width:min(760px,92vw);padding:12px;' +
      'background:#14213d;color:#fff;border:2px solid #ffd60a;border-radius:10px;font:12px Arial,sans-serif;box-shadow:0 0 0 9999px rgba(0,0,0,.55)';
    const title = document.createElement('div');
    title.textContent = 'TapeSquawk for Vest report. Check it for account details before you share it. Press Ctrl+C to copy it, or take a screenshot of this box.';
    title.style.fontWeight = 'bold';
    const ta = document.createElement('textarea');
    ta.readOnly = true;
    ta.value = text;
    ta.style.cssText = 'display:block;width:100%;height:min(420px,60vh);margin:8px 0;font:11px Consolas,monospace;background:#0b142b;color:#fff;' +
      'border:1px solid #3a4a72;border-radius:6px;padding:8px;resize:none';
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px';
    const mk = (label, fn) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = fn;
      b.style.cssText = 'background:#ffd60a;color:#000;border:0;border-radius:7px;padding:6px 14px;font-weight:bold;cursor:pointer';
      return b;
    };
    row.append(mk('Copy', () => {
      ta.focus(); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) {}
      if (!ok && navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    }), mk('Close', () => d.remove()));
    d.append(title, ta, row);
    ['keydown', 'keyup', 'keypress'].forEach(t => d.addEventListener(t, ev => ev.stopPropagation()));
    document.body.appendChild(d);
    ta.focus();
    ta.select();
  }

  $('sqCheck').onclick = () => {
    const out = ['TapeSquawk for Vest ' + VERSION + ' check on ' + location.host + location.pathname];
    if (root) {
      const rows = readRows(root);
      out.push('list ' + nameOf(root) + ' in ' + nameOf(root.parentElement) + ', rows read ' + rows.length + ', newest on ' + (newestOnTop ? 'top' : 'bottom') +
        ', on screen: ' + (root.getClientRects().length ? 'yes' : 'no (folded away)'));
      rows.slice(0, 10).forEach(r => {
        const c = getComputedStyle(r.el).color, k = colorSide(c);
        out.push(r.key + ' -> price ' + r.price + ', size ' + r.size + (r.usd ? '' : ' (not dollars)') +
          ', ' + (k > 0 ? 'BUY' : k < 0 ? 'SELL' : 'no side') + ' from ' + c);
      });
      if (rows[0]) around(rows[0].el, out);
    } else out.push('not listening: no Trades list picked. Times found on the page: ' + timeNodes(60).length +
      ', Trades tab on the page: ' + (vestCard() ? (vestCard().list.getClientRects().length ? 'yes' : 'yes, folded away') : 'no'));
    out.push('', 'boxes on this page (what they are, never what is typed in them):', describeInputs(document.body) || 'none',
      '', 'boxes in the last pop-up window seen:', lastInputs || 'none seen');
    showReport(out.join('\n'));
  };

  $('sqPick').onclick = () => {
    // the Book has no times: without the Trades list on the page there is nothing to pick, and the click must not be swallowed
    if (!timeNodes(1).length) { status('Open the Trades tab (beside Book) first, then press Pick tape.'); return; }
    stop();
    audio();
    picking = true;
    status('Now click a row in the Trades list (Esc cancels)');
    // picking swallows the next click on the page, so never leave it armed
    clearTimeout(pickTimer);
    pickTimer = setTimeout(() => { if (picking) { picking = false; status('Pick tape timed out. Press Pick tape to try again.'); } }, 15000);
  };
  window.addEventListener('keydown', e => {
    if (picking && e.key === 'Escape') { picking = false; clearTimeout(pickTimer); status('Pick tape cancelled'); }
  }, true);

  // while picking, keep the click away from the trading page
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(type => {
    window.addEventListener(type, e => {
      if (!picking || box.contains(e.target) || bar.contains(e.target) || bar2.contains(e.target)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (type !== 'click') return;
      picking = false;
      clearTimeout(pickTimer);
      const info = { seen: 0 };
      const under = document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY) : [];
      let el = null;
      for (const start of [e.target].concat(under)) {
        if (box.contains(start)) continue;
        el = findTape(start, info);
        if (el) break;
      }
      if (!el) { // still nothing: find the list by its timestamps instead
        for (const t of timeNodes(4)) { el = findTape(t, info); if (el) break; }
      }
      if (!el) {
        if (info.seen) { status('Only ' + info.seen + ' print' + (info.seen > 1 ? 's' : '') + ' showing. Wait for more trades, then Pick tape again.'); return; }
        const dump = debugDump(e, under);
        console.log('[TapeSquawk debug]\n' + dump);
        showReport(dump);
        status('No trades list found. Open the Trades tab (beside Book) and try again. A debug report is open.');
        return;
      }
      attach(el);
    }, true);
  });

  // load saved sound files, then start the clock for session callouts
  drawSlots();
  SLOTS.forEach(([k]) => idbDo('readonly', s => s.get(k)).then(v => {
    if (v && v.data) { raw[k] = v; drawSlots(); if (ctx) warm(); }
  }).catch(() => {}));
  dockCheck();
  setInterval(tick, 1000);
})();
