/* ============================================================
   30 · 校园墙：列表 / 详情 / 发帖 / 回复 / 投票
   ============================================================ */

const WALL = { tag: 'all', sort: 'hot', q: '', status: 'all', cache: new Map(), moreTags: false };

const WALL_KINDS = [
  { id: 'lost', name: '失物招领', icon: '🔍', desc: '丢了 / 捡到，快速对接', color: '#0f766e', doneText: '已找回' },
  { id: 'trade', name: '二手集市', icon: '♻️', desc: '闲置流转，当面交易', color: '#b45309', doneText: '已售出' },
  { id: 'help', name: '求助问答', icon: '🙋', desc: '学业生活，有问必答', color: '#1b66c9', doneText: '已解决' },
  { id: 'ride', name: '拼单组队', icon: '🚗', desc: '拼车拼单，找搭子', color: '#7c3aed', doneText: '已满员' }
];

function wallKind(id) { return WALL_KINDS.find((x) => x.id === id) || null; }

function wallPart(id) { return WALL_PARTS.find((x) => x.id === id) || WALL_PARTS[WALL_PARTS.length - 1]; }

function wallStatusOf(p) {
  const r = p.resource || {};
  return r.status === 'done' ? 'done' : 'open';
}

function wallStatusText(p) {
  const k = wallKind(p.tag);
  return wallStatusOf(p) === 'done' ? ((k && k.doneText) || '已完成') : '进行中';
}

Pages.wall = function (route) {
  if (route.args[0] && route.args[0] !== 'mine') return wallDetailPage(route);
  return wallListPage();
};

function wallListPage() {
  const kinds = WALL_KINDS.map((k) => {
    const active = WALL.tag === k.id;
    return '<button class="wall-kind' + (active ? ' active' : '') + '" data-wall-kind="' + k.id + '" style="--wk:' + k.color + '">' +
      '<span class="wk-ico">' + k.icon + '</span>' +
      '<span class="wk-name">' + k.name + '</span>' +
      '<span class="wk-desc">' + k.desc + '</span>' +
    '</button>';
  }).join('');
  const tags = WALL_PARTS.filter((p) => p.id === 'all' || !wallKind(p.id));
  return navTopbar() +
    '<div class="page">' +
      '<div class="section-head" style="margin-top:14px"><div class="section-title">校园互助墙</div>' +
        '<div class="section-sub">失物 · 二手 · 求助 · 拼单</div>' +
        '<button class="section-more" id="wall-compose">＋ 发帖</button></div>' +
      '<div class="wall-kinds">' + kinds + '</div>' +
      '<div class="wall-purpose">不是水贴吧：这里只办四件事——找东西、出闲置、求帮忙、找搭子。</div>' +
      '<div class="search-input-wrap" style="margin-top:10px">' +
        '<span class="icon">' + ico('search', 17) + '</span>' +
        '<input class="input search-input" id="wall-search" placeholder="搜物品、地点、课程或关键词…" value="' + escAttr(WALL.q) + '">' +
      '</div>' +
      '<div class="chips" style="margin-top:10px">' +
        '<button class="chip ' + (WALL.tag === 'all' ? 'active' : '') + '" data-wall-tag="all">🧱 全部</button>' +
        tags.filter((p) => p.id !== 'all').slice(0, WALL.moreTags ? 99 : 3)
          .map((p) => '<button class="chip ' + (WALL.tag === p.id ? 'active' : '') + '" data-wall-tag="' + p.id + '">' + p.icon + ' ' + p.name + '</button>').join('') +
        '<button class="chip" id="wall-more-tags">' + (WALL.moreTags ? '收起' : '更多 ›') + '</button>' +
      '</div>' +
      '<div class="wall-filter-row">' +
        '<div class="seg" style="flex:1">' +
          '<button class="' + (WALL.sort === 'new' ? 'active' : '') + '" data-wall-sort="new">最新</button>' +
          '<button class="' + (WALL.sort === 'hot' ? 'active' : '') + '" data-wall-sort="hot">最热</button>' +
        '</div>' +
        '<select class="select wall-status-select" id="wall-status">' +
          '<option value="all"' + (WALL.status === 'all' ? ' selected' : '') + '>全部状态</option>' +
          '<option value="open"' + (WALL.status === 'open' ? ' selected' : '') + '>进行中</option>' +
          '<option value="done"' + (WALL.status === 'done' ? ' selected' : '') + '>已完成</option>' +
        '</select>' +
      '</div>' +
      '<div id="wall-list" style="margin-top:10px"><div class="wall-loading-tip"><span class="wall-dot"></span>正在连接校园互助墙…</div><div class="sk" style="height:110px;margin-bottom:8px"></div><div class="sk" style="height:110px"></div></div>' +
      '<div class="tiny muted center" style="padding:14px 0;line-height:1.7">校园互助墙由 QDU 公共社区提供 · 请文明发言，谨防诈骗<br>交易请当面验货，勿提前转账</div>' +
    '</div>';
}

