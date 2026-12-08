/* ============================================================
   48 · 外链中转页：站内标题栏 + 链接确认，避让系统时间栏
   ============================================================ */

function outSafeUrl(raw) {
  const u = String(raw || '').trim();
  return /^https?:\/\//i.test(u) ? u : '';
}

function outHost(url) {
  try { return new URL(url).hostname; } catch { return ''; }
}

Pages.out = function (route) {
  const url = outSafeUrl(route.query.url);
  const name = route.query.name || '外部链接';
  if (!url) {
    return '<div class="page" style="padding-top:max(92px,calc(44px + env(safe-area-inset-top,0px)))">' +
      '<div class="card" style="text-align:center;padding:26px 18px">' +
        '<div style="font-size:30px">🔗</div><div class="small" style="margin-top:8px">链接地址无效</div>' +
        '<button class="btn btn-soft btn-block" style="margin-top:14px" data-nav="back">返回</button>' +
      '</div></div>';
  }
  const host = outHost(url);
  const isTieba = /(^|\.)tieba\.baidu\.com$/i.test(host);
  const isWiki = /wiki/i.test(host) || /qdu-wiki/i.test(url);
  const isTiebaForum = isTieba && /\/f\?/.test(url);
  return '<div class="page" style="padding:0 16px 28px">' +
    '<div style="display:flex;align-items:center;gap:10px;padding-top:max(92px,calc(44px + env(safe-area-inset-top,0px)));padding-right:96px;padding-bottom:10px">' +
      '<button class="icon-btn" data-nav="back" aria-label="返回">' + ico('back', 18) + '</button>' +
      '<div style="min-width:0;flex:1"><div style="font-size:16px;font-weight:800;line-height:1.3">青大导航 · 外链确认</div>' +
        '<div class="tiny muted" style="margin-top:2px">即将离开小应用</div></div>' +
    '</div>' +
    '<div class="card" style="padding:18px 16px">' +
      '<div class="row" style="gap:10px;align-items:flex-start">' +
        '<div style="width:42px;height:42px;border-radius:13px;background:var(--brand-soft);display:grid;place-items:center;font-size:21px">🔗</div>' +
        '<div style="min-width:0;flex:1">' +
          '<div style="font-size:15px;font-weight:800;line-height:1.4;word-break:break-word">' + esc(name) + '</div>' +
          '<div class="tiny muted" style="margin-top:4px;word-break:break-all;line-height:1.55">' + esc(host) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="tiny muted" style="margin-top:12px;word-break:break-all;line-height:1.6;background:var(--paper-2);border-radius:10px;padding:9px 10px">' + esc(url) + '</div>' +
      '<button class="btn btn-primary btn-block" style="margin-top:14px" id="out-open">继续访问 ›</button>' +
      '<div class="row" style="gap:8px;margin-top:8px">' +
        '<button class="btn btn-sm btn-soft" style="flex:1" id="out-copy">复制链接</button>' +
        '<button class="btn btn-sm btn-soft" style="flex:1" data-nav="back">返回小应用</button>' +
      '</div>' +
    '</div>' +
    (isTieba ? '<div class="card" style="margin-top:12px;padding:14px 16px">' +
      '<div style="font-size:13px;font-weight:700">💬 贴吧页面提示</div>' +
      '<div class="small muted" style="margin-top:6px;line-height:1.8">' +
        '贴吧帖子 / 吧页面会用贴吧内置浏览器打开。若进入后找不到返回按钮，可用系统返回手势回到小应用，或重新从贴吧进入「青大导航」。' +
      '</div>' +
      '<button class="btn btn-sm btn-soft btn-block" style="margin-top:10px" data-nav="#/feedback">在小应用内提建议</button>' +
    '</div>' : '') +
    (isWiki ? '<div class="card card-flat" style="margin-top:12px"><div class="tiny muted" style="line-height:1.8">' +
      '青大百科小应用上线后，这里的「青大 Wiki」入口会替换为小应用直达链接，不必再跳出贴吧。' +
    '</div></div>' : '') +
    (isTiebaForum ? '<div class="card card-flat" style="margin-top:12px"><div class="tiny muted" style="line-height:1.8">' +
      '贴吧吧页面在贴吧内置浏览器中打开，可能无法直接返回小应用。建议浏览完用系统返回手势，或从贴吧首页重新进入「青大导航」。' +
    '</div></div>' : '') +
  '</div>';
};

Pages.out.after = function (route) {
  const url = outSafeUrl(route.query.url);
  const open = $('#out-open');
  if (open) open.onclick = () => { if (url) openUrlDirect(url); };
  const copy = $('#out-copy');
  if (copy) copy.onclick = () => copyText(url);
};
