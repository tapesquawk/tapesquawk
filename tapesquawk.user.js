// ==UserScript==
// @name         TapeSquawk
// @namespace    tapesquawk
// @version      5.1.0
// @description  Stop watching. Start listening. Sound, voice, sweep, absorption, delta and divergence calls, session callouts and price alerts for Tradovate Time & Sales. Read-only.
// @author       TapeSquawk
// @copyright    2026, TapeSquawk (https://github.com/tapesquawk/tapesquawk)
// @license      All rights reserved. Free for personal use only. See the LICENSE file in the repository.
// @homepageURL  https://github.com/tapesquawk/tapesquawk
// @supportURL   https://github.com/tapesquawk/tapesquawk/issues
// @updateURL    https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/tapesquawk.user.js
// @downloadURL  https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/tapesquawk.user.js
// @match        https://trader.tradovate.com/*
// @match        https://web-trader.ninjatrader.com/*
// @noframes
// @grant        none
// ==/UserScript==

/*
 * TapeSquawk, copyright (c) 2026 TapeSquawk. All rights reserved.
 *
 * The basic version is free to install and use for your own trading. Premium features
 * need an unlock code bought from the owner. Without written permission you may
 * not copy, republish, redistribute, resell, sublicense, host, modify, or build other
 * works from this script or any part of it, share an unlock code or get around the
 * premium lock, and you may not remove this notice or the TapeSquawk name and credits. Full terms: the LICENSE file at
 * https://github.com/tapesquawk/tapesquawk
 *
 * Provided as is, with no warranty. Not trading advice. Not affiliated with Tradovate
 * or NinjaTrader.
 */

