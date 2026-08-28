/* PRM Ltd — shared site behaviour
   1. Mobile navigation toggle
   2. Header background on scroll (home page only)
   3. Scroll-reveal animations
   4. Animated product-slate bars
*/
(function () {
  'use strict';

  /* ---- 1. Mobile navigation ------------------------------------------- */
  var toggle = document.querySelector('.nav-toggle');
  var list = document.querySelector('.nav__list');

  if (toggle && list) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      list.classList.toggle('is-open', !open);
    });

    // Close the menu after tapping a link
    list.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        toggle.setAttribute('aria-expanded', 'false');
        list.classList.remove('is-open');
      }
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && list.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        list.classList.remove('is-open');
        toggle.focus();
      }
    });
  }

  /* ---- 2. Header background on scroll ---------------------------------- */
  var header = document.querySelector('.site-header');
  if (header && !header.classList.contains('is-static')) {
    var onScroll = function () {
      header.classList.toggle('is-solid', window.scrollY > 40);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---- 3 & 4. Reveal on scroll + animated bars ------------------------- */
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var fillBars = function (scope) {
    scope.querySelectorAll('.slate__fill, .product__fill').forEach(function (bar) {
      bar.style.width = (bar.dataset.pct || 0) + '%';
    });
  };

  if (reduceMotion || !('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(function (el) {
      el.classList.add('is-visible');
    });
    fillBars(document);
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      fillBars(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  document.querySelectorAll('.reveal').forEach(function (el, i) {
    // Gentle stagger for items inside the same grid
    el.style.transitionDelay = (Math.min(i % 4, 3) * 70) + 'ms';
    observer.observe(el);
  });

  // Bars that aren't inside a .reveal still need filling
  var slate = document.querySelector('.slate__list, .product-grid');
  if (slate && !slate.closest('.reveal')) {
    var slateObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        fillBars(entry.target);
        slateObserver.unobserve(entry.target);
      });
    }, { threshold: 0.25 });
    slateObserver.observe(slate);
  }
})();


/* ======================================================================
   Hero slider — crossfading slides with a Ken Burns push on the active one.
   Autoplays, but pauses on hover, on keyboard focus, and whenever the tab
   is in the background. Honours prefers-reduced-motion by not autoplaying.
   ====================================================================== */
(function () {
  'use strict';

  var hero = document.querySelector('.hero');
  if (!hero) return;

  var slides = Array.prototype.slice.call(hero.querySelectorAll('.hero__slide'));
  if (slides.length < 2) return;

  var dotsWrap = hero.querySelector('.hero__dots');
  var numEl = hero.querySelector('.js-slide-num');
  var nameEl = hero.querySelector('.js-slide-name');
  var INTERVAL = 6500;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var index = 0;
  var timer = null;
  var paused = false;

  // Build the dot controls from the slides themselves
  var dots = slides.map(function (slide, i) {
    var dot = document.createElement('button');
    dot.className = 'hero__dot' + (i === 0 ? ' is-active' : '');
    dot.type = 'button';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    dot.setAttribute('aria-label', 'Slide ' + (i + 1) + ': ' + (slide.dataset.label || ''));
    dot.addEventListener('click', function () { go(i); restart(); });
    dotsWrap.appendChild(dot);
    return dot;
  });

  function go(next) {
    if (next === index) return;
    slides[index].classList.remove('is-active');
    dots[index].classList.remove('is-active');
    dots[index].setAttribute('aria-selected', 'false');

    index = (next + slides.length) % slides.length;

    slides[index].classList.add('is-active');
    dots[index].classList.add('is-active');
    dots[index].setAttribute('aria-selected', 'true');

    if (numEl) numEl.textContent = String(index + 1).padStart(2, '0');
    if (nameEl) nameEl.textContent = slides[index].dataset.label || '';

    // Restart the Ken Burns push on the newly active image
    var img = slides[index].querySelector('img');
    if (img && !reduceMotion) {
      img.style.animation = 'none';
      void img.offsetWidth; // force reflow so the animation replays
      img.style.animation = '';
    }
  }

  function next() { go(index + 1); }

  function start() {
    if (reduceMotion || paused || timer) return;
    timer = setInterval(next, INTERVAL);
  }
  function stop() { clearInterval(timer); timer = null; }
  function restart() { stop(); start(); }

  // Pause while the user is interacting, resume when they leave
  hero.addEventListener('mouseenter', function () { paused = true; stop(); });
  hero.addEventListener('mouseleave', function () { paused = false; start(); });
  hero.addEventListener('focusin', function () { paused = true; stop(); });
  hero.addEventListener('focusout', function () {
    if (!hero.contains(document.activeElement)) { paused = false; start(); }
  });

  // Don't cycle in a background tab
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop();
    else if (!paused) start();
  });

  // Arrow keys move between slides when a dot has focus
  dotsWrap.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    var target = index + (e.key === 'ArrowRight' ? 1 : -1);
    go(target);
    dots[index].focus();
  });

  // Swipe on touch devices
  var startX = null;
  hero.addEventListener('touchstart', function (e) { startX = e.changedTouches[0].clientX; }, { passive: true });
  hero.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 60) { go(index + (dx > 0 ? -1 : 1)); restart(); }
    startX = null;
  }, { passive: true });

  start();
})();


