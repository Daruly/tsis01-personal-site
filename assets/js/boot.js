// Classic script in <head> of language pages (design 2.3).
// Adds class "js" before first paint so CSS can collapse the navigation without a
// layout shift, then reveals and wires the menu button. Class and button live in
// one file, so the navigation is never collapsed without a working button.
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.add('js');

  function wire() {
    var button = document.querySelector('.menu-button');
    var nav = document.getElementById('site-nav');
    var label = button && button.querySelector('.menu-button-label');
    if (!button || !nav || !label) {
      root.classList.remove('js');
      return;
    }

    function setOpen(open) {
      button.setAttribute('aria-expanded', open ? 'true' : 'false');
      nav.classList.toggle('is-open', open);
      label.textContent = open ? button.getAttribute('data-label-close') : button.getAttribute('data-label-open');
    }

    button.hidden = false;
    button.addEventListener('click', function () {
      setOpen(button.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        button.focus();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wire);
  } else {
    wire();
  }
})();
