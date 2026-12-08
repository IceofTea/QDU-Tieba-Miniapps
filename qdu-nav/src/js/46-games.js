/* ============================================================
   46 · 游戏角：校领导测试 / 猜楼 / 2048 / 游戏榜（完整冒险已拆为独立小应用）
   ============================================================ */

/* ---------- 公共 ---------- */
function gameBest(id) { return Number((State.data.gameBest || {})[id]) || 0; }

function setGameBest(id, score) {
  State.data.gameBest = State.data.gameBest || {};
  const n = Math.max(gameBest(id), Math.round(Number(score) || 0));
  State.data.gameBest[id] = n;
  return n;
}

function gameEarn(reason) {
  const n = earn(1, reason, 'game', 3);
  if (n) addPointsToast(n, reason);
  return n;
}

function gameTop(title, sub, right) {
  return toolTop(title, sub, right);
}

function gameHero(title, sub, emoji, cls) {
  return '<div class="game-hero ' + (cls || '') + '">' +
    '<div class="gh-emoji">' + emoji + '</div>' +
    '<div class="gh-main"><div class="gh-title">' + esc(title) + '</div>' +
    '<div class="gh-sub">' + esc(sub) + '</div></div>' +
  '</div>';
}

function gameBestLine(id, label) {
  const b = gameBest(id);
  return b ? '<span class="tag">' + esc(label || '最高') + ' ' + fmtNum(b) + '</span>' : '<span class="tag">还没玩过</span>';
}

Pages.games = function (route) {
  const sub = route.args[0] || '';
  if (sub === 'adventure' || sub === 'simulator') return simulatorPage();
  if (sub === 'leader') return leaderPage();
  if (sub === 'guess') return guessPage();
  if (sub === '2048') return game2048Page();
  if (sub === 'quiz') return quizPage();
  if (sub === 'rank') return gameRankPage();
  return gamesHomePage();
};

Pages.games.after = function (route) {
  const sub = route.args[0] || '';
  if (sub === 'adventure' || sub === 'simulator') return simulatorAfter();
  if (sub === 'leader') return leaderAfter();
  if (sub === 'guess') return guessAfter();
  if (sub === '2048') return game2048After();
  if (sub === 'quiz') return quizAfter();
  if (sub === 'rank') return gameRankAfter();
  return gamesHomeAfter();
};

/* ---------- 游戏中心 ---------- */
const GAME_LIST = [
  { id: 'leader', name: '校领导测试', emoji: '🎓', cls: 'g-leader', desc: '35 道管理场景题，测你像哪位青大校领导', tag: '人格测试', best: '匹配度' },
  { id: 'guess', name: '猜楼挑战', emoji: '🏛️', cls: 'g-guess', desc: '每天一个青大地标，6 次机会猜出它', tag: '每日一题', best: '连胜' },
  { id: '2048', name: '青大 2048', emoji: '🔢', cls: 'g-2048', desc: '合成剑湖、慧湖、水上餐厅，直到校徽', tag: '益智', best: '最高分' },
  { id: 'quiz', name: '青大知多少', emoji: '🎯', cls: 'g-quiz', desc: '校史 + 校园梗，60 秒限时抢答', tag: '答题闯关', best: '最高分' }
];

function gamesHomePage() {
  const day = Math.floor(Date.now() / 86400000);
  const pick = GAME_LIST[day % GAME_LIST.length];
  const plays = State.data.gamePlays || {};
  const totalPlays = Object.keys(plays).reduce((a, k) => a + Number(plays[k] || 0), 0);
  return navTopbar() +
    '<div class="page">' +
      '<div class="game-title-row"><div><div class="section-title" style="font-size:20px">游戏角</div>' +
        '<div class="tiny muted" style="margin-top:3px">课间五分钟，来点青大梗</div></div>' +
        '<button class="icon-btn" data-nav="#/games/rank" aria-label="游戏榜">🏆</button></div>' +
      gameHero('今日推荐 · ' + pick.name, pick.desc, pick.emoji, 'is-feature') +
      '<button class="btn btn-primary btn-block" style="margin-top:10px" data-nav="#/games/' + pick.id + '">开始玩 ›</button>' +
      '<div class="section" style="margin-top:18px"><div class="section-head"><div class="section-title" style="font-size:15px">全部游戏</div>' +
        '<div class="section-sub">' + GAME_LIST.length + ' 个 · 每日 +3 贡献</div></div>' +
        '<div class="game-grid">' + GAME_LIST.map(gameCardHtml).join('') + '</div>' +
      '</div>' +
      '<div class="section" style="margin-top:18px"><div class="section-head"><div class="section-title" style="font-size:15px">独立小应用</div>' +
        '<div class="section-sub">更大的文字冒险</div></div>' +
        '<button class="game-feature" data-nav="#/games/simulator">' +
          '<div class="gf-glow"></div>' +
          '<div class="gf-top"><span class="gf-badge">推荐</span><span class="gf-icon">🧭</span></div>' +
          '<div class="gf-title">青大模拟器</div>' +
          '<div class="gf-desc">14 个专业、完整四年到读研，70 个结局；已拆为独立小应用</div>' +
          '<div class="gf-foot"><span>在贴吧搜索「青大模拟器」</span><b>怎么玩 ›</b></div>' +
        '</button>' +
      '</div>' +
      '<div class="card game-note" style="margin-top:16px">' +
        '<div class="row"><div style="font-size:22px">🎁</div><div style="flex:1">' +
          '<div style="font-size:13px;font-weight:700">玩游戏也能攒贡献</div>' +
          '<div class="tiny muted" style="margin-top:3px">每完成一局 +1 贡献，每天最多 3 分；分数可上游戏榜</div></div></div>' +
      '</div>' +
      '<div class="tiny muted center" style="padding:20px 0 12px;line-height:1.8">游戏数据来自本机与公共社区 · 仅供娱乐<br>' +
        (totalPlays ? '你已经在游戏角玩了 ' + totalPlays + ' 局' : '还没有玩过，从今日推荐开始吧') + '</div>' +
    '</div>';
}

