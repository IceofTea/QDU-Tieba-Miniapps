/* ============================================================
   46 · 游戏角：文字冒险 / 校领导测试 / 猜楼 / 2048 / 游戏榜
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

/* ---------- 青大奇遇记 · 完整版（贴吧宿主桥） ---------- */
const ADV_STATE_KEY = 'qdu_adv_detail_v1';
const ADV_META_KEY = 'qdu_adv_detail_meta_v1';
let advCloudTimer = null;
let advPulledOnce = false;

function advReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch { return fallback; }
}

function advWriteJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* noop */ }
}

function advBytes(text) {
  try { return new TextEncoder().encode(text).length; } catch { return String(text || '').length * 2; }
}

function advCloudSync(force) {
  if (!TB.isInApp || !TB.userId() || !TB.has('saveUserData')) return;
  clearTimeout(advCloudTimer);
  advCloudTimer = setTimeout(async () => {
    const state = advReadJson(ADV_STATE_KEY, null);
    if (!state) return;
    const meta = advReadJson(ADV_META_KEY, null) || {};
    const payload = { v: 1, at: Date.now(), state, meta };
    let content = JSON.stringify(payload);
    if (advBytes(content) > 55000) {
      payload.state = Object.assign({}, state, {
        log: (state.log || []).slice(-12),
        seen: (state.seen || []).slice(-60),
        queue: (state.queue || []).slice(0, 8)
      });
      content = JSON.stringify(payload);
    }
    if (advBytes(content) > 56000) return;
    try {
      await TB.callAsync('saveUserData', {
        user_id: TB.userId(),
        keyword: 'nav_adventure',
        content,
        record_date: '2000-01-01'
      });
      State.data.adventureFullSync = Date.now();
      State.save();
    } catch { /* 云端失败时本机进度仍然保留 */ }
  }, force ? 400 : 4500);
}

async function advCloudPull() {
  if (!TB.isInApp || !TB.has('queryUserData') || !TB.userId()) return false;
  try {
    const res = await TB.callAsync('queryUserData', { user_id: TB.userId(), keyword: 'nav_adventure', rn: 3 });
    const list = (res && res.list) || [];
    for (const item of list) {
      try {
        const remote = JSON.parse(item.content || '{}');
        if (!remote || !remote.v) continue;
        const localMeta = advReadJson(ADV_META_KEY, null) || {};
        const endings = Array.from(new Set([].concat(localMeta.endings || [], (remote.meta && remote.meta.endings) || [])));
        const legends = Array.from(new Set([].concat(localMeta.legends || [], (remote.meta && remote.meta.legends) || [])));
        if (endings.length || legends.length) {
          advWriteJson(ADV_META_KEY, {
            endings,
            legends,
            runs: Math.max(Number(localMeta.runs) || 0, Number(remote.meta && remote.meta.runs) || 0)
          });
        }
        if (!advReadJson(ADV_STATE_KEY, null) && remote.state) advWriteJson(ADV_STATE_KEY, remote.state);
        return true;
      } catch { /* 单条损坏不影响继续 */ }
    }
  } catch { /* 静默降级 */ }
  return false;
}

function advSetupBridge() {
  window.__QDU_ADV_HOOK__ = function (type, p) {
    if (!p) return;
    if (type === 'save') { advCloudSync(false); return; }
    if (type !== 'ending') return;
    const endings = Array.from(new Set(p.endings || []));
    const legends = Array.from(new Set(p.legends || []));
    const endingTotal = Number(p.endingTotal) || 56;
    const legendTotal = Number(p.legendTotal) || 10;
    const completion = Math.round(((endings.length + legends.length * 0.5) /
      Math.max(1, endingTotal + legendTotal * 0.5)) * 100);
    const money = Math.max(0, Math.round(Number(p.money) || 0));
    if (!p.modUsed) {
      setGameBest('adventure', endings.length);
      setGameBest('adventure-endings', endings.length);
      setGameBest('adventure-money', money);
      setGameBest('adventure-complete', completion);
    }
    State.data.adventureFull = {
      at: Date.now(),
      endingId: p.endingId || '',
      endingTitle: p.endingTitle || '',
      endings: endings.length,
      legends: legends.length,
      money,
      completion,
      modUsed: !!p.modUsed
    };
    State.save();
    if (!p.modUsed) {
      const msg = '结局 ' + endings.length + '/' + endingTotal + ' · 生活费 ' + money + ' · 完成度 ' + completion + '%';
      try { GameScore.submit('adventure-endings', endings.length, msg); } catch { /* noop */ }
      try { GameScore.submit('adventure-money', Math.max(1, money), msg); } catch { /* noop */ }
      try { GameScore.submit('adventure-complete', Math.max(1, completion), msg); } catch { /* noop */ }
    }
    advCloudSync(true);
  };
  window.__QDU_ADV_SHARE__ = function (payload) {
    const title = (payload && payload.title) || '青大奇遇记 · 完整版';
    const text = (payload && payload.text) || '';
    if (TB.has('share')) {
      TB.share({
        title,
        desc: text.slice(0, 220),
        img: 'https://iceoftea.github.io/QDU-Nav/logo.png',
        url_query: { target_page: 'games' }
      });
      return true;
    }
    copyText(text);
    toast('已复制结局文案，去贴吧分享吧');
    return true;
  };
  if (!window.__qduAdvWatch) {
    window.__qduAdvWatch = true;
    window.addEventListener('hashchange', () => {
      if (!location.hash.startsWith('#/games/adventure') && window.QDUAdventureFull) {
        try { window.QDUAdventureFull.unmount(); } catch { /* noop */ }
        window.__QDU_ADV_HOOK__ = null;
        window.__QDU_ADV_SHARE__ = null;
      }
    });
  }
}

