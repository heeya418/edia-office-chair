(function () {
  var root = document.documentElement;
  root.classList.add('js', 'is-loading');

  // 첫 화면: 글꼴이 준비되면 겹친 이름을 한 번 펼친다
  function openEcho() {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.remove('is-loading'); });
    });
  }
  if (document.fonts && document.fonts.ready) {
    Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]).then(openEcho);
  } else {
    openEcho();
  }

  // 사진 자리: 화면에 들어오면 아래에서 위로 열린다
  var frames = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.2 });
    frames.forEach(function (el) { io.observe(el); });
  } else {
    frames.forEach(function (el) { el.classList.add('is-in'); });
  }

  // 휴대폰 메뉴: 메뉴 버튼으로 열고 닫는다
  (function mobileMenu() {
    var header = document.getElementById('site-header');
    var toggle = document.getElementById('menu-toggle');
    if (!header || !toggle) return;
    function set(open) {
      header.classList.toggle('nav-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.querySelector('.menu-label').textContent = open ? '닫기' : '메뉴';
    }
    toggle.addEventListener('click', function () { set(!header.classList.contains('nav-open')); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && header.classList.contains('nav-open')) { set(false); toggle.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (header.classList.contains('nav-open') && !header.contains(e.target)) set(false);
    });
  })();

  // 독 갤러리: 큰 사진 크로스페이드 + 스프링처럼 커지는 썸네일 독
  (function dockGallery() {
    var root = document.getElementById('dock-gallery');
    if (!root) return;
    var stage = document.getElementById('dg-stage');
    var layers = stage.querySelectorAll('.dg-layer');
    var front = layers[0], back = layers[1];
    var dock = document.getElementById('dg-dock');
    var thumbs = Array.prototype.slice.call(dock.querySelectorAll('.dg-thumb'));
    var total = thumbs.length;
    var now = 0;
    var DELAY = 5000;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var userPaused = reduce;              // 움직임 줄이기 설정이면 자동 넘김을 처음부터 끈다
    var hoverPause = false;
    var timer = null, raf = 0, startedAt = 0;
    var fill = document.getElementById('dg-progress-fill');
    var playBtn = document.getElementById('dg-play');

    document.getElementById('dg-total').textContent = total;

    // 썸네일에 이름표를 달고, 원본 크기를 기억해 둔다
    thumbs.forEach(function (t) {
      var tip = document.createElement('span');
      tip.className = 'dg-tip'; tip.setAttribute('aria-hidden', 'true');
      tip.textContent = t.getAttribute('data-caption');
      t.appendChild(tip);
      var img = t.querySelector('img');
      var setW = function () { t.setAttribute('data-w', img.naturalWidth || img.width); if (t === thumbs[now]) front.style.setProperty('--w', t.getAttribute('data-w') + 'px'); };
      if (img.complete) setW(); else img.addEventListener('load', setW);
    });

    // ── 큰 사진 바꾸기(크로스페이드)
    function show(i) {
      i = (i + total) % total;            // 끝에서 처음으로 이어진다
      if (i === now) { restart(); return; }
      now = i;
      var t = thumbs[now];
      back.style.setProperty('--w', (t.getAttribute('data-w') || 240) + 'px');
      back.alt = t.getAttribute('data-alt');
      var swap = function () {
        back.classList.add('is-shown'); back.removeAttribute('aria-hidden');
        front.classList.remove('is-shown'); front.alt = ''; front.setAttribute('aria-hidden', 'true');
        var tmp = front; front = back; back = tmp;
      };
      if (back.getAttribute('src') === t.getAttribute('data-src') && back.complete) swap();
      else { back.onload = function () { back.onload = null; swap(); }; back.src = t.getAttribute('data-src'); }
      thumbs.forEach(function (b, k) {
        if (k === now) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      document.getElementById('dg-now').textContent = now + 1;
      document.getElementById('dg-title').textContent = t.getAttribute('data-caption');
      restart();
    }

    // ── 자동 넘김과 진행 막대
    function paused() { return userPaused || hoverPause || document.hidden; }
    function tick() {
      var p = Math.min(1, (Date.now() - startedAt) / DELAY);
      fill.style.transform = 'scaleX(' + p + ')';
      if (p < 1) raf = requestAnimationFrame(tick);
    }
    function restart() {
      clearTimeout(timer); cancelAnimationFrame(raf);
      fill.style.transform = 'scaleX(0)';
      if (paused()) return;
      startedAt = Date.now();
      raf = requestAnimationFrame(tick);
      timer = setTimeout(function () { show(now + 1); }, DELAY);
    }
    function syncPlay() {
      playBtn.setAttribute('aria-pressed', String(userPaused));
      playBtn.setAttribute('aria-label', userPaused ? '자동 넘김 켜기' : '자동 넘김 멈추기');
    }
    playBtn.addEventListener('click', function () { userPaused = !userPaused; syncPlay(); restart(); });
    syncPlay();
    root.addEventListener('mouseenter', function () { hoverPause = true; restart(); });
    root.addEventListener('mouseleave', function () { hoverPause = false; restart(); });
    root.addEventListener('focusin', function () { hoverPause = true; restart(); });
    root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) { hoverPause = false; restart(); } });
    document.addEventListener('visibilitychange', restart);

    // ── 고르기: 썸네일 누르기, 왼쪽·오른쪽 화살표, Home·End
    thumbs.forEach(function (t, k) { t.addEventListener('click', function () { show(k); }); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(now + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); show(now - 1); }
      else if (e.key === 'Home') { e.preventDefault(); show(0); }
      else if (e.key === 'End') { e.preventDefault(); show(total - 1); }
    });

    // 큰 사진을 손가락으로 좌우로 밀어 넘기기 (위아래는 페이지 스크롤)
    var sx = null, sy = 0;
    stage.addEventListener('pointerdown', function (e) { if (e.target.closest('.dg-ctl')) return; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener('pointerup', function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) show(dx < 0 ? now + 1 : now - 1);
    });
    stage.addEventListener('pointercancel', function () { sx = null; });

    // ── 독 확대: 커서에서 가까운 썸네일일수록 크게, 스프링으로 따라간다
    if (fine && !reduce) {
      var cs = getComputedStyle(root);
      var BASE = parseFloat(cs.getPropertyValue('--thumb')) || 60;
      var MAX = parseFloat(cs.getPropertyValue('--thumb-max')) || 104;
      var RANGE = 170;                    // 이 거리(px) 안의 썸네일만 커진다
      var STIFF = 0.16, DAMP = 0.72;      // 스프링 세기와 감쇠
      var size = thumbs.map(function () { return BASE; });
      var vel = thumbs.map(function () { return 0; });
      var target = thumbs.map(function () { return BASE; });
      var mouseX = null, springRaf = 0;

      function centers() {
        return thumbs.map(function (t) { var r = t.getBoundingClientRect(); return r.left + r.width / 2; });
      }
      function aim() {
        var c = mouseX === null ? null : centers();
        thumbs.forEach(function (t, k) {
          if (c === null) { target[k] = BASE; return; }
          var d = Math.min(1, Math.abs(mouseX - c[k]) / RANGE);
          target[k] = BASE + (MAX - BASE) * (Math.cos(d * Math.PI) + 1) / 2;
        });
      }
      function step() {
        aim();
        var moving = false;
        thumbs.forEach(function (t, k) {
          vel[k] = vel[k] * DAMP + (target[k] - size[k]) * STIFF;
          size[k] += vel[k];
          if (Math.abs(vel[k]) > 0.05 || Math.abs(target[k] - size[k]) > 0.05) moving = true;
          else { size[k] = target[k]; vel[k] = 0; }
          t.style.width = t.style.height = size[k].toFixed(2) + 'px';
        });
        springRaf = moving ? requestAnimationFrame(step) : 0;
      }
      function kick() { if (!springRaf) springRaf = requestAnimationFrame(step); }
      dock.addEventListener('pointermove', function (e) { mouseX = e.clientX; kick(); });
      dock.addEventListener('pointerleave', function () { mouseX = null; kick(); });
    }

    front.style.setProperty('--w', '161px');
    restart();
  })();

  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // 견적 요청 폼
  var form = document.getElementById('quote-form');
  if (!form) return;
  var status = document.getElementById('form-status');
  var btn = form.querySelector('button[type="submit"]');
  var dateInput = document.getElementById('f-date');
  if (dateInput) {
    var t = new Date();
    t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
    dateInput.min = t.toISOString().slice(0, 10);
  }

  function say(msg, isError) {
    status.textContent = msg;
    status.classList.toggle('is-error', !!isError);
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = form.elements.name;
    var contact = form.elements.contact;
    var consent = document.getElementById('f-consent');
    [name, contact].forEach(function (el) { el.removeAttribute('aria-invalid'); });

    if (!name.value.trim()) { name.setAttribute('aria-invalid', 'true'); name.focus(); return say('이름을 적어 주세요.', true); }
    if (!contact.value.trim()) { contact.setAttribute('aria-invalid', 'true'); contact.focus(); return say('연락처를 적어 주세요.', true); }
    if (!consent.checked) { consent.focus(); return say('개인정보 수집·이용에 동의해 주세요.', true); }

    var data = {
      name: name.value.trim(),
      contact: contact.value.trim(),
      wanted_date: form.elements.wanted_date.value || '',
      consent: consent.checked,
      website: form.elements.website.value
    };

    btn.disabled = true;
    say('보내는 중이에요…');
    fetch('/api/inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, body: j }; });
      })
      .then(function (res) {
        if (res.ok) {
          form.reset();
          say('견적 요청이 접수됐어요. 확인 후 연락드릴게요.');
        } else {
          say(res.body.error || '보내지 못했어요. 잠시 뒤 다시 시도하시거나 031-768-2370으로 전화 주세요.', true);
        }
      })
      .catch(function () {
        say('보내지 못했어요. 잠시 뒤 다시 시도하시거나 031-768-2370으로 전화 주세요.', true);
      })
      .then(function () { btn.disabled = false; });
  });
})();