function gameCardHtml(g) {
  const b = gameBest(g.id);
  return '<button class="game-card ' + g.cls + '" data-nav="#/games/' + g.id + '">' +
    '<span class="gc-emoji">' + g.emoji + '</span>' +
    '<span class="gc-tag">' + esc(g.tag) + '</span>' +
    '<span class="gc-name">' + esc(g.name) + '</span>' +
    '<span class="gc-desc">' + esc(g.desc) + '</span>' +
    '<span class="gc-foot">' + (b ? esc(g.best) + ' ' + fmtNum(b) : '开始挑战 ›') + '</span>' +
  '</button>';
}

function gamesHomeAfter() {}

/* ---------- 青大模拟器（独立小应用推荐，不再内嵌完整冒险） ---------- */
const SIMULATOR_APP_NAME = '青大模拟器';
const SIMULATOR_OPEN_APIS = ['openMiniApp', 'openApp', 'navigateToMiniApp', 'startMiniApp'];

function simulatorPage() {
  return gameTop('青大模拟器', '独立小应用 · 完整版文字冒险') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="card" style="padding:22px 16px;text-align:center">' +
        '<div style="font-size:46px;line-height:1">🧭</div>' +
        '<div style="font-size:21px;font-weight:800;margin-top:10px">青大模拟器</div>' +
        '<div class="small muted" style="line-height:1.9;margin-top:9px">14 个专业 · 临床五年制 · 8/10 个学期<br>58 个完整版结局 + 12 个简单版结局<br>贴吧线、AI 时间线、读研 / 就业延长路线</div>' +
        '<div class="tiny muted" style="margin-top:12px;line-height:1.7">完整版已拆分为独立小应用，青大导航只保留轻量游戏角；原存档与玩法不受影响。</div>' +
        '<button class="btn btn-primary btn-block" style="margin-top:16px" id="sim-open">前往青大模拟器 ›</button>' +
        '<button class="btn btn-soft btn-block" style="margin-top:8px" id="sim-copy">复制小应用名称</button>' +
      '</div>' +
      '<div class="card card-flat" style="margin-top:12px"><div class="tiny muted" style="line-height:1.85">' +
        '打开方式：在贴吧 App 内搜索小应用「青大模拟器」，或在应用中心找到它。' +
        '如果当前版本支持小应用互跳，点上方按钮会直接打开；否则会复制名称，回到贴吧搜索即可。' +
      '</div></div>' +
    '</div>';
}

function simulatorAfter() {
  const open = $('#sim-open');
  if (open) open.onclick = () => {
    for (const name of SIMULATOR_OPEN_APIS) {
      if (!TB.has(name)) continue;
      try {
        TB.call(name, { app_name: SIMULATOR_APP_NAME, name: SIMULATOR_APP_NAME });
        return;
      } catch { /* 尝试下一个 */ }
    }
    copyText(SIMULATOR_APP_NAME);
    toast('已复制「青大模拟器」，回贴吧搜索即可打开');
  };
  const copy = $('#sim-copy');
  if (copy) copy.onclick = () => copyText(SIMULATOR_APP_NAME);
}

/* ============================================================
   校领导测试
   ============================================================ */

const LEADER_STATE = { phase: 'intro', idx: 0, answers: {}, result: null, busy: false };

function leaderPage() {
  if (LEADER_STATE.phase === 'quiz') return leaderQuizPage();
  if (LEADER_STATE.phase === 'result' && LEADER_STATE.result) return leaderResultPage(LEADER_STATE.result);
  return leaderIntroPage();
}

function leaderIntroPage() {
  const last = State.data.leaderResult;
  const total = LEADER_TEST.qs.length;
  return gameTop('校领导测试', '九维管理风格 · 娱乐向') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="leader-intro">' +
        '<div class="li-emoji">🎓</div>' +
        '<div class="li-title">你是哪位校领导「转世」？</div>' +
        '<div class="li-desc">回答 ' + total + ' 道校园管理场景题，系统会从决策魄力、规划理性、改革锐气、情怀感召、制度规范、育人理念、师生动员、执行强度、发展导向九个维度刻画你的风格，并匹配最像的青大校领导。</div>' +
        '<div class="li-tags"><span>' + total + ' 题</span><span>约 3 分钟</span><span>无照片版</span></div>' +
      '</div>' +
      (last ? '<div class="card" style="margin-top:12px;background:var(--brand-soft);border-color:transparent">' +
        '<div class="tiny muted">上次结果</div>' +
        '<div class="row" style="margin-top:4px"><b style="font-size:15px">' + esc(last.name) + '</b>' +
        '<span class="tag tag-accent" style="margin-left:auto">匹配度 ' + last.match + '%</span></div>' +
        '<button class="btn btn-sm btn-soft" style="margin-top:8px" id="leader-view-last">查看完整结果</button></div>' : '') +
      '<button class="btn btn-primary btn-block" style="margin-top:14px" id="leader-start">' + (last ? '重新测一次' : '开始测试') + '</button>' +
      '<div class="card card-flat" style="margin-top:12px"><div class="tiny muted" style="line-height:1.8">' +
        '· 结果仅供娱乐，不代表任何官方评价<br>· 题目来自公开校园管理场景，无照片与个人隐私<br>· 结果会保存在本机并随云同步' +
      '</div></div>' +
    '</div>';
}