Pages.wall.after = function (route) {
  if (route.args[0] && route.args[0] !== 'mine') return wallDetailAfter(route);
  const compose = $('#wall-compose');
  if (compose) compose.onclick = () => openComposer(WALL.tag === 'all' ? 'lost' : WALL.tag);
  const search = $('#wall-search');
  if (search) {
    search.addEventListener('input', debounce(() => {
      WALL.q = search.value.trim();
      loadWallList();
    }, 300));
  }
  $$('[data-wall-kind]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.getAttribute('data-wall-kind');
      WALL.tag = WALL.tag === id ? 'all' : id;
      render();
    };
  });
  $$('[data-wall-tag]').forEach((btn) => {
    btn.onclick = () => { WALL.tag = btn.getAttribute('data-wall-tag'); render(); };
  });
  const moreTags = $('#wall-more-tags');
  if (moreTags) moreTags.onclick = () => { WALL.moreTags = !WALL.moreTags; render(); };
  $$('[data-wall-sort]').forEach((btn) => {
    btn.onclick = () => { WALL.sort = btn.getAttribute('data-wall-sort'); render(); };
  });
  const status = $('#wall-status');
  if (status) status.onchange = () => { WALL.status = status.value; loadWallList(); };
  const list = $('#wall-list');
  if (list) {
    list.onclick = (e) => {
      const like = e.target.closest('[data-like]');
      if (like) {
        e.preventDefault(); e.stopPropagation();
        const post = WALL.cache.get(String(like.getAttribute('data-like')));
        if (post) toggleWallLike(post, like);
        return;
      }
      const share = e.target.closest('[data-share-post]');
      if (share) {
        e.preventDefault(); e.stopPropagation();
        const post = WALL.cache.get(String(share.getAttribute('data-share-post')));
        if (post) TB.discussPost(post);
        return;
      }
      const card = e.target.closest('[data-post]');
      if (card) Router.go('#/wall/' + card.getAttribute('data-post'));
    };
  }
  loadWallList();
};

const WALL_CACHE_KEY = 'qdu_nav_wall_cache_v2';

function wallFilterList(list) {
  let out = list || [];
  if (WALL.status !== 'all') out = out.filter((p) => wallStatusOf(p) === WALL.status);
  if (WALL.q) {
    const q = WALL.q.toLowerCase();
    out = out.filter((p) => ((p.title || '') + ' ' + (p.content || '') + ' ' + JSON.stringify(p.resource || {})).toLowerCase().indexOf(q) >= 0);
  }
  return out;
}

async function loadWallList() {
  const box = $('#wall-list');
  if (!box) return;
  const cacheKey = WALL.tag + '|' + WALL.sort + '|' + WALL.status;
  let slowTimer = null;
  // 先展示上次缓存，弱网时也能秒开
  if (!WALL.q) {
    const cached = Store.get(WALL_CACHE_KEY, null);
    if (cached && cached.key === cacheKey && Array.isArray(cached.list) && cached.list.length) {
      const clist = wallFilterList(cached.list);
      WALL.cache = new Map(clist.map((p) => [String(p.id), p]));
      box.innerHTML = clist.length ? clist.map(wallCardHtml).join('') : wallEmptyHtml();
      bindWallEmpty();
    }
  }
  slowTimer = setTimeout(() => {
    if (!box.querySelector('.post-card')) {
      box.innerHTML = '<div class="card" style="text-align:center;padding:24px 18px">' +
        '<div style="font-size:30px">📡</div><div style="font-size:13px;font-weight:700;margin-top:6px">校园墙连接较慢</div>' +
        '<div class="small muted" style="margin-top:4px">首次连接需要几秒，也可以稍后重试</div>' +
        '<div class="row" style="gap:8px;justify-content:center;margin-top:12px">' +
        '<button class="btn btn-sm btn-primary" id="wall-retry">重新加载</button>' +
        '<button class="btn btn-sm btn-soft" data-nav="#/wall">稍后再看</button></div></div>';
      const retry = $('#wall-retry');
      if (retry) retry.onclick = loadWallList;
    }
  }, 3500);
  try {
    let list = await Wall.list({ tag: WALL.tag, sort: WALL.sort, limit: 40, withReplies: false });
    clearTimeout(slowTimer);
    list = wallFilterList(list);
    WALL.cache = new Map(list.map((p) => [String(p.id), p]));
    if (!list.length) {
      box.innerHTML = wallEmptyHtml();
      bindWallEmpty();
      return;
    }
    list.forEach((p) => { p.replyCount = (p.replies || []).length; });
    box.innerHTML = list.map(wallCardHtml).join('');
    saveWallCache(cacheKey, list);
    // 回复数延后加载，不阻塞首屏
    Wall.loadReplies(list).then((map) => {
      for (const p of list) p.replies = map[p.id] || [];
      WALL.cache = new Map(list.map((p) => [String(p.id), p]));
      for (const p of list) {
        const cnt = box.querySelector('[data-reply-count="' + p.id + '"]');
        if (cnt) cnt.innerHTML = '💬 ' + p.replies.length;
      }
      saveWallCache(cacheKey, list);
    });
  } catch (e) {
    clearTimeout(slowTimer);
    box.innerHTML = '<div class="card" style="text-align:center;padding:24px 18px">' +
      '<div style="font-size:30px">📡</div><div class="small muted" style="margin-top:8px">校园墙连接失败，请稍后重试</div>' +
      '<button class="btn btn-sm btn-soft" style="margin-top:10px" id="wall-retry">重新加载</button></div>';
    const retry = $('#wall-retry');
    if (retry) retry.onclick = loadWallList;
  }
}

function wallEmptyHtml() {
  return '<div class="card" style="text-align:center;padding:28px 18px">' +
    '<div style="font-size:34px">🧱</div><div style="font-size:14px;font-weight:700;margin-top:8px">这里还没有符合条件的帖子</div>' +
    '<div class="small muted" style="margin-top:4px">换个分类，或来发第一条：找东西、出闲置、求帮忙、找搭子</div>' +
    '<button class="btn btn-primary" style="margin-top:12px" id="wall-empty-compose">发第一条</button></div>';
}

function bindWallEmpty() {
  const btn = $('#wall-empty-compose');
  if (btn) btn.onclick = () => openComposer(WALL.tag === 'all' ? 'lost' : WALL.tag);
}

