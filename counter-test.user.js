// ==UserScript==
// @name         TapeSquawk counter test
// @namespace    tapesquawk
// @version      1.0
// @description  A do-nothing test script. It checks that Tampermonkey can update a script from a GitHub Release file. Delete it after the test.
// @author       TapeSquawk
// @updateURL    https://raw.githubusercontent.com/tapesquawk/tapesquawk/main/counter-test.user.js
// @downloadURL  https://github.com/tapesquawk/tapesquawk/releases/latest/download/counter-test.user.js
// @match        https://example.com/*
// @noframes
// @grant        none
// ==/UserScript==

// It only runs on example.com and only writes one line to the browser console.
(function () {
  'use strict';
  console.log('TapeSquawk counter test 1.0');
})();
