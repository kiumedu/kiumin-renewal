/* 홍보자료 게시판: board/posts.json 을 읽어 목록·글보기를 그림 */
(() => {
  const listEl = document.getElementById('board-list');
  const viewEl = document.getElementById('post-view');
  if (!listEl && !viewEl) return;
  const PER = 10;
  const q = new URLSearchParams(location.search);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const dot = d => (d || '').replace(/-/g, '.');
  const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + 'MB' : Math.max(1, Math.round(n / 1024)) + 'KB';
  const clip = s => (s ? '<i class="clip" aria-label="첨부파일 있음"></i>' : '');
  /* 조회수 = 옛 cafe24 조회수(views) + 새로 본 수(GoatCounter). GC 이름을 넣기 전엔 옛 숫자만 보임 */
  const GC = '';   // 예: 'kiumin' → https://kiumin.goatcounter.com
  const num = n => Number(n || 0).toLocaleString('ko-KR');
  const gcPath = id => '/board/' + id;
  const gcGet = id => GC ? fetch(`https://${GC}.goatcounter.com/counter/${encodeURIComponent(gcPath(id))}.json`).then(r => r.ok ? r.json() : { count: '0' }).then(j => parseInt(String(j.count || '0').replace(/[^0-9]/g, ''), 10) || 0).catch(() => 0) : Promise.resolve(0);
  const fillViews = () => document.querySelectorAll('[data-vw]').forEach(el => gcGet(el.dataset.vw).then(add => { el.textContent = num(+el.dataset.base + add); }));

  fetch('board/posts.json?v=' + Date.now()).then(r => r.json()).then(all => {
    all.sort((a, b) => b.id - a.id);
    if (listEl) list(all); else view(all);
  }).catch(() => {
    (listEl || viewEl).innerHTML = '<p class="board-empty">게시글을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>';
  });

  function list(all) {
    const word = (q.get('q') || '').trim();
    const input = document.getElementById('board-q');
    if (input) input.value = word;
    const strip = h => h.replace(/<[^>]+>/g, ' ');
    const rows = word ? all.filter(p => (p.title + ' ' + strip(p.body)).toLowerCase().includes(word.toLowerCase())) : all;
    const pages = Math.max(1, Math.ceil(rows.length / PER));
    const page = Math.min(pages, Math.max(1, parseInt(q.get('page') || '1', 10) || 1));
    const cnt = document.getElementById('board-count');
    if (cnt) cnt.textContent = word ? `"${word}" 검색 결과 ${rows.length}건` : `전체 ${rows.length}건`;
    listEl.innerHTML = rows.length ? rows.slice((page - 1) * PER, page * PER).map(p =>
      `<li><a href="community02_view.html?id=${p.id}"><span class="no">${p.id}</span><span class="tt">${esc(p.title)}${clip(p.files && p.files.length)}</span><span class="dt">${dot(p.date)}</span><span class="vw" aria-label="조회수"><b data-vw="${p.id}" data-base="${p.views || 0}">${num(p.views)}</b></span><span class="circ"><i class="chev"></i></span></a></li>`
    ).join('') : '<li class="board-empty">검색 결과가 없습니다.</li>';
    fillViews();
    const pg = document.getElementById('board-paging');
    if (pg) {
      const link = n => `community02.html?${word ? 'q=' + encodeURIComponent(word) + '&' : ''}page=${n}`;
      pg.innerHTML = pages < 2 ? '' : Array.from({ length: pages }, (_, i) => i + 1)
        .map(n => n === page ? `<b aria-current="page">${n}</b>` : `<a href="${link(n)}">${n}</a>`).join('');
    }
  }

  function view(all) {
    const id = parseInt(q.get('id'), 10);
    const k = all.findIndex(p => p.id === id);
    if (k < 0) { viewEl.innerHTML = '<p class="board-empty">없는 게시글입니다. <a href="community02.html">목록으로</a></p>'; return; }
    const p = all[k], newer = all[k - 1], older = all[k + 1];
    document.title = p.title + ' | 홍보자료 | (주)키움인';
    const files = (p.files || []).map(f => `<a href="${esc(f.path)}" download="${esc(f.name)}"><i class="dl"></i><span>${esc(f.name)}</span><small>${kb(f.size)}</small></a>`).join('');
    const nav = (lab, x) => x ? `<a href="community02_view.html?id=${x.id}"><b>${lab}</b><span>${esc(x.title)}</span><em>${dot(x.date)}</em></a>` : `<p><b>${lab}</b><span>${lab}이 없습니다.</span></p>`;
    viewEl.innerHTML = `
      <header class="post-head"><p class="eyebrow">PRESS &amp; NOTICE</p><h2>${esc(p.title)}</h2><p class="post-meta">${dot(p.date)} · 조회 <b data-vw="${p.id}" data-base="${p.views || 0}">${num(p.views)}</b></p></header>
      <div class="post-body">${p.body}</div>
      ${files ? `<div class="post-files"><b>첨부파일</b><div>${files}</div></div>` : ''}
      <nav class="post-nav" aria-label="이전글 다음글">${nav('이전글', older)}${nav('다음글', newer)}</nav>
      <div class="post-btns"><a class="btn-list" href="community02.html">목록으로</a></div>`;
    if (GC) {   // 이번 방문을 1회로 세고, 센 뒤 숫자를 다시 읽음
      const sc = document.createElement('script');
      sc.async = true; sc.src = '//gc.zgo.at/count.js'; sc.dataset.goatcounter = `https://${GC}.goatcounter.com/count`;
      sc.dataset.goatcounterSettings = JSON.stringify({ path: gcPath(p.id), title: p.title });
      sc.onload = () => setTimeout(fillViews, 1500); document.head.appendChild(sc);
    }
    fillViews();
    viewEl.querySelectorAll('.post-body a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
    viewEl.querySelectorAll('.kd-photos').forEach(slider);
  }

  /* 사진 묶음(.kd-photos): 블로그처럼 좌우로 넘겨 보기. 글 내용은 그대로 두고 화면에서만 붙임 */
  function slider(box) {
    const imgs = [...box.querySelectorAll(':scope > img')];
    if (imgs.length < 2) return;
    const track = document.createElement('div'); track.className = 'kd-track';
    imgs.forEach(im => { const f = document.createElement('div'); f.className = 'kd-slide'; f.appendChild(im); track.appendChild(f); });
    box.classList.add('kd-slider'); box.appendChild(track);
    const mk = (cls, lab, d) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-label', lab); b.onclick = () => go(cur + d); box.appendChild(b); return b; };
    const prev = mk('kd-prev', '이전 사진', -1), next = mk('kd-next', '다음 사진', 1);
    const cnt = document.createElement('span'); cnt.className = 'kd-count'; box.appendChild(cnt);
    let cur = 0;
    const go = i => { i = Math.max(0, Math.min(imgs.length - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); };
    const show = () => { cur = Math.round(track.scrollLeft / track.clientWidth); cnt.textContent = (cur + 1) + ' / ' + imgs.length; prev.disabled = cur === 0; next.disabled = cur === imgs.length - 1; };
    track.addEventListener('scroll', () => requestAnimationFrame(show), { passive: true });
    box.tabIndex = 0; box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1); });
    show();
  }
})();