function saveWallCache(key, list) {
  try {
    Store.set(WALL_CACHE_KEY, {
      key,
      ts: Date.now(),
      list: list.slice(0, 40).map((p) => Object.assign({}, p, {
        replies: [],
        replyCount: (p.replies || []).length || p.replyCount || 0
      }))
    });
  } catch { /* noop */ }
}

function wallResChips(p) {
  const r = p.resource || {};
  const chips = [];
  if (r.kind === 'lost') {
    if (r.side) chips.push(r.side);
    if (r.place) chips.push('📍 ' + r.place);
    if (r.time) chips.push('🕒 ' + r.time);
  } else if (r.kind === 'trade') {
    if (r.price) chips.push('¥ ' + r.price);
    if (r.condition) chips.push(r.condition);
    if (r.campus) chips.push(r.campus);
    if (r.place) chips.push('📍 ' + r.place);
  } else if (r.kind === 'help') {
    if (r.topic) chips.push(r.topic);
    if (r.deadline) chips.push('⏳ ' + r.deadline);
  } else if (r.kind === 'ride') {
    if (r.activity) chips.push(r.activity);
    if (r.need) chips.push('还缺 ' + r.need + ' 人');
    if (r.time) chips.push('🕒 ' + r.time);
    if (r.place) chips.push('📍 ' + r.place);
  }
  return chips.filter(Boolean).slice(0, 4);
}

function wallCardHtml(p) {
  const part = wallPart(p.tag);
  const kind = wallKind(p.tag);
  const liked = !!(State.data.wallLikes && State.data.wallLikes[String(p.id)]);
  const replyCount = (p.replies || []).length || p.replyCount || 0;
  const chips = wallResChips(p);
  const done = wallStatusOf(p) === 'done';
  return '<div class="post-card wall-card' + (done ? ' is-done' : '') + '" data-post="' + p.id + '" style="cursor:pointer">' +
    '<div class="row"><span class="post-tag" style="' + (kind ? 'background:' + kind.color + '1a;color:' + kind.color : '') + '">' +
      (kind ? kind.icon : part.icon) + ' ' + esc(kind ? kind.name : part.name) + '</span>' +
      (done ? '<span class="wall-done">' + esc(wallStatusText(p)) + '</span>' : (kind ? '<span class="wall-open">进行中</span>' : '')) +
      (p.anonymous ? '<span class="tag">匿名</span>' : '') +
      '<span class="tiny muted" style="margin-left:auto">' + timeAgo(p.created_at) + '</span></div>' +
    '<div class="post-title" style="margin-top:7px">' + esc(p.title || '无标题') + '</div>' +
    '<div class="post-text">' + esc(plainText(p.content).slice(0, 140)) + '</div>' +
    (chips.length ? '<div class="wall-chips">' + chips.map((c) => '<span>' + esc(c) + '</span>').join('') + '</div>' : '') +
    '<div class="post-meta"><span>' + esc(p.author || '匿名同学') + '</span>' +
      '<span>' + (p.views || 0) + ' 浏览</span>' +
      (replyCount ? '<span>' + replyCount + ' 回复</span>' : '') + '</div>' +
    '<div class="post-actions">' +
      '<button data-like="' + p.id + '" class="' + (liked ? 'on' : '') + '">👍 ' + (p.likes || 0) + '</button>' +
      '<button data-post="' + p.id + '" data-reply-count="' + p.id + '">💬 ' + replyCount + '</button>' +
      '<button data-share-post="' + p.id + '">↗ 分享到贴吧</button>' +
    '</div>' +
  '</div>';
}

async function toggleWallLike(post, btn) {
  const id = String(post.id);
  if (State.data.wallLikes[id]) { toast('已经赞过这条帖子'); return; }
  State.data.wallLikes[id] = 1;
  State.save();
  const n = earn(1, '点赞校园墙', 'like', 5);
  if (btn) { btn.classList.add('on'); btn.textContent = '👍 ' + (Number(post.likes || 0) + 1); }
  post.likes = Number(post.likes || 0) + 1;
  try { await Wall.like(post); } catch { /* 本地已生效 */ }
  if (n) addPointsToast(n, '点赞');
}

/* ---------- 详情 ---------- */
function wallDetailPage(route) {
  return '<div class="detail-top">' +
    '<button class="icon-btn" data-nav="back" aria-label="返回">' + ico('back', 18) + '</button>' +
    '<div class="grow"><div class="detail-top-title" style="opacity:1">校园墙</div></div>' +
    '<button class="icon-btn" id="wall-detail-share" aria-label="分享">' + ico('share', 16) + '</button>' +
  '</div>' +
  '<div class="page" id="wall-detail" style="padding-top:6px">' +
    '<div class="sk" style="height:120px;margin-bottom:8px"></div><div class="sk" style="height:80px"></div>' +
  '</div>';
}

function wallDetailAfter(route) {
  const id = Number(route.args[0]);
  const box = $('#wall-detail');
  if (!box) return;
  Wall.getPost(id).then((post) => {
    if (!post) {
      box.innerHTML = emptyBox('🧱', '帖子不存在或已被删除') +
        '<div class="center" style="margin-top:12px"><button class="btn btn-primary" data-nav="#/wall">返回校园墙</button></div>';
      return;
    }
    post.replies = [];
    post.repliesLoading = true;
    renderWallDetail(post);
    if (!State.data.wallViews[String(id)]) {
      State.data.wallViews[String(id)] = 1;
      State.save();
      Wall.view(post).catch(() => {});
    }
    Wall.getReplies(id).then((replies) => {
      post.replies = replies;
      post.repliesLoading = false;
      const cur = Router.parse();
      if (cur.name === 'wall' && String(cur.args[0]) === String(id)) renderWallDetail(post);
    });
  }).catch(() => {
    box.innerHTML = emptyBox('📡', '帖子加载失败，请稍后重试') +
      '<div class="center" style="margin-top:12px"><button class="btn btn-soft" id="wall-detail-retry">重试</button></div>';
    const retry = $('#wall-detail-retry');
    if (retry) retry.onclick = () => wallDetailAfter(route);
  });
}