function leaderQuizPage() {
  const qs = LEADER_TEST.qs;
  const q = qs[LEADER_STATE.idx];
  if (!q) { LEADER_STATE.phase = 'intro'; return leaderIntroPage(); }
  const picked = LEADER_STATE.answers[q.id];
  const total = qs.length;
  const pct = Math.round(LEADER_STATE.idx / total * 100);
  let body = '';
  if (q.type === 'likert') {
    const labels = ['很不认同', '不太认同', '一般', '比较认同', '非常认同'];
    body = '<div class="likert-row">' + labels.map((l, i) =>
      '<button class="likert-btn' + (picked === i ? ' on' : '') + '" data-likert="' + i + '">' +
        '<b>' + (i + 1) + '</b><span>' + l + '</span></button>').join('') + '</div>';
  } else {
    body = '<div class="leader-options">' + q.o.map((o, i) => {
      const on = q.type === 'multi' ? (Array.isArray(picked) && picked.indexOf(i) >= 0) : picked === i;
      return '<button class="leader-option' + (on ? ' on' : '') + '" data-leader-opt="' + i + '">' +
        '<span class="lo-no">' + String.fromCharCode(65 + i) + '</span><span class="lo-t">' + esc(o.l) + '</span>' +
        (on ? '<span class="lo-check">✓</span>' : '') + '</button>';
    }).join('') + '</div>' +
    (q.type === 'multi' ? '<div class="tiny muted" style="margin-top:6px">最多选 ' + (q.max || 2) + ' 项，第一个为主倾向</div>' : '');
  }
  const canNext = q.type === 'multi' ? (Array.isArray(picked) && picked.length > 0) : picked != null;
  return gameTop('校领导测试', '第 ' + (LEADER_STATE.idx + 1) + ' / ' + total + ' 题',
      '<button class="icon-btn" id="leader-quit" aria-label="退出">✕</button>') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="bar-track" style="margin:4px 0 12px"><i style="width:' + pct + '%"></i></div>' +
      '<div class="leader-qcard">' +
        '<div class="lq-kicker">' + esc(q.type === 'likert' ? '场景题' : q.type === 'multi' ? '多选题' : q.type === 'policy' ? '政策题' : '单选题') + '</div>' +
        '<div class="lq-title">' + esc(q.t) + '</div>' +
        (q.d ? '<div class="lq-desc">' + esc(q.d) + '</div>' : '') +
        '<div style="margin-top:14px">' + body + '</div>' +
      '</div>' +
      '<div class="row" style="gap:8px;margin-top:12px">' +
        '<button class="btn btn-soft" style="flex:0 0 86px" id="leader-prev" ' + (LEADER_STATE.idx === 0 ? 'disabled' : '') + '>上一题</button>' +
        '<button class="btn btn-primary" style="flex:1" id="leader-next" ' + (canNext ? '' : 'disabled') + '>' +
          (LEADER_STATE.idx >= total - 1 ? '查看结果' : '下一题') + '</button>' +
      '</div>' +
      '<div class="tiny muted center" style="padding:12px 0">进度自动保存在本机</div>' +
    '</div>';
}

function leaderAfter() {
  const start = $('#leader-start');
  if (start) start.onclick = () => {
    LEADER_STATE.phase = 'quiz';
    LEADER_STATE.idx = 0;
    LEADER_STATE.answers = {};
    LEADER_STATE.result = null;
    render();
  };
  const viewLast = $('#leader-view-last');
  if (viewLast) viewLast.onclick = () => {
    const last = State.data.leaderResult;
    if (!last) return;
    LEADER_STATE.result = last.full || last;
    LEADER_STATE.phase = 'result';
    render();
  };
  const quit = $('#leader-quit');
  if (quit) quit.onclick = async () => {
    if (await confirmBox('退出测试', '当前答题进度不会保存，确定退出？', '退出')) {
      LEADER_STATE.phase = 'intro';
      render();
    }
  };
  $$('[data-likert]').forEach((btn) => {
    btn.onclick = () => {
      const q = LEADER_TEST.qs[LEADER_STATE.idx];
      LEADER_STATE.answers[q.id] = Number(btn.getAttribute('data-likert'));
      render();
    };
  });
  $$('[data-leader-opt]').forEach((btn) => {
    btn.onclick = () => {
      const q = LEADER_TEST.qs[LEADER_STATE.idx];
      const i = Number(btn.getAttribute('data-leader-opt'));
      if (q.type === 'multi') {
        let arr = Array.isArray(LEADER_STATE.answers[q.id]) ? LEADER_STATE.answers[q.id].slice() : [];
        const at = arr.indexOf(i);
        if (at >= 0) arr.splice(at, 1);
        else {
          arr.push(i);
          if (arr.length > (q.max || 2)) arr = arr.slice(-(q.max || 2));
        }
        LEADER_STATE.answers[q.id] = arr;
      } else {
        LEADER_STATE.answers[q.id] = i;
      }
      TB.haptic();
      render();
    };
  });
  const prev = $('#leader-prev');
  if (prev) prev.onclick = () => {
    if (LEADER_STATE.idx > 0) { LEADER_STATE.idx--; render(); }
  };
  const next = $('#leader-next');
  if (next) next.onclick = () => {
    const q = LEADER_TEST.qs[LEADER_STATE.idx];
    const picked = LEADER_STATE.answers[q.id];
    if (q.type === 'multi' ? !(Array.isArray(picked) && picked.length) : picked == null) return;
    if (LEADER_STATE.idx >= LEADER_TEST.qs.length - 1) leaderFinish();
    else { LEADER_STATE.idx++; render(); }
  };
}

