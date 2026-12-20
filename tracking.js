/**
 * 코지비트 중계 페이지 GA4 / GTM 이벤트 추적 스크립트
 * 측정 지표:
 * 1) 10초 이탈률 / 체류 여부 (engaged_10s, page_exit_stay)
 * 2) 행(섹션) 도달률 (section_view)
 * 3) CTA 1~4 클릭률 (cta_click)
 */
(function () {
  var cfg = window.TRACKING_CONFIG || {};
  var thresholdMs = cfg.ENGAGE_THRESHOLD_MS || 10000;
  var startTime = Date.now();
  var engaged10sSent = false;
  var exitSent = false;
  var seenSections = {};

  var isDebug = new URLSearchParams(window.location.search).get('debug') === '1';
  var debugLogs = [];

  function renderDebugPanel() {
    if (!isDebug) return;
    var panel = document.getElementById('tracking-debug-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'tracking-debug-panel';
      panel.style.cssText =
        'position:fixed;bottom:12px;right:12px;left:12px;max-width:460px;margin:0 auto;' +
        'background:rgba(17,24,39,0.94);color:#f9fafb;font-size:12px;border-radius:12px;' +
        'padding:12px;z-index:9999;max-height:220px;overflow-y:auto;font-family:monospace;';
      document.body.appendChild(panel);
    }
    panel.innerHTML =
      '<div style="font-weight:700;margin-bottom:6px;color:#93c5fd;">[DEBUG] GA4/GTM 이벤트 로그 (?debug=1)</div>' +
      debugLogs
        .slice(-8)
        .reverse()
        .map(function (item) {
          return '<div style="margin-bottom:4px;">• ' + item + '</div>';
        })
        .join('');
  }

  function sendEvent(eventName, params) {
    var payload = Object.assign({}, params, {
      page_path: window.location.pathname
    });

    // GA4 gtag 전송
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, payload);
    }

    // GTM dataLayer 전송
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: eventName }, payload));

    if (isDebug) {
      debugLogs.push(eventName + ' ' + JSON.stringify(payload));
      renderDebugPanel();
    }
  }

  // 1. 10초 체류 달성 이벤트 (10초 이탈률 계산용)
  setTimeout(function () {
    if (!engaged10sSent) {
      engaged10sSent = true;
      sendEvent('engaged_10s', {
        engaged_seconds: Math.round(thresholdMs / 1000)
      });
    }
  }, thresholdMs);

  // 이탈 시 총 체류 시간 & 10초 미만 이탈 여부 전송
  function handleExit() {
    if (exitSent) return;
    exitSent = true;
    var staySeconds = Math.round((Date.now() - startTime) / 1000);
    sendEvent('page_exit_stay', {
      stay_seconds: staySeconds,
      bounced_under_10s: staySeconds < thresholdMs / 1000,
      transport_type: 'beacon'
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') {
      handleExit();
    }
  });
  window.addEventListener('pagehide', handleExit);

  // 2. 행(섹션) 도달률 측정 (IntersectionObserver)
  var sections = document.querySelectorAll('[data-section]');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            var el = entry.target;
            var secId = el.getAttribute('data-section');
            var secName = el.getAttribute('data-section-name') || secId;
            if (!seenSections[secId]) {
              seenSections[secId] = true;
              sendEvent('section_view', {
                section_id: secId,
                section_name: secName
              });
            }
          }
        });
      },
      { threshold: 0.5 }
    );
    sections.forEach(function (sec) {
      observer.observe(sec);
    });
  }

  // 3. CTA 1~4 클릭률 측정
  var ctaButtons = document.querySelectorAll('[data-cta]');
  ctaButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var ctaId = btn.getAttribute('data-cta');
      var ctaLabel = btn.getAttribute('data-cta-label') || ctaId;
      var href = btn.getAttribute('href') || '';
      sendEvent('cta_click', {
        cta_id: ctaId,
        cta_label: ctaLabel,
        destination_url: href
      });
    });
  });

  if (isDebug) {
    renderDebugPanel();
  }
})();