(function () {
  'use strict';
  if (document.getElementById('sqBox')) return; // never run two boxes

  // ===== PREMIUM: one-time unlock. Free users get the basics, a code unlocks the rest =====
  const PREMIUM = {
    price: '$15',
    link: 'https://buymeacoffee.com/tapesquawk/e/610659', // where people buy the code
    hash: '9ed084180a787600af05b308b95908b2ab7ae65a70f30bd5df17b165bafa050d' // fingerprint of the unlock code, so the code itself is not in this file
  };

  const VERSION = '5.0';
  const KEY = 'tapeSquawk', LKEY = 'tapeSquawkLevels';
  const TIME = /\d{1,2}:\d{2}:\d{2}/;
  const PRICE = /^\d[\d,]*\.\d{1,2}$/;
  const SIZE = /^\d[\d,]{0,5}$/;

  // ---------- settings ----------
  const DEF = {
    on: true, voice: true, sayPrice: true, step: 10, min: 5, big: 25, vol: 0.2, rate: 1.5,
    voiceName: '', buyVoice: '', sellVoice: '', buyPitch: 1, sellPitch: 1, sayWord: true,
    words: { buy: 'Buy', sell: 'Sell', sweep: 'sweep', alert: 'Alert' },
    theme: 'classic', synth: { type: 'sine', buy: 1100, sell: 330, ms: 50 },
    auto: true, autoLvl: 'normal',
    sweeps: true, sweepMin: 40, sweepMs: 1000, speed: true, fastMult: 3, failSweep: true,
    absorb: true, absMin: 30, absSec: 5, delta: true, deltaMin: 5, deltaBig: 0, diverge: true,
    sessions: true, lead: 5, hourDone: false, evOff: {},
    rearm: false, rearmPts: 10, nearPts: 0, orbMin: 15,
    alerts: [], pos: null, myPreset: null, key: ''
  };
  const cfg = JSON.parse(JSON.stringify(DEF));
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem('bobbySquawk') || '{}') || {}; } catch (e) {}
  Object.assign(cfg, saved);
  // anyone who typed their own sizes before Auto sizes existed keeps them: Auto starts off for them
  let autoNote = false;
  if (!('auto' in saved) && 'min' in saved &&
      (saved.min !== 5 || saved.big !== 25 || (saved.sweepMin || 40) !== 40 || (saved.absMin || 100) !== 100)) {
    cfg.auto = false;
    autoNote = true;
  }
  if (!('auto' in saved) && cfg.absMin === 100) cfg.absMin = DEF.absMin; // the old default was too high to ever be reached
  if (!{ less: 1, normal: 1, more: 1 }[cfg.autoLvl]) cfg.autoLvl = 'normal';
  cfg.words = Object.assign({}, DEF.words, cfg.words);
  cfg.synth = Object.assign({}, DEF.synth, cfg.synth);
  cfg.evOff = cfg.evOff || {};
  // older versions stored alerts as plain numbers
  cfg.alerts = (Array.isArray(cfg.alerts) ? cfg.alerts : [])
    .map(a => typeof a === 'number' ? { p: a, armed: true } : a)
    .filter(a => a && a.p > 0);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };

  // levels seen on the tape while the script is running, kept per trade date
  let lv = { date: '', asia: {}, london: {}, orb: {}, day: {}, pd: {} };
  try { Object.assign(lv, JSON.parse(localStorage.getItem(LKEY) || '{}')); } catch (e) {}
  ['asia', 'london', 'orb', 'day', 'pd'].forEach(k => { lv[k] = lv[k] || {}; });
  let lvDirty = false;
  const saveLv = () => { try { localStorage.setItem(LKEY, JSON.stringify(lv)); } catch (e) {} lvDirty = false; };

  let ctx = null, root = null, obs = null, picking = false, pickTimer = 0, timer = 0, muted = false, pro = false;
  let prev = [], newestOnTop = true, lastPrice = null, lastSide = 1, nextAt = 0;
  let lastLevel = null, lastMark = null, alertPrev = null;
  let stamps = [], listenSince = 0, lastFast = 0, lastQuiet = 0, tickN = 0;
  const nearSet = new Set();
  let dTot = 0, dInt = 0, dBucket = null;
  // failed sweeps and delta divergence: a short price history, kept only while listening
  let secHist = [], sweepWatch = [], dvCur = null, dvHist = [];
  const failCool = { '1': 0, '-1': 0 };
  // failed sweep and divergence calls are rare, so they stay readable for a few seconds:
  // ordinary print, sweep, delta and tape speed lines wait. Alerts and warnings never wait.
  let holdUntil = 0;
  const HOLD_MS = 6000;
  const soft = text => { if (Date.now() >= holdUntil) status(text); };


  // ---------- Auto sizes ----------
  // Every market and every hour has its own normal print size: a 5 lot stands out on NQ at
  // night and is noise on MNQ at the New York open. With Auto sizes on, the script counts what
  // the tape printed in the last few minutes and sets MIN SIZE, BIG SIZE, the sweep size and the
  // absorption size so the amount of sound stays about the same: roughly 20 beeps, 3 spoken
  // calls and 1 sweep call a minute at "Normal". It only counts prints. It predicts nothing.
  const AUTO_STEPS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 750, 1000];
  const AUTO = { win: 300, winLong: 600, bucket: 10, every: 15, warm: 45, minPrints: 30, tol: 1.4, low: 0.4, high: 2, beep: 20, voice: 3, sweep: 1 };
  const AUTO_LEVEL = { less: 0.5, normal: 1, more: 2 };
  let autoBk = [], autoT0 = 0, autoNext = 0, autoWant = '';
  const av = { min: null, big: null, sweep: null, abs: null };
  const autoOn = () => cfg.auto && av.min !== null;
  const vMin = () => autoOn() ? av.min : cfg.min;
  const vBig = () => autoOn() ? av.big : cfg.big;
  const vSweep = () => autoOn() ? av.sweep : cfg.sweepMin;
  const vAbs = () => autoOn() ? av.abs : cfg.absMin;
  const autoUp = v => AUTO_STEPS.find(s => s >= v) || AUTO_STEPS[AUTO_STEPS.length - 1];
  function autoReset() {
    autoBk = [];
    autoT0 = autoNext = 0;
    autoWant = '';
    av.min = av.big = av.sweep = av.abs = null;
    if (typeof autoShow === 'function') autoShow();
  }
  // counts: Map of size -> how many. Per minute, how many were at least v
  const autoRate = (counts, v, minutes) => { let n = 0; counts.forEach((c, z) => { if (z >= v) n += c; }); return n / minutes; };
  // the smallest step, from floor up, that keeps the count at or under the target
  function autoPick(counts, minutes, target, floor) {
    for (const s of AUTO_STEPS) if (s >= floor && autoRate(counts, s, minutes) <= target * AUTO.tol) return s;
    return AUTO_STEPS[AUTO_STEPS.length - 1];
  }
  function autoSet(mn, bg, sw) {
    av.min = mn;
    av.big = bg;
    av.sweep = sw;
    av.abs = Math.max(3, autoUp(sw * 0.7));
    if (typeof autoShow === 'function') autoShow();
  }
  // a first estimate from the rows already on screen when the tape is picked
  function autoSeed(rows) {
    if (!cfg.auto || av.min !== null || rows.length < 15) return;
    const ts = rows.map(r => r.t);
    let span = (Math.max.apply(null, ts) - Math.min.apply(null, ts)) / 1000;
    if (!(span > 0) || span > 3600) return; // the list crosses midnight, or has one time only
    const minutes = Math.max(5, span) / 60, k = AUTO_LEVEL[cfg.autoLvl] || 1;
    const sz = new Map();
    rows.forEach(r => sz.set(r.size, (sz.get(r.size) || 0) + 1));
    const low = Math.min.apply(null, rows.map(r => r.size));
    const mn = autoPick(sz, minutes, AUTO.beep * k, Math.max.apply(null, AUTO_STEPS.filter(s => s <= low)));
    const bg = autoPick(sz, minutes, AUTO.voice * k, autoUp(mn * 1.5 + 0.01));
    autoSet(mn, bg, autoUp(bg * 3));
  }
  // every scan: what printed, and which bursts would have been one call
  function autoAdd(bs, now) {
    if (!autoT0) autoT0 = now;
    const id = Math.floor(now / (AUTO.bucket * 1000));
    let b = autoBk[autoBk.length - 1];
    if (!b || b.id !== id) { b = { id, sz: new Map(), bt: new Map() }; autoBk.push(b); }
    bs.forEach(x => {
      let total = 0;
      x.rows.forEach(r => { total += r.size; b.sz.set(r.size, (b.sz.get(r.size) || 0) + 1); });
      if (x.rows.length > 1) b.bt.set(total, (b.bt.get(total) || 0) + 1);
    });
  }
  // every 15 seconds: keep a size while its count is in a sensible range, otherwise pick again.
  // After the first set, a new set has to come out the same twice in a row before it is used.
  function autoTick(now) {
    if (!root || !cfg.auto || !autoT0 || now < autoNext) return;
    autoNext = now + AUTO.every * 1000;
    const id = Math.floor(now / (AUTO.bucket * 1000));
    while (autoBk.length && autoBk[0].id <= id - AUTO.winLong / AUTO.bucket) autoBk.shift();
    const span = Math.min(AUTO.win, (now - autoT0) / 1000);
    if (span < AUTO.warm) return;
    const sz = new Map(), bt = new Map();
    let n = 0;
    autoBk.forEach(b => {
      b.bt.forEach((c, z) => bt.set(z, (bt.get(z) || 0) + c));
      if (b.id > id - AUTO.win / AUTO.bucket) b.sz.forEach((c, z) => { sz.set(z, (sz.get(z) || 0) + c); n += c; });
    });
    if (n < AUTO.minPrints) return;
    const minutes = span / 60, minutesLong = Math.min(AUTO.winLong, (now - autoT0) / 1000) / 60;
    const k = AUTO_LEVEL[cfg.autoLvl] || 1, tb = AUTO.beep * k, tv = AUTO.voice * k, tw = AUTO.sweep * k;
    const inRange = (r, t) => r >= t * AUTO.low && r <= t * AUTO.high;
    let low = Infinity;
    sz.forEach((c, z) => { if (z < low) low = z; });
    let mn = av.min, bg = av.big, sw = av.sweep;
    if (mn === null || !inRange(autoRate(sz, mn, minutes), tb)) mn = autoPick(sz, minutes, tb, Math.max.apply(null, AUTO_STEPS.filter(s => s <= low)));
    const fb = autoUp(mn * 1.5 + 0.01);
    if (bg === null || bg < fb || !inRange(autoRate(sz, bg, minutes), tv)) bg = autoPick(sz, minutes, tv, fb);
    const fs = autoUp(bg * 1.5 + 0.01);
    if (sw === null || sw < fs || !inRange(autoRate(bt, sw, minutesLong), tw)) sw = autoPick(bt, minutesLong, tw, fs);
    const want = mn + '|' + bg + '|' + sw;
    if (want === av.min + '|' + av.big + '|' + av.sweep) { autoWant = ''; return; }
    if (av.min === null || want === autoWant) { autoWant = ''; autoSet(mn, bg, sw); }
    else autoWant = want;
  }

  // ---------- sound ----------
  // buy / sell are note sequences, so a theme can be one beep or a little melody
  const THEMES = {
    classic: { name: 'Classic beeps', buy: [1100], sell: [330], type: 'sine', bigType: 'square', dur: 0.05, bigDur: 0.16 },
    soft:    { name: 'Soft pings',    buy: [784],  sell: [392], type: 'triangle', bigType: 'triangle', dur: 0.07, bigDur: 0.2 },
    arcade:  { name: 'Arcade',        buy: [660, 990], sell: [660, 330], type: 'square', bigType: 'square', dur: 0.04, bigDur: 0.09 },
    ticks:   { name: 'Geiger ticks',  buy: [2200], sell: [700], type: 'square', bigType: 'sawtooth', dur: 0.015, bigDur: 0.1 }
  };
  function themeOf(k) {
    if (pro && k === 'mine') {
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
    if (!pro || cfg.theme !== 'custom') return null;
    return (big && bufs[side > 0 ? 'bigBuy' : 'bigSell']) || bufs[side > 0 ? 'buy' : 'sell'] || null;
  }

  function beep(side, size) {
    const a = audio();
    const big = size >= vBig();
    const t = Math.max(a.currentTime, nextAt);
    if (!big && t - a.currentTime > 0.4) return; // never lag behind the tape
    const level = big ? cfg.vol : cfg.vol * Math.min(1, 0.5 + 0.5 * size / vBig());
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
    soft(text);
  }

  function alarm(hits) {
    const a = audio();
    const t = Math.max(a.currentTime, nextAt);
    let wait = 1000;
    if (pro && bufs.alert) {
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

  // side picks the buy or sell voice and pitch; no side uses the main voice
  function say(text, urgent, side) {
    if (!cfg.voice) return;
    if (urgent || speechSynthesis.pending) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = cfg.rate;
    u.pitch = !pro ? 1 : side > 0 ? cfg.buyPitch : side < 0 ? cfg.sellPitch : 1;
    u.volume = Math.min(1, cfg.vol * 2);
    const name = (pro && side > 0 && cfg.buyVoice) || (pro && side < 0 && cfg.sellVoice) || cfg.voiceName;
    const v = name && speechSynthesis.getVoices().find(x => x.name === name);
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }

  // your own wording is a premium feature
  const wd = k => (pro ? cfg.words : DEF.words)[k];

  // 30508.50 is spoken as "5 0 8"
  const spoken = price => String(Math.floor(price)).slice(-3).split('').join(' ');

  // "Buy 25 at 5 0 8", or "Buy 120 sweep to 5 1 2" when mid is given
  function phrase(side, size, price, mid) {
    return (cfg.sayWord ? (side > 0 ? wd('buy') : wd('sell')) + ' ' : '') + size + (mid || '') +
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
      secHist = []; sweepWatch = []; dvCur = null; dvHist = [];
      autoReset();
      status('Price jumped. Different market? Check your alerts and levels.');
      return;
    }
    if (alertPrev !== null && cfg.alerts.length) {
      const hit = [];
      cfg.alerts.forEach(a => {
        const d = Math.abs(p - a.p);
        if (a.armed === false) { if (d >= cfg.rearmPts) a.armed = true; return; }
        if ((alertPrev < a.p && p >= a.p) || (alertPrev > a.p && p <= a.p)) { hit.push(a); nearSet.delete(a.p); return; }
        if (pro && cfg.nearPts > 0) {
          if (!nearSet.has(a.p) && d <= cfg.nearPts) { nearSet.add(a.p); headsUp(a); }
          else if (nearSet.has(a.p) && d > cfg.nearPts * 1.5) nearSet.delete(a.p);
        }
      });
      if (hit.length) {
        if (pro && cfg.rearm) hit.forEach(a => { a.armed = false; });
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
    if (!pro) { upsell(); return; }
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
    if (!pro || !cfg.sessions || muted || !marketOpen(n)) return;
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
    if (!pro || !cfg.speed || muted || !root) return;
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
    if (!c.hit && c.n >= 3 && c.vol >= vAbs()) c.hit = now;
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
    if (!pro || !cfg.absorb) return;
    status((c.side < 0 ? 'SELLS' : 'BUYS') + ' ABSORBED ' + c.vol + ' @ ' + c.price.toFixed(2));
    if (!cfg.on || muted) return;
    const t = Math.max(audio().currentTime, nextAt);
    tone(c.side < 0 ? 392 : 523, 'triangle', t, 0.09, cfg.vol);
    tone(c.side < 0 ? 523 : 392, 'triangle', t + 0.1, 0.14, cfg.vol);
    nextAt = t + 0.28;
    say((c.side < 0 ? 'Sells' : 'Buys') + ' absorbed ' + c.vol + ' at ' + spoken(c.price));
  }


  // ---------- failed sweeps ----------
  // A sweep that pushes price to a new 5 minute high or low, and 30 seconds later price is back
  // through where the sweep started. It describes what the tape just did. It is not a prediction.
  const FAIL_LOOK = 300, FAIL_WAIT = 30000, FAIL_COOL = 60000;
  function histAdd(price, now) {
    const s = Math.floor(now / 1000), h = secHist[secHist.length - 1];
    if (h && h.s === s) { if (price > h.hi) h.hi = price; if (price < h.lo) h.lo = price; }
    else secHist.push({ s, hi: price, lo: price });
    while (secHist.length && secHist[0].s < s - FAIL_LOOK) secHist.shift();
  }
  // called for each burst before its own prints join the history
  function watchSweep(b, now) {
    if (!pro || !cfg.failSweep || !cfg.sweeps || b.rows.length < 2) return;
    const total = b.rows.reduce((s, r) => s + r.size, 0);
    if (total < vSweep() || new Set(b.rows.map(r => r.price)).size < 2) return;
    // needs at least a minute of prints to call something a new high or low
    if (secHist.length < 5 || secHist[0].s > Math.floor(now / 1000) - 60) return;
    const first = b.rows[0].price, last = b.rows[b.rows.length - 1].price;
    const fresh = b.side > 0 ? last > Math.max.apply(null, secHist.map(h => h.hi)) : last < Math.min.apply(null, secHist.map(h => h.lo));
    if (fresh) sweepWatch.push({ side: b.side, first, last, total, t: now });
  }
  function failCheck(now) {
    if (!sweepWatch.length) return;
    sweepWatch = sweepWatch.filter(w => {
      if (now - w.t < FAIL_WAIT) return true;
      // a late timer (hidden tab) must not call it long after the fact
      if (now - w.t < FAIL_WAIT + 5000 && lastPrice !== null && (w.side > 0 ? lastPrice < w.first : lastPrice > w.first)) callFail(w, now);
      return false;
    });
  }
  function callFail(w, now) {
    if (!pro || !cfg.failSweep || now < failCool[w.side]) return;
    failCool[w.side] = now + FAIL_COOL; // one call a minute per side
    const word = w.side > 0 ? wd('buy') : wd('sell');
    status(word.toUpperCase() + ' ' + wd('sweep').toUpperCase() + ' FAILED @ ' + lastPrice.toFixed(2));
    holdUntil = Date.now() + HOLD_MS;
    if (!cfg.on || muted) return;
    const t = Math.max(audio().currentTime, nextAt);
    tone(w.side > 0 ? 660 : 440, 'triangle', t, 0.09, cfg.vol);
    tone(w.side > 0 ? 440 : 660, 'triangle', t + 0.1, 0.14, cfg.vol);
    nextAt = t + 0.28;
    say(word + ' ' + wd('sweep') + ' failed');
  }

  // ---------- delta divergence ----------
  // A 5 minute block that makes a new 30 minute low while buying outweighs selling, or a new
  // 30 minute high while selling outweighs buying. An estimate from the Time & Sales colors.
  const DV_MS = 300000, DV_BACK = 6;
  function dvPrint(r, now) {
    const b = Math.floor(now / DV_MS);
    if (dvCur && dvCur.b !== b) dvClose();
    if (!dvCur) dvCur = { b, hi: r.price, lo: r.price, d: 0 };
    if (r.price > dvCur.hi) dvCur.hi = r.price;
    if (r.price < dvCur.lo) dvCur.lo = r.price;
    dvCur.d += r.side * r.size;
  }
  // the current block has ended: compare it with the six blocks before it
  function dvClose() {
    const c = dvCur;
    dvCur = null;
    if (!c) return;
    const past = dvHist.filter(h => h.b >= c.b - DV_BACK && h.b < c.b);
    dvHist.push(c);
    while (dvHist.length > DV_BACK + 1) dvHist.shift();
    if (!pro || !cfg.diverge || past.length < DV_BACK) return; // needs 30 minutes of tape with no empty block
    if (c.lo < Math.min.apply(null, past.map(h => h.lo)) && c.d > 0) callDiverge('low', c);
    else if (c.hi > Math.max.apply(null, past.map(h => h.hi)) && c.d < 0) callDiverge('high', c);
  }
  function callDiverge(where, c) {
    status('DIVERGENCE: new 30 min ' + where + ', delta ' + signed(c.d));
    holdUntil = Date.now() + HOLD_MS;
    if (!cfg.on || muted) return;
    const t = Math.max(audio().currentTime, nextAt);
    tone(587, 'triangle', t, 0.1, cfg.vol);
    tone(587, 'triangle', t + 0.14, 0.1, cfg.vol);
    tone(where === 'low' ? 784 : 440, 'triangle', t + 0.28, 0.18, cfg.vol);
    nextAt = t + 0.5;
    say('Divergence at the ' + where);
  }

  // ---------- delta (buy size minus sell size) ----------
  const signed = d => (d > 0 ? '+' : '') + d;
  function drawDelta() {
    $('sqDelta').textContent = root && pro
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
      if (pro && cfg.delta && !muted && d !== 0 && Math.abs(d) >= cfg.deltaBig) announce('Delta ' + (d > 0 ? 'plus ' : 'minus ') + Math.abs(d));
    }
    drawDelta();
  }

  function tick() {
    try {
      const n = nyNow();
      if (root && !root.isConnected) tapeLost(); // the page rebuilt the Time & Sales window
      rollDay(n);
      sessionCalls(n);
      speedCheck();
      absCheck(Date.now());
      failCheck(Date.now());
      if (dvCur && Math.floor(Date.now() / DV_MS) !== dvCur.b) dvClose();
      autoTick(Date.now());
      deltaCheck();
      if (lvDirty) saveLv();
      if (++tickN % 5 === 0 && $('sqLevels').open) drawLevels();
    } catch (e) {}
  }

  // ---------- read the tape ----------
  // "3:59:59 pm" style clocks (NinjaTrader Web) become 24-hour; "15:59:59" is left alone
  const hour = (h, text) => /[ap]m/i.test(text) ? (+h) % 12 + (/pm/i.test(text) ? 12 : 0) : +h;

  function readRows(el) {
    const cells = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const text = node.textContent.trim();
      const parent = node.parentElement;
      if (!text || !parent) continue;
      let r = parent.getBoundingClientRect();
      if (!r.height) { // wrapper with no box of its own: measure the text itself
        try { const rg = document.createRange(); rg.selectNodeContents(node); r = rg.getBoundingClientRect(); } catch (err) {}
      }
      if (r.height) cells.push({ text, el: parent, x: r.left, y: r.top, row: parent.closest('[role="row"]') });
    }
    cells.sort((a, b) => a.y - b.y);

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
      line.sort((a, b) => a.x - b.x);
      const time = line.find(c => TIME.test(c.text));
      const price = line.find(c => PRICE.test(c.text));
      if (!time || !price) continue;
      const size = line.find(c => c.x > price.x && SIZE.test(c.text)) || line.find(c => SIZE.test(c.text));
      if (!size) continue;
      const tm = time.text.match(/(\d{1,2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?/);
      rows.push({
        key: time.text + '|' + price.text + '|' + size.text,
        t: (hour(tm[1], time.text) * 3600 + (+tm[2]) * 60 + (+tm[3])) * 1000 + (tm[4] ? +tm[4].padEnd(3, '0') : 0),
        price: +price.text.replace(/,/g, ''),
        size: +size.text.replace(/,/g, ''),
        el: price.el
      });
    }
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

  // 1 = green, -1 = red, 0 = neither
  function colorSide(c) {
    const m = c && c.match(/[\d.]+/g);
    if (!m || m[3] === '0') return 0;
    const [r, g, b] = m.map(Number);
    if (g > r * 1.3 && g > b) return 1;
    if (r > g * 1.5 && r > b * 1.2) return -1;
    return 0;
  }

  // buy or sell: Tradovate paints some rows green/red and only colors the text on others;
  // check the fill first, then the text, then fall back to up/down tick
  function sideOf(row) {
    let side = 0;
    for (let el = row.el; el && el !== root && !side; el = el.parentElement) {
      side = colorSide(getComputedStyle(el).backgroundColor);
    }
    if (!side) side = colorSide(getComputedStyle(row.el).color);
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
    if (pro && cfg.sweeps && b.rows.length > 1 && total >= vSweep()) {
      const sweep = new Set(b.rows.map(r => r.price)).size > 1; // several price levels taken
      if (sweep) sweepSound(b.side); else beep(b.side, vBig());
      say(phrase(b.side, total, last.price, sweep ? ' ' + wd('sweep') : ''), false, b.side);
      soft(word + ' ' + total + (sweep ? ' ' + wd('sweep').toUpperCase() : '') + ' @ ' + last.price.toFixed(2));
      return;
    }
    b.rows.forEach(r => {
      if (r.size < vMin()) return;
      beep(b.side, r.size);
      if (r.size >= vBig()) say(phrase(b.side, r.size, r.price), false, b.side);
      soft(word + ' ' + r.size + ' @ ' + r.price.toFixed(2));
    });
  }

  function scan() {
    if (!root) return;
    if (!root.isConnected) { tapeLost(); return; }
    const cur = readRows(root);
    if (!cur.length) return;
    if (!prev.length) autoSeed(cur);
    const fresh = newRows(cur);
    prev = cur.map(r => r.key);
    if (!fresh.length) return;
    const now = Date.now(), ny = nyNow();
    for (const row of fresh) {
      row.side = sideOf(row);
      stamps.push(now);
      dTot += row.side * row.size;
      dInt += row.side * row.size;
      if (pro && cfg.absorb) absPrint(row, now);
      dvPrint(row, now);
      trackLevels(row.price, ny);
      checkAlerts(row.price);
    }
    const bs = bursts(fresh);
    bs.forEach(b => watchSweep(b, now)); // before these prints join the price history
    fresh.forEach(r => histAdd(r.price, now));
    autoAdd(bs, now);
    if (cfg.on && !muted) bs.forEach(callBurst);
    priceCall(fresh[fresh.length - 1].price);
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
    nearSet.clear();
    lastPrice = lastLevel = lastMark = alertPrev = null;
    absMap.clear();
    absCool.clear();
    secHist = []; sweepWatch = []; dvCur = null; dvHist = [];
    autoReset();
    dTot = dInt = 0;
    dBucket = null;
    drawDelta();
    box.classList.remove('live');
  }

  // warns out loud, even when muted, because price alerts stop working without the tape
  function tapeLost() {
    stop();
    status('Tape lost. Press Pick tape again.');
    try {
      const t = Math.max(audio().currentTime, nextAt);
      tone(440, 'square', t, 0.15, cfg.vol * 0.7);
      tone(330, 'square', t + 0.18, 0.25, cfg.vol * 0.7);
      nextAt = t + 0.5;
      setTimeout(() => say('Tape lost', true), 500);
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
  const hTxt = (id, text) => '<label>' + text + ' <input type="text" id="' + id + '" maxlength="20"></label>';
  const hGrp = (title, body, id, lock) => '<details' + (id ? ' id="' + id + '"' : '') + (lock ? ' class="sqPro"' : '') + '><summary>' + title + '</summary>' + body + '</details>';

  // anything with class sqPro is a premium feature: free users see it, and a click on it shows the offer
  const settingsHtml =
    '<div id="sqKeyBox"><div id="sqKeyMsg"></div>' +
    '<div class="sqRow" id="sqKeyRow"><input type="text" id="sqKey" maxlength="40" placeholder="Premium code"><button id="sqKeyGo">Unlock</button></div>' +
    '<a class="sqBtn" id="sqKeyBuy" href="' + PREMIUM.link + '" target="_blank" rel="noopener">Get Premium (' + PREMIUM.price + ', one time)</a>' +
    '<button id="sqKeyOff">Remove my code from this browser</button></div>' +
    '<div class="sqPro">' + hSel('sqPreset', 'Preset') +
    '<button id="sqSavePreset">Save current as My preset</button></div>' +
    hGrp('Sound',
      hSel('sqTheme', 'Sound theme') +
      hRng('sqVol', 'Volume', 0.05, 1, 0.05) +
      '<div class="sqPro"><div class="sqSub">Build your own (theme: My synth)</div>' +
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
      '<div class="sqPro">' +
      hSel('sqBuyVoice', 'Buy voice') +
      hSel('sqSellVoice', 'Sell voice') +
      hRng('sqBuyPitch', 'Buy pitch', 0.5, 1.8, 0.1) +
      hRng('sqSellPitch', 'Sell pitch', 0.5, 1.8, 0.1) +
      '<div class="sqSub">Your wording</div>' +
      hTxt('sqWBuy', 'Buy') + hTxt('sqWSell', 'Sell') + hTxt('sqWSweep', 'Sweep') + hTxt('sqWAlert', 'Alert') + '</div>') +
    hGrp('Sweeps and tape speed',
      hChk('sqSweeps', 'Group sweeps into one call') +
      hNum('sqSweepMin', 'Sweep min size', 'min="2"') +
      hNum('sqSweepMs', 'Group window (ms)', 'min="100" max="5000"') +
      hChk('sqFail', 'Failed sweep calls') +
      '<div class="sqSub">A sweep to a new 5 minute high or low that is back at its start 30 seconds later. It describes the tape. It does not predict it.</div>' +
      hChk('sqSpeed', 'Tape fast / quiet calls') +
      hNum('sqFastMult', 'Fast = times normal', 'min="1.5" step="0.5"'), '', true) +
    hGrp('Absorption and delta',
      '<div class="sqSub">Estimates from the Time &amp; Sales colors. The script cannot see resting or hidden orders, so this is not iceberg detection.</div>' +
      hChk('sqAbs', 'Absorption calls') +
      hNum('sqAbsMin', 'Size traded at one price', 'min="3"') +
      hNum('sqAbsSec', 'Within (seconds)', 'min="1" max="60"') +
      hChk('sqDeltaOn', 'Delta calls') +
      hNum('sqDeltaMin', 'Say delta every (minutes)', 'min="1" max="60"') +
      hNum('sqDeltaBig', 'Only if at least (0 = always)', 'min="0"') +
      hChk('sqDiv', 'Delta divergence calls') +
      '<div class="sqSub">A new 30 minute low with more buying than selling in the last 5 minutes, or a new 30 minute high with more selling than buying.</div>', '', true) +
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
    '<button id="sqReset">Reset panel position</button>';

  // the tagline lives in the header, under the brand name, so it still shows when collapsed
  const box = document.createElement('div');
  box.id = 'sqBox';
  box.innerHTML =
    '<div class="sqHead" id="sqHead" title="Drag to move. Double-click to send it back to its default spot.">' +
    '<div class="sqBrand">' + LOGO + '<div class="sqTxt"><div class="sqName">TAPE<span>SQUAWK</span><sup>\u2122</sup></div>' +
    '<div class="sqTag">Stop watching. <span>Start listening.</span></div></div></div>' +
    '<div class="sqTools">' +
    '<button class="sqIcon" id="sqMute" title="Mute tape calls (Alt+M). Price alerts still sound.">' + I_SPK + '</button>' +
    '<button class="sqIcon" id="sqGear" title="Settings">' + I_GEAR + '</button>' +
    '<button class="sqIcon" id="sqHide" title="Collapse">' + I_MIN + '</button></div></div>' +
    '<div id="sqBody">' +
    '<div class="sqRow"><button id="sqPick">Pick tape</button><button id="sqTest">Test sound</button></div>' +
    '<div class="sqRow"><label class="sqTog">Sound on<input type="checkbox" id="sqOn"></label>' +
    '<label class="sqTog">Voice<input type="checkbox" id="sqVoice"></label></div>' +
    '<div class="sqThree">' +
    '<label class="sqF"><span>MIN SIZE</span><input type="number" id="sqMin" min="1"></label>' +
    '<label class="sqF"><span>BIG SIZE</span><input type="number" id="sqBig" min="1"></label>' +
    '<label class="sqF" title="Points. 0 turns it off."><span>CALL EVERY</span><input type="number" id="sqStep" min="0"></label></div>' +
    '<div class="sqRow"><label class="sqTog" title="Sets MIN SIZE, BIG SIZE, the sweep size and the absorption size from the tape you picked, and keeps adjusting. Untick to type your own.">Auto sizes<input type="checkbox" id="sqAuto"></label>' +
    '<select id="sqAutoLvl" title="How much sound Auto sizes aims for"><option value="less">Less sound</option><option value="normal">Normal</option><option value="more">More sound</option></select></div>' +
    '<div class="sqSec">PRICE ALERTS</div>' +
    '<div class="sqRow"><input type="number" id="sqAlertPrice" step="0.25" placeholder="Price">' +
    '<button id="sqAlertAdd">Add alert</button></div>' +
    '<button id="sqArm" class="sqPro">Arm session levels</button>' +
    '<div id="sqAlerts"></div>' +
    '<div id="sqUp"><b>Premium feature</b>' +
    '<span>A one-time ' + PREMIUM.price + ' unlocks sweep, failed sweep, absorption, delta and divergence calls, session callouts and levels, ' +
    'your own sounds, voices and wording, and presets.</span>' +
    '<div class="sqRow"><a class="sqBtn" href="' + PREMIUM.link + '" target="_blank" rel="noopener">Get Premium</a>' +
    '<button id="sqUpCode">I have a code</button></div>' +
    '<button id="sqUpClose">Not now</button></div>' +
    '<div id="sqStatus">Press Pick tape</div>' +
    '<div id="sqDelta"></div>' +
    '<div id="sqSet">' + settingsHtml + '</div>' +
    '<div class="sqNote">Sound tool only. Not trading advice. Not affiliated with Tradovate or NinjaTrader.<br>' +
    '\u00a9 2026 TapeSquawk\u2122. Personal use only.<br>' +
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
    '#sqBox .sqName sup{position:relative;top:2px;margin-left:1px;font:bold 8px Arial,sans-serif;color:#ffd60a;vertical-align:top}' +
    '#sqBox .sqTag{margin-top:2px;font-size:9px;font-weight:bold;line-height:1.3;white-space:nowrap}' +
    '#sqBox .sqTools{display:flex;flex-direction:column;gap:3px}' +
    // tucked away: just the badge, a mute button and a way back
    '#sqBox.tuck{width:auto}' +
    '#sqBox.tuck .sqHead{padding:4px;gap:4px}' +
    '#sqBox.tuck .sqBrand{flex:none;height:34px;padding:0 6px}' +
    '#sqBox.tuck .sqTxt{display:none}' +
    '#sqBox.tuck .sqTools{flex-direction:row}' +
    '#sqBox.tuck #sqGear{display:none}' +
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
    '#sqBox .sqSub{margin-top:6px;font-size:11px;opacity:.85}' +
    '#sqBox #sqStatus{display:flex;align-items:center;gap:7px;min-height:28px;padding:5px 10px;border-radius:7px;background:#0b142b;font-weight:bold}' +
    '#sqBox #sqStatus::before{content:"";flex:none;width:7px;height:7px;border-radius:4px;background:#6b7690}' +
    '#sqBox.live #sqStatus::before{background:#2fdc6a}' +
    '#sqBox #sqDelta{font-size:10px;text-align:center;color:#aab4c8}' +
    '#sqBox #sqDelta:empty{display:none}' +
    '#sqBox select#sqAutoLvl{height:28px;margin:0;padding:0 6px;border:1px solid #3a4a72;border-radius:7px;font-weight:bold;color:#fff!important;background:#0b142b!important}' +
    '#sqBox select#sqAutoLvl:disabled{opacity:.45}' +
    '#sqBox input.sqAutoSet{opacity:.75;border-style:dashed!important;cursor:not-allowed}' +
    '#sqBox .sqNote{font-size:8.5px;line-height:1.3;text-align:center;color:#aab4c8}' +
    '#sqBox .sqNote a{color:#ffd60a}' +
    '#sqBox #sqUp{display:none;gap:6px;padding:8px;border:2px solid #2fdc6a;border-radius:8px;background:#0b142b;line-height:1.35}' +
    '#sqBox #sqUp.open{display:grid}' +
    '#sqBox #sqUp b{font-size:12px;color:#2fdc6a}' +
    '#sqBox a.sqBtn{display:flex;align-items:center;justify-content:center;min-height:28px;padding:0 8px;border-radius:7px;' +
    'background:#2fdc6a;color:#000;font-weight:bold;text-decoration:none;text-align:center}' +
    '#sqBox button#sqUpClose,#sqBox button#sqKeyOff{background:transparent!important;color:#aab4c8!important;border:1px solid #3a4a72!important}' +
    '#sqBox #sqKeyBox{display:grid;gap:6px}' +
    '#sqBox #sqKeyMsg{font-weight:bold;line-height:1.35}' +
    '#sqBox input#sqKey{width:100%;height:28px;padding:0 9px;border:0;border-radius:7px}' +
    '#sqBox:not(.pro) .sqPro{opacity:.6}' +
    '#sqBox:not(.pro) details.sqPro{opacity:1}' +
    '#sqBox:not(.pro) details.sqPro>summary{opacity:.6}' +
    '#sqBox:not(.pro) details.sqPro>summary::after,#sqBox:not(.pro) div.sqPro::before{content:"PREMIUM";margin-left:6px;padding:1px 5px;' +
    'border-radius:4px;background:#2fdc6a;color:#000;font-size:8px;font-weight:bold;letter-spacing:.06em}' +
    '#sqBox:not(.pro) div.sqPro::before{display:inline-block;margin:0 0 2px}' +
    '#sqBox:not(.pro) .sqPro :is(input,select,button){pointer-events:none}' +
    '#sqBox button{background:#ffd60a!important;color:#000!important;border:0!important;' +
    'border-radius:7px;padding:5px 8px;font-weight:bold;cursor:pointer}' +
    '#sqBox .sqHead button.sqIcon{width:26px;height:17px;padding:0;border-radius:5px;display:flex;align-items:center;justify-content:center;' +
    'background:#14213d!important;color:#ffd60a!important}' +
    '#sqBox button#sqArm{background:transparent!important;color:#ffd60a!important;border:2px solid #ffd60a!important}' +
    '#sqBox label{color:#fff!important;text-transform:none!important;margin:0}' +
    '#sqBox input[type=number]{width:60px;color:#000!important;background:#fff!important}' +
    '#sqBox .sqF input[type=number]{width:100%;height:28px;text-align:center;font-size:13px;font-weight:bold;' +
    'color:#fff!important;background:#0b142b!important;border:1px solid #3a4a72!important;border-radius:7px}' +
    '#sqBox input#sqAlertPrice{width:100%;height:28px;padding:0 9px;border:0;border-radius:7px}' +
    '#sqBox input[type=checkbox]{width:15px;height:15px;margin:0;accent-color:#2fdc6a;vertical-align:middle}' +
    '#sqBox input[type=text]{width:90px;color:#000!important;background:#fff!important}' +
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
  document.head.appendChild(css);
  document.body.appendChild(box);

  const $ = id => box.querySelector('#' + id);
  function status(text) { $('sqStatus').textContent = text; }

  // keep typing in the panel away from Tradovate's hotkeys
  ['keydown', 'keyup', 'keypress'].forEach(t => box.addEventListener(t, e => e.stopPropagation()));

  // ---------- premium ----------
  // the code is checked here in the browser against its fingerprint; nothing is sent anywhere
  function checkKey(code) {
    const norm = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!norm) return Promise.resolve(false);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('tapesquawk|' + norm)).then(buf =>
      Array.from(new Uint8Array(buf)).map(x => x.toString(16).padStart(2, '0')).join('') === PREMIUM.hash);
  }

  function applyPro(v) {
    pro = !!v;
    box.classList.toggle('pro', pro);
    if (pro) $('sqUp').classList.remove('open');
    else box.querySelectorAll('details.sqPro').forEach(d => { d.open = false; });
    $('sqKeyMsg').textContent = pro
      ? 'Premium is active. Thank you for supporting TapeSquawk.'
      : 'Free version. Premium is a one-time ' + PREMIUM.price + ' and unlocks everything marked PREMIUM.';
    $('sqKeyRow').style.display = $('sqKeyBuy').style.display = pro ? 'none' : '';
    $('sqKeyOff').style.display = pro ? '' : 'none';
    drawDelta();
    keepOnScreen();
  }

  function upsell() {
    const up = $('sqUp');
    box.classList.remove('tuck');
    $('sqBody').style.display = 'grid';
    up.classList.add('open');
    if (up.scrollIntoView) up.scrollIntoView({ block: 'nearest' });
    keepOnScreen();
  }

  // free users: a click on any premium control shows the offer instead of doing anything
  box.addEventListener('click', e => {
    if (pro || !e.target.closest) return;
    const lock = e.target.closest('.sqPro');
    if (!lock || !box.contains(lock)) return;
    e.preventDefault();
    e.stopPropagation();
    upsell();
  }, true);

  $('sqUpClose').onclick = () => { $('sqUp').classList.remove('open'); keepOnScreen(); };
  $('sqUpCode').onclick = () => {
    $('sqUp').classList.remove('open');
    $('sqSet').classList.add('open');
    keepOnScreen();
    $('sqKey').focus();
  };
  $('sqKeyGo').onclick = () => {
    const code = $('sqKey').value;
    checkKey(code).then(ok => {
      if (!ok) { status('That code is not valid. Check it and try again.'); return; }
      cfg.key = code.trim();
      save();
      $('sqKey').value = '';
      applyPro(true);
      status('Premium unlocked. Thank you!');
    }).catch(() => status('Could not check the code in this browser.'));
  };
  $('sqKey').onkeydown = e => { if (e.key === 'Enter') $('sqKeyGo').click(); };
  $('sqKeyOff').onclick = () => { cfg.key = ''; save(); applyPro(false); status('Premium code removed'); };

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
    if (!box.style.left) return;
    const r = box.getBoundingClientRect();
    place(r.left, r.top);
  }
  const head = $('sqHead');

  // ---------- default spot ----------
  // With no saved position the panel docks in Tradovate's order bar above the chart, a little
  // left of the price scale. Opened from there it covers empty chart space, not the newest
  // candles and not the prices. If that bar is not on screen, or the panel would sit on its
  // buttons, the panel stays in the bottom right corner. Dragging it saves the new spot.
  const DOCK_GAP = 130;
  let docked = false, dockTries = 0;
  function findOrderBar() {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const el = n.parentElement;
      if (!el || box.contains(el) || !/^\s*Exit at Mkt/i.test(n.textContent)) continue;
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height) continue; // a hidden copy
      // climb to the bar itself: the last parent that is still one row tall
      let bar = el;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        if (p.getBoundingClientRect().height > Math.max(140, b.height * 4)) break;
        bar = p;
      }
      // the right edge of everything with text in the bar, so the panel never sits on a control
      let used = b.right;
      const tw = document.createTreeWalker(bar, NodeFilter.SHOW_TEXT);
      let t;
      while ((t = tw.nextNode())) {
        if (!t.textContent.trim() || !t.parentElement) continue;
        const r = t.parentElement.getBoundingClientRect();
        if (r.width && r.right > used) used = r.right;
      }
      // the bar row is often only as wide as its buttons, so the free space is measured
      // against the chart pane that holds it: the first parent at least half the window wide
      const rect = bar.getBoundingClientRect();
      let right = rect.right;
      for (let p = bar; p && p !== document.body; p = p.parentElement) {
        const r = p.getBoundingClientRect();
        if (r.right > right) right = r.right;
        if (r.width >= innerWidth / 2) break;
      }
      return { rect: { top: rect.top, height: rect.height, right: Math.min(right, innerWidth) }, used };
    }
    return null;
  }
  let dockWhy = '';
  function dock() {
    if (cfg.pos) return true;
    const f = findOrderBar();
    const gap = f ? Math.min(DOCK_GAP, f.rect.right - f.used - 24 - box.offsetWidth) : 0;
    const x = f ? f.rect.right - gap - box.offsetWidth : -1;
    dockWhy = !f ? 'no order bar found on this page' : 'no room in the order bar (edge ' + Math.round(f.rect.right) + ', controls end ' + Math.round(f.used) + ', panel ' + box.offsetWidth + ')';
    if (!f || gap < 30 || x < 0) {
      if (docked) { docked = false; box.style.left = box.style.top = box.style.right = box.style.bottom = ''; }
      return false;
    }
    place(x, f.rect.top + Math.max(2, (f.rect.height - head.offsetHeight) / 2 - 2));
    docked = true;
    return true;
  }
  if (cfg.pos) place(cfg.pos.x, cfg.pos.y);
  else {
    // the trading page builds itself over a few seconds, so look for the bar for a while
    const dockTimer = setInterval(() => { if (cfg.pos || dock() || ++dockTries >= 20) clearInterval(dockTimer); }, 1000);
    dock();
  }
  window.addEventListener('resize', () => { if (!cfg.pos && docked) dock(); keepOnScreen(); });

  head.onpointerdown = e => {
    if (e.button || e.target.closest('button')) return;
    const r = box.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    let moved = false;
    head.setPointerCapture(e.pointerId);
    head.onpointermove = m => {
      if (!moved && Math.abs(m.clientX - e.clientX) + Math.abs(m.clientY - e.clientY) < 4) return; // a click, not a drag
      moved = true;
      place(m.clientX - dx, m.clientY - dy);
    };
    head.onpointerup = () => {
      head.onpointermove = head.onpointerup = null;
      if (!moved) return;
      const b = box.getBoundingClientRect();
      cfg.pos = { x: b.left, y: b.top };
      docked = false;
      save();
    };
  };
  function resetPos() {
    cfg.pos = null;
    save();
    docked = false;
    box.style.left = box.style.top = box.style.right = box.style.bottom = '';
    status(dock() ? 'Panel is back in its default spot' : 'Default spot is the corner: ' + dockWhy);
  }
  $('sqReset').onclick = resetPos;
  head.ondblclick = e => { if (!e.target.closest('button')) resetPos(); };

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

  // sound theme list
  const themeSel = $('sqTheme');
  Object.keys(THEMES).forEach(k => themeSel.appendChild(new Option(THEMES[k].name, k)));
  themeSel.appendChild(new Option('My synth (Premium)', 'mine'));
  themeSel.appendChild(new Option('Custom files (Premium)', 'custom'));

  function sampleTape() {
    audio();
    beep(1, vMin());
    beep(-1, vMin());
    beep(1, vBig());
  }
  bind('sqOn', () => cfg.on, v => { cfg.on = v; });
  bind('sqVoice', () => cfg.voice, v => { cfg.voice = v; });
  bind('sqTheme', () => cfg.theme, v => { if (!pro && (v === 'mine' || v === 'custom')) { upsell(); return; } cfg.theme = v; sampleTape(); });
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
  bind('sqAuto', () => cfg.auto, v => { cfg.auto = v; autoWant = ''; autoNext = 0; absMap.clear(); autoShow(); });
  bind('sqAutoLvl', () => cfg.autoLvl, v => { cfg.autoLvl = AUTO_LEVEL[v] ? v : 'normal'; autoWant = ''; autoNext = 0; });
  bind('sqMin', () => cfg.min, v => { cfg.min = atLeast(1, v); });
  bind('sqBig', () => cfg.big, v => { cfg.big = atLeast(1, v); });
  bind('sqStep', () => cfg.step, v => { cfg.step = atLeast(0, v, 0); lastLevel = lastMark = null; });
  bind('sqSweeps', () => cfg.sweeps, v => { cfg.sweeps = v; });
  bind('sqSweepMin', () => cfg.sweepMin, v => { cfg.sweepMin = atLeast(2, v, 40); });
  bind('sqSweepMs', () => cfg.sweepMs, v => { cfg.sweepMs = atLeast(100, v, 1000); });
  bind('sqSpeed', () => cfg.speed, v => { cfg.speed = v; });
  bind('sqFastMult', () => cfg.fastMult, v => { cfg.fastMult = atLeast(1.5, v, 3); });
  bind('sqFail', () => cfg.failSweep, v => { cfg.failSweep = v; sweepWatch = []; });
  bind('sqAbs', () => cfg.absorb, v => { cfg.absorb = v; absMap.clear(); });
  bind('sqAbsMin', () => cfg.absMin, v => { cfg.absMin = atLeast(3, v, 30); });
  bind('sqAbsSec', () => cfg.absSec, v => { cfg.absSec = Math.min(60, atLeast(1, v, 5)); });
  bind('sqDeltaOn', () => cfg.delta, v => { cfg.delta = v; });
  bind('sqDeltaMin', () => cfg.deltaMin, v => { cfg.deltaMin = Math.min(60, Math.round(atLeast(1, v, 5))); dBucket = null; dInt = 0; drawDelta(); });
  bind('sqDeltaBig', () => cfg.deltaBig, v => { cfg.deltaBig = atLeast(0, v, 0); });
  bind('sqDiv', () => cfg.diverge, v => { cfg.diverge = v; });
  // with Auto sizes on, the four size boxes show what Auto chose and cannot be typed in
  function autoShow() {
    [['sqMin', 'min', 'min'], ['sqBig', 'big', 'big'], ['sqSweepMin', 'sweep', 'sweepMin'], ['sqAbsMin', 'abs', 'absMin']].forEach(a => {
      const el = $(a[0]);
      el.disabled = !!cfg.auto;
      el.classList.toggle('sqAutoSet', !!cfg.auto);
      el.title = cfg.auto ? 'Set by Auto sizes. Untick Auto sizes to type your own.' : '';
      el.placeholder = cfg.auto ? '\u2026' : '';
      el.value = cfg.auto ? (av[a[1]] === null ? '' : av[a[1]]) : cfg[a[2]];
    });
    $('sqAutoLvl').disabled = !cfg.auto;
  }
  syncs.push(autoShow);
  autoShow();
  if (autoNote) status('New: Auto sizes. It is off because you set your own sizes.');
  bind('sqSessions', () => cfg.sessions, v => { cfg.sessions = v; });
  bind('sqLead', () => cfg.lead, v => { cfg.lead = atLeast(0, v, 0); });
  bind('sqHour', () => cfg.hourDone, v => { cfg.hourDone = v; });
  bind('sqOrb', () => cfg.orbMin, v => { cfg.orbMin = atLeast(1, v, 15); });
  bind('sqRearm', () => cfg.rearm, v => { cfg.rearm = v; });
  bind('sqRearmPts', () => cfg.rearmPts, v => { cfg.rearmPts = atLeast(0, v, 10); });
  bind('sqNear', () => cfg.nearPts, v => { cfg.nearPts = atLeast(0, v, 0); nearSet.clear(); });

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
    // Scalper and Calm no longer carry fixed sizes: they set how much sound Auto sizes aims for, so they fit any market
    scalper: { label: 'Scalper', on: true, auto: true, autoLvl: 'more', step: 5, sweeps: true, speed: true, absorb: true, delta: true },
    calm:    { label: 'Calm', on: true, auto: true, autoLvl: 'less', step: 25, sweeps: true, speed: false, absorb: true, delta: false },
    alerts:  { label: 'Alerts only', on: false, step: 0, sweeps: false, speed: false, absorb: false, delta: false }
  };
  const PRESET_KEYS = ['on', 'auto', 'autoLvl', 'min', 'big', 'step', 'sweeps', 'sweepMin', 'failSweep', 'speed', 'sessions', 'sayPrice', 'absorb', 'absMin', 'delta', 'diverge'];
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
    PRESET_KEYS.forEach(key => { if (key in p) cfg[key] = p[key]; });
    if (!('auto' in p) && ('min' in p || 'big' in p)) cfg.auto = false; // a preset saved before Auto sizes carries its own sizes
    lastLevel = lastMark = null;
    absMap.clear();
    autoWant = '';
    autoNext = 0;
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
  const sampleVoice = side => say(phrase(side < 0 ? -1 : 1, vBig(), 30508.5), true, side);
  voiceIds.forEach(([id, key], i) => bind(id, () => cfg[key], v => { cfg[key] = v; sampleVoice(i === 0 ? 0 : i === 1 ? 1 : -1); }));

  // ---------- mute ----------
  function toggleMute() {
    muted = !muted;
    $('sqMute').innerHTML = muted ? I_MUTE : I_SPK;
    box.classList.toggle('muted', muted);
    if (muted) speechSynthesis.cancel();
    status(muted ? 'Muted. Price alerts still sound.' : 'Unmuted');
  }
  $('sqMute').onclick = toggleMute;
  window.addEventListener('keydown', e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyM') {
      e.preventDefault();
      e.stopPropagation();
      toggleMute();
    }
  }, true);

  $('sqGear').onclick = () => { $('sqSet').classList.toggle('open'); keepOnScreen(); };
  // Three states, in a loop: open, collapsed to the header, tucked away to the badge.
  function hideTitle() {
    $('sqHide').title = box.classList.contains('tuck') ? 'Open it back up'
      : $('sqBody').style.display === 'none' ? 'Tuck it away' : 'Collapse';
  }
  $('sqHide').onclick = () => {
    if (box.classList.contains('tuck')) {
      box.classList.remove('tuck');
      $('sqBody').style.display = 'grid';
    } else if ($('sqBody').style.display === 'none') {
      box.classList.add('tuck');
    } else {
      $('sqBody').style.display = 'none';
    }
    hideTitle();
    keepOnScreen();
  };

  $('sqTest').onclick = () => {
    sampleTape();
    say(phrase(1, vBig(), 30508.5), false, 1);
    setTimeout(() => say(phrase(-1, vBig(), 30508.5), false, -1), 2200);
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

  // timestamp-looking text anywhere on the page (the Time & Sales list, wherever it sits)
  function timeNodes(max) {
    const out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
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
    const c = { time: 0, price: 0, size: 0 };
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const x = n.textContent.trim();
      if (TIME.test(x)) c.time++;
      if (PRICE.test(x)) c.price++;
      if (SIZE.test(x)) c.size++;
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
    if (rowEl) out.push('row html: ' + rowEl.outerHTML.slice(0, 1500));
    return !!(rowEl || listEl);
  }
  function debugDump(e, under) {
    const found = timeNodes(3);
    const out = ['TapeSquawk ' + VERSION + ' debug on ' + location.host, 'clicked ' + nameOf(e.target) + ' at ' + e.clientX + ',' + e.clientY + ' dpr ' + devicePixelRatio,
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
    title.textContent = 'TapeSquawk debug report. Check it for account details before you share it. Press Ctrl+C to copy it, or take a screenshot of this box.';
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

  $('sqPick').onclick = () => {
    stop();
    audio();
    picking = true;
    status('Now click a row in Time & Sales (Esc cancels)');
    // picking swallows the next click on the page, so never leave it armed
    clearTimeout(pickTimer);
    pickTimer = setTimeout(() => { if (picking) { picking = false; status('Pick tape timed out. Press Pick tape to try again.'); } }, 15000);
  };
  window.addEventListener('keydown', e => {
    if (picking && e.key === 'Escape') { picking = false; clearTimeout(pickTimer); status('Pick tape cancelled'); }
  }, true);

  // while picking, keep the click away from Tradovate
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(type => {
    window.addEventListener(type, e => {
      if (!picking || box.contains(e.target)) return;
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
        status('No tape found. A debug report is open. Copy it (Ctrl+C) or screenshot it.');
        return;
      }
      root = el;
      box.classList.add('live');
      const first = readRows(root);
      autoSeed(first); // a first estimate from the rows already showing
      prev = first.map(r => r.key);
      stamps = [];
      listenSince = Date.now();
      obs = new MutationObserver(schedule);
      obs.observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
      status('Listening...');
    }, true);
  });

  // free until a saved code checks out
  applyPro(false);
  checkKey(cfg.key).then(ok => { if (ok) applyPro(true); }).catch(() => {});

  // load saved sound files, then start the clock for session callouts
  drawSlots();
  SLOTS.forEach(([k]) => idbDo('readonly', s => s.get(k)).then(v => {
    if (v && v.data) { raw[k] = v; drawSlots(); if (ctx) warm(); }
  }).catch(() => {}));
  setInterval(tick, 1000);
})();