function leaderFinish() {
  const dims = LEADER_TEST.dims;
  const raw = {};
  for (const d of dims) raw[d.k] = 0;
  for (const q of LEADER_TEST.qs) {
    const ans = LEADER_STATE.answers[q.id];
    if (ans == null) continue;
    const w = Number(q.w) || 1;
    if (q.type === 'likert') {
      const s = (q.scores || [])[ans] || {};
      for (const k of Object.keys(s)) raw[k] = (raw[k] || 0) + Number(s[k]) * w;
    } else if (q.type === 'multi') {
      const arr = Array.isArray(ans) ? ans : [];
      arr.forEach((idx, order) => {
        const o = q.o[idx];
        if (!o || !o.s) return;
        const mw = order === 0 ? (Number(q.mw) || 1) : (Number(q.sw) || 0.5);
        for (const k of Object.keys(o.s)) raw[k] = (raw[k] || 0) + Number(o.s[k]) * w * mw;
      });
    } else {
      const o = q.o[ans];
      if (o && o.s) for (const k of Object.keys(o.s)) raw[k] = (raw[k] || 0) + Number(o.s[k]) * w;
    }
  }
  const maxAbs = Math.max.apply(null, dims.map((d) => Math.abs(raw[d.k])).concat([1]));
  const nu = {};
  for (const d of dims) nu[d.k] = raw[d.k] / maxAbs;
  const list = LEADER_TEST.list.map((l, i) => {
    let dist = 0;
    for (const d of dims) {
      const proto = (Number(l.v[d.k]) || 5) / 5 - 1;
      dist += (Number(l.w[d.k]) || 1) * Math.abs(nu[d.k] - proto);
    }
    return Object.assign({}, l, { dist: dist - (Number(LEADER_TEST.bias[i]) || 0) });
  }).sort((a, b) => a.dist - b.dist);
  const worst = list.length ? (list[list.length - 1].dist || 1) : 1;
  const ranked = list.map((r) => Object.assign({}, r, {
    match: Math.max(5, Math.round(100 - (r.dist / worst) * 100))
  }));
  const best = ranked[0];
  const result = {
    name: best.n, period: best.p, role: best.r, bio: best.b, summary: best.s,
    match: best.match, scores: nu, ranked: ranked.slice(0, 3).map((r) => ({ name: r.n, match: r.match, role: r.r })),
    ts: Date.now()
  };
  LEADER_STATE.result = result;
  LEADER_STATE.phase = 'result';
  State.data.leaderResult = result;
  State.data.gameBest = State.data.gameBest || {};
  State.data.gameBest.leaderTest = Math.max(gameBest('leaderTest'), best.match);
  State.data.gamePlays = State.data.gamePlays || {};
  State.data.gamePlays.leaderTest = (Number(State.data.gamePlays.leaderTest) || 0) + 1;
  gameEarn('完成校领导测试');
  setGameBest('leaderTest', best.match);
  GameScore.submit('leaderTest', best.match, '匹配 ' + best.n);
  State.save();
  render();
}

function leaderResultPage(r) {
  const dims = LEADER_TEST.dims;
  const scores = r.scores || {};
  const norm = (v) => Math.max(0, Math.min(10, Math.round((Number(v) + 1) * 5)));
  const topDims = dims.slice().sort((a, b) => (scores[b.k] || 0) - (scores[a.k] || 0)).slice(0, 2);
  const nearest = dims.slice().map((d) => {
    const proto = LEADER_TEST.list.find((x) => x.n === r.name);
    return { l: d.l, diff: Math.abs(norm(scores[d.k]) - (proto ? Number(proto.v[d.k]) : 5)) };
  }).sort((a, b) => a.diff - b.diff).slice(0, 3);
  return gameTop('测试结果', '匹配度 ' + r.match + '%') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="leader-result-hero">' +
        '<div class="lr-avatar">' + esc((r.name || '青').slice(0, 1)) + '</div>' +
        '<div class="lr-label">你最像</div>' +
        '<div class="lr-name">' + esc(r.name) + '</div>' +
        '<div class="lr-role">' + esc(r.period || '') + ' · ' + esc(r.role || '') + '</div>' +
        '<div class="lr-match">匹配度 <b>' + r.match + '%</b></div>' +
      '</div>' +
      '<div class="card" style="margin-top:12px"><div class="field-label">为什么是 TA</div>' +
        '<div class="small muted" style="line-height:1.9">你在 <b>' + esc(nearest.map((x) => x.l).join('、')) + '</b> 上与 TA 最接近，' +
        '整体风格偏向 <b>' + esc(topDims.map((d) => d.l).join('、')) + '</b>。</div>' +
        '<div class="small" style="margin-top:8px;line-height:1.9">' + esc(r.summary || r.bio || '') + '</div>' +
      '</div>' +
      '<div class="card" style="margin-top:10px"><div class="field-label">你的九维风格</div>' +
        '<div class="leader-dims">' + dims.map((d) => {
          const v = norm(scores[d.k]);
          return '<div class="ld-row"><span class="ld-name">' + esc(d.l) + '</span>' +
            '<span class="ld-track"><i style="width:' + (v * 10) + '%"></i></span><b>' + v + '</b></div>';
        }).join('') + '</div></div>' +
      (r.ranked && r.ranked.length > 1 ? '<div class="section" style="margin-top:14px"><div class="section-head"><div class="section-title" style="font-size:14px">还有点像</div></div>' +
        '<div class="leader-near">' + r.ranked.slice(1).map((x) =>
          '<div class="ln-item"><span class="ln-avatar">' + esc(x.name.slice(0, 1)) + '</span>' +
          '<div style="flex:1"><div style="font-size:13px;font-weight:700">' + esc(x.name) + '</div>' +
          '<div class="tiny muted">' + esc(x.role || '') + '</div></div>' +
          '<b style="font-size:12px;color:var(--brand)">' + x.match + '%</b></div>').join('') + '</div></div>' : '') +
      '<div class="row" style="gap:8px;margin-top:14px">' +
        '<button class="btn btn-primary" style="flex:1" id="leader-share">分享结果</button>' +
        '<button class="btn btn-soft" style="flex:1" id="leader-again">再测一次</button>' +
        '<button class="btn" style="flex:0 0 52px" data-nav="#/games/rank" aria-label="游戏榜">🏆</button>' +
      '</div>' +
      '<div class="tiny muted center" style="padding:16px 0">结果仅供娱乐 · 校领导信息来自公开资料 · 无照片版</div>' +
    '</div>';
}

function leaderShare() {
  const r = LEADER_STATE.result || State.data.leaderResult;
  if (!r) return;
  const text = '我在青大导航「校领导测试」里最像：' + r.name + '\n' +
    '匹配度 ' + r.match + '% · ' + (r.role || '') + '\n' +
    '九维风格：' + (LEADER_TEST.dims || []).map((d) => d.l + ' ' + Math.max(0, Math.min(10, Math.round(((r.scores[d.k] || 0) + 1) * 5)))).join(' · ') +
    '\n来测测你像哪位校领导。';
  if (TB.has('share')) TB.share({ title: '校领导测试 · ' + r.name, desc: text, img: 'https://iceoftea.github.io/QDU-Nav/logo.png', url_query: { target_page: 'games' } });
  else copyText(text);
}

