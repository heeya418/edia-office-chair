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

  // 세로 갤러리 + 전체 화면 보기
  (function gallery() {
    var root = document.getElementById('vgallery');
    if (!root) return;
    var items = Array.prototype.slice.call(root.querySelectorAll('.vg-item'));
    var total = items.length;
    var now = 0;
    var DELAY = 5000;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var userPaused = reduce;          // 움직임 줄이기 설정이면 처음부터 멈춤
    var hoverPause = false;
    var timer = null, startedAt = 0, raf = 0;
    var fill = document.getElementById('vg-progress-fill');
    var playBtn = document.getElementById('vg-play');
    var viewer = document.getElementById('viewer');
    var vImg = document.getElementById('viewer-img');

    document.getElementById('vg-total').textContent = total;
    document.getElementById('viewer-total').textContent = total;

    // 원본 크기를 기억해 두고, 그 이상으로 많이 키우지 않게 한다
    items.forEach(function (li) {
      var img = li.querySelector('img');
      var setW = function () { li.style.setProperty('--w', (img.naturalWidth || img.width) + 'px'); };
      if (img.complete) setW(); else img.addEventListener('load', setW);
    });

    function label(i) {
      var cap = items[i].getAttribute('data-caption');
      return (i + 1) + '번째 사진' + (i === now ? ' 크게 보기' : ' 보기') + ': ' + cap;
    }
    function show(i) {
      now = (i + total) % total;      // 끝에서 처음으로 이어진다
      items.forEach(function (li, k) {
        var on = k === now;
        li.classList.toggle('is-active', on);
        li.querySelector('.vg-hit').setAttribute('aria-label', label(k));
        if (on) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
      });
      document.getElementById('vg-now').textContent = now + 1;
      restart();
    }

    // 자동 넘김과 진행 막대
    function paused() { return userPaused || hoverPause || document.hidden || viewer.open; }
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
    function syncPlayBtn() {
      playBtn.setAttribute('aria-pressed', String(userPaused));
      playBtn.setAttribute('aria-label', userPaused ? '자동 넘김 켜기' : '자동 넘김 멈추기');
    }
    playBtn.addEventListener('click', function () { userPaused = !userPaused; syncPlayBtn(); restart(); });
    syncPlayBtn();

    root.addEventListener('mouseenter', function () { hoverPause = true; restart(); });
    root.addEventListener('mouseleave', function () { hoverPause = false; restart(); });
    root.addEventListener('focusin', function () { hoverPause = true; restart(); });
    root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) { hoverPause = false; restart(); } });
    document.addEventListener('visibilitychange', restart);

    document.getElementById('vg-prev').addEventListener('click', function () { show(now - 1); });
    document.getElementById('vg-next').addEventListener('click', function () { show(now + 1); });

    // 띠를 누르면 펼치고, 펼친 사진을 누르면 전체 화면으로
    items.forEach(function (li, k) {
      li.querySelector('.vg-hit').addEventListener('click', function () {
        if (dragged) return;
        if (k === now) openViewer(); else show(k);
      });
    });

    // 키보드: 위·아래(또는 왼·오른쪽) 화살표, Home·End
    root.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowRight') { e.preventDefault(); show(now + 1); }
      else if (k === 'ArrowUp' || k === 'ArrowLeft') { e.preventDefault(); show(now - 1); }
      else if (k === 'Home') { e.preventDefault(); show(0); }
      else if (k === 'End') { e.preventDefault(); show(total - 1); }
    });

    // 끌어서 넘기기. 마우스는 위로 끌면 다음, 아래로 끌면 이전.
    // 손가락은 위아래가 페이지 스크롤이라 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전.
    var startY = null, startX = 0, dragged = false, ptype = 'mouse';
    root.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.vg-bar')) return;
      startY = e.clientY; startX = e.clientX; ptype = e.pointerType; dragged = false;
    });
    root.addEventListener('pointermove', function (e) {
      if (startY === null) return;
      if (Math.abs(e.clientY - startY) > 8 || Math.abs(e.clientX - startX) > 8) dragged = true;
    });
    function endDrag(e) {
      if (startY === null) return;
      var dy = e.clientY - startY, dx = e.clientX - startX;
      startY = null;
      if (ptype === 'mouse') {
        if (Math.abs(dy) > 48) show(dy < 0 ? now + 1 : now - 1);
      } else if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
        show(dx < 0 ? now + 1 : now - 1);
      }
      setTimeout(function () { dragged = false; }, 0);
    }
    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', function () { startY = null; dragged = false; });
    root.addEventListener('dragstart', function (e) { e.preventDefault(); });

    // 전체 화면 보기
    function fillViewer() {
      var img = items[now].querySelector('img');
      vImg.src = img.getAttribute('src');
      vImg.alt = img.alt;
      vImg.style.setProperty('--w', (img.naturalWidth || img.width) + 'px');
      vImg.style.animation = 'none'; void vImg.offsetWidth; vImg.style.animation = '';
      document.getElementById('viewer-now').textContent = now + 1;
      document.getElementById('viewer-title').textContent = items[now].getAttribute('data-caption');
    }
    function openViewer() {
      fillViewer();
      if (typeof viewer.showModal === 'function') viewer.showModal(); else viewer.setAttribute('open', '');
      document.body.classList.add('viewer-open');
      restart();
    }
    function step(d) { now = (now + d + total) % total; show(now); fillViewer(); }
    document.getElementById('viewer-prev').addEventListener('click', function () { step(-1); });
    document.getElementById('viewer-next').addEventListener('click', function () { step(1); });
    document.getElementById('viewer-close').addEventListener('click', function () { viewer.close(); });
    viewer.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); step(-1); }
    });
    viewer.addEventListener('click', function (e) { if (e.target === viewer || e.target.classList.contains('viewer-stage')) viewer.close(); });
    viewer.addEventListener('close', function () {
      document.body.classList.remove('viewer-open');
      items[now].querySelector('.vg-hit').focus({ preventScroll: true });
      restart();
    });

    show(0);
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