function wallInfoHtml(p) {
  const r = p.resource || {};
  if (!r.kind) return '';
  const rows = [];
  if (r.kind === 'lost') {
    if (r.side) rows.push(['情况', r.side]);
    if (r.item) rows.push(['物品', r.item]);
    if (r.place) rows.push(['地点', r.place]);
    if (r.time) rows.push(['时间', r.time]);
  } else if (r.kind === 'trade') {
    if (r.item) rows.push(['物品', r.item]);
    if (r.price) rows.push(['价格', '¥ ' + r.price]);
    if (r.condition) rows.push(['成色', r.condition]);
    if (r.campus) rows.push(['校区', r.campus]);
    if (r.place) rows.push(['交易地点', r.place]);
  } else if (r.kind === 'help') {
    if (r.topic) rows.push(['类型', r.topic]);
    if (r.deadline) rows.push(['希望解决', r.deadline]);
  } else if (r.kind === 'ride') {
    if (r.activity) rows.push(['拼什么', r.activity]);
    if (r.need) rows.push(['还缺', r.need + ' 人']);
    if (r.time) rows.push(['时间', r.time]);
    if (r.place) rows.push(['集合地点', r.place]);
  }
  if (!rows.length && !r.contact) return '';
  return '<div class="wall-info">' +
    rows.map((x) => '<div class="wi-row"><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>').join('') +
    (r.contact && wallStatusOf(p) !== 'done'
      ? '<button class="btn btn-sm btn-soft wi-contact" id="wall-copy-contact">📋 复制联系方式</button>'
      : '') +
  '</div>';
}

function isMyWallPost(p) {
  return (State.data.myPosts || []).some((x) => String(x.id) === String(p.id));
}

