// Classic script in <head> of the root page `/` only (design 5.4, FR-03).
// A valid stored language forwards to its home page; any other value is removed.
(function () {
  'use strict';

  var KEY = 'preferredLang';
  var ALLOWED = ['kk', 'ru', 'en'];
  var value = null;

  try {
    value = window.localStorage.getItem(KEY);
  } catch (error) {
    return; // Storage blocked: show the chooser.
  }

  if (value === null) return;

  if (ALLOWED.indexOf(value) !== -1) {
    // replace() keeps `/` out of history, so Back does not loop.
    window.location.replace('/' + value + '/');
    return;
  }

  try {
    window.localStorage.removeItem(KEY);
  } catch (error) {
    // Ignore: the chooser is shown either way.
  }
})();