/* ======================================================================
   Lightbox — click any .media-zoom trigger to enlarge its image.
   Keyboard: Esc closes, arrow keys move between images. Focus is trapped
   while open and returned to the trigger on close. No dependencies.
   ====================================================================== */
(function () {
  'use strict';

  var triggers = Array.prototype.slice.call(document.querySelectorAll('.media-zoom'));
  if (!triggers.length) return;

  // Build the gallery from each trigger's data attributes
  var gallery = triggers.map(function (t) {
    return {
      src: t.dataset.full || '',
      caption: t.dataset.caption || '',
      trigger: t
    };
  });

  var box = document.querySelector('.lightbox');
  if (!box) return;

  var imgEl = box.querySelector('.lightbox__img');
  var capEl = box.querySelector('.lightbox__caption');
  var countEl = box.querySelector('.lightbox__counter');
  var closeBtn = box.querySelector('.lightbox__close');
  var prevBtn = box.querySelector('.lightbox__prev');
  var nextBtn = box.querySelector('.lightbox__next');

  var index = 0;
  var lastFocused = null;
  var isOpen = false;

  // A single-image gallery has no need for the arrows
  if (gallery.length < 2) {
    if (prevBtn) prevBtn.hidden = true;
    if (nextBtn) nextBtn.hidden = true;
  }

  function render() {
    var item = gallery[index];
    imgEl.src = item.src;
    imgEl.alt = item.caption || 'Enlarged view';
    capEl.textContent = item.caption;
    countEl.textContent = (index + 1) + ' / ' + gallery.length;
  }

  function open(i) {
    index = i;
    lastFocused = document.activeElement;
    render();
    box.classList.add('is-open');
    document.body.classList.add('is-locked');
    // Next frame so the opening transition actually runs
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { box.classList.add('is-visible'); });
    });
    isOpen = true;
    closeBtn.focus();
  }

  function close() {
    box.classList.remove('is-visible');
    isOpen = false;
    var finish = function () {
      box.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      imgEl.removeAttribute('src');
      if (lastFocused && lastFocused.focus) lastFocused.focus();
    };
    // Wait out the fade unless motion is reduced
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
    else setTimeout(finish, 300);
  }

  function step(delta) {
    if (gallery.length < 2) return;
    index = (index + delta + gallery.length) % gallery.length;
    render();
  }

  triggers.forEach(function (t, i) {
    t.addEventListener('click', function (e) {
      e.preventDefault();
      open(i);
    });
  });

  closeBtn.addEventListener('click', close);
  if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

  // Clicking the backdrop (but not the image) closes
  box.addEventListener('click', function (e) {
    if (e.target === box || e.target.classList.contains('lightbox__figure')) close();
  });

  document.addEventListener('keydown', function (e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
    else if (e.key === 'Tab') {
      // Trap focus inside the dialog
      var focusable = Array.prototype.slice
        .call(box.querySelectorAll('button:not([hidden])'))
        .filter(function (el) { return el.offsetParent !== null; });
      if (!focusable.length) return;
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Basic swipe support on touch devices
  var touchX = null;
  box.addEventListener('touchstart', function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) step(dx > 0 ? -1 : 1);
    touchX = null;
  }, { passive: true });
})();


