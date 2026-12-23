/* Adhunik Finserve: behaviour. Progressive enhancement: content is
   complete before this runs. GSAP/Lenis (CDN) are optional extras. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* Local static servers (e.g. VS Code Live Server on :5500) do not rewrite
     extensionless routes (/about -> /about.html). Probe at most once per
     session on localhost and append .html only when needed. */
  if (/^(127\.0\.0\.1|localhost)$/i.test(window.location.hostname) && typeof window.fetch === 'function') {
    var localRoutes = {
      '/': '/index.html',
      '/about': '/about.html',
      '/why-adhunik': '/why-adhunik.html',
      '/corporates': '/corporates.html',
      '/contact': '/contact.html',
      '/retail': '/retail.html'
    };
    var rewriteLocalLinks = function () {
      $$('a[href]').forEach(function (a) {
        var raw = a.getAttribute('href');
        if (!raw || raw.charAt(0) !== '/' || raw.indexOf('//') === 0) return;
        var m = raw.match(/^([^?#]+)(\?[^#]*)?(#.*)?$/);
        if (!m) return;
        var mapped = localRoutes[m[1]];
        if (mapped) a.setAttribute('href', mapped + (m[2] || '') + (m[3] || ''));
      });
    };
    var cachedMode = null;
    try { cachedMode = window.sessionStorage.getItem('afa_local_ext'); } catch (e) { }
    if (cachedMode === '.html') {
      rewriteLocalLinks();
    } else if (cachedMode === null) {
      window.addEventListener('load', function () {
        window.fetch('/about', { method: 'HEAD' }).then(function (res) {
          var ext = res.status === 404 ? '.html' : '';
          try { window.sessionStorage.setItem('afa_local_ext', ext); } catch (e) { }
          if (ext) rewriteLocalLinks();
        }).catch(function () { });
      });
    }
  }

  /* Remote editorial photography should never leave a broken-image glyph in
     an otherwise deliberate layout. The surrounding frame retains its crop
     and tonal fallback when a third-party image host is unavailable. */
  var setMediaFallback = function (image) {
    image.classList.add('is-unavailable');
    var frame = image.closest('.ph, .takeover-bg, .chapter-photo, .chapter-stage, .interlude-bg, .division-plate, .row-ph, .why-row-ph, .tile');
    if (frame) frame.classList.add('media-unavailable');
  };
  $$('img').forEach(function (image) {
    image.addEventListener('error', function () { setMediaFallback(image); });
    image.addEventListener('load', function () {
      image.classList.remove('is-unavailable');
      var frame = image.closest('.ph, .takeover-bg, .chapter-photo, .chapter-stage, .interlude-bg, .division-plate, .row-ph, .why-row-ph, .tile');
      if (frame) frame.classList.remove('media-unavailable');
    });
  });

  /* One breakpoint constant shared by CSS and all JS gates: 1024px. */
  var DESKTOP_MIN = 1024;
  var DESKTOP_QUERY = '(min-width: ' + DESKTOP_MIN + 'px) and (hover: hover) and (pointer: fine)';
  var TOUCH_QUERY = 'not all and ' + DESKTOP_QUERY;
  var desktopPointer = window.matchMedia(DESKTOP_QUERY);
  var touchPointer = window.matchMedia(TOUCH_QUERY);
  var gsapApi = window.gsap;
  var scrollTriggerApi = window.ScrollTrigger;
  var hasGsapLibrary = Boolean(gsapApi && typeof gsapApi === 'object' &&
    typeof scrollTriggerApi === 'function' && typeof gsapApi.registerPlugin === 'function');

  /* Use native compositor scrolling (no wheel-hijack lag). */
  var lenis = null;

  if (hasGsapLibrary) {
    gsapApi.registerPlugin(scrollTriggerApi);
    if (typeof scrollTriggerApi.config === 'function') {
      scrollTriggerApi.config({ ignoreMobileResize: true });
    }
  }
  var hasGSAP = hasGsapLibrary && !reduced &&
    typeof gsapApi.to === 'function' && typeof gsapApi.fromTo === 'function';

  /* Header */
  var header = $('.site-header');
  if (header) {
    var onScroll = function () { header.setAttribute('data-stuck', window.scrollY > 8 ? 'true' : 'false'); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Mobile nav */
  var toggle = $('.nav-toggle'), menu = $('.nav-menu');
  if (toggle && menu) {
    var previousActiveEl = null;
    var setMenu = function (open) {
      var wasOpen = menu.getAttribute('data-open') === 'true';
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.setAttribute('data-open', String(open));
      if (header) header.setAttribute('data-menu-open', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
      if (lenis && typeof lenis.stop === 'function' && typeof lenis.start === 'function') {
        if (open) lenis.stop();
        else lenis.start();
      }
      if (open) {
        previousActiveEl = document.activeElement;
        var firstFocusable = menu.querySelector('a, button');
        if (firstFocusable) firstFocusable.focus();
      } else if (wasOpen && previousActiveEl) {
        if (typeof previousActiveEl.focus === 'function') previousActiveEl.focus();
        previousActiveEl = null;
      }
    };
    toggle.addEventListener('click', function () {
      setMenu(menu.getAttribute('data-open') !== 'true');
    });
    $$('.nav-menu a').forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('click', function (e) {
      if (menu.getAttribute('data-open') === 'true' && !e.target.closest('.site-header')) setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= DESKTOP_MIN && menu.getAttribute('data-open') === 'true') setMenu(false);
    });
    if (screen.orientation && typeof screen.orientation.addEventListener === 'function') {
      screen.orientation.addEventListener('change', function () {
        if (menu.getAttribute('data-open') === 'true') setMenu(false);
      });
    }
    window.addEventListener('orientationchange', function () {
      if (menu.getAttribute('data-open') === 'true') setMenu(false);
    });
    window.addEventListener('pageshow', function (e) {
      setMenu(false);
    });
    menu.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      var focusables = $$('a, button, [tabindex="0"]', menu).filter(function (el) {
        return el.offsetParent !== null || window.getComputedStyle(el).display !== 'none';
      });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* Offerings dropdown (desktop hover/focus + mobile accordion) */
  var isDesktop = function () { return window.innerWidth >= DESKTOP_MIN; };
  $$('.nav-group').forEach(function (group) {
    var btn = $('.nav-link', group), panel = $('.nav-panel', group);
    if (!btn) return;
    var openedByHoverAt = 0;
    var close = function () {
      openedByHoverAt = 0;
      group.setAttribute('data-open', 'false');
      btn.setAttribute('aria-expanded', 'false');
      if (panel) panel.setAttribute('aria-hidden', 'true');
    };
    var open = function (fromHover) {
      if (fromHover) openedByHoverAt = Date.now();
      else openedByHoverAt = 0;
      group.setAttribute('data-open', 'true');
      btn.setAttribute('aria-expanded', 'true');
      if (panel) panel.setAttribute('aria-hidden', 'false');
    };
    if (panel) panel.setAttribute('aria-hidden', group.getAttribute('data-open') !== 'true' ? 'true' : 'false');
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var isOpen = group.getAttribute('data-open') === 'true';
      if (isOpen && (!isDesktop() || !openedByHoverAt || (Date.now() - openedByHoverAt) > 600)) {
        close();
      } else {
        open(false);
      }
    });
    group.addEventListener('mouseenter', function () { if (isDesktop() && group.getAttribute('data-open') !== 'true') open(true); });
    group.addEventListener('mouseleave', function () { if (isDesktop()) close(); });
    group.addEventListener('focusout', function (e) { if (isDesktop() && !group.contains(e.relatedTarget)) close(); });
    document.addEventListener('click', function (e) { if (isDesktop() && !group.contains(e.target)) close(); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.nav-group[data-open="true"]').forEach(function (g) {
      g.setAttribute('data-open', 'false');
      var b = $('.nav-link', g), p = $('.nav-panel', g);
      if (b) { b.setAttribute('aria-expanded', 'false'); b.focus(); }
      if (p) p.setAttribute('aria-hidden', 'true');
    });
    if (menu && menu.getAttribute('data-open') === 'true' && toggle) {
      toggle.click();
      toggle.focus();
    }
  });

  /* In-page anchors: under Lenis, native smooth jumps fight the virtual
     scroll (double easing + lost sticky-region offsets). Route them through
     lenis.scrollTo with the site header plus any page-local sticky navigation;
     without Lenis, CSS scroll-padding/scroll-margin applies untouched. */
  var getHeaderHeight = function () {
    var hdr = $('.site-header');
    return hdr ? Math.round(hdr.getBoundingClientRect().height) : 82;
  };
  var HEADER_OFFSET = getHeaderHeight() + 18;
  var corporateAnchorIds = ['domestic', 'equity', 'stress', 'cfo-risk', 'process', 'bfsi', 'rating', 'international'];
  var getAnchorOffset = function (target) {
    var base = getHeaderHeight() + 18;
    if (!target || !document.body.classList.contains('corporate-page') || corporateAnchorIds.indexOf(target.id) === -1) {
      return base;
    }
    var jump = $('.corp-jump');
    return getHeaderHeight() + (jump ? jump.getBoundingClientRect().height : 0) + 16;
  };
  var lenisActive = function () { return Boolean(lenis && typeof lenis.scrollTo === 'function'); };
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target || !lenisActive()) return;
    e.preventDefault();
    /* Move keyboard focus with the scroll (skip links especially): native
       anchor jumps do this only for focusable targets. */
    if (!/^(A|BUTTON|INPUT|TEXTAREA|SELECT)$/.test(target.tagName) && target.getAttribute('tabindex') === null) {
      target.setAttribute('tabindex', '-1');
    }
    if (typeof target.focus === 'function') target.focus({ preventScroll: true });
    lenis.scrollTo(target, { offset: -getAnchorOffset(target), duration: 1.2 });
  });
  window.addEventListener('load', function () {
    if (!lenisActive() || !window.location.hash) return;
    var target = document.getElementById(window.location.hash.slice(1));
    if (target) lenis.scrollTo(target, { offset: -getAnchorOffset(target), immediate: true });
  });
  /* Font swap reflows text and can shift anchors after load; re-assert once. */
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(function () {
      if (!lenisActive() || !window.location.hash) return;
      var target = document.getElementById(window.location.hash.slice(1));
      if (target) lenis.scrollTo(target, { offset: -getAnchorOffset(target), immediate: true });
    });
  }
  /* Same-document hash changes that bypass clicks (back/forward buttons,
     scripted location.hash sets) jump natively first; Lenis may hold a stale
     virtual position. Let the native jump settle, then correct only if the
     target is still misaligned. With scroll-padding-top as the single offset,
     the native landing is already correct in the common case (no-op). */
  var alignSlop = 6;
  var correctHashTarget = function () {
    if (!lenisActive() || !window.location.hash) return;
    var target = document.getElementById(window.location.hash.slice(1));
    if (!target) return;
    var expectTop = getAnchorOffset(target);
    if (Math.abs(target.getBoundingClientRect().top - expectTop) > alignSlop) {
      lenis.scrollTo(target, { offset: -expectTop, immediate: true });
    }
  };
  window.addEventListener('hashchange', function () {
    requestAnimationFrame(function () {
      window.setTimeout(correctHashTarget, 150);
    });
  });

  /* Accordions (corporate divisions) */
  $$('.ac-trigger').forEach(function (trigger) {
    var panel = document.getElementById(trigger.getAttribute('aria-controls'));
    if (!panel) return;
    var initiallyOpen = trigger.getAttribute('aria-expanded') === 'true';
    panel.setAttribute('aria-hidden', String(!initiallyOpen));
    panel.inert = !initiallyOpen;
    trigger.addEventListener('click', function () {
      var open = trigger.getAttribute('aria-expanded') === 'true';
      var accordion = trigger.closest('.accordion');
      if (!open && accordion && accordion.getAttribute('data-single') === 'true') {
        $$('.ac-trigger', accordion).forEach(function (other) {
          if (other === trigger) return;
          var otherPanel = document.getElementById(other.getAttribute('aria-controls'));
          other.setAttribute('aria-expanded', 'false');
          if (otherPanel) {
            otherPanel.setAttribute('aria-hidden', 'true');
            otherPanel.inert = true;
          }
        });
      }
      trigger.setAttribute('aria-expanded', String(!open));
      panel.setAttribute('aria-hidden', String(open));
      panel.inert = open;
    });
    trigger.addEventListener('keydown', function (e) {
      var accordion = trigger.closest('.accordion');
      if (!accordion) return;
      var triggers = $$('.ac-trigger', accordion);
      var index = triggers.indexOf(trigger);
      var nextIndex;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') nextIndex = (index + 1) % triggers.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') nextIndex = (index - 1 + triggers.length) % triggers.length;
      else if (e.key === 'Home') nextIndex = 0;
      else if (e.key === 'End') nextIndex = triggers.length - 1;
      else return;
      e.preventDefault();
      triggers[nextIndex].focus();
    });
  });
  /* Roster marquee: add only the hidden copies needed to fill its loop. */
  $$('.roster').forEach(function (roster) {
    var track = $('.roster-track', roster);
    if (!track || reduced) return;
    var originalItems = Array.prototype.slice.call(track.children);
    if (!originalItems.length) return;
    var currentCopies = 0, currentSetWidth = 0;
    var rebuildMarquee = function () {
      var setWidth = originalItems.reduce(function (total, item) {
        return total + item.getBoundingClientRect().width;
      }, 0);
      if (!setWidth) return;
      var copies = Math.max(1, Math.ceil(roster.clientWidth / setWidth));
      if (copies === currentCopies && Math.abs(setWidth - currentSetWidth) < 0.5) return;
      track.removeAttribute('data-loop-ready');
      $$('[data-roster-clone]', track).forEach(function (item) { item.remove(); });
      for (var i = 0; i < copies; i++) {
        originalItems.forEach(function (item) {
          var clone = item.cloneNode(true);
          clone.setAttribute('aria-hidden', 'true');
          clone.setAttribute('data-roster-clone', '');
          var image = $('img', clone);
          if (image) image.setAttribute('alt', '');
          track.appendChild(clone);
        });
      }
      track.style.setProperty('--roster-shift', '-' + setWidth + 'px');
      currentCopies = copies;
      currentSetWidth = setWidth;
      requestAnimationFrame(function () {
        track.setAttribute('data-loop-ready', 'true');
      });
    };
    requestAnimationFrame(rebuildMarquee);
    if (typeof ResizeObserver !== 'undefined') {
      roster._marqueeResizeObserver = new ResizeObserver(rebuildMarquee);
      roster._marqueeResizeObserver.observe(roster);
    } else {
      window.addEventListener('resize', rebuildMarquee, { passive: true });
    }
    if ('IntersectionObserver' in window) {
      var rosterIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          track.style.animationPlayState = en.isIntersecting ? 'running' : 'paused';
        });
      }, { threshold: 0 });
      rosterIO.observe(roster);
    }
  });

  /* Roster keyboard access */
  $$('.roster[tabindex="0"]').forEach(function (roster) {
    roster.addEventListener('keydown', function (e) {
      var amount = Math.max(120, roster.clientWidth * 0.65);
      var behavior = reduced ? 'auto' : 'smooth';
      if (e.key === 'ArrowRight') { roster.scrollBy({ left: amount, behavior: behavior }); e.preventDefault(); }
      else if (e.key === 'ArrowLeft') { roster.scrollBy({ left: -amount, behavior: behavior }); e.preventDefault(); }
      else if (e.key === 'Home') { roster.scrollTo({ left: 0, behavior: behavior }); e.preventDefault(); }
      else if (e.key === 'End') { roster.scrollTo({ left: roster.scrollWidth, behavior: behavior }); e.preventDefault(); }
    });
  });

  /* Count-up figures */
  var figures = $$('[data-count]');
  var run = function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var dp = parseInt(el.getAttribute('data-dp') || '0', 10);
    var fmt = function (v) { return v.toLocaleString('en-IN', { minimumFractionDigits: dp, maximumFractionDigits: dp }); };
    if (reduced) { el.textContent = fmt(target); return; }
    var start = null, dur = 1400;
    var tick = function (now) {
      if (!start) start = now;
      var p = Math.min((now - start) / dur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * e);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (figures.length) {
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } });
      }, { threshold: 0.45 });
      figures.forEach(function (f) { io.observe(f); });
    } else { figures.forEach(run); }
  }

  /* Hero drift: slow, max 6% parallax */
  if (hasGSAP && !reduced) {
    var heroImg = $('.hero-media img');
    if (heroImg && desktopPointer.matches) {
      gsapApi.fromTo(heroImg, { yPercent: -3, scale: 1.06 }, {
        yPercent: 3, scale: 1.06, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
      });
    }
    var mapTrigger = $('.map-card');
    if (mapTrigger) {
      $$('.map-card .arc').forEach(function (path, i) {
        if (typeof path.getTotalLength !== 'function') return;
        var len = path.getTotalLength();
        path.style.strokeDasharray = String(len);
        path.style.strokeDashoffset = String(len);
        gsapApi.to(path, {
          strokeDashoffset: 0, ease: 'none', delay: i * 0.05,
          scrollTrigger: { trigger: mapTrigger, start: 'top 78%', end: 'center 44%', scrub: 1 }
        });
      });
    }
    var prog = $('.steps-progress');
    if (prog) {
      gsapApi.to(prog, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'bottom 55%', scrub: 0.6 }
      });
    }
  } else {
    var sp = $('.steps-progress');
    if (sp && !reduced) {
      var setProg = function () {
        var steps = $('.steps');
        if (!steps) return;
        var r = steps.getBoundingClientRect();
        var h = window.innerHeight;
        var p = Math.min(1, Math.max(0, (h * 0.7 - r.top) / r.height));
        sp.style.transform = 'scaleY(' + p.toFixed(3) + ')';
      };
      window.addEventListener('scroll', setProg, { passive: true });
      setProg();
    }
  }

  /* Lightweight section transitions (removed per-image scrub listeners to keep scroll 60fps) */

  /* Corporate finance jump menu: highlight the section at the reading line
     and reveal the active link in the horizontal touch rail. */
  (function () {
    var jump = $('.corp-jump');
    if (!jump) return;
    var jumpScroll = $('.corp-jump-scroll', jump);
    var jumpLinks = $$('a[href^="#"]', jump);
    var targets = jumpLinks.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    }).filter(Boolean);
    if (!jumpLinks.length || !targets.length) return;

    var activeId = null;
    var observer = null;
    var syncFrame = 0;
    var resizeTimer = 0;

    var revealActiveLink = function (activeLink) {
      if (!jumpScroll || jumpScroll.scrollWidth <= jumpScroll.clientWidth + 1) return;
      var scrollRect = jumpScroll.getBoundingClientRect();
      var linkRect = activeLink.getBoundingClientRect();
      var clipped = linkRect.left < scrollRect.left + 8 || linkRect.right > scrollRect.right - 8;
      if (!clipped) return;
      var targetX = jumpScroll.scrollLeft + linkRect.left - scrollRect.left - (jumpScroll.clientWidth - linkRect.width) / 2;
      var maxX = Math.max(0, jumpScroll.scrollWidth - jumpScroll.clientWidth);
      jumpScroll.scrollTo({ left: Math.max(0, Math.min(maxX, targetX)), behavior: reduced ? 'auto' : 'smooth' });
    };

    var setActive = function (id) {
      if (!id || activeId === id) return;
      activeId = id;
      var activeLink = null;
      jumpLinks.forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) {
          a.setAttribute('aria-current', 'location');
          activeLink = a;
        } else {
          a.removeAttribute('aria-current');
        }
      });
      if (activeLink) revealActiveLink(activeLink);
    };

    var getReadingLine = function () {
      return getAnchorOffset(targets[0]);
    };

    var syncActive = function () {
      syncFrame = 0;
      var line = getReadingLine();
      var next = targets[0];
      targets.forEach(function (target) {
        if (target.getBoundingClientRect().top <= line + 2) next = target;
      });
      setActive(next.id);
    };

    var scheduleSync = function () {
      if (syncFrame) return;
      syncFrame = window.requestAnimationFrame(syncActive);
    };

    var buildObserver = function () {
      if (observer) observer.disconnect();
      if (!('IntersectionObserver' in window)) return;
      var line = Math.round(getReadingLine());
      var lowerMargin = Math.max(0, window.innerHeight - line - 2);
      observer = new IntersectionObserver(scheduleSync, {
        rootMargin: '-' + line + 'px 0px -' + lowerMargin + 'px 0px',
        threshold: 0
      });
      targets.forEach(function (target) { observer.observe(target); });
    };

    jumpLinks.forEach(function (a) {
      a.addEventListener('click', function () {
        setActive(a.getAttribute('href').slice(1));
      });
    });

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('hashchange', function () {
      var id = window.location.hash.slice(1);
      if (corporateAnchorIds.indexOf(id) !== -1) setActive(id);
      scheduleSync();
    });
    window.addEventListener('pageshow', scheduleSync);
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        buildObserver();
        scheduleSync();
      }, 180);
    }, { passive: true });

    if ('ResizeObserver' in window) {
      var corporateMain = $('main');
      if (corporateMain) new ResizeObserver(scheduleSync).observe(corporateMain);
    }

    var initialId = window.location.hash.slice(1);
    if (corporateAnchorIds.indexOf(initialId) !== -1) setActive(initialId);
    buildObserver();
    scheduleSync();
  })();

  /* Chapters rail highlight + a single staged photograph. Keeping one stage
     image avoids downloading a second copy of all five chapter photographs. */
  (function () {
    var railLinks = $$('.rail a'), chapters = $$('.chapter');
    if (!railLinks.length || !chapters.length) return;
    var rail = $('.rail');
    var stageImage = $('.chapter-stage [data-stage-image]');
    var activeId = null;

    var scrollActiveTabToCenter = function (activeLink) {
      if (!rail || desktopPointer.matches) return;
      var railRect = rail.getBoundingClientRect();
      var linkRect = activeLink.getBoundingClientRect();
      var targetX = rail.scrollLeft + linkRect.left - railRect.left - (rail.clientWidth - linkRect.width) / 2;
      rail.scrollTo({ left: Math.max(0, targetX), behavior: reduced ? 'auto' : 'smooth' });
    };

    var setActive = function (id) {
      if (activeId === id) return;
      activeId = id;
      var activeLink = null;
      railLinks.forEach(function (a) {
        if (a.getAttribute('data-rail') === id) {
          a.setAttribute('aria-current', 'true');
          activeLink = a;
        } else {
          a.removeAttribute('aria-current');
        }
      });
      if (activeLink) {
        scrollActiveTabToCenter(activeLink);
      }
      if (!desktopPointer.matches) return;
      var chapter = document.getElementById(id);
      var chapterImage = chapter ? $('.chapter-photo img', chapter) : null;
      if (!stageImage || !chapterImage) return;
      var nextSource = chapterImage.getAttribute('src');
      if (!nextSource || stageImage.getAttribute('src') === nextSource) return;
      var token = (stageImage._swapToken = (stageImage._swapToken || 0) + 1);
      var loader = new Image();
      loader.onload = function () {
        if (stageImage._swapToken !== token) return;
        stageImage.classList.remove('is-unavailable');
        var stageFrame = stageImage.closest('.chapter-stage');
        if (stageFrame) stageFrame.classList.remove('media-unavailable');
        stageImage.setAttribute('src', nextSource);
        stageImage.classList.add('is-active');
      };
      loader.src = nextSource;
    };

    if ('IntersectionObserver' in window) {
      var chDesktopIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
      }, { rootMargin: '-12% 0px -65% 0px' });
      var chTouchIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      var syncChapterObserver = function () {
        if (desktopPointer.matches) {
          chTouchIO.disconnect();
          chapters.forEach(function (c) { chDesktopIO.observe(c); });
        } else {
          chDesktopIO.disconnect();
          chapters.forEach(function (c) { chTouchIO.observe(c); });
        }
      };
      syncChapterObserver();
      if (typeof desktopPointer.addEventListener === 'function') {
        desktopPointer.addEventListener('change', syncChapterObserver);
      }
    }

    // Direct tab click activates and centers the clicked tab immediately
    railLinks.forEach(function (a) {
      a.addEventListener('click', function () {
        var id = a.getAttribute('data-rail');
        if (id) setActive(id);
      });
    });
  })();

  /* Map nodes highlight matching arcs */
  $$('.map-card .node').forEach(function (n) {
    var key = n.getAttribute('data-node');
    var arc = document.querySelector('.map-card .arc[data-arc="' + key + '"]');
    var on = function () { n.classList.add('is-hot'); if (arc) arc.classList.add('is-hot'); };
    var off = function () { n.classList.remove('is-hot'); if (arc) arc.classList.remove('is-hot'); };
    n.addEventListener('mouseenter', on);
    n.addEventListener('mouseleave', off);
    n.addEventListener('focus', on);
    n.addEventListener('blur', off);
  });

  /* Route beacons: one slow pass per arc, begun when the map enters view. */
  var flowGroups = $$('.map-card .arc-flow');
  if (flowGroups.length && !reduced) {
    var startFlows = function () {
      flowGroups.forEach(function (g, i) {
        var motion = null;
        for (var k = 0; k < g.children.length; k++) {
          if (g.children[k].localName === 'animateMotion') { motion = g.children[k]; break; }
        }
        if (!motion || typeof motion.beginElement !== 'function') return;
        window.setTimeout(function () {
          g.style.visibility = 'visible';
          try { motion.beginElement(); } catch { g.style.visibility = 'hidden'; }
        }, i * 1200);
      });
    };
    var mapEl = $('.map-card');
    if (mapEl && 'IntersectionObserver' in window) {
      var flowIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { startFlows(); flowIO.disconnect(); } });
      }, { threshold: 0.35 });
      flowIO.observe(mapEl);
    }
  }

  if (hasGsapLibrary && typeof gsapApi.matchMedia === 'function') {
    var pinMedia = gsapApi.matchMedia();

    pinMedia.add(DESKTOP_QUERY + ' and (prefers-reduced-motion: no-preference)', function () {
      /* Starting-point takeover: pinned crossfade sequence */
      var takeSec = $('.takeover');
      if (takeSec) {
        var items = $$('.takeover-item', takeSec);
        if (items.length > 1) {
          takeSec.classList.add('is-pinned');
          // Assign stacking order and pre-decode images so scrolling never stutters
          items.forEach(function (item, i) {
            item.style.zIndex = String(i + 1);
            var img = $('.takeover-bg img', item);
            if (img && typeof img.decode === 'function') {
              img.decode().catch(function () { });
            }
          });
          var ttl = gsapApi.timeline({
            scrollTrigger: {
              trigger: '.takeover-pin', start: 'top top',
              end: '+=' + ((items.length - 1) * 100) + '%',
              pin: true, scrub: 0.5, anticipatePin: 1, invalidateOnRefresh: true
            }
          });
          items.forEach(function (item, i) {
            if (i === 0) return;
            var pos = i - 1;
            // Incoming slide fades in directly on top of previous slide (seamless cross-blend, no black flash)
            ttl.fromTo(item, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1, ease: 'none' }, pos);
            // Outgoing quote fades out smoothly in the first 40% of the transition
            var prevQuote = $('.quote', items[i - 1]);
            if (prevQuote) {
              ttl.to(prevQuote, { autoAlpha: 0, duration: 0.4, ease: 'none' }, pos);
            }
            // Hide previous slide once the new slide is fully opaque
            ttl.set(items[i - 1], { autoAlpha: 0 }, pos + 1);
          });
        }
      }

      /* Sectors grid uses native CSS sticky horizontal rail (below) so it can never overlap Services. */
      var railSec = null, track = null;

      /* Why Adhunik page: sticky chapter-stage photo column (desktop only) */
      var chLayout = $('.chapter-layout');
      if (chLayout) {
        document.documentElement.classList.add('js-chapters-pin');
      }

      return function () {
        if (takeSec) {
          takeSec.classList.remove('is-pinned');
          gsapApi.set($$('.takeover-item', takeSec), { clearProps: 'transform,opacity,visibility,z-index' });
        }
        if (railSec) railSec.classList.remove('is-pinned');
        if (track) gsapApi.set(track, { clearProps: 'transform' });
        document.documentElement.classList.remove('js-chapters-pin');
      };
    });
  }

  /* Native sticky horizontal Sectors rail: bounded strictly in normal flow,
     zero GSAP pin-spacers, impossible to overlap neighbouring sections. */
  (function () {
    var wrap = $('.sectors-rail-wrap');
    if (!wrap) return;
    var viewport = $('.sectors-viewport', wrap);
    var track = $('.tile-grid', wrap);
    if (!viewport || !track) return;
    var dist = 0, ticking = false;
    var isDesktop = function () { return desktopPointer.matches && !reduced; };
    var measure = function () {
      if (!isDesktop()) {
        wrap.style.removeProperty('--sectors-dist');
        track.style.transform = '';
        dist = 0;
        return;
      }
      var stage = $('.sectors-rail-stage', wrap) || viewport;
      var prevTransform = track.style.transform;
      track.style.transform = '';
      var trackRect = track.getBoundingClientRect();
      dist = Math.max(0, Math.ceil(trackRect.right - stage.clientWidth));
      track.style.transform = prevTransform;
      wrap.style.setProperty('--sectors-dist', dist + 'px');
      update();
    };
    var update = function () {
      ticking = false;
      if (!isDesktop() || dist <= 0) { track.style.transform = ''; return; }
      var hdrH = getHeaderHeight();
      var start = wrap.getBoundingClientRect().top + window.scrollY - hdrH;
      var p = (window.scrollY - start) / dist;
      if (p < 0) p = 0;
      else if (p > 1) p = 1;
      track.style.transform = 'translate3d(' + (-p * dist).toFixed(2) + 'px, 0, 0)';
    };
    var onScroll = function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', measure, { passive: true });
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(measure);
    }
    if ('ResizeObserver' in window) {
      new ResizeObserver(measure).observe(viewport);
    }
    measure();
  })();

  (function () {
    var takeover = $('.takeover');
    if (!takeover) return;
    var items = $$('.takeover-item', takeover);
    var steps = $$('.takeover-step', takeover);
    if (items.length < 2 || steps.length !== items.length) return;
    var observer = null, preloader = null;
    var visible = steps.map(function () { return false; });
    var activeIndex = 0, lastY = window.scrollY;

    var setActive = function (index) {
      activeIndex = index;
      items.forEach(function (item, i) {
        item.classList.toggle('is-active', i === index);
      });
    };

    var warmImages = function () {
      items.forEach(function (item) {
        var img = $('.takeover-bg img', item);
        if (!img) return;
        if (img.getAttribute('loading') === 'lazy') img.setAttribute('loading', 'eager');
        if (typeof img.decode === 'function') img.decode().catch(function () { });
      });
      if (preloader) {
        preloader.disconnect();
        preloader = null;
      }
    };

    var onStep = function (entries) {
      entries.forEach(function (entry) {
        var index = steps.indexOf(entry.target);
        if (index !== -1) visible[index] = entry.isIntersecting;
      });
      var hits = [];
      visible.forEach(function (on, i) { if (on) hits.push(i); });
      if (!hits.length) return;
      var y = window.scrollY;
      var direction = y >= lastY ? 1 : -1;
      lastY = y;
      var next = hits[0];
      if (hits.length > 1) next = direction > 0 ? hits[hits.length - 1] : hits[0];
      if (next !== activeIndex) setActive(next);
    };

    var stop = function () {
      if (observer) observer.disconnect();
      if (preloader) preloader.disconnect();
      observer = null;
      preloader = null;
      document.documentElement.classList.remove('is-touch-takeover');
      items.forEach(function (item) { item.classList.remove('is-active'); });
    };

    var start = function () {
      if (!touchPointer.matches) return;
      visible = steps.map(function () { return false; });
      lastY = window.scrollY;
      setActive(0);
      document.documentElement.classList.add('is-touch-takeover');
      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(onStep, { rootMargin: '-50% 0px -50% 0px', threshold: 0 });
        steps.forEach(function (step) { observer.observe(step); });
        preloader = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) { if (entry.isIntersecting) warmImages(); });
        }, { rootMargin: '100% 0px 100% 0px', threshold: 0 });
        preloader.observe(takeover);
      }
    };

    if (touchPointer.matches) start();
    if (typeof touchPointer.addEventListener === 'function') {
      touchPointer.addEventListener('change', function (event) {
        if (event.matches) start();
        else stop();
      });
    }
  })();

  (function () {
    var headerEl = $('.site-header');
    var railEl = $('.rail');
    var root = document.documentElement;
    var measure = function () {
      if (desktopPointer.matches) return;
      if (headerEl) root.style.setProperty('--header-h', headerEl.getBoundingClientRect().height.toFixed(1) + 'px');
      if (railEl) root.style.setProperty('--why-rail-h', railEl.getBoundingClientRect().height.toFixed(1) + 'px');
    };
    var measureSoon = function () { window.requestAnimationFrame(measure); };
    measureSoon();
    window.addEventListener('load', measureSoon);
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(measureSoon);
    }
    var measureWidth = window.innerWidth;
    var measureTimer = 0;
    window.addEventListener('resize', function () {
      if (window.innerWidth === measureWidth) return;
      measureWidth = window.innerWidth;
      window.clearTimeout(measureTimer);
      measureTimer = window.setTimeout(measureSoon, 250);
    }, { passive: true });
  })();

  (function () {
    var alignHash = function () {
      if (desktopPointer.matches || !window.location.hash) return;
      var target = document.getElementById(window.location.hash.slice(1));
      if (!target || !target.classList.contains('chapter')) return;
      var rootStyle = window.getComputedStyle(document.documentElement);
      var headerH = parseFloat(rootStyle.getPropertyValue('--header-h')) || 74;
      var railH = parseFloat(rootStyle.getPropertyValue('--why-rail-h')) || 0;
      var expected = headerH + railH + 12;
      if (Math.abs(target.getBoundingClientRect().top - expected) > 3) {
        target.scrollIntoView({ block: 'start', inline: 'nearest' });
      }
    };
    var alignSoon = function () {
      window.requestAnimationFrame(function () { window.setTimeout(alignHash, 50); });
    };
    window.addEventListener('load', alignSoon);
    window.addEventListener('pageshow', function (event) { if (event.persisted) alignSoon(); });
    if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
      document.fonts.ready.then(alignSoon);
    }
  })();

  /* Why Adhunik chapter progress line (desktop rail + mobile progress hairline) */
  var chList = $('.chapter-list');
  if (chList && hasGSAP && !reduced) {
    var railProg = $('.rail-progress');
    if (railProg) {
      gsapApi.to(railProg, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: chList, start: 'top 70%', end: 'bottom 55%', scrub: 0.6 }
      });
      gsapApi.to(document.documentElement, {
        '--ch-prog': 1, ease: 'none',
        scrollTrigger: { trigger: chList, start: 'top 70%', end: 'bottom 55%', scrub: 0.6 }
      });
    }
  }

  /* Keep pinned measurements honest after fonts and images arrive (refresh on width change only). */
  var lastWidth = window.innerWidth;
  var refreshTimer = 0;
  var refreshST = function () {
    if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') window.ScrollTrigger.refresh();
  };
  var scheduleRefresh = function () {
    window.clearTimeout(refreshTimer);
    refreshTimer = window.setTimeout(refreshST, 250);
  };
  window.addEventListener('resize', function () {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    if (desktopPointer.matches) refreshST();
    else scheduleRefresh();
  }, { passive: true });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) refreshST();
  });
  window.addEventListener('load', refreshST);
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(refreshST);
  }

  /* Inline profile links must settle after font swaps and pin refreshes. */
  var profileAnchorTimer = 0;
  var alignProfileAnchor = function () {
    var id = window.location.hash.slice(1);
    var target = document.getElementById(id);
    var profile = target ? target.closest('[data-team-member]') : null;
    if (!target || (!profile && target.id !== 'team')) return;
    var anchorOffset = getHeaderHeight() + 28;
    if (lenisActive()) lenis.scrollTo(target, { offset: -anchorOffset, immediate: true });
    else {
      window.scrollTo({ top: window.scrollY + target.getBoundingClientRect().top - anchorOffset, behavior: 'instant' });
    }
    if (profile) profile.focus({ preventScroll: true });
  };
  var scheduleProfileAnchor = function () {
    window.clearTimeout(profileAnchorTimer);
    window.requestAnimationFrame(function () {
      profileAnchorTimer = window.setTimeout(alignProfileAnchor, 50);
    });
  };
  window.addEventListener('load', scheduleProfileAnchor);
  window.addEventListener('pageshow', scheduleProfileAnchor);
  window.addEventListener('hashchange', scheduleProfileAnchor);
  if (scrollTriggerApi && typeof scrollTriggerApi.addEventListener === 'function') {
    scrollTriggerApi.addEventListener('refresh', scheduleProfileAnchor);
  }
  if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
    document.fonts.ready.then(scheduleProfileAnchor);
  }

  /* Scroll reveals: mark anything already in/above the initial viewport
     synchronously before adding .is-ready so reload has zero flash/flicker. */
  var revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !reduced) {
      var viewCut = window.innerHeight * 1.1;
      var ro = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-in'); ro.unobserve(en.target); }
        });
      }, { threshold: 0.04, rootMargin: '0px 0px 40px 0px' });
      revealEls.forEach(function (el) {
        if (el.getBoundingClientRect().top <= viewCut) {
          el.classList.add('is-in');
        } else {
          ro.observe(el);
        }
      });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-in'); });
    }
  }
  document.documentElement.classList.add('is-ready');

  /* Enquiry form (cPanel PHP handler with mailto fallback for static preview) */
  var form = $('#enquiry');
  if (form) {
    form.noValidate = true;
    var status = $('.form-status', form);
    var submitBtn = $('button[type="submit"]', form);
    var formAction = form.getAttribute('action') || '/contact-handler.php';
    var mailtoRecipient = form.getAttribute('data-mailto') || (formAction.match(/^mailto:([^?]+)/i) || [])[1] || 'srsharma@adhunikfinserve.com';
    var setError = function (field, message) {
      var input = $('input, textarea, select', field), slot = $('.field-error', field);
      if (input) {
        input.setAttribute('aria-invalid', message ? 'true' : 'false');
        if (slot && slot.id) {
          if (message) input.setAttribute('aria-describedby', slot.id);
          else input.removeAttribute('aria-describedby');
        }
      }
      if (slot) slot.textContent = message || '';
      return !message;
    };
    var validate = function () {
      var ok = true;
      $$('.field', form).forEach(function (field) {
        var input = $('input, textarea, select', field);
        if (!input || !input.required) { setError(field, ''); return; }
        var value = input.value.trim(), message = '';
        if (!value) message = input.tagName === 'SELECT' ? 'Please select an option.' : 'This field is required.';
        else if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) message = 'Enter a valid email address.';
        else if (input.type === 'tel' && value.replace(/[^\d]/g, '').length < 7) message = 'Enter a valid phone number.';
        if (!setError(field, message)) ok = false;
      });
      return ok;
    };
    var show = function (message) { if (status) { status.textContent = message; status.hidden = false; } };
    var openMailtoFallback = function (data) {
      var subject = 'Mandate enquiry: ' + (data.interest || 'Advisory') + ' (' + (data.ticket_size || 'Unspecified') + ') - ' + (data.name || 'Website');
      var lines = [
        'Name: ' + (data.name || ''),
        'Company: ' + (data.company || 'Not specified'),
        'Email: ' + (data.email || ''),
        'Phone: ' + (data.phone || ''),
        'Requirement type: ' + (data.interest || ''),
        'Ticket size band: ' + (data.ticket_size || ''),
        'Sector / industry: ' + (data.sector || ''),
        'Previously bank-declined: ' + (data.bank_rejected || ''),
        '',
        'Mandate outline:',
        data.message || ''
      ].join('\n');
      show('Your email app is opening with the mandate summary ready to send. If nothing happens, write to ' + mailtoRecipient + ' directly.');
      window.location.href = 'mailto:' + mailtoRecipient + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines);
    };
    if (window.location.search.indexOf('sent=1') !== -1) {
      show('Thank you. Your mandate outline has been received; our advisory desk will respond within one business day.');
    } else if (window.location.search.indexOf('error=1') !== -1) {
      show('We could not send your enquiry automatically. Please verify your details or write directly to ' + mailtoRecipient + '.');
    }
    if (typeof window.URLSearchParams === 'function') {
      var preService = new window.URLSearchParams(window.location.search).get('service');
      var interestSelect = $('#f-interest', form);
      if (preService && interestSelect) {
        Array.prototype.some.call(interestSelect.options, function (opt) {
          if (opt.value === preService || opt.text === preService) {
            interestSelect.value = opt.value || opt.text;
            return true;
          }
          return false;
        });
      }
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (status) status.hidden = true;
      if (!validate()) { var bad = $('[aria-invalid="true"]', form); if (bad) bad.focus(); return; }
      var formData = new FormData(form);
      var data = {};
      formData.forEach(function (v, k) { if (k !== 'website') data[k] = v; });

      var canPost = /^https?:$/i.test(window.location.protocol) && !/^mailto:/i.test(formAction);
      if (!canPost) {
        openMailtoFallback(data);
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      show('Submitting your mandate outline...');
      fetch(formAction, {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' }
      }).then(function (res) {
        var ct = res.headers.get('content-type') || '';
        if (ct.indexOf('application/json') !== -1) {
          return res.json().then(function (json) { return { status: res.status, json: json }; });
        }
        return { status: res.status, json: null };
      }).then(function (result) {
        if (submitBtn) submitBtn.disabled = false;
        if (result.json && result.json.ok) {
          show(result.json.message || 'Thank you. Your mandate outline has been received; our advisory desk will respond within one business day.');
          form.reset();
        } else if (result.json && !result.json.ok && result.status >= 400 && result.status < 500) {
          show(result.json.message || 'Please check the required fields and try again.');
        } else {
          openMailtoFallback(data);
        }
      }).catch(function () {
        if (submitBtn) submitBtn.disabled = false;
        openMailtoFallback(data);
      });
    });
  }

  /* Subtle scroll-linked horizontal drift for the About us mantra plate. */
  var driftEls = $$('[data-mantra-drift]');
  if (driftEls.length && !reduced) {
    var driftTick = false;
    var updateDrift = function () {
      driftTick = false;
      var vh = window.innerHeight || 900;
      driftEls.forEach(function (el) {
        if (window.innerWidth < 768) {
          el.style.transform = '';
          return;
        }
        var r = el.getBoundingClientRect();
        var progress = (vh - r.top) / (vh + r.height);
        progress = Math.max(0, Math.min(1, progress));
        var x = ((progress - 0.5) * 44).toFixed(1);
        el.style.transform = 'translate3d(' + x + 'px, 0, 0)';
      });
    };
    window.addEventListener('scroll', function () {
      if (!driftTick) {
        driftTick = true;
        window.requestAnimationFrame(updateDrift);
      }
    }, { passive: true });
    window.addEventListener('resize', updateDrift, { passive: true });
    updateDrift();
  }

  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
