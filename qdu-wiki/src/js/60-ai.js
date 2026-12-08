/* ============================================================
   60 · 百科问答（本地知识检索，不依赖外部模型）
   ============================================================ */

const AI_CHAT_KEY = 'qdu_wiki_ai_chat_v1';
const AI = {
  messages: [],
  busy: false,
  load() {
    try {
      const arr = Store.get(AI_CHAT_KEY, []);
      this.messages = Array.isArray(arr) ? arr.slice(-20) : [];
    } catch { this.messages = []; }
    if (!this.messages.length) {
      this.messages = [{
        role: 'ai',
        text: '你好，我是青大百科问答助手。\n可以问我宿舍、食堂、选课、转专业、医保、快递等校园问题；我会从本地百科中查找内容，并给出出处。',
        src: [],
        ts: Date.now()
      }];
    }
  },
  save() {
    try { Store.set(AI_CHAT_KEY, this.messages.slice(-20)); } catch { /* noop */ }
  },
  clear() {
    this.messages = [];
    try { Store.set(AI_CHAT_KEY, []); } catch { /* noop */ }
    this.load();
    this.save();
  }
};
AI.load();

function aiContextPage(route) {
  const idx = Number(route.query.page);
  return PAGE_BY_ID.get(idx) || null;
}

const AI_STOP_WORDS = new Set([
  '什么', '怎么', '怎样', '如何', '哪里', '哪个', '哪些', '几点', '多少', '多久',
  '为什', '请问', '可以', '能不', '有没', '是不', '一下', '这个', '那个', '我们',
  '现在', '今天', '明天', '学校', '青大', '青岛', '大学'
]);

function aiSearch(q, limit) {
  const direct = searchChunks(q, limit);
  if (direct.length) return direct;
  const raw = String(q || '').toLowerCase().replace(/[^\u4e00-\u9fa5a-z0-9]+/g, '');
  if (!raw) return [];
  const grams = new Set();
  if (/[\u4e00-\u9fa5]/.test(raw)) {
    for (let i = 0; i < raw.length - 1; i++) {
      const g = raw.slice(i, i + 2);
      if (!AI_STOP_WORDS.has(g)) grams.add(g);
    }
  } else {
    raw.split(/\s+/).forEach((w) => { if (w.length > 2) grams.add(w); });
  }
  const map = new Map();
  grams.forEach((g) => {
    searchChunks(g, 120).forEach((r) => {
      const cur = map.get(r.c.i) || { c: r.c, score: 0, hits: 0 };
      cur.score += r.score;
      cur.hits += 1;
      map.set(r.c.i, cur);
    });
  });
  return Array.from(map.values())
    .sort((a, b) => b.hits - a.hits || b.score - a.score || a.c.i - b.c.i)
    .slice(0, limit);
}

function aiSourcesFor(q, page) {
  if (page) {
    return chunksOfPage(page).slice(0, 6).map((c) => ({ c, score: 10 }));
  }
  return aiSearch(q, 4);
}

function aiLocalAnswer(q, results) {
  if (!results.length) {
    return '百科里暂时没有找到与「' + q + '」直接相关的内容。\n\n你可以：\n· 换一个更具体的关键词（如“宿舍 熄灯”“医保 报销”）\n· 去分类页按主题浏览\n· 在词条页发起讨论，让同学们补充';
  }
  const parts = results.slice(0, 3).map((r, i) => {
    const p = pageOfChunk(r.c);
    return '[' + (i + 1) + '] 《' + (p ? p.t : r.c.p) + '》· ' + r.c.t + '\n' + excerpt(r.c.s, 160);
  });
  return '根据百科资料，找到这些相关内容：\n\n' + parts.join('\n\n') +
    '\n\n以上为百科原文摘录，点击下方来源可查看完整词条。';
}

