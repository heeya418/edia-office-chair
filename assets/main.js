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
