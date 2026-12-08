/* ============================================================
   60 · 校园问答：本地课表 / 空教室 / FAQ（不依赖外部模型）
   ============================================================ */

let AI_SENDING = false;
let AI_TYPING = false;

function aiWelcome() {
  return {
    role: 'ai',
    text: '你好，我是青大导航校园问答助手。\n可以帮你查今天上什么课、找空教室、看看放假倒计时、推荐吃什么，也能回答转专业、VPN、快递这些校园问题。',
    links: [
      { label: '今天有什么课', q: '今天有什么课' },
      { label: '找空教室', q: '现在哪里有空的教室' },
      { label: '放假倒计时', q: '还有多久放假' },
      { label: '今天吃什么', q: '今天吃什么' }
    ]
  };
}

Pages.ai = function (route) {
  const preset = route && route.query ? route.query.q : '';
  return '<div class="ai-page" style="height:calc(100dvh - var(--safe-top) - 56px);overflow:hidden">' +
    '<div class="detail-top" style="flex:0 0 auto">' +
      '<button class="icon-btn" data-nav="back" aria-label="返回">' + ico('back', 18) + '</button>' +
      '<div class="grow"><div class="detail-top-title" style="opacity:1">校园问答</div></div>' +
      '<button class="icon-btn" id="ai-clear" aria-label="清空">' + ico('close', 16) + '</button>' +
    '</div>' +
    '<div class="ai-msgs" id="ai-msgs">' + aiMsgsHtml() + '</div>' +
    '<div class="ai-chips" id="ai-chips">' +
      ['今天有什么课', '下一节课在哪', '找空教室', '放假倒计时', '今天吃什么', '怎么转专业', '校园卡丢了怎么办'].map((q) =>
        '<button class="chip" data-ai-chip="' + escAttr(q) + '">' + esc(q) + '</button>').join('') +
    '</div>' +
    '<div class="ai-input" style="flex:0 0 auto;padding:6px 12px 10px">' +
      '<div class="ai-input-row">' +
        '<input class="input" id="ai-input" placeholder="问课表、空教室、放假、吃什么…" maxlength="200" value="' + escAttr(preset) + '" autocomplete="off">' +
        '<button class="btn btn-primary btn-icon" id="ai-send" aria-label="发送">' + ico('send', 17) + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="ai-note">回答来自本地校园数据 · 仅供参考<br>重要信息以学校官网为准</div>' +
  '</div>';
};

function aiMsgsHtml() {
  const chat = (State.data.chat || []).filter((m) => m && m.role && m.text);
  const welcome = aiWelcome();
  return aiBubbleHtml(welcome) + chat.map(aiBubbleHtml).join('') +
    (AI_TYPING ? '<div class="bubble ai"><div class="ai-typing"><i></i><i></i><i></i></div></div>' : '') +
    '<div id="ai-anchor"></div>';
}

function aiBubbleHtml(m) {
  if (m.role === 'me') {
    return '<div style="display:flex;justify-content:flex-end"><div class="bubble me">' + esc(m.text) + '</div></div>';
  }
  const links = (m.links || []).map((l) => l.href
    ? '<button class="chip" data-nav="' + escAttr(l.href) + '" style="font-size:11px">' + esc(l.label) + '</button>'
    : '<button class="chip" data-ai-ask="' + escAttr(l.q || l.label) + '" style="font-size:11px">' + esc(l.label) + '</button>').join('');
  return '<div class="bubble ai">' + esc(m.text) +
    (links ? '<div class="hotwords" style="margin-top:9px">' + links + '</div>' : '') +
    (m.source ? '<span class="src">来源：' + esc(m.source) + '</span>' : '') +
  '</div>';
}

function aiScrollBottom() {
  setTimeout(() => {
    const msgs = $('#ai-msgs');
    if (msgs) msgs.scrollTop = msgs.scrollHeight;
    const anchor = $('#ai-anchor');
    if (anchor && anchor.scrollIntoView) { try { anchor.scrollIntoView({ block: 'end' }); } catch { /* noop */ } }
  }, 40);
}

function aiRedraw() {
  const box = $('#ai-msgs');
  if (box) box.innerHTML = aiMsgsHtml();
  bindAiLinks();
  aiScrollBottom();
}

function bindAiLinks() {
  $$('[data-ai-ask]').forEach((btn) => {
    btn.onclick = () => aiSend(btn.getAttribute('data-ai-ask'));
  });
}