Pages.ai = function (route) {
  const ctxPage = aiContextPage(route);
  const chips = ctxPage
    ? ['这一页的重点是什么？', '新生最需要注意什么？', '还有哪些相关页面？']
    : ['宿舍几点熄灯？', '食堂怎么走？', '怎么转专业？', '医保怎么报销？', '校园网怎么办？', '快递在哪取？'];
  return (
    '<div class="detail-top">' +
      '<button class="icon-btn" data-nav="back" aria-label="返回">' + ico('back', 18) + '</button>' +
      '<div class="grow"><div class="detail-top-title" style="opacity:1">百科问答</div></div>' +
      '<button class="icon-btn" id="ai-clear" aria-label="清空">' + ico('refresh', 16) + '</button>' +
    '</div>' +
    '<div class="ai-page">' +
      (ctxPage ? '<div class="px-16" style="padding-top:6px"><span class="chip chip-accent">正在问《' + esc(ctxPage.t) + '》' +
        '<button id="ai-clear-page" style="margin-left:4px;color:inherit">✕</button></span></div>' : '') +
      '<div class="ai-msgs" id="ai-msgs">' + AI.messages.map((m) => aiBubble(m)).join('') + '</div>' +
      '<div class="ai-chips" id="ai-chips">' + chips.map((c) =>
        '<button class="chip" data-ai-chip="' + escAttr(c) + '">' + esc(c) + '</button>').join('') + '</div>' +
      '<div class="ai-input">' +
        '<div class="ai-input-row">' +
          '<input class="input" id="ai-input" placeholder="问一个校园问题…" maxlength="300" enterkeyhint="send">' +
          '<button class="btn btn-primary btn-icon" id="ai-send" aria-label="发送">' + ico('send', 18) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="ai-note">回答来自本地百科内容 · 仅供参考 · 重要信息以学校官网为准</div>' +
    '</div>'
  );
};

function aiBubble(m) {
  if (m.role === 'me') {
    return '<div class="bubble me">' + esc(m.text) + '</div>';
  }
  const src = (m.src || []).length ? (
    '<div class="src-list">' + m.src.map((s) =>
      '<button class="src" style="text-align:left" data-nav="#/page/' + s.page + (s.chunk != null ? '?c=' + s.chunk : '') + '">' +
      '↗ ' + esc(s.title) + (s.section ? ' · ' + esc(s.section) : '') + '</button>').join('') + '</div>'
  ) : '';
  return '<div class="bubble ai">' + esc(m.text) + src + '</div>';
}

Pages.ai.after = function (route) {
  const input = $('#ai-input');
  const send = $('#ai-send');
  const ctxPage = aiContextPage(route);
  const scrollBottom = () => {
    const box = $('#ai-msgs');
    if (box) box.scrollTop = box.scrollHeight;
    window.scrollTo(0, document.body.scrollHeight);
  };
  setTimeout(scrollBottom, 80);

  const doSend = async () => {
    if (!input || AI.busy) return;
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    await askAI(q, ctxPage);
  };
  if (send) send.onclick = doSend;
  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); doSend(); }
    });
    setTimeout(() => { try { input.focus(); } catch { /* noop */ } }, 200);
  }
  $$('[data-ai-chip]').forEach((btn) => {
    btn.onclick = () => askAI(btn.getAttribute('data-ai-chip'), ctxPage);
  });
  const clear = $('#ai-clear');
  if (clear) clear.onclick = async () => {
    if (await confirmBox('清空对话', '会清空本机的问答记录，确定吗？', '清空')) {
      AI.clear();
      const box = $('#ai-msgs');
      if (box) box.innerHTML = AI.messages.map((m) => aiBubble(m)).join('');
      if (input) input.value = '';
      toast('已清空对话');
    }
  };
  const clearPage = $('#ai-clear-page');
  if (clearPage) clearPage.onclick = () => Router.go('#/ai');
};

async function askAI(q, ctxPage) {
  if (AI.busy) return;
  AI.busy = true;
  const results = aiSourcesFor(q, ctxPage);
  AI.messages.push({ role: 'me', text: q, ts: Date.now() });
  const typing = { role: 'ai', text: '__TYPING__', ts: Date.now() };
  AI.messages.push(typing);
  AI.save();
  renderAIMessages();
  const scroll = () => {
    const box = $('#ai-msgs');
    if (box) box.scrollTop = box.scrollHeight;
    window.scrollTo(0, document.body.scrollHeight);
  };
  setTimeout(scroll, 60);
  await sleep(280);
  const answer = aiLocalAnswer(q, results);
  const idx = AI.messages.indexOf(typing);
  if (idx >= 0) AI.messages.splice(idx, 1);
  const src = results.slice(0, 4).map((r) => {
    const p = pageOfChunk(r.c);
    return { page: r.c.pg, chunk: r.c.i, title: p ? p.t : r.c.p, section: r.c.t };
  });
  AI.messages.push({ role: 'ai', text: answer, src, ts: Date.now() });
  AI.save();
  AI.busy = false;
  renderAIMessages();
  setTimeout(scroll, 80);
}

function renderAIMessages() {
  const box = $('#ai-msgs');
  if (!box) return;
  box.innerHTML = AI.messages.map((m) => {
    if (m.text === '__TYPING__') {
      return '<div class="bubble ai"><span class="ai-typing"><i></i><i></i><i></i></span></div>';
    }
    return aiBubble(m);
  }).join('');
}
