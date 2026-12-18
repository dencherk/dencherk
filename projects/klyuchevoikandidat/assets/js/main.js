/* ==========================================================================
   «Ключевой кандидат» — интерактив лендинга
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Год в подвале ---------- */
  var year = String(new Date().getFullYear());
  Array.prototype.forEach.call(doc.querySelectorAll('[data-current-year]'), function (el) {
    el.textContent = year;
  });

  /* ---------- Шапка при прокрутке ---------- */
  var header = doc.getElementById('site-header');
  function updateHeader() {
    if (!header || header.hasAttribute('data-solid')) return;
    header.classList.toggle('is-scrolled', window.scrollY > 14);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  /* ---------- Появление блоков ---------- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    root.classList.add('reveal-ready');
    var revealed = doc.querySelectorAll('[data-reveal]');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      rootMargin: '0px 0px -7% 0px',
      threshold: 0.08
    });
    Array.prototype.forEach.call(revealed, function (el) {
      observer.observe(el);
    });
  }

  /* ---------- Мобильное меню ---------- */
  var dialog = doc.getElementById('mobile-menu');
  var openButton = doc.querySelector('[data-menu-open]');
  var closeButtons = doc.querySelectorAll('[data-menu-close]');
  var menuLinks = doc.querySelectorAll('[data-menu-link]');

  function setMenuState(open) {
    if (openButton) openButton.setAttribute('aria-expanded', open ? 'true' : 'false');
    doc.body.classList.toggle('menu-open', open);
  }

  function openMenu() {
    if (!dialog || !dialog.showModal) return;
    if (dialog.open) return;
    dialog.showModal();
    setMenuState(true);
  }

  function closeMenu() {
    if (!dialog || !dialog.open) return;
    dialog.close();
    setMenuState(false);
  }

  if (dialog && openButton && dialog.showModal) {
    openButton.addEventListener('click', openMenu);
    Array.prototype.forEach.call(closeButtons, function (button) {
      button.addEventListener('click', closeMenu);
    });
    Array.prototype.forEach.call(menuLinks, function (link) {
      link.addEventListener('click', closeMenu);
    });
    dialog.addEventListener('close', function () {
      setMenuState(false);
    });
    dialog.addEventListener('click', function (event) {
      if (event.target === dialog) closeMenu();
    });
    if (window.matchMedia) {
      var desktopQuery = window.matchMedia('(min-width: 1100px)');
      var handleBreakpoint = function (event) {
        if (event.matches) closeMenu();
      };
      if (desktopQuery.addEventListener) {
        desktopQuery.addEventListener('change', handleBreakpoint);
      } else if (desktopQuery.addListener) {
        desktopQuery.addListener(handleBreakpoint);
      }
    }
  }

  /* ---------- FAQ: открыт только один вопрос ---------- */
  var faqItems = doc.querySelectorAll('.faq-item');
  Array.prototype.forEach.call(faqItems, function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) return;
      Array.prototype.forEach.call(faqItems, function (other) {
        if (other !== item && other.open) other.open = false;
      });
    });
  });

  /* ---------- Форма: валидация и передача заявки в WhatsApp ---------- */
  var form = doc.getElementById('lead-form');
  if (!form) return;

  var nameInput = form.querySelector('#name');
  var phoneInput = form.querySelector('#phone');
  var companyInput = form.querySelector('#company');
  var messageInput = form.querySelector('#message');
  var consentInput = form.querySelector('#consent');
  var statusEl = doc.getElementById('form-status');

  function fieldWrap(input) {
    return input ? input.closest('.field') : null;
  }

  function setFieldError(input, errorId, text) {
    var wrap = fieldWrap(input);
    var error = doc.getElementById(errorId);
    if (wrap) wrap.classList.toggle('is-invalid', Boolean(text));
    if (input) input.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (error) {
      error.textContent = text || '';
      if (errorId === 'consent-error') error.classList.toggle('is-visible', Boolean(text));
    }
  }

  function validateName() {
    var value = nameInput ? nameInput.value.trim() : '';
    if (value.length < 2) {
      setFieldError(nameInput, 'name-error', 'Пожалуйста, укажите имя — хотя бы 2 символа.');
      return false;
    }
    setFieldError(nameInput, 'name-error', '');
    return true;
  }

  function validatePhone() {
    var value = phoneInput ? phoneInput.value.trim() : '';
    var digits = value.replace(/\D/g, '');
    if (digits.length < 10) {
      setFieldError(phoneInput, 'phone-error', 'Укажите телефон в формате +7 999 123-45-67.');
      return false;
    }
    setFieldError(phoneInput, 'phone-error', '');
    return true;
  }

  function validateConsent() {
    var checked = Boolean(consentInput && consentInput.checked);
    var error = doc.getElementById('consent-error');
    var wrap = consentInput ? consentInput.closest('.checkbox') : null;
    if (wrap) wrap.classList.toggle('is-invalid', !checked);
    if (consentInput) consentInput.setAttribute('aria-invalid', checked ? 'false' : 'true');
    if (error) {
      error.textContent = checked ? '' : 'Нужно согласие на обработку персональных данных.';
      error.classList.toggle('is-visible', !checked);
    }
    return checked;
  }

  function setStatus(text, isError) {
    if (!statusEl) return;
    statusEl.textContent = text || '';
    statusEl.classList.toggle('is-visible', Boolean(text));
    statusEl.classList.toggle('is-error', Boolean(isError));
  }

  function clearErrorOnInput(input, validate) {
    if (!input) return;
    var eventName = input.type === 'checkbox' ? 'change' : 'input';
    input.addEventListener(eventName, function () {
      if (validate()) {
        if (statusEl && statusEl.classList.contains('is-error')) setStatus('', false);
      }
    });
  }

  if (nameInput) {
    nameInput.addEventListener('blur', function () {
      if (nameInput.value.trim()) validateName();
    });
  }
  if (phoneInput) {
    phoneInput.addEventListener('blur', function () {
      if (phoneInput.value.trim()) validatePhone();
    });
  }
  clearErrorOnInput(nameInput, validateName);
  clearErrorOnInput(phoneInput, validatePhone);
  clearErrorOnInput(consentInput, validateConsent);

  function buildMessage() {
    var lines = ['Здравствуйте! Хочу обсудить задачу по подбору персонала.'];
    var name = nameInput ? nameInput.value.trim() : '';
    var phone = phoneInput ? phoneInput.value.trim() : '';
    var company = companyInput ? companyInput.value.trim() : '';
    var task = messageInput ? messageInput.value.trim() : '';

    lines.push('', 'Имя: ' + name, 'Телефон: ' + phone);
    if (company) lines.push('Компания: ' + company);
    if (task) lines.push('Задача: ' + task);
    lines.push('', 'Отправлено с сайта klyuchevoikandidat.ru');
    return lines.join('\n');
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var validName = validateName();
    var validPhone = validatePhone();
    var validConsent = validateConsent();

    if (!validName || !validPhone || !validConsent) {
      setStatus('Проверьте отмеченные поля — и мы продолжим.', true);
      var firstInvalid = form.querySelector('[aria-invalid="true"]');
      if (firstInvalid && typeof firstInvalid.focus === 'function') firstInvalid.focus();
      return;
    }

    var url = 'https://wa.me/79999697427?text=' + encodeURIComponent(buildMessage());
    setStatus('Открываем WhatsApp — останется нажать «Отправить». Если окно не появилось, разрешите всплывающие окна и попробуйте ещё раз.', false);

    var link = doc.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    doc.body.appendChild(link);
    link.click();
    doc.body.removeChild(link);
  });
})();
