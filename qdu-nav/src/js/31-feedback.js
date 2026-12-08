/* ============================================================
   31 · 建议反馈：单向提交，不在应用内公开展示
   ============================================================ */

const FEEDBACK_TYPES = [
  { id: 'feature', name: '功能建议', icon: '💡' },
  { id: 'bug', name: '问题反馈', icon: '🛠️' },
  { id: 'content', name: '内容纠错', icon: '📝' },
  { id: 'link', name: '链接失效', icon: '🔗' },
  { id: 'other', name: '其他', icon: '💬' }
];
let FB_TYPE = 'feature';
let FB_BUSY = false;

function feedbackType(id) {
  return FEEDBACK_TYPES.find((x) => x.id === id) || FEEDBACK_TYPES[0];
}

function feedbackPage() {
  return navTopbar() +
    '<div class="page" style="padding-top:6px">' +
      '<div class="card" style="padding:16px">' +
        '<div style="display:flex;align-items:center;gap:11px">' +
          '<div style="width:44px;height:44px;border-radius:14px;background:var(--brand-soft);display:grid;place-items:center;font-size:22px">💡</div>' +
          '<div style="flex:1"><div style="font-size:16px;font-weight:800">建议反馈</div>' +
            '<div class="tiny muted" style="margin-top:2px;line-height:1.6">只提交给管理员，不会在应用内公开展示</div></div>' +
        '</div>' +
      '</div>' +

      '<div id="fb-body" style="margin-top:14px">' +
        '<div class="section"><div class="section-head"><div class="section-title" style="font-size:14px">反馈类型</div></div>' +
          '<div style="display:flex;flex-wrap:wrap;gap:7px">' + FEEDBACK_TYPES.map((t) =>
            '<button class="chip' + (t.id === FB_TYPE ? ' active' : '') + '" data-fb-type="' + t.id + '">' +
              t.icon + ' ' + t.name + '</button>').join('') + '</div>' +
        '</div>' +

        '<div class="section"><div class="section-head"><div class="section-title" style="font-size:14px">具体内容</div>' +
          '<div class="section-sub"><span id="fb-count">0</span>/500</div></div>' +
          '<textarea class="textarea" id="fb-content" maxlength="500" style="min-height:140px" ' +
            'placeholder="请描述你的建议或遇到的问题，例如：希望空教室支持按楼筛选；某条通知链接打不开……"></textarea>' +
        '</div>' +

        '<div class="section"><div class="section-head"><div class="section-title" style="font-size:14px">联系方式（选填）</div></div>' +
          '<input class="input" id="fb-contact" maxlength="80" placeholder="QQ / 邮箱 / 贴吧 ID，便于管理员回复你">' +
          '<label class="row" style="gap:9px;padding:12px 2px 0;align-items:center">' +
            '<input type="checkbox" id="fb-anon" checked style="width:17px;height:17px">' +
            '<span class="small">匿名提交（不展示你的贴吧昵称）</span></label>' +
        '</div>' +

        '<button class="btn btn-primary btn-block" id="fb-submit" style="margin-top:6px">提交建议</button>' +
        '<div class="tiny muted center" style="padding:14px 0 18px;line-height:1.9">' +
          '建议只进入管理员后台，不会公开展示；<br>' +
          '请勿填写身份证号、密码、银行卡等敏感信息。' +
        '</div>' +
      '</div>' +
    '</div>';
}

Pages.feedback = feedbackPage;

Pages.feedback.after = function () {
  $$('[data-fb-type]').forEach((btn) => {
    btn.onclick = () => {
      FB_TYPE = btn.getAttribute('data-fb-type');
      $$('[data-fb-type]').forEach((b) => b.classList.toggle('active', b === btn));
    };
  });
  const content = $('#fb-content');
  const count = $('#fb-count');
  if (content && count) {
    content.oninput = () => { count.textContent = String(content.value.length); };
  }
  const btn = $('#fb-submit');
  if (btn) btn.onclick = submitFeedback;
  bindBackOnly();
};

async function submitFeedback() {
  if (FB_BUSY) return;
  const contentEl = $('#fb-content');
  const contactEl = $('#fb-contact');
  const anonEl = $('#fb-anon');
  const text = contentEl ? contentEl.value.trim() : '';
  if (text.length < 5) {
    toast('请至少写 5 个字，方便管理员理解问题');
    if (contentEl) contentEl.focus();
    return;
  }
  FB_BUSY = true;
  const btn = $('#fb-submit');
  if (btn) { btn.disabled = true; btn.textContent = '提交中…'; }
  try {
    await Feedback.submit({
      type: feedbackType(FB_TYPE).name,
      content: text,
      contact: contactEl ? contactEl.value.trim() : '',
      anonymous: anonEl ? !!anonEl.checked : true
    });
    State.data.fbSent = (Number(State.data.fbSent) || 0) + 1;
    State.save();
    earn(3, '提交建议', 'feedback', 1);
    const body = $('#fb-body');
    if (body) {
      body.innerHTML = '<div class="card" style="text-align:center;padding:32px 20px">' +
        '<div style="font-size:44px">✅</div>' +
        '<div style="font-size:16px;font-weight:800;margin-top:10px">建议已提交</div>' +
        '<div class="small muted" style="margin-top:6px;line-height:1.8">管理员会尽快查看；<br>建议不会在应用内公开展示。</div>' +
        '<button class="btn btn-soft" style="margin-top:18px" id="fb-again">再提一条</button></div>';
      const again = $('#fb-again');
      if (again) again.onclick = () => { render(); };
    }
    toast('已提交，感谢你的反馈');
  } catch (e) {
    toast('提交失败，请稍后重试');
    if (btn) { btn.disabled = false; btn.textContent = '提交建议'; }
  }
  FB_BUSY = false;
}