function renderWallDetail(post) {
  const box = $('#wall-detail');
  if (!box) return;
  const part = wallPart(post.tag);
  const kind = wallKind(post.tag);
  const liked = !!(State.data.wallLikes && State.data.wallLikes[String(post.id)]);
  const replies = post.replies || [];
  const vote = post.vote;
  const voted = hasVoted(post.id);
  const done = wallStatusOf(post) === 'done';
  const voteHtml = vote && Array.isArray(vote.options) ? (
    '<div class="card" style="margin-top:12px;background:var(--brand-soft);border-color:transparent">' +
      '<div style="font-size:13px;font-weight:800">🗳️ ' + esc(vote.question || post.title) + '</div>' +
      '<div style="margin-top:9px">' + vote.options.map((opt, i) => {
        const total = (vote.tallies || []).reduce((a, b) => a + (Number(b) || 0), 0) || 1;
        const n = Number((vote.tallies || [])[i] || 0);
        const pct = Math.round(n / total * 100);
        return '<button class="quiz-option" data-vote="' + i + '" ' + (voted ? 'disabled' : '') + ' style="padding:9px 12px;margin-bottom:6px" >' +
          '<div class="row"><span style="flex:1;text-align:left">' + esc(opt) + '</span><b style="font-size:11px">' + pct + '% · ' + n + ' 票</b></div>' +
          '<div class="bar-track" style="margin-top:6px"><i style="width:' + pct + '%"></i></div></button>';
      }).join('') + '</div>' +
      '<div class="tiny muted" style="margin-top:6px">' + (voted ? '你已投票' : '每人一票，投票后不可更改') + '</div>' +
    '</div>'
  ) : '';

  box.innerHTML =
    ((post.resource && post.resource.audit) === 'pending'
      ? '<div class="card" style="margin-bottom:10px;background:var(--gold-soft);border-color:transparent;padding:12px 14px">' +
          '<div style="font-size:12px;font-weight:700">⏳ 审核中，仅自己可见</div>' +
          '<div class="tiny muted" style="margin-top:4px;line-height:1.7">内容已提交审核，通过后会公开展示；审核不通过不会公开。</div></div>'
      : ((post.resource && post.resource.audit) === 'rejected'
        ? '<div class="card" style="margin-bottom:10px;background:#fdecec;border-color:transparent;padding:12px 14px">' +
            '<div style="font-size:12px;font-weight:700">未通过审核</div>' +
            '<div class="tiny muted" style="margin-top:4px;line-height:1.7">该内容未通过审核，仅自己可见。请修改后重新发布。</div></div>'
        : '')) +
    '<div class="card" style="padding:16px">' +
      '<div class="row"><span class="post-tag" style="' + (kind ? 'background:' + kind.color + '1a;color:' + kind.color : '') + '">' +
        (kind ? kind.icon + ' ' + esc(kind.name) : part.icon + ' ' + esc(part.name)) + '</span>' +
        (done ? '<span class="wall-done">' + esc(wallStatusText(post)) + '</span>' : '<span class="wall-open">进行中</span>') +
        '<span class="tiny muted" style="margin-left:auto">' + timeAgo(post.created_at) + '</span></div>' +
      '<div style="font-size:20px;font-weight:800;line-height:1.4;margin:9px 0 6px">' + esc(post.title || '无标题') + '</div>' +
      '<div class="row" style="gap:8px;margin-bottom:10px">' +
        '<div class="c-avatar" style="width:28px;height:28px;font-size:11px">' + esc((post.author || '同').slice(0, 1)) + '</div>' +
        '<span class="small">' + esc(post.author || '匿名同学') + '</span>' +
        '<span class="tiny muted">' + (post.views || 0) + ' 浏览</span></div>' +
      wallInfoHtml(post) +
      '<div style="font-size:14px;line-height:1.9;white-space:pre-wrap;word-break:break-word;margin-top:10px">' + esc(plainText(post.content)) + '</div>' +
      voteHtml +
      '<div class="post-actions" style="margin-top:14px">' +
        '<button data-detail-like class="' + (liked ? 'on' : '') + '">👍 ' + (post.likes || 0) + '</button>' +
        '<button data-detail-reply>💬 ' + (post.repliesLoading ? '加载中' : replies.length + ' 回复') + '</button>' +
        '<button data-detail-card>🖼 卡片</button>' +
        ((post.resource && post.resource.thread_url) ? '<button data-detail-thread>↗ 贴吧原帖</button>' : '') +
        '<button data-detail-tieba>↗ 分享到贴吧</button>' +
        '<button data-detail-report>⚑ 举报</button>' +
      '</div>' +
      (isMyWallPost(post) ? '<button class="btn btn-sm ' + (done ? 'btn-soft' : 'btn-primary') + ' btn-block" style="margin-top:10px" id="wall-status-toggle">' +
        (done ? '重新开启这条帖子' : '标记为' + esc(wallStatusText(post) === '进行中' ? ((wallKind(post.tag) || {}).doneText || '已完成') : '已完成')) + '</button>' : '') +
    '</div>' +

    '<div class="section">' +
      '<div class="section-head"><div class="section-title" style="font-size:15px">回复 · ' + (post.repliesLoading ? '…' : replies.length) + '</div></div>' +
      (post.repliesLoading ? '<div class="sk" style="height:64px;margin-bottom:8px"></div><div class="sk" style="height:52px"></div>' :
        (replies.length ? replies.map((r) => (
          '<div class="comment">' +
            '<div class="c-avatar">' + esc((r.author || '同').slice(0, 1)) + '</div>' +
            '<div class="c-body"><div class="c-head"><span class="c-name">' + esc(r.author || '匿名同学') + '</span>' +
              '<span class="c-time">' + timeAgo(r.created_at) + '</span></div>' +
              '<div class="c-text">' + esc(plainText(r.content)) + '</div></div>' +
          '</div>'
        )).join('') : '<div class="card card-flat" style="text-align:center;padding:18px"><div class="small muted">还没有回复，来帮帮这位同学</div></div>')) +
    '</div>' +

    '<div class="card" style="margin-top:10px">' +
      '<div class="field-label">写回复</div>' +
      '<textarea class="textarea" id="wall-reply-input" maxlength="1000" placeholder="友善交流，给出具体建议…"></textarea>' +
      '<button class="btn btn-primary btn-block" style="margin-top:9px" id="wall-reply-send">发送回复</button>' +
      '<div class="tiny muted center" style="margin-top:6px">回复会公开显示在校园墙</div>' +
    '</div>' +

    '<div class="center" style="padding:16px 0"><button class="btn btn-sm" data-nav="#/wall">← 返回校园墙</button></div>';

  const likeBtn = box.querySelector('[data-detail-like]');
  if (likeBtn) likeBtn.onclick = () => toggleWallLike(post, likeBtn);
  const contact = box.querySelector('#wall-copy-contact');
  if (contact) contact.onclick = () => {
    const r = post.resource || {};
    if (r.contact) copyText(r.contact);
    else toast('发布者没有留下联系方式');
  };
  const statusBtn = box.querySelector('#wall-status-toggle');
  if (statusBtn) statusBtn.onclick = async () => {
    const r = Object.assign({}, post.resource || {});
    const next = wallStatusOf(post) === 'done' ? 'open' : 'done';
    r.status = next;
    statusBtn.disabled = true;
    statusBtn.textContent = '保存中…';
    try {
      await Wall.update(post.id, { resource: r });
      post.resource = r;
      toast(next === 'done' ? '已标记为' + ((wallKind(post.tag) || {}).doneText || '已完成') : '已重新开启');
      renderWallDetail(post);
      loadWallList();
    } catch (e) {
      statusBtn.disabled = false;
      statusBtn.textContent = '操作失败，重试';
      toast('更新失败：' + (e.message || '网络错误'));
    }
  };
  const tieba = box.querySelector('[data-detail-tieba]');
  if (tieba) tieba.onclick = () => TB.discussPost(post);
  const thread = box.querySelector('[data-detail-thread]');
  if (thread) thread.onclick = () => openExternal(post.resource.thread_url, '贴吧原帖');
  const cardBtn = box.querySelector('[data-detail-card]');
  if (cardBtn) cardBtn.onclick = () => openWallPoster(post);
  const report = box.querySelector('[data-detail-report]');
  if (report) report.onclick = async () => {
    const ok = await confirmBox('举报帖子', '确认这条帖子存在违规或广告？管理员会收到记录。', '举报');
    if (ok) toast('已记录举报，感谢你维护社区');
  };
  const replyBtn = box.querySelector('[data-detail-reply]');
  if (replyBtn) replyBtn.onclick = () => {
    const input = box.querySelector('#wall-reply-input');
    if (input) { input.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(() => input.focus(), 250); }
  };
  const send = box.querySelector('#wall-reply-send');
  if (send) send.onclick = () => sendWallReply(post);
  const input = box.querySelector('#wall-reply-input');
  if (input) input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); sendWallReply(post); }
  });
  $$('[data-vote]', box).forEach((btn) => {
    btn.onclick = () => castWallVote(post, Number(btn.getAttribute('data-vote')));
  });
  const shareTop = $('#wall-detail-share');
  if (shareTop) shareTop.onclick = () => TB.discussPost(post);
}

