/* Ceasar's Electric - shared behavior + GA4 lead tracking */
(function () {
  // Mobile nav toggle
  var burger = document.querySelector('.hamburger');
  var mobile = document.querySelector('.mobile-nav');
  if (burger && mobile) {
    burger.addEventListener('click', function () {
      var isOpen = mobile.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(isOpen));
      burger.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    });
    mobile.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobile.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        burger.setAttribute('aria-label', 'Open menu');
      });
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && mobile.classList.contains('open')) {
        mobile.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
        burger.setAttribute('aria-label', 'Open menu');
        burger.focus();
      }
    });
  }

  // gtag helper (safe if GA not loaded)
  function track(event, params) {
    try { if (typeof window.gtag === 'function') window.gtag('event', event, params || {}); } catch (e) {}
  }

  function placementFor(element) {
    if (element.closest('.main-nav')) return 'desktop_navigation';
    if (element.closest('.mobile-nav')) return 'mobile_navigation';
    if (element.closest('.call-bar')) return 'mobile_sticky_bar';
    if (element.closest('.cta-band')) return 'footer_cta';
    if (element.closest('.side-cta')) return 'service_sidebar';
    return 'page_content';
  }

  // Preserve service intent when a visitor moves from a service page to the form.
  var serviceByPath = {
    '/services/residential-electrician.html': 'Residential Electrical Work',
    '/services/commercial-electrician.html': 'Commercial or Industrial Work',
    '/services/emergency-electrician.html': 'Emergency Electrical Service',
    '/services/ev-charger-installation.html': 'EV Charger Installation',
    '/services/electrical-inspections.html': 'Electrical Inspection or Code Correction',
    '/services/panel-upgrades.html': 'Panel or Service Upgrade',
    '/services/service-changes.html': 'Panel or Service Upgrade',
    '/services/re-wires-installs.html': 'Rewire or New Circuits',
    '/services/troubleshooting-repairs.html': 'Troubleshooting or Repair',
    '/services/lighting-installation.html': 'Lighting, Fans, Outlets or Switches',
    '/services/outlets-switches-breakers.html': 'Lighting, Fans, Outlets or Switches',
    '/services/generator-hookups.html': 'Generator Connection',
    '/services/surge-protection.html': 'Surge Protection or Grounding',
    '/services/new-construction.html': 'New Construction'
  };
  var pageService = serviceByPath[window.location.pathname];
  if (pageService) {
    document.querySelectorAll('a[href="/contact.html"],a[href="/contact"]').forEach(function (link) {
      link.setAttribute('href', '/contact.html?service=' + encodeURIComponent(pageService) + '&source=' + encodeURIComponent(window.location.pathname) + '#quote-form');
    });
  }

  if (window.location.pathname.indexOf('/thank-you') === 0 && sessionStorage.getItem('ceasars_form_success') === '1') {
    track('generate_lead', { method: 'quote_form', value: 10, currency: 'USD' });
    track('form_submit', { form_id: 'quote-form', service: sessionStorage.getItem('ceasars_form_service') || 'not_selected' });
    sessionStorage.removeItem('ceasars_form_success');
    sessionStorage.removeItem('ceasars_form_service');
  }

  // Contact-intent tracking. A click is useful intent, but is not counted as a completed lead.
  document.querySelectorAll('a[href^="tel:"]').forEach(function (a) {
    a.addEventListener('click', function () {
      track('click_to_call', { event_category: 'lead', event_label: 'phone', phone: '337-309-4115' });
      track('contact_intent', { method: 'phone', placement: a.getAttribute('data-cta') || placementFor(a) });
    });
  });

  document.querySelectorAll('a[href^="sms:"]').forEach(function (a) {
    a.addEventListener('click', function () {
      track('contact_intent', { method: 'text_message', placement: a.getAttribute('data-cta') || placementFor(a) });
    });
  });

  document.querySelectorAll('[data-cta]').forEach(function (a) {
    a.addEventListener('click', function () {
      track('cta_click', { placement: a.getAttribute('data-cta'), destination: a.getAttribute('href') || '' });
    });
  });

  document.querySelectorAll('a[href^="/contact.html"]:not([data-cta]),a[href^="/contact?"]:not([data-cta])').forEach(function (a) {
    a.addEventListener('click', function () {
      track('estimate_cta_click', { placement: placementFor(a), page_path: window.location.pathname });
    });
  });

  // Email click tracking
  document.querySelectorAll('a[href^="mailto:"]').forEach(function (a) {
    a.addEventListener('click', function () {
      track('email_click', { event_category: 'lead', event_label: 'email' });
    });
  });

  // Social profile click tracking
  document.querySelectorAll('a[data-social]').forEach(function (a) {
    a.addEventListener('click', function () {
      track('social_click', { network: a.getAttribute('data-social') });
    });
  });

  // Quote form (contact page)
  var form = document.getElementById('quote-form');
  if (form) {
    var btn = form.querySelector('button[type="submit"]');
    var errorBox = document.getElementById('form-error');
    var photo = document.getElementById('job-photo');
    var serviceSelect = form.querySelector('select[name="service"]');
    var sourcePage = document.getElementById('source-page');
    var contextBox = document.getElementById('form-context');
    var formStarted = false;

    var search = new URLSearchParams(window.location.search);
    var requestedService = search.get('service');
    var requestedSource = search.get('source');
    if (requestedService && serviceSelect && Array.prototype.some.call(serviceSelect.options, function (option) { return option.value === requestedService; })) {
      serviceSelect.value = requestedService;
      if (sourcePage) sourcePage.value = requestedSource || document.referrer || 'Service page';
      if (contextBox) {
        contextBox.textContent = requestedService + ' is already selected for you.';
        contextBox.hidden = false;
      }
      track('form_context_applied', { form_id: 'quote-form', service: requestedService });
    } else if (sourcePage && document.referrer) {
      sourcePage.value = document.referrer;
    }

    // Contact validation: leads must leave a working US phone number and a real email.
    var phoneInput = document.getElementById('lead-phone');
    var emailInput = document.getElementById('lead-email');
    var phoneHelp = 'We call or text this number first.';
    var emailHelp = 'Backup contact and where we send your written quote.';
    var BUSINESS_PHONE = '3373094115';
    var BLOCKED_EMAIL_DOMAINS = ['example.com', 'example.org', 'example.net', 'test.com', 'test.net', 'domain.com', 'email.co', 'mailinator.com', 'guerrillamail.com', 'sharklasers.com', 'yopmail.com', '10minutemail.com', 'tempmail.com', 'temp-mail.org', 'throwawaymail.com', 'trashmail.com', 'getnada.com', 'dispostable.com', 'maildrop.cc', 'fakeinbox.com'];
    var EMAIL_TYPOS = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmaill.com': 'gmail.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com', 'iclod.com': 'icloud.com', 'icloud.co': 'icloud.com', 'aol.co': 'aol.com', 'suddenlink.com': 'suddenlink.net', 'att.com': 'att.net', 'comcast.com': 'comcast.net' };

    function phoneDigits(value) {
      var d = String(value || '').replace(/\D/g, '');
      if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
      return d;
    }

    // Returns an error message, or '' when the number is a dialable US (NANP) number.
    function phoneProblem(value) {
      var d = phoneDigits(value);
      if (!d) return 'Enter your phone number so Jevante can reach you.';
      if (d.length !== 10) return 'Enter a 10-digit phone number, including the area code.';
      var area = d.slice(0, 3), exchange = d.slice(3, 6), line = d.slice(6);
      if (/^[01]/.test(area) || /^[01]/.test(exchange)) return 'That number is not a valid US phone number. Check the area code and first three digits.';
      if (/^\d11$/.test(area) || /^\d11$/.test(exchange) || area === '555' || area.charAt(1) === '9') return 'That number is not a valid US phone number. Please double-check it.';
      if (exchange === '555') return 'That is a placeholder number. Enter the number you actually answer.';
      if (/^(\d)\1{9}$/.test(d) || d === '1234567890' || d === '0123456789' || /^(\d)\1{6}$/.test(exchange + line)) return 'That does not look like a real number. Enter the number you actually answer.';
      if (d === BUSINESS_PHONE) return 'That is our number. Enter your own phone number so we can call you back.';
      return '';
    }

    function formatPhone(value) {
      var d = phoneDigits(value);
      return d.length === 10 ? '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6) : value;
    }

    function emailProblem(value) {
      var v = String(value || '').trim().toLowerCase();
      if (!v) return 'Enter your email address.';
      if (!/^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(v) || v.indexOf('..') !== -1) return 'Enter a complete email address, like name@gmail.com.';
      var local = v.split('@')[0], domain = v.split('@')[1];
      if (EMAIL_TYPOS[domain]) return 'Did you mean ' + local + '@' + EMAIL_TYPOS[domain] + '? Please correct the email.';
      if (BLOCKED_EMAIL_DOMAINS.indexOf(domain) !== -1) return 'Please use an email address you check. Temporary or placeholder addresses cannot receive your quote.';
      if (/^(test|asdf|none|na|no|noemail|nope|fake|abc|xxx+|aaa+)$/.test(local)) return 'Please use an email address you check so we can send your quote.';
      return '';
    }

    function showFieldState(input, msgId, problem, help) {
      var msg = document.getElementById(msgId);
      input.setCustomValidity(problem);
      input.classList.toggle('is-invalid', !!problem);
      input.classList.toggle('is-valid', !problem);
      input.setAttribute('aria-invalid', problem ? 'true' : 'false');
      if (msg) {
        msg.textContent = problem || help;
        msg.classList.toggle('is-error', !!problem);
      }
    }

    function checkPhone(final) {
      if (!phoneInput) return '';
      var problem = phoneProblem(phoneInput.value);
      if (!problem) {
        phoneInput.value = formatPhone(phoneInput.value);
        showFieldState(phoneInput, 'phone-msg', '', 'We will call or text ' + phoneInput.value + '.');
      } else if (final || phoneInput.classList.contains('is-invalid')) {
        showFieldState(phoneInput, 'phone-msg', problem, phoneHelp);
      }
      return problem;
    }

    function checkEmail(final) {
      if (!emailInput) return '';
      emailInput.value = emailInput.value.trim();
      var problem = emailProblem(emailInput.value);
      if (!problem || final || emailInput.classList.contains('is-invalid')) {
        showFieldState(emailInput, 'email-msg', problem, emailHelp);
      }
      return problem;
    }

    if (phoneInput) {
      phoneInput.addEventListener('blur', function () { if (phoneInput.value) checkPhone(true); });
      phoneInput.addEventListener('input', function () { if (phoneInput.classList.contains('is-invalid')) checkPhone(false); });
    }
    if (emailInput) {
      emailInput.addEventListener('blur', function () { if (emailInput.value) checkEmail(true); });
      emailInput.addEventListener('input', function () { if (emailInput.classList.contains('is-invalid')) checkEmail(false); });
    }

    form.addEventListener('input', function () {
      if (!formStarted) {
        formStarted = true;
        track('form_start', { form_id: 'quote-form' });
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
      var phoneIssue = checkPhone(true);
      var emailIssue = checkEmail(true);
      if (phoneIssue || emailIssue) {
        var firstBad = phoneIssue ? phoneInput : emailInput;
        if (errorBox) {
          errorBox.textContent = phoneIssue && emailIssue ? 'Please fix your phone number and email so Jevante can reach you.' : (phoneIssue || emailIssue);
          errorBox.hidden = false;
        }
        firstBad.focus();
        firstBad.scrollIntoView({ behavior: 'smooth', block: 'center' });
        track('form_error', { form_id: 'quote-form', reason: phoneIssue && emailIssue ? 'invalid_phone_and_email' : (phoneIssue ? 'invalid_phone' : 'invalid_email') });
        return;
      }
      if (photo && photo.files && photo.files[0] && photo.files[0].size > 8 * 1024 * 1024) {
        if (errorBox) {
          errorBox.textContent = 'That photo is larger than 8 MB. Choose a smaller image or submit without a photo.';
          errorBox.hidden = false;
          errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        track('form_error', { form_id: 'quote-form', reason: 'photo_too_large' });
        return;
      }
      if (btn) { btn.disabled = true; btn.textContent = 'Sending...'; }
      var data = new FormData(form);
      fetch('/', {
        method: 'POST',
        body: data
      }).then(function (r) {
        if (!r.ok) throw new Error('bad status');
        sessionStorage.setItem('ceasars_form_success', '1');
        sessionStorage.setItem('ceasars_form_service', data.get('service') || 'not_selected');
        window.location.href = '/thank-you';
      }).catch(function () {
        track('form_error', { form_id: 'quote-form', reason: 'submission_failed' });
        if (btn) { btn.disabled = false; btn.textContent = 'Request My Estimate'; }
        if (errorBox) {
          errorBox.innerHTML = 'Your request did not send. Please <a href="tel:+13373094115">call 337-309-4115</a> or <a href="sms:+13373094115">text Jevante</a> instead.';
          errorBox.hidden = false;
          errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
    });
  }

  // Gallery lightbox (simple)
  var gitems = document.querySelectorAll('[data-lightbox]');
  if (gitems.length) {
    var box = document.createElement('div');
    box.style.cssText = 'position:fixed;inset:0;background:rgba(8,21,37,.92);display:none;align-items:center;justify-content:center;z-index:200;padding:24px;cursor:zoom-out;';
    var bimg = document.createElement('img');
    bimg.style.cssText = 'max-width:92vw;max-height:88vh;border-radius:12px;box-shadow:0 30px 80px rgba(0,0,0,.6);';
    box.appendChild(bimg); document.body.appendChild(box);
    box.addEventListener('click', function () { box.style.display = 'none'; });
    gitems.forEach(function (el) {
      el.style.cursor = 'zoom-in';
      el.addEventListener('click', function () {
        var img = el.querySelector('img');
        if (img) { bimg.src = img.src; box.style.display = 'flex'; }
      });
    });
  }
})();