/* 结果页事件（在 leaderAfter 里补充分发） */
const __leaderAfterBase = leaderAfter;
leaderAfter = function () {
  __leaderAfterBase();
  const share = $('#leader-share');
  if (share) share.onclick = leaderShare;
  const again = $('#leader-again');
  if (again) again.onclick = () => {
    LEADER_STATE.phase = 'quiz';
    LEADER_STATE.idx = 0;
    LEADER_STATE.answers = {};
    LEADER_STATE.result = null;
    render();
  };
};

/* ============================================================
   猜楼挑战
   ============================================================ */

let GUESS_MORE = false;

const GUESS_PLACES = [
  { n: '博文楼', c: '浮山', t: '教学楼', d: '学生事务大厅在一楼，补办学生证来这儿' },
  { n: '博学楼', c: '浮山', t: '教学楼', d: '原名西1教，很多人的早八起点' },
  { n: '博知楼', c: '浮山', t: '教学楼', d: '名字取自「博学求知」，考试周自习热门' },
  { n: '博远楼', c: '浮山', t: '教学楼', d: '东院一侧，离食堂有点距离' },
  { n: '博逸楼', c: '浮山', t: '教学楼', d: '名字里有「逸」，课可一点都不轻松' },
  { n: '博雅楼', c: '浮山', t: '教学楼', d: '艺术人文气息浓，路过能听到琴声' },
  { n: '德音楼', c: '浮山', t: '教学楼', d: '北院师范学院，马院同学常来' },
  { n: '德雅楼', c: '浮山', t: '教学楼', d: '有排练厅，常能听到琴声' },
  { n: '德晖楼', c: '浮山', t: '教学楼', d: '名字里有「晖」，采光不错' },
  { n: '静思楼', c: '浮山', t: '教学楼', d: '原西9/10/11教，考试周一座难求' },
  { n: '慎行楼', c: '浮山', t: '教学楼', d: '保卫处在一楼，名字提醒你注意安全' },
  { n: '行思楼', c: '浮山', t: '教学楼', d: '原西4教，东院教学楼，行与思各占一半' },
  { n: '图文中心', c: '浮山', t: '图书馆', d: '查资料写论文，空调很足' },
  { n: '图书馆', c: '浮山', t: '图书馆', d: '考试周早上七点就有人排队' },
  { n: '浩园', c: '浮山', t: '宿舍区', d: '原经贸部疗养院，浩园餐厅掉渣饼出名' },
  { n: '泓园', c: '浮山', t: '宿舍区', d: '宿舍区，离东院食堂近' },
  { n: '西院', c: '浮山', t: '校区', d: '慧湖在百卉路西侧，晚饭后适合散步' },
  { n: '东院', c: '浮山', t: '校区', d: '行思楼、滢园餐厅都在这一片' },
  { n: '北院', c: '浮山', t: '校区', d: '师范学院，德音楼和浏园餐厅' },
  { n: '浮山校区', c: '浮山', t: '校区', d: '背依浮山面朝大海，上课要爬坡' },
  { n: '金家岭校区', c: '金家岭', t: '校区', d: '大一新生集中，剑湖和水上餐厅' },
  { n: '松山校区', c: '松山', t: '校区', d: '医学部，登州路 38 号' },
  { n: '体育馆', c: '浮山', t: '体育', d: '下雨天也能上体育课' },
  { n: '田径场', c: '浮山', t: '体育', d: '夜跑和体测的主场' },
  { n: '篮球场', c: '浮山', t: '体育', d: '傍晚最热闹的地方之一' },
  { n: '科技园', c: '浮山', t: '地标', d: '名字听起来就很「产学研」' },
  { n: '文化艺术楼', c: '浮山', t: '教学楼', d: '琴房、排练厅、展厅，艺术生主场' },
  { n: '纺织实验楼', c: '浮山', t: '实验楼', d: '青大纺织特色的老楼' },
  { n: '东院实验楼', c: '浮山', t: '实验楼', d: '做实验要提前占位置' },
  { n: '双子楼', c: '浮山', t: '地标', d: '两栋楼并排站着，毕业照热门背景' },
  { n: '浮山书院', c: '浮山', t: '地标', d: '听名字就很有书卷气' },
  { n: '档案馆', c: '浮山', t: '办公楼', d: '查档案、办证明会来这里' }
];

function guessTarget() {
  const day = Math.floor(new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()).getTime() / 86400000);
  return GUESS_PLACES[day % GUESS_PLACES.length];
}

function guessToday() {
  const key = todayKey();
  State.data.guessDay = State.data.guessDay || {};
  if (!State.data.guessDay[key]) State.data.guessDay[key] = { guesses: [], done: false, win: false };
  const keys = Object.keys(State.data.guessDay).sort();
  if (keys.length > 30) {
    const next = {};
    keys.slice(-30).forEach((k) => { next[k] = State.data.guessDay[k]; });
    State.data.guessDay = next;
  }
  return State.data.guessDay[key];
}

function guessMarks(target, guess) {
  const t = target.split('');
  const g = guess.split('');
  const marks = g.map(() => 'gray');
  const used = t.map(() => false);
  for (let i = 0; i < g.length; i++) {
    if (g[i] === t[i]) { marks[i] = 'green'; used[i] = true; }
  }
  for (let i = 0; i < g.length; i++) {
    if (marks[i] === 'green') continue;
    for (let j = 0; j < t.length; j++) {
      if (!used[j] && t[j] === g[i]) { marks[i] = 'yellow'; used[j] = true; break; }
    }
  }
  return marks;
}