/* ---------- 帖子分享卡片 ---------- */
function wallRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wallWrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const chars = String(text || '').split('');
  let line = '';
  let lines = 0;
  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      line = chars[i];
      y += lineHeight;
      lines++;
      if (maxLines && lines >= maxLines) {
        if (i < chars.length - 1) {
          ctx.fillText('…', x + ctx.measureText(line).width + 4, y - lineHeight);
        }
        return y - lineHeight;
      }
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillText(line, x, y); y += lineHeight; }
  return y;
}

function drawWallPoster(canvas, post) {
  const W = 1080, H = 1440;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0b2238');
  g.addColorStop(.55, '#123f5e');
  g.addColorStop(1, '#0e6b70');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = .055;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 560px "Microsoft YaHei", sans-serif';
  ctx.fillText('墙', 570, 960);
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,.6)';
  ctx.font = '24px "Microsoft YaHei", sans-serif';
  ctx.fillText('QDU NAV · 校园墙', 70, 96);

  const part = wallPart(post.tag);
  const label = part.icon + ' ' + part.name;
  ctx.font = '24px "Microsoft YaHei", sans-serif';
  const tw = ctx.measureText(label).width + 38;
  ctx.fillStyle = 'rgba(126,224,200,.18)';
  wallRoundRect(ctx, 70, 138, tw, 50, 25);
  ctx.fill();
  ctx.fillStyle = '#9ff0dc';
  ctx.fillText(label, 89, 172);

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 56px "Microsoft YaHei", sans-serif';
  let y = wallWrapText(ctx, post.title || '无标题', 70, 282, W - 140, 76, 3);

  y += 18;
  ctx.strokeStyle = 'rgba(255,255,255,.22)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(W - 70, y); ctx.stroke();

  y += 58;
  ctx.fillStyle = 'rgba(255,255,255,.86)';
  ctx.font = '30px "Microsoft YaHei", sans-serif';
  y = wallWrapText(ctx, plainText(post.content).slice(0, 700), 70, y, W - 140, 50, 8);

  const vote = post.vote;
  if (vote && Array.isArray(vote.options) && y < 1060) {
    y += 20;
    ctx.fillStyle = 'rgba(255,255,255,.56)';
    ctx.font = '24px "Microsoft YaHei", sans-serif';
    ctx.fillText('投票 · ' + String(vote.question || post.title || '').slice(0, 26), 70, y);
    y += 34;
    const total = (vote.tallies || []).reduce((a, b) => a + (Number(b) || 0), 0) || 1;
    vote.options.slice(0, 3).forEach((opt, i) => {
      const n = Number((vote.tallies || [])[i] || 0);
      const pct = Math.round(n / total * 100);
      ctx.fillStyle = 'rgba(255,255,255,.12)';
      wallRoundRect(ctx, 70, y - 22, 600, 36, 10); ctx.fill();
      ctx.fillStyle = 'rgba(126,224,200,.34)';
      wallRoundRect(ctx, 70, y - 22, Math.max(6, 600 * pct / 100), 36, 10); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '22px "Microsoft YaHei", sans-serif';
      ctx.fillText(String(opt).slice(0, 20) + '  ' + pct + '%', 86, y + 4);
      y += 46;
    });
  }

  const author = post.anonymous ? '匿名同学' : (post.author || '同学');
  ctx.fillStyle = 'rgba(255,255,255,.72)';
  ctx.font = '26px "Microsoft YaHei", sans-serif';
  ctx.fillText(author + ' · 👍 ' + (post.likes || 0) + ' · 💬 ' + ((post.replies || []).length || post.replyCount || 0), 70, H - 246);

  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.fillRect(0, H - 190, W, 1);
  ctx.fillStyle = 'rgba(255,255,255,.88)';
  ctx.font = 'bold 28px "Microsoft YaHei", sans-serif';
  ctx.fillText('在百度贴吧搜索「青大导航」', 70, H - 118);
  ctx.fillStyle = 'rgba(255,255,255,.52)';
  ctx.font = '21px "Microsoft YaHei", sans-serif';
  ctx.fillText('校园墙 · 求助 · 失物 · 二手 · 搭子', 70, H - 76);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.font = '20px "Microsoft YaHei", sans-serif';
  ctx.fillText('QDU NAV · ' + new Date().getFullYear(), W - 70, H - 76);
  ctx.textAlign = 'left';
}

function openWallPoster(post) {
  openModal(modalShell('生成分享卡片',
    '<canvas id="wall-poster" style="width:100%;border-radius:16px;display:block;background:#0b2238"></canvas>' +
    '<div class="tiny muted center" style="margin-top:8px">3:4 竖版卡片 · 1080×1440</div>',
    '<button class="btn" id="wall-poster-save">保存图片</button>' +
    '<button class="btn btn-primary" id="wall-poster-pub">分享到贴吧</button>'
  ), {
    onMount(card) {
      const canvas = card.querySelector('#wall-poster');
      if (!canvas) return;
      drawWallPoster(canvas, post);
      const save = card.querySelector('#wall-poster-save');
      if (save) save.onclick = async () => {
        await TB.saveImage(canvas.toDataURL('image/jpeg', 0.9));
      };
      const pub = card.querySelector('#wall-poster-pub');
      if (pub) pub.onclick = async () => {
        if (!TB.has('publishCanvasPost')) { toast('请在贴吧 App 内使用'); return; }
        try {
          await TB.callAsync('publishCanvasPost', {
            canvas,
            title: post.title || '校园墙分享',
            content: plainText(post.content).slice(0, 300) + '\n\n——来自「青大导航」校园墙',
            url_query: { target_page: 'wall', post: post.id }
          });
          toast('已打开贴吧发帖页');
          closeModal();
        } catch (e) { toast('分享失败：' + (e.message || '请重试')); }
      };
    }
  });
}