function advFullPage() {
  return '<div class="qdu-adv-host" id="qdu-adv-host">' +
    '<div class="adv-boot"><i></i><b>正在铺开四年时间线…</b>' +
    '<span>完整版 · 14 专业 · 50+ 结局 · 首屏加载需要一点时间</span></div>' +
  '</div>';
}

function advFullAfter() {
  const host = document.getElementById('qdu-adv-host');
  if (!host) return;
  if (!window.QDUAdventureFull) {
    host.innerHTML = '<div class="adv-boot"><b>完整版加载失败</b><span>请退出重进，或更新到最新版本</span></div>';
    return;
  }
  advSetupBridge();
  const start = () => {
    try {
      window.QDUAdventureFull.mount(host, {
        backLabel: '返回游戏角',
        onBack: function () { Router.go('#/games'); }
      });
    } catch (e) {
      console.error('[adventure] mount failed', e);
      host.innerHTML = '<div class="adv-boot"><b>完整版启动失败</b><span>请返回重试</span></div>';
    }
  };
  if (!advPulledOnce) {
    advPulledOnce = true;
    Promise.race([
      advCloudPull(),
      new Promise((resolve) => setTimeout(resolve, 2500))
    ]).finally(start);
  } else {
    start();
  }
}

Pages.games = function (route) {
  const sub = route.args[0] || '';
  if (sub === 'adventure') return advFullPage();
  if (sub === 'leader') return leaderPage();
  if (sub === 'guess') return guessPage();
  if (sub === '2048') return game2048Page();
  if (sub === 'quiz') return quizPage();
  if (sub === 'rank') return gameRankPage();
  return gamesHomePage();
};

Pages.games.after = function (route) {
  const sub = route.args[0] || '';
  if (sub === 'adventure') return advFullAfter();
  if (sub === 'leader') return leaderAfter();
  if (sub === 'guess') return guessAfter();
  if (sub === '2048') return game2048After();
  if (sub === 'quiz') return quizAfter();
  if (sub === 'rank') return gameRankAfter();
  return gamesHomeAfter();
};