function guessPage() {
  const target = guessTarget();
  const st = guessToday();
  const left = 6 - st.guesses.length;
  const win = st.win;
  const lost = st.done && !st.win;
  const history = st.guesses.map((g) => {
    const place = GUESS_PLACES.find((x) => x.n === g);
    const marks = guessMarks(target.n, g);
    const campus = place && place.c === target.c;
    const type = place && place.t === target.t;
    return '<div class="guess-row">' +
      '<div class="guess-chars">' + g.split('').map((ch, i) =>
        '<span class="gch ' + marks[i] + '">' + esc(ch) + '</span>').join('') + '</div>' +
      '<div class="guess-hints">' +
        '<span class="' + (campus ? 'ok' : '') + '">校区' + (campus ? '相同' : '不同') + '</span>' +
        '<span class="' + (type ? 'ok' : '') + '">类型' + (type ? '相同' : '不同') + '</span>' +
        '<span>目标 ' + target.n.length + ' 字</span>' +
      '</div>' +
    '</div>';
  }).join('');
  const pool = GUESS_PLACES.filter((p) => p.n.length === target.n.length);
  const shown = GUESS_MORE ? pool : pool.slice(0, 9);
  const choices = shown.map((p) => {
    const used = st.guesses.indexOf(p.n) >= 0;
    return '<button class="guess-choice' + (used ? ' used' : '') + '" data-guess="' + escAttr(p.n) + '" ' + (used || st.done ? 'disabled' : '') + '>' +
      esc(p.n) + '<small>' + esc(p.c) + ' · ' + esc(p.t) + '</small></button>';
  }).join('');
  return gameTop('猜楼挑战', '每日一题 · ' + (st.done ? (win ? '已猜中' : '已结束') : '还剩 ' + left + ' 次')) +
    '<div class="page" style="padding-top:4px">' +
      '<div class="guess-hero">' +
        '<div class="gh-emoji">🏛️</div>' +
        '<div class="gh-main"><div class="gh-title">今天的青大地标</div>' +
        '<div class="gh-sub">目标 ' + target.n.length + ' 个字 · 6 次机会 · 按字给出颜色提示</div></div>' +
      '</div>' +
      '<div class="guess-tips"><span>🟩 字对位置对</span><span>🟨 字对位置错</span><span>⬜ 没有这个字</span></div>' +
      (history ? '<div class="guess-history">' + history + '</div>' : '') +
      (st.done ? '<div class="card" style="margin-top:10px;text-align:center;padding:22px 18px;background:' + (win ? 'linear-gradient(160deg,var(--brand-soft),var(--paper-2))' : 'var(--paper-2)') + ';border-color:transparent">' +
        '<div style="font-size:40px">' + (win ? '🎉' : '🙈') + '</div>' +
        '<div style="font-size:17px;font-weight:800;margin-top:6px">' + (win ? '猜中了！' : '答案是「' + esc(target.n) + '」') + '</div>' +
        '<div class="small muted" style="margin-top:5px">' + esc(target.d) + '</div>' +
        '<div class="tiny muted" style="margin-top:5px">用了 ' + st.guesses.length + ' 次 · ' + (win ? '明天再来挑战' : '明天换一个地标') + '</div>' +
        '<div class="row" style="gap:8px;margin-top:12px"><button class="btn btn-primary" style="flex:1" id="guess-share">分享成绩</button>' +
        '<button class="btn btn-soft" style="flex:1" data-nav="#/games">回游戏角</button></div></div>'
        : '<div class="guess-grid">' + choices + '</div>' +
          (pool.length > 9 ? '<button class="btn btn-soft btn-block" style="margin-top:8px" id="guess-more">' + (GUESS_MORE ? '收起候选' : '展开全部 ' + pool.length + ' 个候选') + '</button>' : '')) +
      '<div class="tiny muted center" style="padding:14px 0">题目按日期轮换 · 同一天所有同学题目相同</div>' +
    '</div>';
}

function guessAfter() {
  $$('[data-guess]').forEach((btn) => {
    btn.onclick = () => {
      const st = guessToday();
      if (st.done) return;
      const name = btn.getAttribute('data-guess');
      if (!name || st.guesses.indexOf(name) >= 0) return;
      const target = guessTarget();
      st.guesses.push(name);
      if (name === target.n) {
        st.done = true; st.win = true;
        const left = 6 - st.guesses.length;
        setGameBest('guessBuilding', Math.max(gameBest('guessBuilding'), left + 1));
        gameEarn('猜中青大地标');
        GameScore.submit('guessBuilding', left + 1, '剩余 ' + left + ' 次猜中');
        toast('猜中了！' + (left ? '还剩 ' + left + ' 次' : '压线命中'));
      } else if (st.guesses.length >= 6) {
        st.done = true; st.win = false;
        toast('6 次机会用完了，明天再来');
      } else {
        toast('再想想，还剩 ' + (6 - st.guesses.length) + ' 次');
      }
      State.save();
      render();
    };
  });
  const more = $('#guess-more');
  if (more) more.onclick = () => { GUESS_MORE = !GUESS_MORE; render(); };
  const share = $('#guess-share');
  if (share) share.onclick = () => {
    const st = guessToday();
    const target = guessTarget();
    const text = '青大猜楼挑战 ' + todayKey() + '\n' +
      (st.win ? '第 ' + st.guesses.length + ' 次猜中「' + target.n + '」' : '答案是「' + target.n + '」') + '\n' +
      st.guesses.map((g) => guessMarks(target.n, g).map((m) => m === 'green' ? '🟩' : m === 'yellow' ? '🟨' : '⬜').join('')).join('\n') +
      '\n来青大导航游戏角试试。';
    if (TB.has('share')) TB.share({ title: '猜楼挑战', desc: text, img: 'https://iceoftea.github.io/QDU-Nav/logo.png', url_query: { target_page: 'games' } });
    else copyText(text);
  };
}

/* ============================================================
   青大 2048
   ============================================================ */

const G2048 = [
  { v: 2, n: '青大', e: '🏫', bg: '#dbeafe', fg: '#1e3a8a' },
  { v: 4, n: '浮山', e: '⛰️', bg: '#bfdbfe', fg: '#1e3a8a' },
  { v: 8, n: '金家岭', e: '🌊', bg: '#bbf7d0', fg: '#065f46' },
  { v: 16, n: '松山', e: '🌲', bg: '#86efac', fg: '#065f46' },
  { v: 32, n: '剑湖', e: '🪷', bg: '#5eead4', fg: '#134e4a' },
  { v: 64, n: '慧湖', e: '🦆', bg: '#6ee7b7', fg: '#065f46' },
  { v: 128, n: '水上餐厅', e: '🍜', bg: '#fdba74', fg: '#7c2d12' },
  { v: 256, n: '仁园', e: '🍱', bg: '#fca5a5', fg: '#7f1d1d' },
  { v: 512, n: '图文中心', e: '📚', bg: '#c4b5fd', fg: '#4c1d95' },
  { v: 1024, n: '双子楼', e: '🏢', bg: '#a5b4fc', fg: '#312e81' },
  { v: 2048, n: '校徽', e: '🏅', bg: '#f9a8d4', fg: '#831843' },
  { v: 4096, n: '传奇', e: '👑', bg: '#f472b6', fg: '#500724' }
];