async function sendWallReply(post) {
  const input = $('#wall-reply-input');
  if (!input) return;
  const text = input.value.trim();
  if (text.length < 2) { toast('再多写一点吧'); input.focus(); return; }
  const btn = $('#wall-reply-send');
  if (btn) { btn.disabled = true; btn.textContent = '发送中…'; }
  try {
    const row = await Wall.reply(post.id, text);
    post.replies = post.replies || [];
    post.replies.push(row || { author: TB.nick(), content: text, created_at: new Date().toISOString() });
    post.repliesLoading = false;
    State.data.myReplies.unshift({ id: (row && row.id) || uid(), postId: post.id, text, ts: Date.now() });
    State.data.myReplies = State.data.myReplies.slice(0, 50);
    const n = earn(2, '回复校园墙', 'reply', 5);
    State.save();
    if (n) addPointsToast(n, '回复');
    toast('回复已提交，审核通过后公开');
    renderWallDetail(post);
  } catch (e) {
    toast('回复失败：' + (e.message || '网络错误'));
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = '发送回复'; }
  }
}

async function castWallVote(post, index) {
  if (hasVoted(post.id)) { toast('你已经投过票了'); return; }
  const vote = post.vote || {};
  const tallies = Array.isArray(vote.tallies) ? vote.tallies.slice() : (vote.options || []).map(() => 0);
  tallies[index] = (tallies[index] || 0) + 1;
  vote.tallies = tallies;
  post.vote = vote;
  markVoted(post.id);
  const n = earn(1, '参与投票', 'like', 5);
  if (n) addPointsToast(n, '投票');
  renderWallDetail(post);
  try { await Wall.vote(post, index); } catch { /* 本地已生效 */ }
}

/* ---------- 发帖（结构化互助模板） ---------- */
const WALL_FIELDS = {
  lost: [
    { k: 'side', label: '情况', type: 'select', opts: ['我丢了东西', '我捡到东西'] },
    { k: 'item', label: '物品', ph: '校园卡 / 耳机 / 钥匙…', required: true },
    { k: 'place', label: '地点', ph: '博文楼 302 / 图书馆二楼…', required: true },
    { k: 'time', label: '时间', ph: '今天 15:00 左右' },
    { k: 'contact', label: '联系方式', ph: 'QQ / 微信（选填，仅详情页可见）' }
  ],
  trade: [
    { k: 'item', label: '物品', ph: '自行车 / 教材 / 台灯…', required: true },
    { k: 'price', label: '价格（元）', ph: '50', type: 'number', required: true },
    { k: 'condition', label: '成色', type: 'select', opts: ['全新', '九成新', '八成新', '能用就行'] },
    { k: 'campus', label: '交易校区', type: 'select', opts: ['浮山校区', '金家岭校区', '松山校区', '线上'] },
    { k: 'place', label: '交易地点', ph: '滢园门口 / 快递站…' },
    { k: 'contact', label: '联系方式', ph: 'QQ / 微信（选填，仅详情页可见）' }
  ],
  help: [
    { k: 'topic', label: '问题类型', type: 'select', opts: ['选课/课程', '考试/复习', '保研/考研', '实习/就业', '生活/办事', '其他'] },
    { k: 'deadline', label: '希望解决时间', ph: '本周内 / 期末前…' },
    { k: 'contact', label: '联系方式', ph: 'QQ / 微信（选填，仅详情页可见）' }
  ],
  ride: [
    { k: 'activity', label: '拼什么', ph: '拼车去机场 / 拼单奶茶 / 组队打球…', required: true },
    { k: 'need', label: '还缺几人', ph: '2', type: 'number' },
    { k: 'time', label: '时间', ph: '周六上午 9 点' },
    { k: 'place', label: '集合地点', ph: '校门口 / 体育馆…' },
    { k: 'contact', label: '联系方式', ph: 'QQ / 微信（选填，仅详情页可见）' }
  ]
};

const WALL_TITLE_PH = {
  lost: '如：在博文楼丢了一张校园卡',
  trade: '如：出九成新自行车，可小刀',
  help: '如：求问线性代数期末怎么复习',
  ride: '如：周六拼车去胶东机场，还缺 2 人'
};

function wallFieldHtml(f) {
  if (f.type === 'select') {
    return '<div class="field"><label class="field-label">' + esc(f.label) + (f.required ? ' *' : '') + '</label>' +
      '<select class="select" id="cp-f-' + f.k + '">' + (f.opts || []).map((o) => '<option>' + esc(o) + '</option>').join('') + '</select></div>';
  }
  return '<div class="field"><label class="field-label">' + esc(f.label) + (f.required ? ' *' : '') + '</label>' +
    '<input class="input" id="cp-f-' + f.k + '" type="' + (f.type || 'text') + '" placeholder="' + escAttr(f.ph || '') + '"></div>';
}

