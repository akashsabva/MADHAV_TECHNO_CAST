/* ========================================
   MADHAV TECHNO CAST – MAIN JAVASCRIPT
   EmailJS Integrated
   ======================================== */

(function () {
  'use strict';

  /* ─── EMAILJS CONFIG ────────────────────── */
  const EMAILJS = {
    publicKey:  'RtQeMea15YcXsSjWo',
    serviceId:  'service_i9qym0h',
    templateId: 'template_zm8rzk9'
  };

  /* ─── INITIALISE EMAILJS ────────────────── */
  if (typeof emailjs !== 'undefined') {
    emailjs.init({ publicKey: EMAILJS.publicKey });
  }

  /* ─── DOM ELEMENTS ──────────────────────── */
  const navbar        = document.getElementById('navbar');
  const hamburger     = document.getElementById('hamburger');
  const mobileMenu    = document.getElementById('mobile-menu');
  const scrollTopBtn  = document.getElementById('scroll-top');
  const lightbox      = document.getElementById('lightbox');
  const lightboxImg   = document.getElementById('lightbox-img');
  const lightboxClose = document.getElementById('lightbox-close');
  const contactForm   = document.getElementById('contact-form');
  const formSuccess   = document.getElementById('form-success');

  /* ─── FOOTER COPYRIGHT YEAR ─────────────── */
  document.querySelectorAll('.js-year').forEach(el => {
    el.textContent = new Date().getFullYear();
  });

  /* ─── NAVBAR SCROLL EFFECT ──────────────── */
  const onScroll = () => {
    if (!navbar) return;
    navbar.classList.toggle('navbar--scrolled', window.scrollY > 50);
    if (scrollTopBtn) scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ─── SCROLL TO TOP ─────────────────────── */
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: 'smooth' })
    );
  }

  /* ─── HAMBURGER MENU ────────────────────── */
  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', () => {
      const isOpen = hamburger.classList.toggle('open');
      mobileMenu.classList.toggle('open', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
      mobileMenu.setAttribute('aria-hidden', String(!isOpen));
    });

    mobileMenu.querySelectorAll('.navbar__mobile-link, .btn').forEach(link => {
      link.addEventListener('click', () => {
        hamburger.classList.remove('open');
        mobileMenu.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
      });
    });

    document.addEventListener('click', (e) => {
      if (navbar && !navbar.contains(e.target)) {
        hamburger.classList.remove('open');
        mobileMenu.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
        mobileMenu.setAttribute('aria-hidden', 'true');
      }
    });
  }

  /* ─── MEGA MENU (Desktop) ───────────────── */
  document.querySelectorAll('.navbar__item--dropdown').forEach(item => {
    const megaMenu = item.querySelector('.mega-menu');
    if (!megaMenu) return;
    let closeTimer;

    item.addEventListener('mouseenter', () => {
      clearTimeout(closeTimer);
      // Fit the menu into the space left below the navbar; its list scrolls if needed.
      const spaceBelow = window.innerHeight - item.getBoundingClientRect().bottom - 24;
      megaMenu.style.maxHeight = Math.max(200, spaceBelow) + 'px';
      megaMenu.style.opacity = '1';
      megaMenu.style.pointerEvents = 'auto';
      megaMenu.style.transform = 'translateX(-50%) translateY(0)';
    });

    item.addEventListener('mouseleave', () => {
      closeTimer = setTimeout(() => {
        megaMenu.style.opacity = '0';
        megaMenu.style.pointerEvents = 'none';
        megaMenu.style.transform = 'translateX(-50%) translateY(8px)';
      }, 120);
    });

    megaMenu.addEventListener('mouseenter', () => clearTimeout(closeTimer));
    megaMenu.addEventListener('mouseleave', () => {
      closeTimer = setTimeout(() => {
        megaMenu.style.opacity = '0';
        megaMenu.style.pointerEvents = 'none';
        megaMenu.style.transform = 'translateX(-50%) translateY(8px)';
      }, 120);
    });
  });

  /* ─── ACTIVE NAV LINK (Multi-page) ─────── */
  // Mark exactly one menu item: the section this page belongs to.
  // Works for "/about.html", "/about" and "/" (GitHub Pages serves all of them).
  const pathParts = window.location.pathname.split('/');
  const pageName = (pathParts.pop() || 'index').replace(/\.html$/, '');
  const folder = pathParts.pop();
  const RESOURCE_PAGES = ['ms-grades', 'periodic-table', 'material-data-sheets'];
  const section = (folder === 'data-sheets' || RESOURCE_PAGES.includes(pageName)) ? 'resources'
    : (folder === 'products' || pageName === 'products') ? 'products'
    : pageName;
  document.querySelectorAll('.navbar__link, .navbar__mobile-link').forEach(link => {
    // The Resources menu is a button, so it names its section in data-section.
    const target = link.dataset.section
      || (link.getAttribute('href') || '').split('#')[0].split('/').pop().replace(/\.html$/, '');
    link.classList.toggle('active', target === section);
  });

  /* ─── HERO SLIDER (Homepage only) ──────── */
  const slides = document.querySelectorAll('.hero__slide');
  const dots   = document.querySelectorAll('.hero__dot');
  let currentSlide = 0;
  let sliderInterval;

  function goToSlide(index) {
    if (!slides.length) return;
    slides[currentSlide].classList.remove('hero__slide--active');
    slides[currentSlide].setAttribute('aria-hidden', 'true');
    if (dots[currentSlide]) dots[currentSlide].classList.remove('hero__dot--active');
    currentSlide = (index + slides.length) % slides.length;
    slides[currentSlide].classList.add('hero__slide--active');
    slides[currentSlide].setAttribute('aria-hidden', 'false');
    if (dots[currentSlide]) dots[currentSlide].classList.add('hero__dot--active');
  }

  if (slides.length && dots.length) {
    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => {
        clearInterval(sliderInterval);
        goToSlide(i);
        sliderInterval = setInterval(() => goToSlide(currentSlide + 1), 5000);
      });
    });
    sliderInterval = setInterval(() => goToSlide(currentSlide + 1), 5000);
  }

  /* ─── SMOOTH SCROLLING ──────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        const offset = (navbar ? navbar.offsetHeight : 72) + 8;
        window.scrollTo({
          top: target.getBoundingClientRect().top + window.scrollY - offset,
          behavior: 'smooth'
        });
      }
    });
  });

  /* ─── SCROLL FADE-UP ANIMATIONS ────────── */
  const fadeSelectors = [
    '.product-card', '.why-card', '.process__step', '.quality__list-item',
    '.applications__item', '.stats__item', '.gallery__item',
    '.infra-card', '.instrument-card', '.contact-card'
  ];
  const fadeElements = document.querySelectorAll(fadeSelectors.join(', '));
  fadeElements.forEach(el => el.classList.add('fade-up'));

  const fadeObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        setTimeout(() => entry.target.classList.add('in-view'),
          (entry.target.dataset.delay || 0) * 80);
        fadeObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

  fadeElements.forEach((el, i) => {
    el.dataset.delay = i % 4;
    fadeObserver.observe(el);
  });

  /* ─── GALLERY LIGHTBOX ──────────────────── */
  document.querySelectorAll('.gallery__item').forEach(item => {
    item.addEventListener('click', () => {
      const imgEl = item.querySelector('img');
      if (imgEl && lightbox && lightboxImg) {
        lightboxImg.src = imgEl.src;
        lightboxImg.alt = imgEl.alt;
        lightbox.classList.add('open');
        lightbox.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
      }
    });
  });

  function closeLightbox() {
    if (lightbox) {
      lightbox.classList.remove('open');
      lightbox.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }
  }

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightbox) lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

  /* ─── INFRA CARD EXPAND (mobile ≤480px) ── */
  document.querySelectorAll('.infra-card').forEach(card => {
    // Add toggle hint span if not present
    if (!card.querySelector('.infra-card__desc-toggle')) {
      const toggle = document.createElement('span');
      toggle.className = 'infra-card__desc-toggle';
      toggle.textContent = '▾ Tap to expand';
      card.appendChild(toggle);
    }
    card.addEventListener('click', () => {
      const isExpanded = card.classList.toggle('expanded');
      const toggle = card.querySelector('.infra-card__desc-toggle');
      if (toggle) toggle.textContent = isExpanded ? '▴ Collapse' : '▾ Tap to expand';
    });
  });

  /* ============================================================
     EMAILJS HELPERS
  ============================================================ */

  /** Show inline status message */
  function setStatus(el, html, isError = false) {
    if (!el) return;
    el.innerHTML = html;
    el.style.color = isError ? '#c0392b' : '#1a7a44';
    el.style.fontWeight = '600';
  }

  /** Reset a button to its original state */
  function resetBtn(btn, originalHTML) {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalHTML;
    }
  }

  /** Send email via EmailJS and return a Promise */
  function sendEmail(params) {
    if (typeof emailjs === 'undefined') {
      return Promise.reject(new Error('EmailJS not loaded'));
    }
    return emailjs.send(EMAILJS.serviceId, EMAILJS.templateId, params);
  }

  /* ============================================================
     MAIN CONTACT FORM  (contact.html)
  ============================================================ */
  // reCAPTCHA v2 site key from google.com/recaptcha/admin. Leave empty until the
  // key is created and reCAPTCHA is switched on for the template in EmailJS.
  const RECAPTCHA_SITE_KEY = '6LfSr0wuAAAAAEjyWVWiOF_A8qlwHiuwGHZUfURC';
  const MIN_FILL_MS = 4000;              // humans need a few seconds to fill the form
  const RATE_KEY = 'mtc_enquiry_times';  // per-browser submission log
  const RATE_GAP_MS = 60 * 1000;         // at least 1 minute between enquiries
  const RATE_MAX_PER_HOUR = 3;
  const MTC_PHONE = '+91 98984 40909';
  const MTC_EMAIL = 'admin@madhavtechnocast.com';

  /** Escape text for use inside HTML */
  function escapeHTML(str) {
    return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /** Customer message -> safe HTML: escape first, then line breaks to <br> */
  function messageToHTML(str) {
    return escapeHTML(str).replace(/\r\n|\r|\n/g, '<br>');
  }

  /** Phone in international form: "+<digits>", or '' when none given */
  function internationalPhone(raw, countryCode) {
    const v = raw.trim();
    if (!v) return '';
    if (v.startsWith('+')) return '+' + v.replace(/\D/g, '');           // already has a country code
    let digits = v.replace(/\D/g, '');
    if (digits.startsWith('00')) return '+' + digits.slice(2);          // 00 international prefix
    digits = digits.replace(/^0+/, '');                                // drop trunk zero (e.g. 098...)
    return '+' + countryCode + digits;
  }

  function readRateLog() {
    try { return JSON.parse(localStorage.getItem(RATE_KEY) || '[]').filter(t => Date.now() - t < 3600 * 1000); }
    catch (e) { return []; }
  }
  function writeRateLog(times) {
    try { localStorage.setItem(RATE_KEY, JSON.stringify(times)); } catch (e) { /* storage blocked: skip */ }
  }

  if (contactForm) {
    const formOpenedAt = Date.now();
    let captchaWidget = null;

    if (RECAPTCHA_SITE_KEY) {
      window.mtcCaptchaReady = function () {
        captchaWidget = window.grecaptcha.render('contact-captcha', { sitekey: RECAPTCHA_SITE_KEY });
      };
      const sc = document.createElement('script');
      sc.src = 'https://www.google.com/recaptcha/api.js?onload=mtcCaptchaReady&render=explicit';
      sc.async = true; sc.defer = true;
      document.head.appendChild(sc);
    }

    const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
    const fieldError = (id, msg) => {
      const el = document.getElementById('contact-' + id), err = document.getElementById('error-' + id);
      if (el) el.classList.add('invalid');
      if (err) err.textContent = msg;
    };

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();

      /* ── Clear previous errors ── */
      contactForm.querySelectorAll('.invalid').forEach(f => f.classList.remove('invalid'));
      contactForm.querySelectorAll('.form__error').forEach(el => { el.textContent = ''; });
      if (formSuccess) formSuccess.innerHTML = '';

      /* ── Validate ── */
      let valid = true;
      const name = val('contact-name'), company = val('contact-company'), country = val('contact-country');
      const email = val('contact-email'), message = val('contact-message'), drawing = val('contact-drawing');
      const phoneRaw = val('contact-phone');
      const phone = internationalPhone(phoneRaw, val('contact-cc') || '91');

      if (!name) { fieldError('name', 'Please enter your full name.'); valid = false; }
      if (!company) { fieldError('company', 'Please enter your company name.'); valid = false; }
      if (!country) { fieldError('country', 'Please enter your country.'); valid = false; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fieldError('email', 'Please enter a valid email address.'); valid = false; }
      if (phoneRaw && !/^\+\d{8,15}$/.test(phone)) { fieldError('phone', 'Please enter a valid phone number, or leave blank.'); valid = false; }
      if (drawing && !/^https?:\/\/\S+$/i.test(drawing)) { fieldError('drawing', 'Please paste a full link starting with https://, or leave blank.'); valid = false; }
      if (message.length < 10) { fieldError('message', 'Please enter a message (min. 10 characters).'); valid = false; }

      let captchaToken = '';
      if (RECAPTCHA_SITE_KEY) {
        captchaToken = (window.grecaptcha && captchaWidget !== null) ? window.grecaptcha.getResponse(captchaWidget) : '';
        if (!captchaToken) {
          if (!window.grecaptcha || captchaWidget === null) {
            setStatus(formSuccess, `The "I'm not a robot" check could not load. Please call or WhatsApp ${MTC_PHONE} or email ${MTC_EMAIL}.`, true);
          } else {
            setStatus(formSuccess, 'Please tick "I\'m not a robot" before sending.', true);
          }
          valid = false;
        }
      }
      if (!valid) return;

      /* ── Spam checks: honeypot filled or sent too fast -> pretend success, send nothing ── */
      if (val('contact-website') !== '' || Date.now() - formOpenedAt < MIN_FILL_MS) {
        contactForm.reset();
        setStatus(formSuccess, '✅ Enquiry sent successfully! We will contact you within one business day.', false);
        return;
      }

      /* ── Per-browser rate limit ── */
      const times = readRateLog();
      if (times.length && Date.now() - times[times.length - 1] < RATE_GAP_MS) {
        setStatus(formSuccess, 'Your enquiry was just sent. Please wait a minute before sending another one.', true); return;
      }
      if (times.length >= RATE_MAX_PER_HOUR) {
        setStatus(formSuccess, `Too many enquiries from this browser. Please call ${MTC_PHONE} or email ${MTC_EMAIL}.`, true); return;
      }

      /* ── Build template values (links and HTML are built here, already safe) ── */
      const product = val('contact-product') || 'Not specified';
      const oneLine = t => t.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
      const subject = oneLine(`New Casting Enquiry: ${product} – ${name}`);
      const phoneDigits = phone.replace(/\D/g, '');
      const waText = `Hello ${name}, thank you for your enquiry to Madhav Techno Cast regarding ${product}.`;
      const whatsappUrl = phoneDigits ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(waText)}` : '';
      const callUrl = phoneDigits ? `tel:+${phoneDigits}` : '';
      const replyMailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Re: ' + subject)}`;
      const btn = (href, label, colour) => `<a href="${escapeHTML(href)}" style="display:inline-block;padding:10px 18px;margin:4px 6px 4px 0;border-radius:6px;background:${colour};color:#ffffff;text-decoration:none;font-weight:600;">${label}</a>`;
      const submittedAt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).format(new Date()) + ' IST';
      const qty = val('contact-qty');

      const templateParams = {
        subject_line   : subject,                                // plain text: use {{{subject_line}}} in the Subject
        from_name      : name,
        company        : company,
        country        : country,
        email          : email,
        phone          : phone || 'Not provided',
        product        : product,
        material_grade : val('contact-grade') || 'Not specified',
        supply_condition: val('contact-supply') || 'Not specified',
        weight         : val('contact-weight') || 'Not specified',
        quantity       : qty ? `${qty} (${val('contact-qty-type')})` : 'Not specified',
        drawing_link   : drawing || 'Not provided',
        message        : message,                                // plain text
        message_html   : messageToHTML(message),                 // escaped, with <br>: use {{{message_html}}}
        whatsapp_url   : whatsappUrl,
        call_url       : callUrl,
        reply_mailto   : replyMailto,
        whatsapp_button: whatsappUrl ? btn(whatsappUrl, 'Reply on WhatsApp', '#25d366') : '',   // empty = hidden
        call_button    : callUrl ? btn(callUrl, 'Call Back', '#0f2b5c') : '',                   // empty = hidden
        email_button   : btn(replyMailto, 'Reply by Email', '#0284c7'),
        submitted_at   : submittedAt,
        page_url       : window.location.href,
        referrer       : document.referrer || 'Direct visit',
        'g-recaptcha-response': captchaToken
      };

      /* ── Send via EmailJS ── */
      const submitBtn = contactForm.querySelector('[type="submit"]');
      const originalBtnHTML = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="ph ph-spinner"></i> Sending…';
      }

      sendEmail(templateParams)
        .then(() => {
          times.push(Date.now()); writeRateLog(times);
          contactForm.reset();
          if (RECAPTCHA_SITE_KEY && window.grecaptcha && captchaWidget !== null) window.grecaptcha.reset(captchaWidget);
          setStatus(formSuccess, '✅ Enquiry sent successfully! We will contact you within one business day.', false);
          resetBtn(submitBtn, originalBtnHTML);
        })
        .catch(err => {
          console.error('EmailJS error:', err);
          setStatus(
            formSuccess,
            `❌ Sorry, your enquiry could not be sent. Please call or WhatsApp <a href="tel:+919898440909" style="color:#0f4c81;">${MTC_PHONE}</a> or email <a href="mailto:${MTC_EMAIL}" style="color:#0f4c81;">${MTC_EMAIL}</a>.`,
            true
          );
          if (RECAPTCHA_SITE_KEY && window.grecaptcha && captchaWidget !== null) window.grecaptcha.reset(captchaWidget);
          resetBtn(submitBtn, originalBtnHTML);
        });
    });

    /* Live validation clear */
    contactForm.querySelectorAll('input, textarea, select').forEach(el => {
      el.addEventListener('input', () => {
        el.classList.remove('invalid');
        const err = document.getElementById(el.id.replace('contact-', 'error-'));
        if (err) err.textContent = '';
      });
    });
  }

})();

/* Mobile: show a "swipe" note above tables that are wider than the screen */
(function () {
  const wraps = document.querySelectorAll('.spec-table-wrap, .tech-table-wrap');
  if (!wraps.length) return;
  function update() {
    wraps.forEach(function (w) {
      let hint = w.previousElementSibling;
      if (!hint || !hint.classList.contains('table-swipe-hint')) {
        hint = document.createElement('p');
        hint.className = 'table-swipe-hint';
        hint.setAttribute('aria-hidden', 'true');
        hint.innerHTML = '<i class="ph ph-hand-swipe-right"></i> Swipe sideways to see all columns';
        w.parentNode.insertBefore(hint, w);
      }
      hint.hidden = w.scrollWidth <= w.clientWidth + 2;
    });
  }
  update();
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update); // the web fonts change the widths
})();