/* ======================================================================
   Contact form — validates, submits over fetch so the page never reloads,
   and reports clearly if the form endpoint has not been configured yet.
   Works with Formspree or Web3Forms; see README for the one-line setup.
   ====================================================================== */
(function () {
  'use strict';

  var form = document.getElementById('enquiry-form');
  if (!form) return;

  var statusEl = document.getElementById('form-status');
  var btn = document.getElementById('submit-btn');
  var btnLabel = btn ? btn.innerHTML : '';

  function say(kind, html) {
    statusEl.className = 'form-status is-shown form-status--' + kind;
    statusEl.innerHTML = html;
    statusEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function busy(on) {
    if (!btn) return;
    btn.setAttribute('aria-busy', String(on));
    btn.innerHTML = on ? 'Sending…' : btnLabel;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    form.classList.add('is-validated');

    // Native constraint validation, but we control the messaging
    if (!form.checkValidity()) {
      var firstBad = form.querySelector(':invalid');
      if (firstBad) firstBad.focus();
      say('error', 'Please complete the highlighted fields and try again.');
      return;
    }

    // Endpoint not yet configured — fail loudly rather than silently losing an enquiry
    if (form.action.indexOf('FORM_ENDPOINT_HERE') !== -1) {
      say('notice',
        '<strong>Form not yet connected.</strong><br>' +
        'This form needs a submission endpoint before it can send. See the README, ' +
        'then replace <code>FORM_ENDPOINT_HERE</code> in contact.html. ' +
        'In the meantime please email <a href="mailto:info.prmltd@gmail.com">' +
        'info.prmltd@gmail.com</a> or call <a href="tel:+233303975158">+233 303 975 158</a>.');
      return;
    }

    busy(true);
    fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          form.classList.remove('is-validated');
          say('success',
            '<strong>Thank you — your enquiry has been sent.</strong><br>' +
            'We aim to respond within two working days.');
        } else {
          return res.json().then(function (data) {
            throw new Error((data.errors || []).map(function (x) { return x.message; }).join(', ')
              || 'Submission failed');
          });
        }
      })
      .catch(function (err) {
        say('error',
          '<strong>Sorry — your enquiry could not be sent.</strong><br>' +
          (err.message ? err.message + '. ' : '') +
          'Please email <a href="mailto:info.prmltd@gmail.com">info.prmltd@gmail.com</a> ' +
          'or call <a href="tel:+233303975158">+233 303 975 158</a>.');
      })
      .finally(function () { busy(false); });
  });
})();


/* ======================================================================
   Map — loaded only on request, so Google sets no cookies until the
   visitor asks for it. To load it automatically instead, call load()
   directly rather than binding it to the button.
   ====================================================================== */
(function () {
  'use strict';

  var map = document.getElementById('map');
  var trigger = document.getElementById('map-load');
  if (!map || !trigger) return;

  trigger.addEventListener('click', function () {
    var frame = document.createElement('iframe');
    frame.src = map.dataset.src;
    frame.loading = 'lazy';
    frame.referrerPolicy = 'no-referrer-when-downgrade';
    frame.title = 'Map showing the PRM head office, S8 Tsui Bleoo Bush Road, Accra';
    frame.setAttribute('allowfullscreen', '');
    map.appendChild(frame);

    var ph = document.getElementById('map-placeholder');
    if (ph) ph.remove();
  });
})();