function g2048Tile(v) {
  const t = G2048.find((x) => x.v === v) || G2048[G2048.length - 1];
  return t;
}

function g2048New() {
  return { board: new Array(16).fill(0), score: 0, over: false, won: false, undo: null, ts: Date.now() };
}

function g2048State() {
  const s = State.data.campus2048;
  if (!s || !Array.isArray(s.board) || s.board.length !== 16) {
    State.data.campus2048 = g2048New();
    g2048Add(State.data.campus2048);
    g2048Add(State.data.campus2048);
  }
  return State.data.campus2048;
}

function g2048Add(st) {
  const empty = [];
  st.board.forEach((v, i) => { if (!v) empty.push(i); });
  if (!empty.length) return false;
  const i = empty[Math.floor(Math.random() * empty.length)];
  st.board[i] = Math.random() < 0.9 ? 2 : 4;
  return true;
}

function g2048Slide(st, dir) {
  const before = st.board.slice();
  const beforeScore = st.score;
  let moved = false;
  const rows = [];
  for (let r = 0; r < 4; r++) {
    const line = [];
    for (let c = 0; c < 4; c++) {
      const idx = dir === 'left' || dir === 'right' ? r * 4 + c : c * 4 + r;
      line.push(st.board[idx]);
    }
    if (dir === 'right' || dir === 'down') line.reverse();
    const vals = line.filter((x) => x);
    const out = [];
    for (let i = 0; i < vals.length; i++) {
      if (i < vals.length - 1 && vals[i] === vals[i + 1]) {
        const nv = vals[i] * 2;
        out.push(nv);
        st.score += nv;
        if (nv >= 2048) st.won = true;
        i++;
      } else {
        out.push(vals[i]);
      }
    }
    while (out.length < 4) out.push(0);
    if (dir === 'right' || dir === 'down') out.reverse();
    rows.push(out);
  }
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const idx = dir === 'left' || dir === 'right' ? r * 4 + c : c * 4 + r;
      st.board[idx] = rows[r][c];
    }
  }
  for (let i = 0; i < 16; i++) if (st.board[i] !== before[i]) moved = true;
  if (!moved) { st.board = before; st.score = beforeScore; return false; }
  st.undo = { board: before, score: beforeScore };
  return true;
}

function g2048CanMove(st) {
  if (st.board.some((v) => !v)) return true;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      const v = st.board[r * 4 + c];
      if (c < 3 && v === st.board[r * 4 + c + 1]) return true;
      if (r < 3 && v === st.board[(r + 1) * 4 + c]) return true;
    }
  }
  return false;
}

function game2048Page() {
  const st = g2048State();
  const best = Math.max(gameBest('campus2048'), Number(st.best) || 0);
  return gameTop('青大 2048', '最高 ' + fmtNum(best) + ' · 当前 ' + fmtNum(st.score),
      '<button class="icon-btn" id="g2048-restart" aria-label="重开">↻</button>') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="g2048-top">' +
        '<div class="g2048-score"><span>当前</span><b>' + fmtNum(st.score) + '</b></div>' +
        '<div class="g2048-score"><span>最高</span><b>' + fmtNum(best) + '</b></div>' +
        '<button class="btn btn-sm btn-soft" id="g2048-undo" ' + (st.undo ? '' : 'disabled') + '>撤销</button>' +
      '</div>' +
      '<div class="g2048-board" id="g2048-board">' + st.board.map((v) => {
        if (!v) return '<div class="g2048-cell is-empty"></div>';
        const t = g2048Tile(v);
        return '<div class="g2048-cell" style="background:' + t.bg + ';color:' + t.fg + '">' +
          '<span class="g2048-emoji">' + t.e + '</span>' +
          '<span class="g2048-name">' + t.n + '</span>' +
          '<span class="g2048-num">' + v + '</span></div>';
      }).join('') + '</div>' +
      (st.over ? '<div class="card" style="margin-top:10px;text-align:center;padding:20px;background:linear-gradient(160deg,var(--brand-soft),var(--paper-2));border-color:transparent">' +
        '<div style="font-size:36px">' + (st.won ? '🏅' : '🌙') + '</div>' +
        '<div style="font-size:16px;font-weight:800;margin-top:5px">' + (st.won ? '合成了校徽！' : '这局结束了') + '</div>' +
        '<div class="small muted" style="margin-top:4px">本局 ' + fmtNum(st.score) + ' 分 · 最高 ' + fmtNum(best) + ' 分</div>' +
        '<button class="btn btn-primary" style="margin-top:12px" id="g2048-again">再来一局</button></div>' : '') +
      '<div class="g2048-pad">' +
        '<button data-g2048-dir="up" aria-label="上">↑</button>' +
        '<div><button data-g2048-dir="left" aria-label="左">←</button>' +
        '<button data-g2048-dir="down" aria-label="下">↓</button>' +
        '<button data-g2048-dir="right" aria-label="右">→</button></div>' +
      '</div>' +
      '<div class="tiny muted center" style="padding:12px 0;line-height:1.7">滑动棋盘或点方向键 · 相同地标合并升级<br>目标：青大 → 浮山 → … → 校徽</div>' +
    '</div>';
}

function g2048Move(dir) {
  const st = g2048State();
  if (st.over) return;
  if (!g2048Slide(st, dir)) return;
  g2048Add(st);
  st.ts = Date.now();
  if (!g2048CanMove(st)) {
    st.over = true;
    setGameBest('campus2048', st.score);
    GameScore.submit('campus2048', st.score, '青大 2048');
    gameEarn('完成一局 2048');
  }
  State.data.campus2048 = st;
  State.save();
  render();
}

