/**
 * 코지비트 중계 페이지 GA4 / GTM 이벤트 추적
 *
 * 보내는 이벤트
 *  - engaged_10s      : 10초 이상 머묾 (10초 이탈률 계산용)
 *  - page_exit_stay   : 나갈 때 머문 시간, 10초 미만 이탈 여부, 마지막으로 본 행
 *  - section_view     : 각 행(row_00 ~ row_10)이 화면에 절반 이상 보였을 때 1회
 *  - scroll_depth     : 25 / 50 / 75 / 100% 스크롤 도달 시 1회
 *  - cta_click        : CTA 1~4, 구매 영역, 하단 고정 바, 겔패드 버튼 클릭 (보고 있던 행 포함)
 *  - fold_open        : 행 10 접는 칸 펼침
 *
 * ?debug=1 을 붙이면 화면 아래에 이벤트 로그가 보입니다.
 */
(function () {
  var cfg = window.TRACKING_CONFIG || {};
  var thresholdMs = cfg.ENGAGE_THRESHOLD_MS || 10000;
  var params = new URLSearchParams(window.location.search);
  var isDebug = params.get('debug') === '1';
  var variant = params.get('variant') || cfg.PAGE_VERSION || 'default';
  var startTime = Date.now();
  var engagedSent = false;
  var exitSent = false;
  var seen = {};
  var depthSent = {};
  var currentSection = 'row_00';
  var logs = [];

  // ---- 디버그 패널 ----
  function render() {
    if (!isDebug) return;
    var panel = document.getElementById('tracking-debug-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'tracking-debug-panel';
      panel.style.cssText =
        'position:fixed;bottom:84px;left:12px;right:12px;max-width:460px;margin:0 auto;' +
        'background:rgba(17,24,39,0.94);color:#f9fafb;font-size:12px;border-radius:12px;' +
        'padding:12px;z-index:9999;max-height:220px;overflow-y:auto;font-family:monospace;';
      document.body.appendChild(panel);
    }
    panel.innerHTML =
      '<div style="font-weight:700;margin-bottom:6px;color:#93c5fd;">[DEBUG] GA4/GTM 이벤트 로그</div>' +
      logs.slice(-10).reverse().map(function (t) { return '<div style="margin-bottom:4px;">• ' + t + '</div>'; }).join('');
  }

  function send(name, extra) {
    var payload = Object.assign({ page_path: window.location.pathname, page_variant: variant }, extra);
    if (typeof window.gtag === 'function') window.gtag('event', name, payload);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: name }, payload));
    if (isDebug) { logs.push(name + ' ' + JSON.stringify(extra || {})); render(); }
  }

  // ---- 구매 버튼 주소 (현재 페이지의 UTM을 그대로 이어 붙임) ----
  function buildBuyUrl(ctaId) {
    var base = cfg.PRODUCT_URL || '#';
    if (base === '#') return base;
    try {
      var url = new URL(base);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (k) {
        var v = params.get(k);
        if (v && !url.searchParams.has(k)) url.searchParams.set(k, v);
      });
      url.searchParams.set('from_cta', ctaId);
      return url.toString();
    } catch (e) {
      return base;
    }
  }
  document.querySelectorAll('.js-buy').forEach(function (a) {
    a.setAttribute('href', buildBuyUrl(a.getAttribute('data-cta')));
    a.setAttribute('rel', 'noopener');
  });

  // ---- 10초 체류 / 이탈 ----
  setTimeout(function () {
    if (!engagedSent) { engagedSent = true; send('engaged_10s', { engaged_seconds: Math.round(thresholdMs / 1000) }); }
  }, thresholdMs);

  function onExit() {
    if (exitSent) return;
    exitSent = true;
    var sec = Math.round((Date.now() - startTime) / 1000);
    send('page_exit_stay', {
      stay_seconds: sec,
      bounced_under_10s: sec < thresholdMs / 1000,
      last_section: currentSection,
      transport_type: 'beacon'
    });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') onExit(); });
  window.addEventListener('pagehide', onExit);

  // ---- 행 도달 ----
  var sections = document.querySelectorAll('[data-section]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var id = el.getAttribute('data-section');
        currentSection = id;
        if (!seen[id]) {
          seen[id] = true;
          send('section_view', { section_id: id, section_name: el.getAttribute('data-section-name') || id });
        }
      });
    }, { threshold: 0.35 });
    sections.forEach(function (s) { io.observe(s); });
  }

  // ---- 스크롤 깊이 ----
  function onScroll() {
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    if (max <= 0) return;
    var pct = Math.round((window.scrollY / max) * 100);
    [25, 50, 75, 100].forEach(function (d) {
      if (pct >= d && !depthSent[d]) { depthSent[d] = true; send('scroll_depth', { percent: d }); }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---- CTA 클릭 ----
  document.querySelectorAll('[data-cta]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      send('cta_click', {
        cta_id: btn.getAttribute('data-cta'),
        cta_label: btn.getAttribute('data-cta-label') || '',
        current_section: currentSection,
        destination_url: btn.getAttribute('href') || ''
      });
    });
  });

  // ---- 접는 칸 펼침 ----
  document.querySelectorAll('details[data-fold]').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) send('fold_open', { fold_id: d.getAttribute('data-fold') });
    });
  });

  render();
})();