Pages.ai.after = function (route) {
  bindAiLinks();
  $$('[data-ai-chip]').forEach((btn) => {
    btn.onclick = () => aiSend(btn.getAttribute('data-ai-chip'));
  });
  aiScrollBottom();
  const input = $('#ai-input');
  const send = $('#ai-send');
  const submit = () => {
    if (AI_SENDING) return;
    const q = input ? (input.value || '').trim() : '';
    if (!q) { if (input) input.focus(); return; }
    if (input) input.value = '';
    aiSend(q);
  };
  if (send) send.onclick = submit;
  if (input) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); submit(); }
    });
    if (route && route.query && route.query.q) {
      const q = route.query.q;
      setTimeout(() => aiSend(q), 260);
    } else {
      setTimeout(() => { try { input.focus(); } catch { /* noop */ } }, 240);
    }
  }
  const clear = $('#ai-clear');
  if (clear) clear.onclick = async () => {
    if (await confirmBox('清空对话', '将删除本机保存的问答记录。', '清空')) {
      State.data.chat = [];
      State.save();
      render();
    }
  };
};

async function aiSend(q) {
  if (AI_SENDING) return;
  q = String(q || '').trim();
  if (!q) return;
  AI_SENDING = true;
  State.data.chat = (State.data.chat || []).concat([{ id: uid(), role: 'me', text: q, ts: Date.now() }]).slice(-40);
  State.save();
  AI_TYPING = true;
  aiRedraw();
  await sleep(260);
  const local = aiLocalAnswer(q);
  AI_TYPING = false;
  const text = local
    ? local.text
    : '这个问题我暂时没有查到。可以试试问我「今天有什么课」「哪里有空的教室」「还有多久放假」，或去校园问答看看常见问题。';
  State.data.chat = (State.data.chat || []).concat([{
    id: uid(), role: 'ai', text,
    links: local ? (local.links || []) : [{ label: '校园问答', href: '#/tool/faq' }, { label: '提建议', href: '#/feedback' }],
    source: local ? (local.source || '本地查询') : '',
    ts: Date.now()
  }]).slice(-40);
  State.save();
  aiRedraw();
  AI_SENDING = false;
}

