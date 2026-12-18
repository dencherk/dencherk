/* ==========================================================================
   «Ключевой Кандидат» — интерактив лендинга
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Настройки приёма заявок ---------- */
  var LEAD_CONFIG = {
    // URL будущего обработчика заявок (бота MAX). Пока пусто — работает заглушка.
    // Когда бот будет готов, укажите URL, например: 'https://api.klyuchevoikandidat.ru/lead'
    endpoint: '',
    timeout: 15000
  };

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

  /* ---------- Пауза анимаций пятен и бегущей строки вне экрана ---------- */
  if ('IntersectionObserver' in window) {
    var animationSections = doc.querySelectorAll('.hero, .psych, .contact, .ticker');
    if (animationSections.length) {
      var animationObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle('is-offscreen', !entry.isIntersecting);
        });
      }, {
        rootMargin: '0px',
        threshold: 0
      });
      Array.prototype.forEach.call(animationSections, function (section) {
        section.classList.add('is-offscreen');
        animationObserver.observe(section);
      });
    }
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

  /* ---------- Форма: валидация и отправка заявки в MAX через бота ---------- */
  var form = doc.getElementById('lead-form');
  if (!form) return;

  var nameInput = form.querySelector('#name');
  var phoneInput = form.querySelector('#phone');
  var companyInput = form.querySelector('#company');
  var messageInput = form.querySelector('#message');
  var consentInput = form.querySelector('#consent');
  var statusEl = doc.getElementById('form-status');
  var submitButton = form.querySelector('button[type="submit"]');
  var submitLabel = form.querySelector('[data-submit-label]');
  var modeText = doc.getElementById('form-mode-text');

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

  var isSending = false;

  function updateFormMode() {
    if (!modeText) return;
    modeText.textContent = LEAD_CONFIG.endpoint
      ? 'Данные не сохраняются в браузере: заявка передаётся в сервис приёма заявок и уходит в MAX.'
      : 'Тестовый режим: заявка пока не отправляется в MAX — бот ещё не подключён.';
  }
  updateFormMode();

  function buildPayload() {
    var name = nameInput ? nameInput.value.trim() : '';
    var phone = phoneInput ? phoneInput.value.trim() : '';
    var company = companyInput ? companyInput.value.trim() : '';
    var task = messageInput ? messageInput.value.trim() : '';
    var lines = ['Новая заявка с сайта', 'Имя: ' + name, 'Телефон: ' + phone];
    if (company) lines.push('Компания: ' + company);
    if (task) lines.push('Задача: ' + task);
    lines.push('', 'Страница: ' + window.location.pathname + window.location.hash);

    return {
      name: name,
      phone: phone,
      company: company,
      message: task,
      text: lines.join('\n'),
      source: 'site',
      page: window.location.pathname + window.location.hash,
      createdAt: new Date().toISOString()
    };
  }

  function sendLead(payload) {
    if (!LEAD_CONFIG.endpoint) {
      return new Promise(function (resolve) {
        window.setTimeout(function () {
          window.__KK_LEAD_STUB__ = (window.__KK_LEAD_STUB__ || []).concat(payload);
          if (window.console && console.info) {
            console.info('MAX-бот ещё не подключён. Заявка (заглушка):', payload);
          }
          resolve({ ok: true, stub: true });
        }, 600);
      });
    }

    var controller = window.AbortController ? new window.AbortController() : null;
    var timer = window.setTimeout(function () {
      if (controller) controller.abort();
    }, LEAD_CONFIG.timeout);

    return fetch(LEAD_CONFIG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    }).then(function (response) {
      window.clearTimeout(timer);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json().catch(function () { return {}; });
    }).then(function (data) {
      if (data && data.ok === false) throw new Error(data.error || 'Ошибка обработки заявки');
      return data || { ok: true };
    }).catch(function (error) {
      window.clearTimeout(timer);
      throw error;
    });
  }

  function setSubmitting(isSubmitting) {
    if (submitButton) {
      submitButton.disabled = isSubmitting;
      submitButton.classList.toggle('is-loading', isSubmitting);
      submitButton.setAttribute('aria-busy', isSubmitting ? 'true' : 'false');
    }
    if (submitLabel) submitLabel.textContent = isSubmitting ? 'Отправляем…' : 'Отправить заявку';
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

    if (isSending) return;
    isSending = true;

    var payload = buildPayload();
    setSubmitting(true);
    setStatus('Отправляем заявку…', false);

    sendLead(payload).then(function (result) {
      isSending = false;
      setSubmitting(false);
      if (result && result.stub) {
        setStatus('Заявка принята в тестовом режиме. Отправка в MAX через бота пока не подключена.', false);
      } else {
        setStatus('Заявка отправлена. Мы свяжемся с вами в ближайшее время.', false);
      }
      if (typeof form.reset === 'function') form.reset();
      Array.prototype.forEach.call(form.querySelectorAll('.is-invalid'), function (el) {
        el.classList.remove('is-invalid');
      });
      Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid="true"]'), function (el) {
        el.setAttribute('aria-invalid', 'false');
      });
    }).catch(function () {
      isSending = false;
      setSubmitting(false);
      setStatus('Не удалось отправить заявку. Попробуйте ещё раз или напишите нам в MAX.', true);
    });
  });
  /* ---------- Стопка карточек «Кадровый паспорт» ---------- */
  (function () {
    var slider = doc.querySelector('[data-passport-slider]');
    if (!slider) return;
    var stack = slider.querySelector('[data-slider-track]');
    var cards = Array.prototype.slice.call(stack.querySelectorAll('.passport-slide'));
    var dots = slider.querySelectorAll('.passport-slider__dot');
    var prevBtn = slider.querySelector('[data-slider-prev]');
    var nextBtn = slider.querySelector('[data-slider-next]');
    var n = cards.length;
    var current = 0;
    var busy = false;
    var OUT_MS = reduceMotion ? 0 : 380;

    function render() {
      cards.forEach(function (c, i) {
        var pos = (i - current + n) % n;
        c.setAttribute('data-pos', pos);
        var card = c.querySelector('.passport-card');
        if (card) {
          if (pos === 0) {
            card.setAttribute('data-glow', '');
          } else {
            card.removeAttribute('data-glow');
            card.classList.remove('is-glowing');
          }
        }
        c.style.zIndex = n - pos;
        if (pos === 0) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true');
      });
      Array.prototype.forEach.call(dots, function (d, k) {
        if (k === current) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
    }

    function reflow(el) { void el.offsetWidth; }

    /* верхняя карточка улетает и уходит в конец стопки */
    function advance(dir, fromX, fromY, fromRot) {
      if (busy) return;
      busy = true;
      var top = cards[current];
      dir = dir || 1;
      top.style.transition = 'transform ' + OUT_MS + 'ms cubic-bezier(.4,0,.9,.6), opacity ' + OUT_MS + 'ms ease';
      reflow(top);
      top.style.transform = 'translate(' + dir * 125 + '%, -6%) rotate(' + dir * 20 + 'deg)';
      top.style.opacity = '0';
      window.setTimeout(function () {
        top.style.transition = 'none';
        top.style.transform = '';
        top.style.opacity = '';
        current = (current + 1) % n;
        render();
        reflow(top);
        top.style.transition = '';
        busy = false;
      }, OUT_MS);
    }

    /* вернуть предыдущую карточку наверх (стрелка «назад» на компьютере) */
    function back() {
      if (busy) return;
      busy = true;
      var target = cards[(current - 1 + n) % n];
      target.style.transition = 'none';
      target.style.transform = 'translate(-125%, -6%) rotate(-20deg)';
      target.style.opacity = '0';
      reflow(target);
      target.style.transition = '';
      target.style.transform = '';
      target.style.opacity = '';
      current = (current - 1 + n) % n;
      render();
      window.setTimeout(function () { busy = false; }, reduceMotion ? 0 : 450);
    }

    function jump(k) {
      if (busy || k === current) return;
      current = k;
      render();
    }

    if (nextBtn) nextBtn.addEventListener('click', function () { advance(1); });
    if (prevBtn) prevBtn.addEventListener('click', back);
    Array.prototype.forEach.call(dots, function (d, k) {
      d.addEventListener('click', function () { jump(k); });
    });
    slider.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); advance(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    });

    /* перетаскивание и свайп */
    var drag = null;
    function endDrag(e, cancelled) {
      if (!drag) return;
      var d = drag;
      drag = null;
      stack.classList.remove('is-dragging');
      if (!d.locked) return;
      try { stack.releasePointerCapture(d.id); } catch (err) {}
      var top = cards[current];
      var dt = Math.max(1, Date.now() - d.t0);
      var speed = Math.abs(d.dx) / dt;
      var fling = !cancelled && (Math.abs(d.dx) > 70 || (Math.abs(d.dx) > 28 && speed > 0.5));
      if (fling) {
        top.style.transition = '';
        advance(d.dx > 0 ? 1 : -1);
      } else {
        top.style.transition = '';
        top.style.transform = '';
      }
    }

    stack.addEventListener('pointerdown', function (e) {
      if (busy || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (!cards[current].contains(e.target)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, locked: false, t0: Date.now(), touch: e.pointerType !== 'mouse' };
    });
    stack.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      var dy = e.clientY - drag.y;
      if (!drag.locked) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        drag.locked = true;
        try { stack.setPointerCapture(e.pointerId); } catch (err) {}
        stack.classList.add('is-dragging');
        cards[current].style.transition = 'none';
      }
      drag.dx = dx;
      drag.dy = dy;
      cards[current].style.transform = 'translate(' + dx + 'px,' + dy * 0.18 + 'px) rotate(' + (-2.2 + dx / 16) + 'deg)';
    });
    stack.addEventListener('pointerup', function (e) { endDrag(e, false); });
    stack.addEventListener('pointercancel', function (e) { endDrag(e, true); });

    render();
  })();

  /* ---------- Живой блик, следующий за курсором ---------- */
  function initGlow() {
    if (!window.matchMedia || !window.requestAnimationFrame) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (reduceMotion) return;

    var selectors = [
      '.service-card',
      '.psych-card',
      '.why-card',
      '.review-card',
      '.form-card',
      '.passport-card'
    ];
    var targets = [];

    selectors.forEach(function (selector) {
      Array.prototype.forEach.call(doc.querySelectorAll(selector), function (el) {
        if (targets.indexOf(el) === -1) targets.push(el);
      });
    });

    if (!targets.length) return;

    function invalidateRects() {
      targets.forEach(function (el) {
        el.__glowRect = null;
      });
    }

    window.addEventListener('resize', invalidateRects, { passive: true });
    window.addEventListener('scroll', invalidateRects, { passive: true });

    targets.forEach(function (el) {
      /* У паспорта атрибут переносит render() слайдера на новую верхнюю карточку.
         Слушатели остаются на всех карточках, но события получает только верхняя. */
      if (!el.classList.contains('passport-card')) el.setAttribute('data-glow', '');

      var raf = 0;
      var lastX = 0;
      var lastY = 0;

      function updateGlow() {
        raf = 0;
        var rect = el.__glowRect;
        if (!rect) {
          rect = el.getBoundingClientRect();
          el.__glowRect = rect;
        }
        el.style.setProperty('--mx', Math.round(lastX - rect.left) + 'px');
        el.style.setProperty('--my', Math.round(lastY - rect.top) + 'px');
      }

      el.addEventListener('pointerenter', function (event) {
        if (event.pointerType === 'touch') return;
        el.__glowRect = el.getBoundingClientRect();
        el.style.setProperty('--mx', Math.round(event.clientX - el.__glowRect.left) + 'px');
        el.style.setProperty('--my', Math.round(event.clientY - el.__glowRect.top) + 'px');
        el.classList.add('is-glowing');
      }, { passive: true });

      el.addEventListener('pointermove', function (event) {
        if (event.pointerType === 'touch') return;
        lastX = event.clientX;
        lastY = event.clientY;
        if (!el.__glowRect) el.__glowRect = el.getBoundingClientRect();
        if (!raf) raf = window.requestAnimationFrame(updateGlow);
      }, { passive: true });

      el.addEventListener('pointerleave', function () {
        el.classList.remove('is-glowing');
        if (raf) {
          window.cancelAnimationFrame(raf);
          raf = 0;
        }
      }, { passive: true });
    });
  }
  initGlow();
})();
