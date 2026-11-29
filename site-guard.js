/**
 * 站点守卫：统一处理公告与关闭访问
 * 用法：<script src="https://polytrack114514.github.io/site-guard.js" data-site="cloud2"></script>
 */
(function () {
  'use strict';

  var me = document.currentScript || document.querySelector('script[data-site]');
  var site = me && me.getAttribute('data-site');
  if (!site) return;

  var API = 'https://file-cloud-2.pages.dev';
  var VISIT_API = 'https://site-visits-c5d.pages.dev';
  var visitOnly = !!(me && me.hasAttribute('data-visit-only'));

  var SITE_LIST = [
    { label: '主页', hint: '站点总入口', url: 'https://polytrack114514.github.io/' },
    { label: '云盘 1', hint: 'storage · 文件浏览与上传', url: 'https://polytrack114514.github.io/storage/' },
    { label: '云盘 2', hint: 'cloud2 · 大文件分片上传', url: 'https://polytrack114514.github.io/cloud2/' },
    { label: '图床', hint: 'img · 图片上传与外链', url: 'https://polytrack114514.github.io/img/' },
    { label: '阅读器', hint: 'reader · 在线阅读文件', url: 'https://polytrack114514.github.io/reader/' },
    { label: '验证器', hint: 'totp · 动态验证码', url: 'https://polytrack114514.github.io/totp/' },
    { label: '状态页', hint: 'status · 服务可用性', url: 'https://polytrack114514.github.io/storage/status.html' }
  ];

  sendVisit();
  initPalette();
  if (visitOnly) return;

  var root = document.documentElement;
  root.classList.add('sg-pending');

  var css = document.createElement('style');
  css.id = 'sg-style';
  css.textContent = [
    'html.sg-pending body{visibility:hidden}',
    'body.sg-lock{overflow:hidden!important}',
    'html.sg-closed body{overflow:hidden!important}',
    'html.sg-closed body > *:not(#sg-closed){display:none!important}',
    '#sg-ann-mask{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;',
    'padding:20px;background:rgba(6,9,16,.68);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}',
    '#sg-ann-box{width:100%;max-width:440px;background:#161a22;border:1px solid #2a303c;border-radius:14px;',
    'padding:22px 22px 18px;color:#e8eaef;box-shadow:0 30px 80px -20px rgba(0,0,0,.8);',
    'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}',
    '#sg-ann-site{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#8b93a3;margin-bottom:6px}',
    '#sg-ann-title{font-size:16px;font-weight:650;margin:0 0 10px}',
    '#sg-ann-body{font-size:13.5px;line-height:1.8;color:#c9cfdb;white-space:pre-wrap;word-break:break-word;',
    'max-height:50vh;overflow:auto}',
    '#sg-ann-ok{margin-top:18px;width:100%;border:1px solid #3a4152;background:#1d222c;color:#e8eaef;',
    'border-radius:10px;padding:9px 14px;font:inherit;font-size:13px;cursor:pointer;transition:border-color .16s,background .16s}',
    '#sg-ann-ok:hover{border-color:#4f8cff;background:#202634}',
    'html[data-theme="light"] #sg-ann-box{background:#fff;border-color:#dfe3ec;color:#1b2030;',
    'box-shadow:0 24px 60px -24px rgba(20,30,60,.3)}',
    'html[data-theme="light"] #sg-ann-body{color:#4a5468}',
    'html[data-theme="light"] #sg-ann-ok{background:#f1f3f9;border-color:#c7cedb;color:#1b2030}',
    '#sg-closed{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;',
    'padding:24px;background:#0d0f14;color:#e8eaef;text-align:center;',
    'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}',
    '#sg-closed .box{max-width:420px}',
    '#sg-closed svg{width:46px;height:46px;stroke:#f0626b;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}',
    '#sg-closed h2{font-size:17px;line-height:1.55;margin:16px 0 8px;font-weight:650}',
    '#sg-closed p{color:#8b93a3;font-size:12.5px;margin:0 0 20px}',
    '#sg-closed a{display:inline-flex;align-items:center;justify-content:center;padding:8px 16px;border-radius:10px;',
    'border:1px solid #3a4152;background:#1d222c;color:#e8eaef;text-decoration:none;font-size:13px}',
    '#sg-closed a:hover{border-color:#4f8cff}',
    'html[data-theme="light"] #sg-closed{background:#f2f4f8;color:#1b2030}',
    'html[data-theme="light"] #sg-closed p{color:#66708a}',
    'html[data-theme="light"] #sg-closed a{background:#fff;border-color:#c7cedb;color:#1b2030}'
  ].join('');
  (document.head || root).appendChild(css);

  function sendVisit() {
    getClientGeo(function (geo) {
      var payload = { site: site, path: location.pathname };
      if (geo) payload.geo = geo;
      try {
        fetch(VISIT_API + '/visit', {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
          body: JSON.stringify(payload),
          keepalive: true,
          credentials: 'omit'
        }).catch(function () {});
      } catch (e) {}
    });
  }

  function getClientGeo(cb) {
    var KEY = 'sg_geo_v1';
    try {
      var cached = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (cached && cached.city && Date.now() - cached.t < 3600000) {
        cb({ city: cached.city, region: cached.region, country: cached.country });
        return;
      }
    } catch (e) {}

    var done = false;
    function finish(geo) {
      if (done) return;
      done = true;
      if (geo && geo.city) {
        try {
          sessionStorage.setItem(KEY, JSON.stringify({
            city: geo.city, region: geo.region, country: geo.country, t: Date.now()
          }));
        } catch (e) {}
      }
      cb(geo || null);
    }

    var timer = setTimeout(function () { finish(null); }, 2500);
    try {
      fetch('https://ipinfo.io/json', { cache: 'no-store' })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (d) {
          clearTimeout(timer);
          if (d && d.city) {
            finish({
              city: String(d.city),
              region: String(d.region || ''),
              country: String(d.country || '')
            });
          } else {
            finish(null);
          }
        })
        .catch(function () {
          clearTimeout(timer);
          finish(null);
        });
    } catch (e) {
      clearTimeout(timer);
      finish(null);
    }
  }

  function whenBody(fn) {
    if (document.body) fn();
    else document.addEventListener('DOMContentLoaded', fn, { once: true });
  }

  /* ---------- 全站命令面板（Ctrl / Cmd + K） ---------- */
  function initPalette() {
    if (window.__sgPaletteReady) return;
    window.__sgPaletteReady = true;

    var css = document.createElement('style');
    css.textContent = [
      '#sg-cmd-mask{position:fixed;inset:0;z-index:2147482000;display:flex;align-items:flex-start;justify-content:center;',
      'padding:12vh 16px 16px;background:rgba(6,9,16,.55);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);',
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif}',
      '#sg-cmd-mask[hidden]{display:none!important}',
      '#sg-cmd{width:100%;max-width:560px;background:#161a22;border:1px solid #2a303c;border-radius:14px;overflow:hidden;',
      'color:#e8eaef;box-shadow:0 30px 80px -20px rgba(0,0,0,.8)}',
      '#sg-cmd .bar{display:flex;align-items:center;gap:9px;padding:13px 14px;border-bottom:1px solid #2a303c}',
      '#sg-cmd .bar svg{width:16px;height:16px;stroke:#8b93a3;fill:none;stroke-width:1.8;stroke-linecap:round;flex:none}',
      '#sg-cmd input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:inherit;font:inherit;font-size:14px}',
      '#sg-cmd input::placeholder{color:#8b93a3}',
      '#sg-cmd kbd{flex:none;font:11px ui-monospace,Menlo,Consolas,monospace;color:#8b93a3;border:1px solid #2a303c;border-radius:5px;padding:2px 6px}',
      '#sg-cmd-list{max-height:52vh;overflow:auto;padding:6px}',
      '.sg-cmd-item{display:flex;align-items:center;justify-content:space-between;gap:14px;width:100%;text-align:left;',
      'background:transparent;border:0;border-radius:9px;padding:10px 12px;color:#e8eaef;font:inherit;font-size:13px;cursor:pointer}',
      '.sg-cmd-item .h{color:#8b93a3;font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:55%}',
      '.sg-cmd-item.on{background:#1d222c}',
      '.sg-cmd-item.on .h{color:#c9cfdb}',
      '#sg-cmd .empty{padding:20px;text-align:center;color:#8b93a3;font-size:12.5px}',
      '#sg-cmd .foot{padding:8px 14px;border-top:1px solid #2a303c;color:#8b93a3;font-size:11px}',
      'html[data-theme="light"] #sg-cmd{background:#fff;border-color:#dfe3ec;color:#1b2030}',
      'html[data-theme="light"] #sg-cmd .bar,html[data-theme="light"] #sg-cmd .foot{border-color:#e6eaf2}',
      'html[data-theme="light"] #sg-cmd input::placeholder,html[data-theme="light"] .sg-cmd-item .h{color:#66708a}',
      'html[data-theme="light"] .sg-cmd-item{color:#1b2030}',
      'html[data-theme="light"] .sg-cmd-item.on{background:#f1f3f9}',
      '@media(max-width:560px){#sg-cmd-mask{padding:8vh 10px 10px}#sg-cmd-list{max-height:60vh}}'
    ].join('');
    (document.head || document.documentElement).appendChild(css);

    var mask = document.createElement('div');
    mask.id = 'sg-cmd-mask';
    mask.hidden = true;
    mask.innerHTML =
      '<div id="sg-cmd" role="dialog" aria-modal="true" aria-label="命令面板">' +
        '<div class="bar">' +
          '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
          '<input id="sg-cmd-input" type="text" placeholder="搜索页面或操作…" autocomplete="off" spellcheck="false" />' +
          '<kbd>Esc</kbd>' +
        '</div>' +
        '<div id="sg-cmd-list"></div>' +
        '<div class="foot">↑ ↓ 选择 · Enter 打开 · Ctrl / Cmd + K 随时呼出</div>' +
      '</div>';

    var input, listEl, items = [], active = 0;

    function esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
      });
    }

    function build() {
      var cur = location.href.split(/[?#]/)[0];
      var list = SITE_LIST.map(function (s) {
        return {
          label: s.label,
          hint: (cur === s.url || cur === s.url.replace(/\/$/, '')) ? '当前页面' : s.hint,
          run: function () { location.href = s.url; }
        };
      });
      list.push({
        label: '切换主题', hint: '亮色 / 暗色',
        run: function () {
          var b = document.querySelector('#themeBtn, #btnTheme');
          if (b) b.click();
        }
      });
      list.push({
        label: '复制当前链接', hint: location.href,
        run: function () {
          var url = location.href;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).catch(function () {});
          }
        }
      });
      list.push({
        label: '回到顶部', hint: '滚动到页面顶部',
        run: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); }
      });
      if (site !== 'totp') {
        var fi = document.querySelector('#fileInput, #uploadInput');
        if (fi) {
          list.push({
            label: '上传文件', hint: '直接打开文件选择器',
            run: function () { fi.click(); }
          });
        }
      }
      var extra = window.SG_COMMANDS;
      if (Array.isArray(extra)) {
        extra.forEach(function (c) {
          if (c && c.label && typeof c.run === 'function') list.push(c);
        });
      }
      return list;
    }

    function draw() {
      var q = input.value.trim().toLowerCase();
      var shown = items.filter(function (c) {
        return !q || (c.label + ' ' + (c.hint || '')).toLowerCase().indexOf(q) >= 0;
      });
      if (active >= shown.length) active = Math.max(0, shown.length - 1);
      if (!shown.length) {
        listEl.__shown = [];
        listEl.innerHTML = '<div class="empty">没有匹配的页面或操作</div>';
        return;
      }
      listEl.innerHTML = shown.map(function (c, i) {
        return '<button type="button" class="sg-cmd-item' + (i === active ? ' on' : '') + '" data-i="' + i + '">' +
          '<span>' + esc(c.label) + '</span><span class="h">' + esc(c.hint || '') + '</span></button>';
      }).join('');
      var on = listEl.querySelector('.sg-cmd-item.on');
      if (on) on.scrollIntoView({ block: 'nearest' });
      listEl.__shown = shown;
    }

    function open() {
      if (!input) return;
      if (document.documentElement.classList.contains('sg-closed')) return;
      mask.hidden = false;
      input.value = '';
      active = 0;
      items = build();
      draw();
      input.focus();
    }

    function close() {
      mask.hidden = true;
    }

    function runAt(i) {
      var shown = listEl.__shown || [];
      var c = shown[i];
      if (!c) return;
      close();
      try { c.run(); } catch (e) {}
    }

    mask.addEventListener('click', function (e) {
      if (e.target === mask) { close(); return; }
      var b = e.target.closest('.sg-cmd-item');
      if (b) runAt(parseInt(b.getAttribute('data-i'), 10));
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        if (mask.hidden) open(); else close();
        return;
      }
      if (mask.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); active += 1; if (active >= (listEl.__shown || []).length) active = 0; draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); active -= 1; if (active < 0) active = Math.max(0, (listEl.__shown || []).length - 1); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); runAt(active); }
    });

    whenBody(function () {
      document.body.appendChild(mask);
      input = mask.querySelector('#sg-cmd-input');
      listEl = mask.querySelector('#sg-cmd-list');
      input.addEventListener('input', function () { active = 0; draw(); });
    });

    window.SG_paletteOpen = open;
  }

  function release() {
    root.classList.remove('sg-pending');
  }

  function showAnnouncement(text, name) {
    whenBody(function () {
      var mask = document.createElement('div');
      mask.id = 'sg-ann-mask';
      mask.innerHTML =
        '<div id="sg-ann-box" role="dialog" aria-modal="true">' +
          '<div id="sg-ann-site"></div>' +
          '<div id="sg-ann-title">公告</div>' +
          '<div id="sg-ann-body"></div>' +
          '<button id="sg-ann-ok" type="button">我知道了</button>' +
        '</div>';
      mask.querySelector('#sg-ann-site').textContent = name || site;
      mask.querySelector('#sg-ann-body').textContent = text;
      document.body.appendChild(mask);
      document.body.classList.add('sg-lock');

      var btn = mask.querySelector('#sg-ann-ok');
      function close() {
        if (mask.parentNode) mask.parentNode.removeChild(mask);
        document.body.classList.remove('sg-lock');
        document.removeEventListener('keydown', onKey);
      }
      function onKey(e) {
        if (e.key === 'Escape') close();
      }
      btn.addEventListener('click', close);
      document.addEventListener('keydown', onKey);
      btn.focus();
    });
  }

  function showClosed(name) {
    root.classList.add('sg-closed');
    whenBody(function () {
      var el = document.createElement('div');
      el.id = 'sg-closed';
      el.innerHTML =
        '<div class="box">' +
          '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2"/>' +
          '<path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>' +
          '<h2>该网页正在处于关闭访问状态中，不可访问</h2>' +
          '<p></p>' +
          '<a href="https://polytrack114514.github.io/">返回主页</a>' +
        '</div>';
      el.querySelector('p').textContent = (name || site) + ' 暂时关闭，请稍后再试。';
      document.body.appendChild(el);
      release();
    });
  }

  var timer = setTimeout(release, 6000);
  fetch(API + '/site-config?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (cfg) {
      clearTimeout(timer);
      var info = cfg && cfg.sites && cfg.sites[site];
      if (info && info.closed) {
        showClosed(info.name);
        return;
      }
      if (info && info.announcement && String(info.announcement).trim()) {
        showAnnouncement(String(info.announcement), info.name);
      }
      release();
    })
    .catch(function () {
      clearTimeout(timer);
      release();
    });
})();
