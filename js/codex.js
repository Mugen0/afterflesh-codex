/* ==========================================================================
   AFTERFLESH // 《借壳纪元》设定集网站 · 公共交互引擎
   Zero external dependencies · Works over file:// and http://
   ========================================================================== */

(function () {
  'use strict';

  const VOLUMES = [
    { href: 'index.html', num: '00', label: '总览' },
    { href: 'vol-01-science.html', num: '01', label: '科学编年' },
    { href: 'vol-02-geopolitics.html', num: '02', label: '地缘经济' },
    { href: 'vol-03-culture.html', num: '03', label: '人文风物' },
    { href: 'vol-04-proxies.html', num: '04', label: '义体技能' },
    { href: 'vol-05-enemies.html', num: '05', label: '机械宿敌' },
    { href: 'vol-06-weapons.html', num: '06', label: '军械武器' },
    { href: 'vol-07-maps.html', num: '07', label: '地理地图' },
    { href: 'vol-08-mechanics.html', num: '08', label: '搜打撤战役' },
    { href: 'gallery.html', num: 'ARC', label: '图录辞典' }
  ];

  function currentPage() {
    const p = window.location.pathname.split('/').pop();
    return p && p.length ? p : 'index.html';
  }

  /* 1. Inject Persistent Header & Progress Bar */
  function initChrome() {
    const progress = document.createElement('div');
    progress.className = 'reading-progress';
    document.body.prepend(progress);

    window.addEventListener('scroll', () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      progress.style.width = pct.toFixed(2) + '%';
    }, { passive: true });

    const active = currentPage();
    const header = document.getElementById('codex-header');
    if (header) {
      const links = VOLUMES.map(v => {
        const cls = v.href === active ? 'active' : '';
        return `<a href="${v.href}" class="${cls}"><span class="nav-num">${v.num}</span>${v.label}</a>`;
      }).join('');

      header.className = 'codex-header';
      header.innerHTML = `
        <a href="index.html" class="brand-lockup" aria-label="返回借壳纪元总览">
          <div class="brand-mark"></div>
          <div class="brand-text">
            <span class="brand-title">AFTERFLESH // 2064</span>
            <span class="brand-sub">借壳纪元 · 视觉与设计设定集</span>
          </div>
        </a>
        <nav class="codex-nav" id="codex-nav" aria-label="设定集分卷导航">${links}</nav>
        <div class="header-actions">
          <button type="button" class="icon-btn" id="theme-toggle" title="切换深色博物馆 / 陶瓷骨白印本模式">
            <span id="theme-label">CERAMIC</span>
          </button>
          <button type="button" class="icon-btn menu-toggle" id="menu-toggle" aria-expanded="false">MENU</button>
        </div>
      `;

      const nav = document.getElementById('codex-nav');
      const menuBtn = document.getElementById('menu-toggle');
      if (menuBtn && nav) {
        menuBtn.addEventListener('click', () => {
          const open = nav.classList.toggle('open');
          menuBtn.setAttribute('aria-expanded', String(open));
        });
      }
    }

    const footer = document.getElementById('codex-footer');
    if (footer) {
      footer.className = 'codex-footer';
      footer.innerHTML = `
        <div class="codex-footer-inner">
          <div>
            <strong>《借壳纪元 · AFTERFLESH》×《极斗先锋 · VANGUARD CLASH》</strong> · MASTER CANON v3.1 (2064 AD)
          </div>
          <div style="font-family: var(--font-mono); font-size: 0.72rem; letter-spacing: 0.08em;">
            SHELLED 11.54B · FLESHBORN 1.78B · ZERO PSEUDO-PHYSICS · ARCHIVAL MONOGRAPH EDITION
          </div>
        </div>
      `;
    }
  }

  /* 2. Dual Theme Persistence (Graphite Museum vs Ceramic Archival Print) */
  function initTheme() {
    const saved = localStorage.getItem('afterflesh_theme') || 'graphite';
    applyTheme(saved);
    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.addEventListener('click', () => {
        const next = document.documentElement.getAttribute('data-theme') === 'ceramic' ? 'graphite' : 'ceramic';
        applyTheme(next);
        localStorage.setItem('afterflesh_theme', next);
      });
    }
  }

  function applyTheme(mode) {
    const lbl = document.getElementById('theme-label');
    if (mode === 'ceramic') {
      document.documentElement.setAttribute('data-theme', 'ceramic');
      if (lbl) lbl.textContent = 'GRAPHITE';
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (lbl) lbl.textContent = 'CERAMIC';
    }
  }

  /* 3. Sticky TOC ScrollSpy */
  function initScrollSpy() {
    const links = Array.from(document.querySelectorAll('.toc-list a[href^="#"]'));
    if (!links.length) return;
    const targets = links
      .map(a => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = '#' + entry.target.id;
          links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === id));
        }
      });
    }, { rootMargin: '-20% 0px -65% 0px', threshold: 0.01 });

    targets.forEach(t => observer.observe(t));
  }

  /* 4. Universal Filter & Search Engine */
  function initFilters() {
    document.querySelectorAll('[data-filter-group]').forEach(group => {
      const groupId = group.getAttribute('data-filter-group');
      const items = Array.from(document.querySelectorAll(`[data-filter-target="${groupId}"] [data-tags]`));
      const buttons = Array.from(group.querySelectorAll('[data-filter]'));
      const search = group.querySelector('[data-search]');
      let activeTag = 'all';

      function apply() {
        const q = search ? search.value.trim().toLowerCase() : '';
        let visibleCount = 0;
        items.forEach(el => {
          const tags = (el.getAttribute('data-tags') || '').toLowerCase();
          const text = el.textContent.toLowerCase();
          const tagOk = activeTag === 'all' || tags.split(/\s+/).includes(activeTag);
          const qOk = !q || text.includes(q);
          const show = tagOk && qOk;
          el.classList.toggle('hidden', !show);
          if (show) visibleCount++;
        });
        const counter = document.querySelector(`[data-count-for="${groupId}"]`);
        if (counter) counter.textContent = `${visibleCount} / ${items.length}`;
      }

      buttons.forEach(btn => {
        btn.addEventListener('click', () => {
          activeTag = btn.getAttribute('data-filter').toLowerCase();
          buttons.forEach(b => b.classList.toggle('active', b === btn));
          apply();
        });
      });

      if (search) {
        search.addEventListener('input', apply);
      }
      apply();
    });
  }

  /* 5. Universal Interactive Tab Panels */
  function initTabs() {
    document.querySelectorAll('[data-tabs]').forEach(container => {
      const buttons = Array.from(container.querySelectorAll('[data-tab-btn]'));
      const panels = Array.from(container.querySelectorAll('[data-tab-panel]'));
      buttons.forEach(btn => {
        btn.addEventListener('click', () => {
          const key = btn.getAttribute('data-tab-btn');
          buttons.forEach(b => b.classList.toggle('active', b === btn));
          panels.forEach(p => p.classList.toggle('hidden', p.getAttribute('data-tab-panel') !== key));
        });
      });
    });
  }

  /* 6. Museum Artbook Lightbox */
  function initLightbox() {
    const modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.id = 'codex-lightbox';
    modal.innerHTML = `
      <button type="button" class="lightbox-close" id="lightbox-close">ESC · CLOSE</button>
      <div class="lightbox-stage" id="lightbox-stage"></div>
      <div class="lightbox-bar">
        <div id="lightbox-caption"></div>
        <div id="lightbox-meta" style="font-family:var(--font-mono);font-size:0.74rem;color:var(--accent-lime);"></div>
      </div>
    `;
    document.body.appendChild(modal);

    const stage = document.getElementById('lightbox-stage');
    const cap = document.getElementById('lightbox-caption');
    const meta = document.getElementById('lightbox-meta');
    const closeBtn = document.getElementById('lightbox-close');

    function close() {
      modal.classList.remove('open');
      stage.innerHTML = '';
      document.body.style.overflow = '';
    }

    closeBtn.addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

    document.querySelectorAll('.plate-media img, [data-zoomable]').forEach(img => {
      img.addEventListener('click', () => {
        const clone = document.createElement('img');
        clone.src = img.src;
        clone.alt = img.alt || '';
        stage.innerHTML = '';
        stage.appendChild(clone);
        const frame = img.closest('.plate-frame');
        const capEl = frame ? frame.querySelector('.plate-caption') : null;
        cap.textContent = img.getAttribute('data-caption') || (capEl ? capEl.textContent.trim() : img.alt || '');
        meta.textContent = img.getAttribute('data-meta') || 'ARCHIVAL PLATE · FULL VIEW';
        modal.classList.add('open');
        document.body.style.overflow = 'hidden';
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initChrome();
    initTheme();
    initScrollSpy();
    initFilters();
    initTabs();
    initLightbox();
  });
})();