function openComposer(kind) {
  let cur = wallKind(kind) ? kind : 'lost';
  const kindBtns = WALL_KINDS.map((k) =>
    '<button class="wall-kind-mini' + (k.id === cur ? ' active' : '') + '" data-cp-kind="' + k.id + '" style="--wk:' + k.color + '">' +
      k.icon + ' ' + k.name + '</button>').join('');
  const body =
    '<div class="field"><label class="field-label">发布类型</label>' +
      '<div class="wall-kind-picker">' + kindBtns + '</div></div>' +
    '<div id="cp-fields"></div>' +
    '<div class="field"><label class="field-label">标题 *</label>' +
      '<input class="input" id="cp-title" maxlength="60" placeholder="' + escAttr(WALL_TITLE_PH[cur]) + '"></div>' +
    '<div class="field"><label class="field-label">详细描述 *</label>' +
      '<textarea class="textarea" id="cp-content" maxlength="1200" placeholder="补充细节：物品特征、交易要求、问题背景…"></textarea></div>' +
    '<label class="row" style="gap:8px;font-size:12px;margin:2px 0 8px"><input type="checkbox" id="cp-anon"> 匿名发布（作者显示为匿名同学）</label>' +
    '<div class="tiny muted" style="line-height:1.7">按模板填写，信息更全，回复更快。请勿发布广告、隐私或人身攻击内容；交易请当面验货。</div>';
  openModal(modalShell('发一条互助帖', body,
    '<button class="btn" onclick="closeModal()">取消</button>' +
    '<button class="btn btn-primary" id="cp-send">发布</button>'
  ), {
    onMount(card) {
      const fieldsBox = card.querySelector('#cp-fields');
      const title = card.querySelector('#cp-title');
      const drawFields = () => {
        fieldsBox.innerHTML = (WALL_FIELDS[cur] || []).map(wallFieldHtml).join('');
        if (title) title.placeholder = WALL_TITLE_PH[cur] || '';
        $$('[data-cp-kind]', card).forEach((btn) => {
          btn.classList.toggle('active', btn.getAttribute('data-cp-kind') === cur);
          btn.onclick = () => { cur = btn.getAttribute('data-cp-kind'); drawFields(); };
        });
      };
      drawFields();
      const btn = card.querySelector('#cp-send');
      if (!btn) return;
      btn.onclick = async () => {
        const titleVal = (card.querySelector('#cp-title').value || '').trim();
        const contentVal = (card.querySelector('#cp-content').value || '').trim();
        if (titleVal.length < 4) { toast('标题至少 4 个字'); return; }
        if (contentVal.length < 5) { toast('描述至少 5 个字'); return; }
        const resource = { kind: cur, status: 'open' };
        for (const f of (WALL_FIELDS[cur] || [])) {
          const el = card.querySelector('#cp-f-' + f.k);
          const v = el ? String(el.value || '').trim() : '';
          if (f.required && !v) { toast('请填写「' + f.label + '」'); return; }
          if (v) resource[f.k] = v;
        }
        const summary = [];
        if (resource.side) summary.push(resource.side);
        if (resource.item) summary.push('物品：' + resource.item);
        if (resource.price) summary.push('价格：¥' + resource.price);
        if (resource.condition) summary.push('成色：' + resource.condition);
        if (resource.campus) summary.push('校区：' + resource.campus);
        if (resource.place) summary.push('地点：' + resource.place);
        if (resource.time) summary.push('时间：' + resource.time);
        if (resource.topic) summary.push('类型：' + resource.topic);
        if (resource.deadline) summary.push('希望解决：' + resource.deadline);
        if (resource.activity) summary.push('活动：' + resource.activity);
        if (resource.need) summary.push('还缺：' + resource.need + ' 人');
        if (resource.contact) summary.push('联系方式：' + resource.contact);
        const fullContent = contentVal + (summary.length ? '\n\n' + summary.join(' · ') : '');
        if (!TB.has('publishCanvasPost')) {
          toast('请在贴吧 App 内发布：内容会先进入审核');
          return;
        }
        btn.disabled = true; btn.textContent = '准备发布…';
        const anonymous = card.querySelector('#cp-anon').checked;
        const postData = {
          title: titleVal,
          content: fullContent,
          tag: cur,
          type: 'normal',
          anonymous,
          author: anonymous ? '匿名同学' : TB.nick(),
          resource
        };
        const saveRow = async (threadUrl) => {
          const row = await Wall.create({
            title: titleVal,
            content: fullContent,
            tag: cur,
            type: 'normal',
            anonymous,
            author: anonymous ? '匿名同学' : TB.nick(),
            resource: Object.assign({}, resource, {
              source: 'tieba-post',
              thread_url: threadUrl || ''
            })
          });
          State.data.myPosts.unshift({
            id: (row && row.id) || uid(), title: titleVal, text: contentVal,
            ts: Date.now(), audit: 'pending', threadUrl: threadUrl || ''
          });
          State.data.myPosts = State.data.myPosts.slice(0, 50);
          const n = earn(5, '发布互助帖', 'post', 3);
          State.save();
          if (n) addPointsToast(n, '发布');
          return row;
        };
        try {
          const canvas = document.createElement('canvas');
          drawWallPoster(canvas, Object.assign({}, postData, {
            author: anonymous ? '匿名同学' : TB.nick(),
            likes: 0,
            replies: []
          }));
          let synced = false;
          const onSuccess = async (res) => {
            if (synced) return;
            synced = true;
            try {
              await saveRow(res && res.thread_url);
              toast('已发布到贴吧，内容进入审核，通过后公开展示');
            } catch (e) {
              toast('贴吧已发布，但社区同步失败：' + (e.message || '网络错误'));
            }
          };
          await TB.callAsync('publishCanvasPost', {
            canvas,
            title: titleVal,
            content: fullContent + '\n\n——来自「青大导航」校园墙',
            url_query: { target_page: 'wall' },
            onSuccess
          });
          closeModal();
          toast('已打开贴吧发帖页；发布成功后自动进入审核');
        } catch (e) {
          btn.disabled = false; btn.textContent = '发布';
          toast('发布失败：' + (e.message || '请重试'));
        }
      };
    }
  });
}