function aiLocalAnswer(q) {
  const raw = String(q || '');
  const s = raw.toLowerCase().replace(/\s+/g, '');
  const day = dayIndex();
  const week = teachingWeek();

  // 课表：今天 / 明天
  if (/今天.*(课|上什么)|有什么课|今日课程|课表/.test(s)) {
    if (!(State.data.myCourses || []).length) {
      return {
        text: '你还没有导入课表。去「课表」按班级导入，之后每天打开就能看到今日课程和下一节课。',
        links: [{ label: '导入课表', href: '#/timetable' }, { label: '查全校课表', href: '#/timetable/all' }]
      };
    }
    const list = myCourseRows().filter((c) => c.d === day && courseActive(c, week)).sort((a, b) => a.s - b.s);
    if (!list.length) {
      return {
        text: '今天是' + weekdayName(day) + '，第 ' + week + ' 教学周，你没有课。可以去空教室自习，或者提交建议告诉管理员。',
        links: [{ label: '找空教室', href: '#/timetable/rooms' }, { label: '提建议', href: '#/feedback' }]
      };
    }
    const lines = list.map((c) => '· ' + c.s + '-' + c.e + ' 节 ' + c.c + '（' + (c.r || '教室待定') + '）').join('\n');
    return {
      text: '今天（' + weekdayName(day) + '）你有 ' + list.length + ' 节课：\n' + lines,
      links: [{ label: '打开我的课表', href: '#/timetable' }]
    };
  }

  // 下一节课
  if (/下一节|下节课|几点上课|快上课/.test(s)) {
    const next = nextCourseToday();
    const mins = minutesToNextCourse();
    if (next) {
      return {
        text: '下一节是《' + next.c + '》，' + next.s + '-' + next.e + ' 节，' + (next.r || '教室待定') +
          (mins != null && mins > 0 ? '，大约 ' + mins + ' 分钟后开始。' : '，马上就要上课了。'),
        links: [{ label: '查看课表', href: '#/timetable' }]
      };
    }
    return { text: '按你的课表，今天没有下一节课了。可以去空教室自习，或提前看看明天的安排。', links: [{ label: '找空教室', href: '#/timetable/rooms' }] };
  }

  // 空教室
  if (/空教室|自习|哪里.*空|有空.*教室/.test(s)) {
    const list = emptyRooms(day, currentPeriod(), 'all', 'all');
    if (!list.length) {
      return { text: '这个时段暂时没有查到空闲教室，换个节次试试，或去图书馆自习。', links: [{ label: '换节次查', href: '#/timetable/rooms' }] };
    }
    return {
      text: '现在（' + weekdayName(day) + '第 ' + currentPeriod() + ' 节）查到 ' + list.length + ' 间空教室，例如：\n' +
        list.slice(0, 6).map((r) => '· ' + r).join('\n') + '\n仅供参考，以现场为准。',
      links: [{ label: '查看全部空教室', href: '#/timetable/rooms' }]
    };
  }

  // 吃什么
  if (/吃什么|午饭|晚饭|早饭|夜宵|食堂/.test(s)) {
    const pool = (((DATA.foods || {}).foods) || []).filter((x) => x && x.name && !/(窗口|档口|餐厅|食堂)$/.test(x.name));
    if (!pool.length) return { text: '食堂菜品数据还没加载好，稍后再试。', links: [{ label: '食堂指南', href: '#/tool/canteen' }] };
    const picks = [];
    const used = new Set();
    while (picks.length < 3 && used.size < pool.length) {
      const x = pool[Math.floor(Math.random() * pool.length)];
      if (used.has(x.name)) continue;
      used.add(x.name);
      picks.push(x);
    }
    return {
      text: '给你三个选择：\n' + picks.map((x, i) => (i + 1) + '. ' + x.name + '（' + x.hall + '）').join('\n') + '\n还不满意就再摇一次。',
      links: [{ label: '再摇一次', href: '#/tool/eat' }, { label: '看食堂', href: '#/tool/canteen' }]
    };
  }

  // 放假 / 校历
  if (/放假|开学|校历|假期|倒计时/.test(s)) {
    const ev = (DATA.academicEvents || []).filter((e) => daysUntil(e.start) >= 0).sort((a, b) => daysUntil(a.start) - daysUntil(b.start))[0];
    if (ev) {
      return {
        text: '最近的是「' + ev.name + '」，' + ev.start + ' 开始，还有 ' + daysUntil(ev.start) + ' 天。完整安排可以在校历里看。',
        links: [{ label: '查看校历', href: '#/timetable/calendar' }]
      };
    }
    return { text: '本学期没有查到更近的假期节点，可以查看校历原图确认。', links: [{ label: '查看校历', href: '#/timetable/calendar' }] };
  }

  // 通知
  if (/通知|教务处|最新消息|公告/.test(s)) {
    if (!NOTICES.length) return { text: '暂时没有同步到通知，可以晚点再看。', links: [{ label: '教务处官网', href: '#/notices' }] };
    return {
      text: '教务处最近的通知：\n' + NOTICES.slice(0, 4).map((n) => '· ' + (n.d || '') + ' ' + n.t).join('\n'),
      links: [{ label: '查看全部通知', href: '#/notices' }]
    };
  }

  // 绩点 / 记账 / 体测 / 答题
  if (/绩点|gpa|加权/.test(s)) {
    return { text: '绩点计算器支持录入课程学分与成绩，自动算加权 GPA，还能按目标反推剩余课程需要多少分。', links: [{ label: '打开绩点计算器', href: '#/tool/gpa' }] };
  }
  if (/记账|生活费|预算|花了多少/.test(s)) {
    return { text: '生活费记账支持支出/收入、分类统计和预算提醒，数据保存在本机并同步到贴吧云空间。', links: [{ label: '打开记账', href: '#/tool/ledger' }] };
  }
  if (/体测|体育|800|1000|引体|仰卧/.test(s)) {
    return { text: '体测计算器按《国家学生体质健康标准》估算 7 项加权总分，并给出等级，支持保存历史成绩。', links: [{ label: '算体测成绩', href: '#/tool/physical' }] };
  }
  if (/答题|校史|知多少/.test(s)) {
    return { text: '「青大知多少」每次随机 10 道校史校情题，答对得积分，还能上贡献榜。', links: [{ label: '开始答题', href: '#/tool/quiz' }] };
  }

  // FAQ 命中
  const f = matchFaq(raw);
  if (f) {
    return { text: f.a, source: f.source, links: [{ label: '更多校园问答', href: '#/tool/faq' }] };
  }

  // 课程 / 教师 / 教室查询
  const kw = raw.replace(/[?？!！。,\s]/g, '').replace(/查|找|一下|请问|有没有|的课/g, '');
  if (kw.length >= 2 && /课程|老师|教师|教室|班级|上课|在哪/.test(s)) {
    const courses = searchCourses(kw, 8);
    if (courses.length) {
      return {
        text: '找到 ' + courses.length + ' 条相关课程：\n' + courses.slice(0, 5).map((c) =>
          '· ' + c.c + '（' + (c.t || '教师待定') + '）' + weekdayName(c.d) + ' ' + c.s + '-' + c.e + ' 节 ' + (c.r || '教室待定')).join('\n'),
        links: [{ label: '查看全部结果', href: '#/timetable/all' }]
      };
    }
  }

  return null;
}