function game2048After() {
  const restart = $('#g2048-restart');
  if (restart) restart.onclick = async () => {
    if (await confirmBox('重新开始', '当前棋盘会被清空，确定吗？', '重开')) {
      State.data.campus2048 = g2048New();
      g2048Add(State.data.campus2048);
      g2048Add(State.data.campus2048);
      State.save();
      render();
    }
  };
  const again = $('#g2048-again');
  if (again) again.onclick = () => {
    State.data.campus2048 = g2048New();
    g2048Add(State.data.campus2048);
    g2048Add(State.data.campus2048);
    State.save();
    render();
  };
  const undo = $('#g2048-undo');
  if (undo) undo.onclick = () => {
    const st = g2048State();
    if (!st.undo) return;
    st.board = st.undo.board.slice();
    st.score = st.undo.score;
    st.undo = null;
    st.over = false;
    State.save();
    render();
  };
  $$('[data-g2048-dir]').forEach((btn) => {
    btn.onclick = () => g2048Move(btn.getAttribute('data-g2048-dir'));
  });
  const board = $('#g2048-board');
  if (board) {
    let sx = 0, sy = 0, tracking = false;
    board.addEventListener('touchstart', (e) => {
      if (!e.touches || !e.touches.length) return;
      tracking = true;
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    board.addEventListener('touchmove', (e) => {
      if (tracking) e.preventDefault();
    }, { passive: false });
    board.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      g2048Move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    }, { passive: true });
  }
}

/* ============================================================
   游戏榜
   ============================================================ */

const GAME_RANK_TABS = [
  { id: 'campus2048', n: '2048', unit: '分' },
  { id: 'leaderTest', n: '校领导', unit: '%' },
  { id: 'guessBuilding', n: '猜楼', unit: '分' }
];
function gameRankTabOf(id) {
  return GAME_RANK_TABS.find((x) => x.id === id) || GAME_RANK_TABS[0];
}
let GAME_RANK_TAB = 'campus2048';
let GAME_RANK_DATA = null;
let GAME_RANK_BUSY = false;

function gameRankPage() {
  const tab = gameRankTabOf(GAME_RANK_TAB);
  const rows = GAME_RANK_DATA || [];
  const mine = gameBest(tab.id);
  return gameTop('游戏榜', '和同学比比谁更会玩') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="seg">' + GAME_RANK_TABS.map((t) =>
        '<button class="' + (t.id === GAME_RANK_TAB ? 'active' : '') + '" data-grank-tab="' + t.id + '">' + t.n + '</button>').join('') + '</div>' +
      '<div class="card" style="margin-top:10px;background:linear-gradient(140deg,#1e3a8a,#1b66c9);color:#fff;border:0">' +
        '<div class="row"><div><div class="tiny" style="opacity:.7;letter-spacing:.14em">MY BEST</div>' +
        '<div style="font-size:20px;font-weight:800;margin-top:3px">' + esc(tab.n) + ' · 我的最高</div></div>' +
        '<div style="margin-left:auto;text-align:right"><div style="font-size:32px;font-weight:800;line-height:1">' + fmtNum(mine) + '</div>' +
        '<div class="tiny" style="opacity:.7">' + tab.unit + '</div></div></div>' +
      '</div>' +
      (GAME_RANK_BUSY ? '<div class="sk" style="height:120px;margin-top:10px"></div>' :
        (rows.length ? '<div class="card" style="margin-top:10px;padding:4px 14px">' + rows.slice(0, 10).map((r, i) =>
          '<div class="rank-item"><div class="rank-no ' + (i < 3 ? 'p' + (i + 1) : '') + '">' + (i + 1) + '</div>' +
          '<div class="c-avatar" style="width:30px;height:30px;font-size:11px">' + esc(String(r.name || '同').slice(0, 1)) + '</div>' +
          '<div><div class="rank-name">' + esc(r.name || '同学') + '</div>' +
          '<div class="rank-msg">' + esc(r.msg || '游戏玩家') + '</div></div>' +
          '<div class="rank-score">' + fmtNum(r.score) + '<span> ' + tab.unit + '</span></div></div>').join('') + '</div>'
          : '<div class="card" style="margin-top:10px;text-align:center;padding:24px"><div style="font-size:32px">🏆</div>' +
            '<div class="small muted" style="margin-top:6px">还没有人上榜，来当第一个</div></div>')) +
      '<div class="row" style="gap:8px;margin-top:12px">' +
        '<button class="btn btn-soft" style="flex:1" id="grank-refresh">刷新榜单</button>' +
        '<button class="btn btn-primary" style="flex:1" data-nav="#/games">去玩游戏</button>' +
      '</div>' +
      '<div class="card card-flat" style="margin-top:12px"><div class="tiny muted" style="line-height:1.8">' +
        '· 榜单来自 QDU 公共社区，端内端外都能查看<br>' +
        '· 每个游戏只记录你的最好成绩<br>' +
        '· 2048 分数、校领导匹配度、猜楼剩余次数；完整冒险请前往独立小应用「青大模拟器」' +
      '</div></div>' +
    '</div>';
}

function gameRankAfter() {
  $$('[data-grank-tab]').forEach((btn) => {
    btn.onclick = () => {
      GAME_RANK_TAB = btn.getAttribute('data-grank-tab');
      GAME_RANK_DATA = null;
      render();
      loadGameRank();
    };
  });
  const refresh = $('#grank-refresh');
  if (refresh) refresh.onclick = () => { GAME_RANK_DATA = null; loadGameRank(); };
  if (!GAME_RANK_DATA && !GAME_RANK_BUSY) loadGameRank();
}

async function loadGameRank() {
  GAME_RANK_BUSY = true;
  try { GAME_RANK_DATA = await GameScore.top(GAME_RANK_TAB, 10); }
  catch { GAME_RANK_DATA = []; }
  GAME_RANK_BUSY = false;
  const cur = Router.parse();
  if (cur.name === 'games' && cur.args[0] === 'rank') render();
}