/* ---------- 游戏中心 ---------- */
const GAME_LIST = [
  { id: 'adventure', name: '青大奇遇记', emoji: '🧭', cls: 'g-adventure', desc: '完整版：14 专业、临床五年制、贴吧线、50+ 结局与雷达结算', tag: '完整版', best: '结局' },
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

/* ============================================================
   青大奇遇记 · 文字冒险
   ============================================================ */

const ADV_ATTRS = [
  { k: 'study', n: '学业', e: '📚', c: '#1b66c9' },
  { k: 'social', n: '社交', e: '🤝', c: '#b45309' },
  { k: 'body', n: '体力', e: '🏃', c: '#0f766e' },
  { k: 'mind', n: '心态', e: '🌤️', c: '#7c3aed' }
];

const ADV_START = 'start';

const ADV = {
  start: {
    ch: 1, title: '金家岭报到', text: '九月的青岛，海风把录取通知书吹得哗哗响。大一新生先在金家岭校区报到，校门口拖着行李箱的人排成长队。远处是剑湖，学长指着旁边的食堂说：「那就是水上餐厅。」手机里三条消息：室友喊你回宿舍，社团在操场摆摊，还有一条提醒你领军训服。',
    choices: [
      { t: '先去宿舍，认识室友', e: { social: 6, body: 2 }, next: 'dorm', note: '你推开宿舍门，三个陌生人正互相递水，像认识了很久。' },
      { t: '绕剑湖走一圈，熟悉校园', e: { mind: 5, body: 5 }, next: 'walk', note: '剑湖的风把暑气吹散，你拍下了第一张校园照。' },
      { t: '去水上餐厅吃第一顿饭', e: { study: 3, social: 3, mind: 2 }, next: 'canteen', note: '你端着餐盘找座位，第一次见识到饭点的战斗力。' }
    ]
  },
  canteen: {
    ch: 1, title: '水上餐厅', text: '水上餐厅的窗口排着长队。你前面的人熟练地点了「一食堂麻辣烫」，后面的学姐在纠结「三食堂吊炉烤肉」。你端着餐盘站在人群里，忽然意识到：大学四年，可能要在这里解决很多顿饭。',
    choices: [
      { t: '拼桌认识新同学', e: { social: 5, mind: 2 }, next: 'dorm', note: '你和两个陌生人拼桌，聊着聊着发现是同一个学院。' },
      { t: '吃完去操场看百团大战', e: { social: 4, body: 5 }, next: 'walk', note: '操场边摆满了社团摊位，学长学姐塞给你一摞传单。' }
    ]
  },
  dorm: {
    ch: 1, title: '宿舍夜谈', text: '室友们正围着电脑打游戏，见你回来热情地递上耳机。有人从行李箱里掏出一袋家乡特产，有人已经开始研究「大二搬浮山」的路线。班群通知：今晚第一次班会，竞选班委。',
    choices: [
      { t: '和室友开黑，先熟起来', e: { social: 6, study: -3, mind: 2 }, next: 'classmeet', note: '一局打完，你们已经互相起了外号。' },
      { t: '婉拒，去教室准备班会', e: { study: 4, social: -2 }, next: 'classmeet', note: '你提前到了教室，把竞选稿写在本子上。' }
    ]
  },
  walk: {
    ch: 1, title: '百团大战', text: '操场边摆满了社团摊位：辩论社、编程协会、摄影社、篮球社，还有国旗护卫队在招新。学长学姐热情地往你手里塞传单，有人喊：「学弟，加个社团呗，二课分好拿！」',
    choices: [
      { t: '加入辩论社', e: { social: 6, mind: 3 }, f: 'club', next: 'classmeet', note: '你在报名表上写下名字，学长说下周就有新生赛。' },
      { t: '加入编程协会', e: { study: 5, social: 3 }, f: 'tech', next: 'classmeet', note: '协会群里正在讨论算法题，你默默收藏了。' },
      { t: '只拿传单，去图书馆躲清静', e: { mind: 3, study: 3 }, next: 'library', note: '你把传单叠好塞进包里，决定先观察一周。' }
    ]
  },
  library: {
    ch: 1, title: '图书馆偶遇', text: '金家岭校区的图书馆不大，但自习的人不少。你在书架间遇到一位抱着厚厚专业书的学长，他看你盯着课程表发呆，主动问你是不是新生。窗外能看到剑湖的一角。',
    choices: [
      { t: '请他推荐选课和老师', e: { study: 4, social: 3 }, next: 'classmeet', note: '学长给你列了一份「避坑清单」，你如获至宝。' },
      { t: '道谢后自己安静看书', e: { study: 6, mind: 2 }, next: 'classmeet', note: '你借了一本专业导论，在窗边坐到闭馆。' }
    ]
  },
  classmeet: {
    ch: 1, title: '第一次班会', text: '班主任让大家自我介绍，然后竞选班委。教室里安静得能听见空调声。你发现班里有一半人来自省内，另一半从全国各地赶来，有人已经开始盘算周末去台东怎么走。',
    choices: [
      { t: '上台竞选班长', e: { social: 7, mind: 3 }, f: 'leader', next: 'midterm', note: '你讲完最后一句话，台下响起掌声。' },
      { t: '报名学习委员', e: { study: 5, social: 3 }, f: 'committe', next: 'midterm', note: '你成了老师和同学之间的那座小桥。' },
      { t: '安静旁听，先观察', e: { mind: 4, study: 2 }, next: 'midterm', note: '你把每个人的名字和特点记在本子上。' }
    ]
  },
  midterm: {
    ch: 1, title: '期末周', text: '第一次期末周来得比想象中快。高数、英语、专业导论堆在桌上，宿舍里有人通宵，有人已经开始摆烂。图书馆的座位早上七点就被占满，剑湖边的长椅上全是背书的人。',
    choices: [
      { t: '泡图书馆，规律复习', e: { study: 9, body: -3, mind: -1 }, next: 'move', note: '你每天八点出门，闭馆才回，笔记写了厚厚一本。' },
      { t: '和室友通宵突击', e: { study: 5, body: -6, social: 3 }, next: 'move', note: '凌晨三点的宿舍，泡面味和公式一起飘。' },
      { t: '去剑湖边背书，抓重点', e: { study: 6, mind: 4 }, next: 'move', note: '湖风把困意吹走，你按重点复习，考试时反而很清醒。' }
    ]
  },
  move: {
    ch: 2, title: '搬校区', text: '大二开学，计科、物理、材料等学院要从金家岭搬去浮山。行李装了一整车，校车沿着香港东路往西开。下车的那一刻，你抬头看见浮山就在身后，学长说：「欢迎来到爬山大学，以后上课先爬坡。」',
    choices: [
      { t: '提前去踩点教学楼', e: { body: 6, mind: 4, study: 2 }, next: 'sophomore', note: '你从宿舍走到博文楼，来回两趟，腿已经开始酸。' },
      { t: '先和室友把宿舍收拾好', e: { social: 5, body: 3 }, next: 'sophomore', note: '你们把行李归位，窗外能看见浮山的轮廓。' },
      { t: '坐校车回金家岭再看一眼剑湖', e: { mind: 5, social: 2 }, next: 'sophomore', note: '你在剑湖边站了一会儿，和一年前的自己说了声再见。' }
    ]
  },
  sophomore: {
    ch: 2, title: '专业分流', text: '专业分流摆在面前。热门方向竞争激烈，兴趣方向人少但前景未知。辅导员说：「选之前想清楚，别只看今年什么火。」父母在电话里各有各的建议，宿舍群里也在互相打听。',
    choices: [
      { t: '冲最热门的专业', e: { study: 7, mind: -3 }, f: 'hot_major', next: 'contest', note: '你咬咬牙递了申请，排名刚好压线。' },
      { t: '选自己真正感兴趣的方向', e: { study: 4, mind: 6 }, f: 'interest', next: 'contest', note: '你在志愿表上写下那个让眼睛发亮的名字。' },
      { t: '跟着好朋友选', e: { social: 5, study: 2 }, next: 'contest', note: '你和朋友分到了同一个班，心里踏实不少。' }
    ]
  },
  contest: {
    ch: 2, title: '竞赛与实验室', text: '专业课老师发来消息：挑战杯缺人，实验室在招本科生，AI 编程马拉松也开始报名。另一边，社团正在筹备校园活动。你算了算时间，发现哪条路都不轻松。',
    choices: [
      { t: '组队参加挑战杯', e: { study: 7, body: -3, social: 3 }, f: 'contest', next: 'love', note: '你们队在实验室熬了三个通宵，最后拿了省奖。' },
      { t: '进实验室跟老师做项目', e: { study: 8, social: -2, mind: 2 }, f: 'research', next: 'love', note: '你第一次读到真正的论文，也第一次知道自己有多菜。' },
      { t: '和朋友把社团活动做成校园品牌', e: { social: 8, study: 2, mind: 3 }, f: 'startup', next: 'love', note: '活动办成了系列，你们开始认真讨论要不要注册个工作室。' }
    ]
  },
  love: {
    ch: 2, title: '心动与陪伴', text: '这段时间，有个人总在图书馆同一张桌子出现。你们从借笔开始，聊到课程、电影和未来。周末你们会绕着慧湖走一圈，或者坐公交去台东吃夜宵。与此同时，室友最近情绪低落。',
    choices: [
      { t: '勇敢表白', e: { social: 6, mind: 6, study: -2 }, f: 'love', next: 'junior', note: '对方笑着说：「我等你这句话很久了。」' },
      { t: '先陪室友走出低谷', e: { social: 5, mind: 4 }, f: 'friend', next: 'junior', note: '你陪室友在操场走了很多圈，他终于笑了。' },
      { t: '把心思放回自己身上', e: { study: 4, body: 6, mind: 3 }, next: 'junior', note: '你开始跑步、早睡，把生活过得更像自己。' }
    ]
  },
  junior: {
    ch: 3, title: '实习季', text: '大三的秋天，简历还是一片空白。大厂实习、青岛本地企业、留校科研，三条路摆在面前。学长说：「海信、海尔、歌尔每年都来，但竞争也不小。」你看着招聘网站，关掉又打开。',
    choices: [
      { t: '投大厂，去大城市看看', e: { study: 5, social: 4, body: -3 }, f: 'intern', next: 'future', note: '你挤过早高峰的地铁，也在工位上见过凌晨的灯。' },
      { t: '去青岛本地企业，稳一点', e: { study: 3, social: 3, mind: 4 }, f: 'intern', next: 'future', note: '公司离学校不远，你周末还能回浮山吃顿饭。' },
      { t: '留在实验室做科研', e: { study: 8, social: -2 }, f: 'research', next: 'future', note: '你开始独立跑实验，第一次体会到「做出东西」的快乐。' }
    ]
  },
  future: {
    ch: 3, title: '岔路口', text: '保研名额、考研自习室、秋招宣讲会同时向你招手。宿舍夜谈的话题从游戏变成了未来，每个人都有些焦虑。图书馆的灯亮到很晚，剑湖和慧湖边的背书声此起彼伏。',
    choices: [
      { t: '冲保研，把绩点拉满', e: { study: 9, body: -4, mind: -2 }, f: 'baoyan', next: 'pressure', note: '你把所有选修课都选成了给分好的，绩点一点点往上爬。' },
      { t: '准备考研，再拼一次', e: { study: 7, mind: -3, body: -2 }, f: 'kaoyan', next: 'pressure', note: '你在自习室占了一个固定座位，桌上贴满倒计时。' },
      { t: '直接工作，先养活自己', e: { social: 5, study: 2, mind: 3 }, f: 'job', next: 'pressure', note: '你改好简历，开始一场接一场地面试。' }
    ]
  },
  pressure: {
    ch: 3, title: '压力爆表', text: '连续几周的连轴转之后，你在某个深夜突然什么都不想做了。手机屏幕亮着，消息一条接一条。窗外是浮山的轮廓，楼下食堂的灯还亮着。',
    choices: [
      { t: '去操场跑几圈', e: { body: 16, mind: 6, study: -2 }, next: 'senior', note: '汗水把脑子里的噪音冲淡了，你重新找回节奏。' },
      { t: '找朋友去台东吃夜宵', e: { social: 6, mind: 7 }, next: 'senior', note: '朋友没有讲大道理，只请你吃了一顿热乎的野馄饨。' },
      { t: '给自己放个假，去海边走走', e: { study: -8, mind: 7, body: 4 }, f: 'comeback', next: 'senior', note: '你没有硬撑，给自己放了个假。回来后反而想清楚了。' }
    ]
  },
  senior: {
    ch: 4, title: '毕业设计', text: '大四，毕业设计选题发下来。有人抢热门题，有人想水过去，也有人想认真做点能写进简历的东西。导师说：「别选太大的题，能做完比做得漂亮重要。」',
    choices: [
      { t: '认真做一个完整的项目', e: { study: 8, body: -3, mind: 2 }, f: 'thesis_good', next: 'trip', note: '你从零搭起系统，答辩时老师问了很久，最后点了头。' },
      { t: '选个稳妥题，按时交', e: { study: 3, mind: 3 }, next: 'trip', note: '你没有折腾，顺利通过，把时间留给了更重要的人。' },
      { t: '换一个自己真正想做的题', e: { study: 5, mind: 5, social: 2 }, f: 'thesis_own', next: 'trip', note: '你做了一个很小众但很有趣的东西，意外拿了好评。' }
    ]
  },
  trip: {
    ch: 4, title: '毕业旅行', text: '论文提交后，宿舍群开始讨论毕业旅行。有人想去石老人看日出，有人想坐公交去台东吃最后一顿夜市，也有人想留在学校，把浮山、剑湖、慧湖没走完的地方走一遍。',
    choices: [
      { t: '和室友去石老人看日出', e: { social: 7, mind: 6, body: 8 }, f: 'trip_sea', next: 'graduation', note: '凌晨四点的海边，你们冻得发抖，却笑得很大声。' },
      { t: '回家陪父母吃顿饭', e: { mind: 7, social: 3 }, f: 'trip_home', next: 'graduation', note: '妈妈做了一桌菜，爸爸难得没有催你找工作。' },
      { t: '一个人把校园再走一遍', e: { mind: 8, study: 2 }, f: 'trip_solo', next: 'graduation', note: '你从浮山走到慧湖，把四年的路重新走了一遍。' }
    ]
  },
  graduation: {
    ch: 4, title: '毕业典礼', text: '学位服、鲜花、相机，还有怎么也拍不全的合影。主持人念到你的名字时，你忽然想起四年前拖着行李箱站在金家岭校门口的那个下午。海风从远处吹来，带着一点咸味。',
    choices: [
      { t: '上台作为代表发言', e: { social: 6, mind: 5 }, next: 'final', note: '你讲起海风、剑湖和宿舍夜谈，台下有人红了眼眶。' },
      { t: '和重要的人安静合影', e: { social: 5, mind: 6 }, next: 'final', note: '你们没有说太多，只约定以后常联系。' },
      { t: '提前离场，去海边走走', e: { mind: 7, body: 2 }, next: 'final', note: '你沿着海边走了很久，把四年慢慢放下。' }
    ]
  },

  end_academic: {
    end: true, emoji: '🎓', title: '学术之星', text: '你带着扎实的绩点和科研经历毕业，拿到了理想学校的推免资格。导师说：「你是我带过最坐得住的学生。」你想起那些在实验室熬过的夜，和浮山脚下亮到很晚的灯。'
  },
  end_bigco: {
    end: true, emoji: '💼', title: '大厂新星', text: '你带着几段实习和完整的项目毕业，顺利进入心仪的公司。入职第一天，你在工位上贴了一张青岛的海。忙碌的时候抬头看看，就想起浮山的风。'
  },
  end_startup: {
    end: true, emoji: '🚀', title: '校园创业家', text: '你和伙伴把社团里的小点子做成了真正的小生意。从学校旁边的咖啡馆起步，毕业时，公司已经有了第一间办公室。你知道前路很难，但你已经习惯了从零开始。'
  },
  end_leader: {
    end: true, emoji: '🏆', title: '社团领袖', text: '四年里你组织了无数场活动，从百团大战到毕业晚会，认识了大半个学校的人。毕业那天，很多人来和你合影。你忽然明白，大学给你的不只是知识，还有一群愿意一起做事的人。'
  },
  end_sport: {
    end: true, emoji: '🏃', title: '运动健将', text: '你把操场跑成了第二个宿舍。体测轻松满分，校运会拿过名次，连毕业旅行都是骑行。你带着一身好体力和好心情离开校园，准备去跑更远的路。'
  },
  end_happy: {
    end: true, emoji: '🌤️', title: '快乐毕业人', text: '你没有被绩点和 offer 绑架，认真上课，也认真生活。毕业时，你的相册里全是仁园的烤鸭饭、台东的夜市、剑湖和慧湖的日落。你说，这四年没有白过。'
  },
  end_comeback: {
    end: true, emoji: '🌱', title: '逆风翻盘', text: '前几年你走过弯路，成绩单不太好看，也迷茫过很久。但在最后一年，你重新捡起课本，在考研自习室一点点把坑填上。毕业那天，你没有拿到最耀眼的结果，却拿回了对自己的信心。'
  },
  end_normal: {
    end: true, emoji: '🎒', title: '普通而闪光的四年', text: '你没有成为传奇，也没有掉队。你有过通宵、挂科边缘、心动和告别，也有一群能随时约饭的朋友。毕业照上你笑得很普通，但你知道，这四年只属于你。'
  }
};


function advDefault() {
  return {
    node: ADV_START,
    attrs: { study: 40, social: 40, body: 40, mind: 50 },
    flags: [],
    log: [],
    ts: Date.now(),
    done: false,
    ending: '',
    started: false
  };
}

function advState() {
  if (!State.data.adventure || !ADV[State.data.adventure.node]) {
    State.data.adventure = advDefault();
  }
  const st = State.data.adventure;
  if (!st.started && (st.log || []).length) st.started = true;
  return st;
}

function advAttrBar(st) {
  return '<div class="adv-attrs">' + ADV_ATTRS.map((a) => {
    const v = Math.max(0, Math.min(100, Number(st.attrs[a.k]) || 0));
    return '<div class="adv-attr"><span class="aa-ico">' + a.e + '</span>' +
      '<span class="aa-name">' + a.n + '</span>' +
      '<span class="aa-track"><i style="width:' + v + '%;background:' + a.c + '"></i></span>' +
      '<b>' + v + '</b></div>';
  }).join('') + '</div>';
}

function advEndingNode(st) {
  const a = st.attrs, f = st.flags || [];
  if (a.study >= 85 && (f.indexOf('research') >= 0 || f.indexOf('baoyan') >= 0)) return 'end_academic';
  if ((f.indexOf('startup') >= 0 && a.social >= 75) || (a.social >= 85 && a.study >= 55)) return 'end_startup';
  if (f.indexOf('intern') >= 0 && a.study >= 68) return 'end_bigco';
  if ((f.indexOf('comeback') >= 0 && a.study < 60) || (a.study < 55 && a.mind >= 70)) return 'end_comeback';
  if (a.social >= 80) return 'end_leader';
  if (a.body >= 70) return 'end_sport';
  if (a.mind >= 80) return 'end_happy';
  return 'end_normal';
}

function advPage() {
  const st = advState();
  const node = ADV[st.node] || ADV[ADV_START];
  if (node.end) return advEndingPage(node, st);
  if (!st.started) return advIntroPage();
  const pct = Math.min(100, Math.round(((st.ch || node.ch || 1) - 1) / 4 * 100));
  return gameTop('青大奇遇记', '第 ' + (node.ch || 1) + ' 章 · ' + (st.log.length + 1) + ' 个选择',
      '<button class="icon-btn" id="adv-restart" aria-label="重开">↻</button>') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="bar-track" style="margin:4px 0 10px"><i style="width:' + Math.max(6, pct) + '%"></i></div>' +
      advAttrBar(st) +
      '<div class="adv-scene">' +
        '<div class="adv-ch">第 ' + (node.ch || 1) + ' 章 · 青岛大学</div>' +
        '<div class="adv-title">' + esc(node.title) + '</div>' +
        '<div class="adv-text">' + esc(node.text) + '</div>' +
      '</div>' +
      '<div class="adv-choices">' + node.choices.map((c, i) =>
        '<button class="adv-choice" data-adv-choice="' + i + '">' +
          '<span class="ac-no">' + (i + 1) + '</span><span class="ac-t">' + esc(c.t) + '</span><span class="ac-go">›</span>' +
        '</button>').join('') + '</div>' +
      '<div class="tiny muted center" style="padding:12px 0">选择会自动保存，下次打开继续 · 结局共 8 种</div>' +
    '</div>';
}

function advIntroPage() {
  const endings = State.data.adventureEndings || [];
  return gameTop('青大奇遇记', '文字冒险 · 四年大学生活') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="adv-cover">' +
        '<div class="adv-cover-sky"></div>' +
        '<div class="adv-cover-emoji">🧭</div>' +
        '<div class="adv-cover-title">青大奇遇记</div>' +
        '<div class="adv-cover-sub">从报到日到毕业典礼，你的每个选择都算数</div>' +
        '<div class="adv-cover-tags"><span>4 章</span><span>16 个选择</span><span>8 种结局</span></div>' +
      '</div>' +
      '<div class="card" style="margin-top:12px"><div class="small muted" style="line-height:1.9">' +
        '· 每次选择会改变 <b>学业 / 社交 / 体力 / 心态</b> 四项属性<br>' +
        '· 属性、社团、科研、实习等经历共同决定结局<br>' +
        '· 进度自动保存并随云同步，换设备也能接着玩<br>' +
        '· 已解锁结局会收进「结局册」，欢迎反复挑战' +
      '</div></div>' +
      '<button class="btn btn-primary btn-block" style="margin-top:14px" id="adv-start">开始大学生活</button>' +
      (endings.length ? '<div class="section" style="margin-top:16px"><div class="section-head"><div class="section-title" style="font-size:14px">结局册 · ' + endings.length + '/8</div></div>' +
        '<div class="adv-endings">' + endings.map((id) => {
          const n = ADV[id];
          return n ? '<div class="adv-ending-chip"><span>' + n.emoji + '</span>' + esc(n.title) + '</div>' : '';
        }).join('') + '</div></div>' : '') +
      '<div class="tiny muted center" style="padding:16px 0">故事纯属虚构 · 如有雷同，都是青春</div>' +
    '</div>';
}

function advEndingPage(node, st) {
  const endings = State.data.adventureEndings || [];
  const all = Object.keys(ADV).filter((k) => ADV[k].end);
  const attrs = st.attrs || {};
  return gameTop('青大奇遇记', '结局 · ' + node.title) +
    '<div class="page" style="padding-top:4px">' +
      '<div class="adv-end-hero">' +
        '<div class="ae-emoji">' + node.emoji + '</div>' +
        '<div class="ae-label">你解锁了结局</div>' +
        '<div class="ae-title">' + esc(node.title) + '</div>' +
        '<div class="ae-text">' + esc(node.text) + '</div>' +
      '</div>' +
      '<div class="card" style="margin-top:12px"><div class="field-label">四年属性</div>' +
        advAttrBar(st) +
        '<div class="tiny muted" style="margin-top:8px">共做出 ' + (st.log || []).length + ' 个选择 · ' +
          '已解锁 ' + endings.length + '/' + all.length + ' 个结局</div></div>' +
      '<div class="row wrap" style="gap:8px;margin-top:12px">' +
        '<button class="btn btn-primary" style="flex:1" id="adv-share">分享结局</button>' +
        '<button class="btn btn-soft" style="flex:1" id="adv-ai">AI 毕业寄语</button>' +
        '<button class="btn" style="flex:0 0 52px" id="adv-restart" aria-label="重开">↻</button>' +
      '</div>' +
      '<div id="adv-ai-box" class="card" style="margin-top:10px;display:none"></div>' +
      '<div class="section" style="margin-top:16px"><div class="section-head"><div class="section-title" style="font-size:14px">结局册 · ' + endings.length + '/' + all.length + '</div></div>' +
        '<div class="adv-endings">' + all.map((id) => {
          const n = ADV[id];
          const got = endings.indexOf(id) >= 0;
          return '<div class="adv-ending-chip' + (got ? ' got' : '') + '"><span>' + (got ? n.emoji : '🔒') + '</span>' + (got ? esc(n.title) : '未解锁') + '</div>';
        }).join('') + '</div></div>' +
      '<div class="tiny muted center" style="padding:16px 0">每条路都值得走一遍 · 点击右上角可重新开始</div>' +
    '</div>';
}

function advAfter() {
  const start = $('#adv-start');
  if (start) start.onclick = () => {
    const st = advState();
    st.started = true;
    st.ts = Date.now();
    State.save();
    render();
  };
  const restart = $('#adv-restart');
  if (restart) restart.onclick = async () => {
    if (await confirmBox('重新开始', '当前进度会被清空，但已解锁的结局会保留。确定吗？', '重新开始')) {
      State.data.adventure = advDefault();
      State.save();
      render();
    }
  };
  $$('[data-adv-choice]').forEach((btn) => {
    btn.onclick = () => advChoose(Number(btn.getAttribute('data-adv-choice')));
  });
  const share = $('#adv-share');
  if (share) share.onclick = () => {
    const st = advState();
    const node = ADV[st.node] || {};
    const text = '我在《青大奇遇记》解锁了结局「' + (node.title || '') + '」\n' +
      '学业 ' + st.attrs.study + ' · 社交 ' + st.attrs.social + ' · 体力 ' + st.attrs.body + ' · 心态 ' + st.attrs.mind + '\n' +
      '来青大导航游戏角，走出你的四年。';
    if (TB.has('share')) TB.share({ title: '青大奇遇记 · ' + (node.title || ''), desc: text, img: 'https://iceoftea.github.io/QDU-Nav/logo.png', url_query: { target_page: 'games' } });
    else copyText(text);
  };
  const ai = $('#adv-ai');
  if (ai) ai.onclick = () => advAiEpilogue();
}

function advChoose(i) {
  const st = advState();
  const node = ADV[st.node];
  if (!node || !node.choices || !node.choices[i]) return;
  const c = node.choices[i];
  const parts = [];
  for (const k of Object.keys(c.e || {})) {
    const before = Number(st.attrs[k]) || 0;
    const after = Math.max(0, Math.min(100, before + Number(c.e[k])));
    st.attrs[k] = after;
    parts.push((ADV_ATTRS.find((a) => a.k === k) || {}).n + (after - before >= 0 ? ' +' : ' ') + (after - before));
  }
  if (c.f && st.flags.indexOf(c.f) < 0) st.flags.push(c.f);
  st.log.push({ n: st.node, t: c.t, ts: Date.now() });
  st.ts = Date.now();
  if (parts.length) toast(parts.join(' · '));
  TB.haptic();
  if (c.next === 'final') {
    const endId = advEndingNode(st);
    st.node = endId;
    st.done = true;
    st.ending = endId;
    const list = State.data.adventureEndings || [];
    if (list.indexOf(endId) < 0) State.data.adventureEndings = list.concat([endId]);
    gameEarn('完成青大奇遇记');
    const score = (State.data.adventureEndings || []).length;
    setGameBest('adventure', score);
    GameScore.submit('adventure', score, '解锁结局 ' + score + '/8');
    State.data.gamePlays = State.data.gamePlays || {};
    State.data.gamePlays.adventure = (Number(State.data.gamePlays.adventure) || 0) + 1;
  } else {
    st.node = c.next;
  }
  State.save();
  render();
}

async function advAiEpilogue() {
  const box = $('#adv-ai-box');
  if (!box) return;
  const st = advState();
  const node = ADV[st.node] || {};
  const key = 'qdu_nav_adv_ai_v1';
  const cnt = Store.get(key, { d: todayKey(), n: 0 });
  if (cnt.d !== todayKey()) { cnt.d = todayKey(); cnt.n = 0; }
  if (!TB.isInApp || !TB.has('generateText')) {
    box.style.display = '';
    box.innerHTML = '<div class="tiny muted">AI 毕业寄语需要在贴吧 App 内使用。你可以先分享结局，或再走一条不同的路。</div>';
    return;
  }
  if (cnt.n >= 3) {
    box.style.display = '';
    box.innerHTML = '<div class="tiny muted">今天的 3 次 AI 寄语已经用完啦，明天再来。</div>';
    return;
  }
  box.style.display = '';
  box.innerHTML = '<div class="ai-typing"><i></i><i></i><i></i></div>';
  try {
    const prompt = '你是青岛大学的学生。请根据这段大学经历，写一段 80 字以内的毕业寄语，真诚、有画面感、不要鸡汤套话。\n' +
      '结局：' + (node.title || '') + '\n' +
      '属性：学业 ' + st.attrs.study + '，社交 ' + st.attrs.social + '，体力 ' + st.attrs.body + '，心态 ' + st.attrs.mind + '\n' +
      '经历：' + (st.log || []).map((x) => x.t).join('；');
    const res = await TB.callAsync('generateText', { content: prompt });
    const text = (res && (res.result || res.text)) || '';
    cnt.n++;
    Store.set(key, cnt);
    box.innerHTML = '<div class="field-label">贴吧 AI · 写给你的毕业寄语</div>' +
      '<div style="font-size:13px;line-height:1.9">' + esc(String(text).trim() || '这次没有生成出来，再试一次吧。') + '</div>';
  } catch (e) {
    box.innerHTML = '<div class="tiny muted">AI 暂时没有响应（' + esc(e.message || '网络错误') + '），稍后再试。</div>';
  }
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
  { id: 'guessBuilding', n: '猜楼', unit: '分' },
  { id: 'adventure-endings', n: '奇遇', unit: '结局' }
];
const GAME_RANK_ADV_TABS = [
  { id: 'adventure-endings', n: '结局图鉴', unit: '个' },
  { id: 'adventure-money', n: '生活费结余', unit: '元' },
  { id: 'adventure-complete', n: '完成度', unit: '%' }
];
function gameRankTabOf(id) {
  return GAME_RANK_ADV_TABS.find((x) => x.id === id) ||
    GAME_RANK_TABS.find((x) => x.id === id) ||
    GAME_RANK_TABS[0];
}
let GAME_RANK_TAB = 'campus2048';
let GAME_RANK_DATA = null;
let GAME_RANK_BUSY = false;

function gameRankPage() {
  const tab = gameRankTabOf(GAME_RANK_TAB);
  const isAdv = tab.id.indexOf('adventure') === 0;
  const rows = GAME_RANK_DATA || [];
  const mine = gameBest(tab.id);
  return gameTop('游戏榜', '和同学比比谁更会玩') +
    '<div class="page" style="padding-top:4px">' +
      '<div class="seg">' + GAME_RANK_TABS.map((t) =>
        '<button class="' + (t.id === GAME_RANK_TAB || (t.id === 'adventure-endings' && isAdv) ? 'active' : '') + '" data-grank-tab="' + t.id + '">' + t.n + '</button>').join('') + '</div>' +
      (isAdv ? '<div class="seg" style="margin-top:-6px">' + GAME_RANK_ADV_TABS.map((t) =>
        '<button class="' + (t.id === GAME_RANK_TAB ? 'active' : '') + '" data-grank-tab="' + t.id + '">' + t.n + '</button>').join('') + '</div>' : '') +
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
        '· 2048 分数、校领导匹配度、猜楼剩余次数；奇遇记分结局图鉴 / 生活费结余 / 完成度三榜' +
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
