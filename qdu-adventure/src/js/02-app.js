/* ============================================================
   青大模拟器 · 独立贴吧小应用宿主
   ------------------------------------------------------------
   - 首页 / 图鉴 / 榜单 / 我的 / 游戏全屏
   - 贴吧 SDK：昵称、云同步、分享、原生榜单
   - GameScore：结局图鉴 / 生活费结余 / 完成度三榜
   - 修改器流程：不写本地最好成绩、不提交榜单
   ============================================================ */
(function () {
  'use strict'

  var DATA = window.__ADV_DATA__ || {}
  var ENDINGS = Array.isArray(DATA.endings) ? DATA.endings : []
  var GROUPS = Array.isArray(DATA.groups) ? DATA.groups : []
  var MAJORS = Array.isArray(DATA.majors) ? DATA.majors : []
  var YEARS = Array.isArray(DATA.years) ? DATA.years : []
  var STATS = DATA.stats || {}
  var ENDING_TOTAL = Number(STATS.endings) || ENDINGS.length || 56
  var LEGEND_TOTAL = Number(STATS.legends) || 10
  var VERSION = '1.1.2'
  var SHARE_IMG = 'https://iceoftea.github.io/QDU-Nav/adventure-icon.png'

  var K = {
    state: 'qdu_adv_detail_v1',
    meta: 'qdu_adv_detail_meta_v1',
    best: 'qdu_adv_app_best_v1',
    cloud: 'qdu_adv_app_cloud_v1',
    error: 'qdu_adv_app_error_v1',
    theme: 'qdu_adv_theme'
  }

  var SB_URL = 'https://ixbodzfubgluzjrqawuw.supabase.co'
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4Ym9kemZ1YmdsdXpqcnFhd3V3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE1MDI0NTAsImV4cCI6MjEwNzA3ODQ1MH0.tfHyDfXTTFVeP7F8U0MGgYVyVqGO-NRUu_sn5iGE7M4'

  var App = {
    ready: false,
    route: 'home',
    bookFilter: 'all',
    rankTab: 'adventure-endings',
    rankLoading: false,
    cloudState: 'idle',
    cloudAt: 0,
    gameMounted: false,
    fbCat: 'memory',
    fbCtx: null,
    toastTimer: null
  }

  /* ---------- 基础工具 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel) }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }
  function fmt(n) { return Number(n || 0).toLocaleString('zh-CN') }
  function unique(arr) {
    var out = []
    ;(arr || []).forEach(function (x) {
      if (x != null && x !== '' && out.indexOf(x) < 0) out.push(x)
    })
    return out
  }
  function readJson(key, fb) {
    try {
      var raw = localStorage.getItem(key)
      return raw ? JSON.parse(raw) : fb
    } catch (e) { return fb }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true } catch (e) { return false }
  }
  function removeKey(key) { try { localStorage.removeItem(key) } catch (e) { /* noop */ } }
  function currentTheme() { return document.body.classList.contains('dark') ? 'dark' : 'light' }
  function applyTheme(theme) {
    var dark = theme === 'dark'
    document.body.classList.toggle('dark', dark)
    var meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', dark ? '#071426' : '#0b3a75')
    try { localStorage.setItem(K.theme, dark ? 'dark' : 'light') } catch (e) { /* noop */ }
  }
  function initTheme() {
    var saved = 'light'
    try { saved = localStorage.getItem(K.theme) === 'dark' ? 'dark' : 'light' } catch (e) { /* noop */ }
    applyTheme(saved)
  }
  function toggleTheme() {
    applyTheme(currentTheme() === 'dark' ? 'light' : 'dark')
    if (App.route !== 'game') render()
  }
  function utf8Bytes(text) {
    try { return new TextEncoder().encode(text).length } catch (e) { return String(text || '').length * 2 }
  }
  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise(function (resolve) { setTimeout(function () { resolve(null) }, ms) })
    ])
  }
  function groupLabel(id) {
    for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === id) return GROUPS[i].label
    return '结局'
  }
  function endingById(id) {
    for (var i = 0; i < ENDINGS.length; i++) if (ENDINGS[i].id === id) return ENDINGS[i]
    return null
  }
  function majorById(id) {
    for (var i = 0; i < MAJORS.length; i++) if (MAJORS[i].id === id) return MAJORS[i]
    return null
  }
  function yearById(id) {
    for (var i = 0; i < YEARS.length; i++) if (YEARS[i].id === Number(id)) return YEARS[i]
    return null
  }
  function stageLabel(n) {
    return ['大一上', '大一下', '大二上', '大二下', '大三上', '大三下', '大四上', '大四下', '大五上', '大五下'][n - 1] || ('第 ' + n + ' 学期')
  }
  function calcCompletion(endings, legends) {
    return Math.round(((Number(endings) || 0) + (Number(legends) || 0) * 0.5) /
      Math.max(1, ENDING_TOTAL + LEGEND_TOTAL * 0.5) * 100)
  }
  function readMeta() {
    var m = readJson(K.meta, {}) || {}
    return {
      endings: unique(Array.isArray(m.endings) ? m.endings : []),
      legends: unique(Array.isArray(m.legends) ? m.legends : []),
      runs: Math.max(0, Number(m.runs) || 0)
    }
  }
  function readBest() {
    var b = readJson(K.best, {}) || {}
    return {
      endings: Math.max(0, Number(b.endings) || 0),
      money: Math.max(0, Number(b.money) || 0),
      completion: Math.max(0, Number(b.completion) || 0)
    }
  }
  function bestFor(tab) {
    var best = readBest()
    var meta = readMeta()
    if (tab === 'adventure-money') return best.money
    if (tab === 'adventure-complete') return Math.max(best.completion, calcCompletion(meta.endings.length, meta.legends.length))
    return Math.max(best.endings, meta.endings.length)
  }
  function timeText(ts) {
    if (!ts) return ''
    var d = Math.floor((Date.now() - ts) / 1000)
    if (d < 60) return '刚刚'
    if (d < 3600) return Math.floor(d / 60) + ' 分钟前'
    if (d < 86400) return Math.floor(d / 3600) + ' 小时前'
    return Math.floor(d / 86400) + ' 天前'
  }

  /* ---------- Toast / Modal ---------- */
  function toast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('on')
    clearTimeout(App.toastTimer)
    App.toastTimer = setTimeout(function () { el.classList.remove('on') }, 2300)
  }
  function openModal(html) {
    var el = $('#modal')
    el.innerHTML = '<div class="modal-card">' + html + '</div>'
    el.classList.add('on')
    document.body.style.overflow = 'hidden'
  }
  function closeModal() {
    var el = $('#modal')
    el.classList.remove('on')
    el.innerHTML = ''
    document.body.style.overflow = ''
  }
  function openConfirm(title, text, action) {
    openModal(
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + esc(text) + '</p>' +
      '<div class="modal-actions">' +
      '<button class="a-btn ghost" data-act="close-modal">取消</button>' +
      '<button class="a-btn primary" data-act="' + esc(action) + '">确定</button>' +
      '</div>'
    )
  }

  /* ---------- 贴吧 SDK ---------- */
  var TB = {
    sdk: null,
    user: null,
    isInApp: false,
    init: function () {
      try { this.sdk = window.tieba || null } catch (e) { this.sdk = null }
      this.isInApp = !!(this.sdk && typeof this.sdk.getUserInfo === 'function')
      if (this.isInApp) {
        try { this.user = this.sdk.getUserInfo() || null } catch (e) { this.user = null }
        document.body.classList.add('in-tieba')
      }
    },
    has: function (name) { return !!(this.sdk && typeof this.sdk[name] === 'function') },
    call: function (name) {
      if (!this.has(name)) return null
      try { return this.sdk[name].apply(this.sdk, Array.prototype.slice.call(arguments, 1)) }
      catch (e) { return null }
    },
    callAsync: async function (name) {
      if (!this.has(name)) return null
      var args = Array.prototype.slice.call(arguments, 1)
      return this.sdk[name].apply(this.sdk, args)
    },
    nick: function () {
      return (this.user && (this.user.user_name || this.user.uid)) || '贴吧同学'
    },
    avatar: function () { return (this.user && this.user.user_avatar) || '' },
    userId: function () { return (this.user && this.user.user_id) || '' },
    haptic: function () { if (this.has('vibrate')) { try { this.sdk.vibrate() } catch (e) { /* noop */ } } },
    share: async function (opts) {
      if (this.has('share')) {
        try { this.sdk.share(opts); return true } catch (e) { /* fallback */ }
      }
      return false
    },
    close: function () {
      if (this.has('closePage')) { try { this.sdk.closePage(); return true } catch (e) { /* noop */ } }
      return false
    }
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true }).catch(function () { return fallbackCopy(text) })
    }
    return Promise.resolve(fallbackCopy(text))
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.left = '-9999px'
      document.body.appendChild(ta)
      ta.select()
      var ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch (e) { return false }
  }

  /* ---------- Supabase 榜单（与 QDU-Nav 游戏榜互通） ---------- */
  async function sbFetch(path, opts) {
    opts = opts || {}
    var ctrl = new AbortController()
    var timer = setTimeout(function () { ctrl.abort() }, opts.timeout || 15000)
    try {
      var res = await fetch(SB_URL + '/rest/v1/' + path, {
        method: opts.method || 'GET',
        headers: {
          apikey: SB_KEY,
          Authorization: 'Bearer ' + SB_KEY,
          'Content-Type': 'application/json',
          Prefer: opts.prefer || 'return=representation'
        },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
        signal: ctrl.signal
      })
      if (!res.ok) return null
      var text = await res.text()
      return text ? JSON.parse(text) : null
    } catch (e) { return null } finally {
      clearTimeout(timer)
    }
  }

  var GameScore = {
    cache: {},
    at: {},
    async submit(game, score, msg) {
      if (!game || !(Number(score) > 0)) return false
      var body = {
        title: String(game).slice(0, 20),
        content: JSON.stringify({
          game: game,
          score: Math.round(Number(score)),
          msg: String(msg || '').slice(0, 40)
        }),
        tag: 'nav-game-score',
        ptype: 'game-score',
        author: String(TB.nick() || '匿名同学').slice(0, 24),
        anonymous: false,
        resource: { game: game, score: Math.round(Number(score)) }
      }
      var rows = await sbFetch('wall_posts', { method: 'POST', body: body, timeout: 12000 })
      if (rows) {
        this.cache[game] = null
        this.at[game] = 0
        return true
      }
      return false
    },
    async top(game, limit, force) {
      if (!game) return []
      if (!force && this.cache[game] && Date.now() - (this.at[game] || 0) < 60000) {
        return this.cache[game].slice(0, limit || 10)
      }
      var rows = await sbFetch('wall_posts?tag=eq.nav-game-score&select=title,content,author,created_at&order=created_at.desc&limit=300', { timeout: 12000 })
      if (!Array.isArray(rows)) return this.cache[game] || []
      var map = new Map()
      rows.forEach(function (r) {
        var o = null
        try { o = JSON.parse(r.content || '{}') } catch (e) { o = null }
        if (!o || o.game !== game) return
        var score = Number(o.score) || 0
        if (!score) return
        var key = String(r.author || '同学')
        var prev = map.get(key)
        if (!prev || score > prev.score) {
          map.set(key, { name: key, score: score, msg: o.msg || '', created_at: r.created_at })
        }
      })
      var list = Array.from(map.values()).sort(function (a, b) { return b.score - a.score }).slice(0, 50)
      this.cache[game] = list
      this.at[game] = Date.now()
      return list.slice(0, limit || 10)
    }
  }

  function submitScores(endings, money, completion) {
    var msg = '结局 ' + endings + '/' + ENDING_TOTAL + ' · 生活费 ' + money + ' · 完成度 ' + completion + '%'
    GameScore.submit('adventure-endings', endings, msg)
    GameScore.submit('adventure-money', Math.max(1, money), msg)
    GameScore.submit('adventure-complete', Math.max(1, completion), msg)
  }
  function submitNativeRank(endings, money, completion) {
    if (!TB.has('addRankRecord')) return
    var score = Math.min(999999, completion * 1000 + endings * 100 + Math.min(9999, money))
    TB.callAsync('addRankRecord', {
      score: Math.max(1, Math.round(score)),
      user_msg: '青大模拟器 · 结局 ' + endings + '/' + ENDING_TOTAL + ' · 结余 ' + money
    }).catch(function () { /* 榜单未开启时静默 */ })
  }

  /* ---------- 云同步 ---------- */
  var cloudTimer = null
  function cloudPayload() {
    var state = readJson(K.state, null)
    var meta = readMeta()
    if (!state && !meta.endings.length && !meta.legends.length) return null
    var payload = { v: 1, at: Date.now(), state: state, meta: meta }
    var content = JSON.stringify(payload)
    if (utf8Bytes(content) > 55000 && state) {
      payload.state = Object.assign({}, state, {
        log: (state.log || []).slice(-12),
        seen: (state.seen || []).slice(-60),
        queue: (state.queue || []).slice(0, 8)
      })
      content = JSON.stringify(payload)
    }
    if (utf8Bytes(content) > 56000) return null
    return content
  }
  function scheduleCloud(force) {
    if (!TB.isInApp || !TB.userId() || !TB.has('saveUserData')) return
    clearTimeout(cloudTimer)
    cloudTimer = setTimeout(function () { pushCloud() }, force ? 400 : 2500)
  }
  async function pushCloud(manual) {
    if (!TB.isInApp || !TB.userId() || !TB.has('saveUserData')) {
      if (manual) toast('端外预览不支持云同步')
      return false
    }
    var content = cloudPayload()
    if (!content) { if (manual) toast('还没有可同步的进度'); return false }
    App.cloudState = 'sync'
    updateCloudUI()
    try {
      await TB.callAsync('saveUserData', {
        user_id: TB.userId(),
        keyword: 'nav_adventure',
        content: content,
        record_date: '2000-01-01'
      })
      App.cloudState = 'ok'
      App.cloudAt = Date.now()
      writeJson(K.cloud, { at: App.cloudAt })
      updateCloudUI()
      if (manual) toast('已同步到贴吧云端')
      return true
    } catch (e) {
      App.cloudState = 'fail'
      updateCloudUI()
      if (manual) toast('同步失败，本机进度已保留')
      return false
    }
  }
  async function pullCloud(manual) {
    if (!TB.isInApp || !TB.has('queryUserData') || !TB.userId()) {
      if (manual) toast('端外预览不支持云同步')
      return false
    }
    App.cloudState = 'sync'
    updateCloudUI()
    try {
      var res = await withTimeout(TB.callAsync('queryUserData', {
        user_id: TB.userId(), keyword: 'nav_adventure', rn: 3
      }), 6000)
      var list = (res && res.list) || []
      for (var i = 0; i < list.length; i++) {
        var remote = null
        try { remote = JSON.parse(list[i].content || '{}') } catch (e) { remote = null }
        if (!remote || !remote.v) continue
        var localMeta = readMeta()
        writeJson(K.meta, {
          endings: unique(localMeta.endings.concat((remote.meta && remote.meta.endings) || [])),
          legends: unique(localMeta.legends.concat((remote.meta && remote.meta.legends) || [])),
          runs: Math.max(localMeta.runs, Number(remote.meta && remote.meta.runs) || 0)
        })
        if (!readJson(K.state, null) && remote.state) writeJson(K.state, remote.state)
        App.cloudState = 'ok'
        App.cloudAt = Date.now()
        writeJson(K.cloud, { at: App.cloudAt })
        updateCloudUI()
        if (manual) toast('已从云端恢复进度')
        return true
      }
      App.cloudState = 'idle'
      updateCloudUI()
      if (manual) toast('云端还没有存档')
      return false
    } catch (e) {
      App.cloudState = 'fail'
      updateCloudUI()
      if (manual) toast('云端读取失败')
      return false
    }
  }
  function cloudText() {
    if (!TB.isInApp) return '端外预览 · 进度只存本机'
    if (!TB.userId()) return '未获取到贴吧账号'
    if (App.cloudState === 'sync') return '正在同步…'
    if (App.cloudState === 'fail') return '同步失败 · 本机进度已保留'
    if (App.cloudState === 'ok' || App.cloudAt) return '已同步 · ' + timeText(App.cloudAt)
    return '尚未同步 · 完成一局后自动上传'
  }
  function updateCloudUI() {
    var dot = $('#cloud-dot')
    var txt = $('#cloud-text')
    if (dot) {
      dot.className = 'cloud-dot ' + (App.cloudState === 'ok' ? 'ok' : App.cloudState === 'sync' ? 'sync' : App.cloudState === 'fail' ? 'fail' : '')
    }
    if (txt) txt.textContent = cloudText()
  }

  /* ---------- 游戏桥 ---------- */
  function setupBridge() {
    window.__QDU_ADV_HOOK__ = function (type, p) {
      if (!p) return
      if (type === 'save') { scheduleCloud(false); return }
      if (type !== 'ending') return
      var endings = unique(p.endings || [])
      var legends = unique(p.legends || [])
      var meta = readMeta()
      meta.endings = unique(meta.endings.concat(endings))
      meta.legends = unique(meta.legends.concat(legends))
      meta.runs = meta.runs + 1
      writeJson(K.meta, meta)
      var completion = calcCompletion(meta.endings.length, meta.legends.length)
      var money = Math.max(0, Math.round(Number(p.money) || 0))
      if (!p.modUsed) {
        var best = readBest()
        best.endings = Math.max(best.endings, meta.endings.length)
        best.money = Math.max(best.money, money)
        best.completion = Math.max(best.completion, completion)
        writeJson(K.best, best)
        submitScores(meta.endings.length, money, completion)
        submitNativeRank(meta.endings.length, money, completion)
        TB.haptic()
      } else {
        toast('本局使用过修改器 · 成绩不计入排行榜')
      }
      scheduleCloud(true)
      if (App.route === 'home' && !App.gameMounted) render()
    }
    window.__QDU_ADV_FEEDBACK__ = function (ctx) {
      openFeedback(ctx || {})
      return true
    }
    window.__QDU_ADV_SHARE__ = function (payload) {
      var title = (payload && payload.title) || '青大模拟器'
      var text = (payload && payload.text) || ''
      TB.share({
        title: title,
        desc: text.slice(0, 220),
        img: SHARE_IMG,
        url_query: { target_page: 'index' }
      }).then(function (ok) {
        if (!ok) {
          copyText(text || title).then(function () {
            toast('已复制结局文案，去贴吧分享吧')
          })
        }
      })
      return true
    }
  }

  /* ---------- 路由 ---------- */
  function parseRoute() {
    var h = String(location.hash || '').replace(/^#\/?/, '')
    var page = h.split('/')[0] || 'home'
    return ['home', 'book', 'rank', 'me', 'game'].indexOf(page) >= 0 ? page : 'home'
  }
  function go(page) { location.hash = '#/' + page }
  function onRoute() {
    var page = parseRoute()
    App.route = page
    if (page === 'game') { enterGame(); return }
    if (App.gameMounted) leaveGame()
    render()
  }

  /* ---------- 游戏进入 / 退出 ---------- */
  function enterGame() {
    if (!window.QDUAdventureFull) {
      toast('游戏资源加载失败，请返回重试')
      go('home')
      return
    }
    if (App.gameMounted) return
    App.gameMounted = true
    document.body.classList.add('playing')
    $('#stage').hidden = true
    $('#tabbar').hidden = true
    var view = $('#game-view')
    view.innerHTML = '<div class="qdu-adv-host" id="game-host"></div>'
    view.hidden = false
    view.scrollTop = 0
    try {
      window.QDUAdventureFull.mount($('#game-host'), {
        backLabel: '退出本局',
        onBack: function () { go('home') }
      })
    } catch (e) {
      App.gameMounted = false
      view.hidden = true
      document.body.classList.remove('playing')
      $('#stage').hidden = false
      $('#tabbar').hidden = false
      toast('游戏启动失败，请重试')
      go('home')
    }
  }
  function leaveGame() {
    if (window.QDUAdventureFull && App.gameMounted) {
      try { window.QDUAdventureFull.unmount() } catch (e) { /* noop */ }
    }
    App.gameMounted = false
    var view = $('#game-view')
    view.innerHTML = ''
    view.hidden = true
    $('#stage').hidden = false
    $('#tabbar').hidden = false
    document.body.classList.remove('playing')
  }

  /* ---------- 页面：品牌 / 导航 ---------- */
  function brandRow() {
    return '<div class="brand-row">' +
      '<div class="brand-logo">青</div>' +
      '<div class="brand-main"><b>青大模拟器</b><span>从金家岭到毕业典礼</span></div>' +
      '<div class="brand-spacer"></div>' +
      '<button class="theme-btn" data-act="toggle-theme" aria-label="切换深浅色" title="切换深浅色">' + (currentTheme() === 'dark' ? '☀️' : '🌙') + '</button>' +
      '<span class="brand-chip">' + ENDING_TOTAL + ' 结局</span>' +
      '</div>'
  }

  var TAB_ICONS = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 7h7M8 11h7"/></svg>',
    rank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 20V10M10 20V4M16 20v-7M22 20V7"/></svg>',
    me: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c.7-3.4 3.2-5.4 7-5.4s6.3 2 7 5.4"/></svg>'
  }
  function renderTabbar(active) {
    var items = [
      { id: 'home', label: '首页' },
      { id: 'book', label: '图鉴' },
      { id: 'rank', label: '榜单' },
      { id: 'me', label: '我的' }
    ]
    $('#tabbar').innerHTML = items.map(function (it) {
      return '<button class="tab-item ' + (it.id === active ? 'active' : '') + '" data-tab="' + it.id + '">' +
        TAB_ICONS[it.id] + '<span>' + it.label + '</span></button>'
    }).join('')
  }

  /* ---------- 页面：首页 ---------- */
  function resumeCard(state) {
    if (!state || !state.started) return ''
    var major = majorById(state.majorId)
    var year = yearById(state.year)
    var line = ''
    if (state.phase === 'ending' || state.phase === 'extendEnding') {
      var e = endingById(state.endingId)
      line = '已抵达结局 · ' + (e ? e.title : '新的终点')
    } else {
      line = (major ? major.name : '你的专业') + ' · ' + (year ? year.label : '') + ' · ' + stageLabel(Math.min(state.stage || 1, 10))
    }
    return '<div class="resume-card">' +
      '<div class="resume-mark">🧭</div>' +
      '<div class="resume-main"><b>继续上次的四年</b><span>' + esc(line) + '</span></div>' +
      '<div class="resume-arrow">›</div>' +
      '</div>'
  }

  function ring(pct, size) {
    var r = size === 64 ? 27 : 32
    var c = 2 * Math.PI * r
    var off = c * (1 - Math.max(0, Math.min(100, pct)) / 100)
    return '<div class="ring-wrap">' +
      '<svg viewBox="0 0 80 80">' +
      '<defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#fbbf24"/>' +
      '</linearGradient></defs>' +
      '<circle class="ring-bg" cx="40" cy="40" r="' + r + '"/>' +
      '<circle class="ring-fg" cx="40" cy="40" r="' + r + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      '</svg>' +
      '<div class="ring-text"><b>' + pct + '%</b><span>图鉴</span></div>' +
      '</div>'
  }

  function homeView() {
    var meta = readMeta()
    var best = readBest()
    var state = readJson(K.state, null)
    var unlocked = meta.endings.length
    var completion = Math.max(best.completion, calcCompletion(unlocked, meta.legends.length))
    var pct = Math.round(unlocked / ENDING_TOTAL * 100)
    var recent = meta.endings.slice(-3).reverse()
    var recentHtml = recent.length ? recent.map(function (id) {
      var e = endingById(id)
      if (!e) return ''
      return '<div class="recent-ending">' +
        '<div class="re-emoji">' + esc(e.emoji || '✨') + '</div>' +
        '<div class="re-main"><b>' + esc(e.title) + '</b><span>' + esc(groupLabel(e.group)) + ' · ' + esc(e.hint || '') + '</span></div>' +
        '<span class="re-tag">已解锁</span></div>'
    }).join('') : '<div class="rank-empty" style="padding:18px 6px"><b>还没有解锁结局</b>开始第一局，四年之后见。</div>'

    var groups = {}
    ENDINGS.forEach(function (e) { groups[e.group] = (groups[e.group] || 0) + 1 })

    return brandRow() +
      '<section class="hero">' +
        '<div class="hero-kicker">QDU SIMULATOR · 2026</div>' +
        '<h1>你的四年，<br><em>不止一个答案。</em></h1>' +
        '<p>14 个专业、真实生活费与奖学金、临床五年制、贴吧线、校易行与 AI 时间线……每一次选择，都会在毕业那天回响。</p>' +
        '<div class="hero-actions">' +
          '<button class="a-btn primary" data-act="start-new">开始新的一局</button>' +
          '<button class="a-btn ghost" data-act="continue">' + (state && state.started ? '继续上次' : '第一局') + '</button>' +
        '</div>' +
        '<div class="hero-stats">' +
          '<div class="hero-stat"><b>' + ENDING_TOTAL + '</b><span>结局图鉴</span></div>' +
          '<div class="hero-stat"><b>' + (STATS.majors || 14) + '</b><span>专业路线</span></div>' +
          '<div class="hero-stat"><b>3</b><span>攀比榜单</span></div>' +
        '</div>' +
      '</section>' +
      feedbackBanner() +
      (state && state.started ? '<div class="section">' + resumeCard(state) + '</div>' : '') +
      '<section class="section">' +
        '<div class="section-head"><h2>你的图鉴</h2><span>' + unlocked + ' / ' + ENDING_TOTAL + ' 个结局</span></div>' +
        '<div class="progress-card">' + ring(pct) +
          '<div class="progress-main"><b>完成度 ' + completion + '%</b>' +
            '<p>结局与校园传说都会计入完成度；用修改器完成的局不计入榜单，但仍会收进图鉴。</p>' +
            '<div class="progress-chips">' +
              '<span class="progress-chip">毕业 <b>' + (groups.graduate || 0) + '</b></span>' +
              '<span class="progress-chip">彩蛋 <b>' + (groups.egg || 0) + '</b></span>' +
              '<span class="progress-chip">错误 <b>' + (groups.bad || 0) + '</b></span>' +
              '<span class="progress-chip">延长 <b>' + (groups.extended || 0) + '</b></span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>最近解锁</h2><button class="section-link" data-act="go-book">全部图鉴 ›</button></div>' +
        recentHtml +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>结局图鉴榜</h2><button class="section-link" data-act="go-rank">完整榜单 ›</button></div>' +
        '<div class="card" id="home-rank"><div class="rank-empty"><b>榜单加载中…</b>看看同学们走到了哪里。</div></div>' +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>这一局有什么</h2><span>月度模拟</span></div>' +
        '<div class="feature-grid">' +
          '<div class="feature-card"><div class="fc-icon">🩺</div><b>临床五年制</b><span>大五轮转、夜班、家属谈话、规培与考研</span></div>' +
          '<div class="feature-card"><div class="fc-icon">🤖</div><b>AI 时间线</b><span>2022 ChatGPT、2025 Agent、2026 落地</span></div>' +
          '<div class="feature-card"><div class="fc-icon">📣</div><b>贴吧线</b><span>小吧、吧主、删帖、聚餐与校园绯闻</span></div>' +
          '<div class="feature-card"><div class="fc-icon">🍚</div><b>真实经济</b><span>食堂 28 元/天、助学贷款、奖学金、查寝与校易行</span></div>' +
        '</div>' +
      '</section>' +
      '<div class="rank-foot">非官方校园同人作品 · 故事纯属虚构 · 结局与榜单仅供娱乐</div>'
  }

  async function loadHomeRank() {
    var box = $('#home-rank')
    if (!box) return
    var rows = await withTimeout(GameScore.top('adventure-endings', 3), 6000)
    if (!box || App.route !== 'home') return
    if (rows === null) {
      box.innerHTML = '<div class="rank-empty"><b>榜单暂时连不上</b>去榜单页刷新试试。</div>'
      return
    }
    if (!rows.length) {
      box.innerHTML = '<div class="rank-empty"><b>还没有人上榜</b>来当第一个把四年走完的人。</div>'
      return
    }
    box.innerHTML = '<div class="rank-preview">' + rows.map(function (r, i) {
      return rankRowHtml(r, i)
    }).join('') + '</div>'
  }

  /* ---------- 页面：图鉴 ---------- */
  function bookView() {
    var meta = readMeta()
    var got = {}
    meta.endings.forEach(function (id) { got[id] = true })
    var pct = Math.round(meta.endings.length / ENDING_TOTAL * 100)
    var filters = [{ id: 'all', label: '全部' }].concat(GROUPS.map(function (g) { return { id: g.id, label: g.label } }))
    var list = ENDINGS.filter(function (e) { return App.bookFilter === 'all' || e.group === App.bookFilter })
    var cards = list.map(function (e) {
      var unlocked = !!got[e.id]
      return '<button class="ending-card ' + (unlocked ? 'unlocked' : 'locked') + '" data-ending="' + esc(e.id) + '" data-group="' + esc(e.group) + '">' +
        '<div class="ec-top"><span class="ec-emoji">' + (unlocked ? esc(e.emoji || '✨') : '🔒') + '</span>' +
        '<span class="ec-group">' + esc(groupLabel(e.group)) + '</span></div>' +
        '<b>' + (unlocked ? esc(e.title) : '???') + '</b>' +
        '<p>' + (unlocked ? esc(e.hint || '已解锁') : '继续游玩解锁') + '</p>' +
        '</button>'
    }).join('')
    return brandRow() +
      '<h1 class="page-title">结局图鉴</h1>' +
      '<p class="page-sub">已解锁 ' + meta.endings.length + ' / ' + ENDING_TOTAL + ' 个结局 · ' + meta.legends.length + ' / ' + LEGEND_TOTAL + ' 条校园传说</p>' +
      '<div class="book-summary">' + ring(pct, 64) +
        '<div class="book-summary-main"><b>完成度 ' + calcCompletion(meta.endings.length, meta.legends.length) + '%</b>' +
        '<span>结局 ' + meta.endings.length + ' · 传说 ' + meta.legends.length + ' · 已游玩 ' + meta.runs + ' 局</span></div>' +
      '</div>' +
      '<div class="chips">' + filters.map(function (f) {
        return '<button class="chip ' + (App.bookFilter === f.id ? 'active' : '') + '" data-act="book-filter" data-filter="' + esc(f.id) + '">' + esc(f.label) + '</button>'
      }).join('') + '</div>' +
      '<div class="ending-grid">' + cards + '</div>' +
      '<div class="rank-foot">未解锁的结局只显示线索，不剧透正文。换一个专业、年级或选择，也许会遇见它。</div>'
  }

  function openEnding(id) {
    var e = endingById(id)
    if (!e) return
    var meta = readMeta()
    var unlocked = meta.endings.indexOf(id) >= 0
    var html = '<div class="modal-ending-head">' +
      '<div class="me-emoji">' + (unlocked ? esc(e.emoji || '✨') : '🔒') + '</div>' +
      '<div><b>' + (unlocked ? esc(e.title) : '???') + '</b><span>' + esc(groupLabel(e.group)) + '</span></div>' +
      '</div>'
    if (unlocked) {
      html += '<p class="ending-desc">' + esc(e.desc || '') + '</p>'
    } else {
      html += '<p class="ending-desc">这个结局还没有走进你的四年。换一个专业、换一个年级，或者换一种选择，也许会遇见它。</p>'
    }
    html += '<div class="ending-hint">解锁线索：' + esc(e.hint || '继续游玩') + '</div>'
    html += '<div class="modal-actions">' +
      '<button class="a-btn ghost" data-fb-ending="' + esc(id) + '" data-fb-ending-title="' + esc(e.title) + '">💡 提建议</button>' +
      '<button class="a-btn primary" data-act="close-modal">知道了</button>' +
      '</div>'
    openModal(html)
  }

  /* ---------- 页面：榜单 ---------- */
  function rankTabLabel(id) {
    if (id === 'adventure-money') return '生活费结余'
    if (id === 'adventure-complete') return '完成度'
    return '结局图鉴'
  }
  function rankUnit(id) {
    if (id === 'adventure-money') return '元'
    if (id === 'adventure-complete') return '%'
    return '结局'
  }
  function rankRowHtml(r, i) {
    var cls = i === 0 ? 'top1' : i === 1 ? 'top2' : i === 2 ? 'top3' : ''
    return '<div class="rank-row">' +
      '<div class="rank-no ' + cls + '">' + (i + 1) + '</div>' +
      '<div class="rank-main"><b>' + esc(r.name || '同学') + '</b><span>' + esc(r.msg || '青大模拟器') + '</span></div>' +
      '<div class="rank-score"><b>' + fmt(r.score) + '</b><span>' + rankUnit(App.rankTab) + '</span></div>' +
      '</div>'
  }
  function rankView() {
    var tabs = [
      { id: 'adventure-endings', label: '结局图鉴' },
      { id: 'adventure-money', label: '生活费结余' },
      { id: 'adventure-complete', label: '完成度' }
    ]
    var myBest = bestFor(App.rankTab)
    return brandRow() +
      '<h1 class="page-title">青大模拟器榜</h1>' +
      '<p class="page-sub">同一个四年，不同的走法。每个玩家只记录最好成绩。</p>' +
      '<div class="rank-tabs">' + tabs.map(function (t) {
        return '<button class="rank-tab ' + (App.rankTab === t.id ? 'active' : '') + '" data-act="rank-tab" data-tab-id="' + esc(t.id) + '">' + esc(t.label) + '</button>'
      }).join('') + '</div>' +
      '<div class="my-rank-card">' +
        '<div class="mr-icon">🏅</div>' +
        '<div class="my-rank-main"><b>我的最高 · ' + esc(rankTabLabel(App.rankTab)) + '</b><span id="my-rank-text">等待榜单加载…</span></div>' +
        '<div class="my-rank-value"><b id="my-rank-value">' + fmt(myBest) + '</b><span>' + rankUnit(App.rankTab) + '</span></div>' +
      '</div>' +
      '<div class="rank-list" id="rank-list"><div class="rank-empty"><b>榜单加载中…</b>正在从公共社区取回成绩。</div></div>' +
      '<button class="a-btn ghost block rank-refresh" data-act="rank-refresh">刷新榜单</button>' +
      '<div class="rank-foot"><b>怎么上榜？</b>走到结局后自动提交，不玩修改器就能参与。<br>' +
      '结局图鉴看解锁数量；生活费结余看毕业时还剩多少；完成度把结局与校园传说一起算。<br>' +
      '榜单来自 QDU 公共社区，端内端外都能查看；同分时按提交时间排序。</div>'
  }

  async function loadRank(force) {
    var box = $('#rank-list')
    if (!box || App.rankLoading) return
    App.rankLoading = true
    var tab = App.rankTab
    box.innerHTML = '<div class="rank-empty"><b>榜单加载中…</b>正在从公共社区取回成绩。</div>'
    var rows = await withTimeout(GameScore.top(tab, 20, force), 9000)
    App.rankLoading = false
    if (!box || App.rankTab !== tab) return
    if (rows === null) {
      box.innerHTML = '<div class="rank-empty"><b>榜单暂时连不上</b>检查网络后再点一次「刷新榜单」。</div>'
      var timeoutText = $('#my-rank-text')
      if (timeoutText) timeoutText.textContent = '榜单暂时连不上'
      return
    }
    if (!rows.length) {
      box.innerHTML = '<div class="rank-empty"><b>还没有人上榜</b>来当第一个把四年走完的人。</div>'
      var mt = $('#my-rank-text')
      if (mt) mt.textContent = '还没有人上榜，你可以是第一个'
      return
    }
    box.innerHTML = rows.map(function (r, i) { return rankRowHtml(r, i) }).join('')
    var myIndex = -1
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].name === TB.nick()) { myIndex = i; break }
    }
    var mt = $('#my-rank-text')
    if (mt) mt.textContent = myIndex >= 0 ? '当前第 ' + (myIndex + 1) + ' 名 · ' + rows[myIndex].msg : '暂未进入前 20 · 继续挑战'
  }

  /* ---------- 页面：我的 ---------- */
  function meView() {
    var meta = readMeta()
    var best = readBest()
    var avatar = TB.avatar()
    var completion = Math.max(best.completion, calcCompletion(meta.endings.length, meta.legends.length))
    var initial = TB.nick().slice(0, 1) || '青'
    return brandRow() +
      '<div class="me-card">' +
        '<div class="me-avatar">' + (avatar ? '<img src="' + esc(avatar) + '" alt="">' : esc(initial)) + '</div>' +
        '<div class="me-main"><b>' + esc(TB.nick()) + '</b><span>' + (TB.isInApp ? '贴吧账号 · 云端进度已开启' : '端外预览 · 进度只存本机') + '</span>' +
          '<span class="me-badge ' + (TB.isInApp ? '' : 'out') + '">' + (TB.isInApp ? '● 贴吧小应用' : '○ 浏览器预览') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="me-stats">' +
        '<div class="me-stat"><b>' + meta.endings.length + '</b><span>结局</span></div>' +
        '<div class="me-stat"><b>' + completion + '%</b><span>完成度</span></div>' +
        '<div class="me-stat"><b>' + fmt(best.money) + '</b><span>最佳结余</span></div>' +
        '<div class="me-stat"><b>' + meta.runs + '</b><span>游玩局数</span></div>' +
      '</div>' +
      '<div class="setting-group">' +
        '<div class="setting-row"><div class="setting-icon">☁️</div><div class="setting-main"><b>贴吧云同步</b><span id="cloud-text">' + esc(cloudText()) + '</span></div><span class="cloud-dot" id="cloud-dot"></span></div>' +
        '<div class="setting-row" data-act="cloud-pull"><div class="setting-icon">⬇️</div><div class="setting-main"><b>从云端恢复</b><span>换机后取回存档与结局册</span></div><span class="setting-arrow">›</span></div>' +
        '<div class="setting-row" data-act="cloud-push"><div class="setting-icon">⬆️</div><div class="setting-main"><b>立即同步到云端</b><span>本机进度覆盖云端前会先合并图鉴</span></div><span class="setting-arrow">›</span></div>' +
      '</div>' +
      '<div class="setting-group">' +
        '<div class="setting-row" data-act="toggle-theme"><div class="setting-icon">' + (currentTheme() === 'dark' ? '☀️' : '🌙') + '</div><div class="setting-main"><b>深色模式</b><span>当前：' + (currentTheme() === 'dark' ? '深色' : '浅色') + ' · 点击切换</span></div><span class="setting-arrow">' + (currentTheme() === 'dark' ? '☀️' : '🌙') + '</span></div>' +
        '<div class="setting-row" data-act="open-feedback"><div class="setting-icon">💡</div><div class="setting-main"><b>提建议 / 特色事件</b><span>Bug、点子、青大回忆，都欢迎</span></div><span class="setting-arrow">›</span></div>' +
        '<div class="setting-row" data-act="share-app"><div class="setting-icon">📤</div><div class="setting-main"><b>分享小应用</b><span>把 56 个结局丢给同学</span></div><span class="setting-arrow">›</span></div>' +
        '<div class="setting-row" data-act="export-save"><div class="setting-icon">📦</div><div class="setting-main"><b>导出存档</b><span>复制 JSON，换设备或备份</span></div><span class="setting-arrow">›</span></div>' +
        '<div class="setting-row" data-act="import-save"><div class="setting-icon">📥</div><div class="setting-main"><b>导入存档</b><span>粘贴之前导出的 JSON</span></div><span class="setting-arrow">›</span></div>' +
      '</div>' +
      '<div class="setting-group">' +
        '<div class="setting-row danger" data-act="clear-save"><div class="setting-icon">🧹</div><div class="setting-main"><b>清除本机进度</b><span>结局册与榜单成绩保留，只清当前这一局</span></div><span class="setting-arrow">›</span></div>' +
        '<div class="setting-row" data-act="about"><div class="setting-icon">ℹ️</div><div class="setting-main"><b>关于青大模拟器</b><span>版本 ' + VERSION + ' · 非官方校园同人</span></div><span class="setting-arrow">›</span></div>' +
        (TB.has('closePage') ? '<div class="setting-row" data-act="close-app"><div class="setting-icon">🚪</div><div class="setting-main"><b>关闭小应用</b><span>返回贴吧</span></div><span class="setting-arrow">›</span></div>' : '') +
      '</div>' +
      '<div class="rank-foot">故事纯属虚构 · 如有雷同，都是青春<br>数据与榜单来自 QDU 公共社区，仅供娱乐</div>'
  }

  function openExport() {
    var payload = { v: 1, at: Date.now(), state: readJson(K.state, null), meta: readMeta(), best: readBest() }
    openModal(
      '<h3>导出存档</h3>' +
      '<p class="modal-sub">复制下面的 JSON，保存到便签或发给自己。导入时会覆盖本机当前进度与图鉴。</p>' +
      '<textarea class="modal-textarea" id="export-text" readonly>' + esc(JSON.stringify(payload, null, 2)) + '</textarea>' +
      '<div class="modal-actions">' +
      '<button class="a-btn ghost" data-act="close-modal">关闭</button>' +
      '<button class="a-btn primary" data-act="copy-export">复制 JSON</button>' +
      '</div>'
    )
  }
  function openImport() {
    openModal(
      '<h3>导入存档</h3>' +
      '<p class="modal-sub">粘贴之前导出的 JSON。只恢复本机进度，不会自动提交榜单。</p>' +
      '<textarea class="modal-textarea" id="import-text" placeholder="{...}"></textarea>' +
      '<div class="modal-actions">' +
      '<button class="a-btn ghost" data-act="close-modal">取消</button>' +
      '<button class="a-btn primary" data-act="do-import">导入</button>' +
      '</div>'
    )
  }
  function doImport() {
    var el = $('#import-text')
    if (!el) return
    var obj = null
    try { obj = JSON.parse(el.value) } catch (e) { obj = null }
    if (!obj || (!obj.state && !obj.meta)) { toast('JSON 格式不对，缺少 state 或 meta'); return }
    if (obj.state) writeJson(K.state, obj.state)
    if (obj.meta) {
      var m = obj.meta || {}
      writeJson(K.meta, {
        endings: unique(m.endings || []),
        legends: unique(m.legends || []),
        runs: Math.max(0, Number(m.runs) || 0)
      })
    }
    if (obj.best) {
      writeJson(K.best, {
        endings: Math.max(0, Number(obj.best.endings) || 0),
        money: Math.max(0, Number(obj.best.money) || 0),
        completion: Math.max(0, Number(obj.best.completion) || 0)
      })
    }
    closeModal()
    render()
    toast('存档已导入')
  }
  /* ---------- 提建议 ---------- */
  var FB_CATS = [
    { id: 'bug', label: '🐞 Bug 反馈', short: 'Bug 反馈', ph: '哪里卡住了、算错了、文案不对？把专业 / 年级 / 月份一起写上，定位更快。' },
    { id: 'idea', label: '💡 想法点子', short: '想法点子', ph: '想要的新玩法、新专业、新结局，或者某个系统可以更好？' },
    { id: 'memory', label: '🏫 青大特色事件', short: '青大特色事件', ph: '只有你知道的青大回忆：食堂隐藏吃法、某栋楼的传说、老师的口头禅、社团名场面……' },
    { id: 'other', label: '✨ 其他', short: '其他', ph: '想说的都可以写在这里。' }
  ]
  var FB_DRAFT = 'qdu_adv_feedback_draft_v1'

  function fbCat(id) {
    for (var i = 0; i < FB_CATS.length; i++) if (FB_CATS[i].id === id) return FB_CATS[i]
    return FB_CATS[1]
  }

  function feedbackBanner() {
    return '<section class="section">' +
      '<button class="feedback-banner" data-act="open-feedback">' +
        '<span class="fb-ico">💡</span>' +
        '<span class="fb-main"><b>提建议 · 把你的青大记忆写进游戏</b>' +
        '<span>Bug、点子、食堂传说、某栋楼的故事，都收</span></span>' +
        '<span class="fb-arrow">›</span>' +
      '</button>' +
    '</section>'
  }

  function feedbackHtml(ctx) {
    var cat = fbCat(App.fbCat)
    var cats = FB_CATS.map(function (c) {
      return '<button class="fb-cat ' + (c.id === cat.id ? 'on' : '') + '" data-fb-cat="' + c.id + '">' + c.label + '</button>'
    }).join('')
    var context = ctx && ctx.endingTitle
      ? '<div class="fb-context">关联结局：<b>' + esc(ctx.endingTitle) + '</b>。可以聊这个结局，也可以提任何新想法。</div>'
      : '<div class="fb-context">你的建议会进入开发者的收集箱，定期整理进版本。</div>'
    var draft = readJson(FB_DRAFT, null)
    var fresh = draft && draft.text && Date.now() - Number(draft.at || 0) < 7 * 86400000
    var text = fresh ? draft.text : ''
    var contact = fresh && draft.contact ? draft.contact : ''
    var anon = !!(fresh && draft.anon)
    return '<div class="fb-head"><div class="fb-head-ico">💡</div><div><h3>给青大模拟器提个建议</h3>' +
      '<span>Bug / 点子 / 特色事件都欢迎</span></div></div>' +
      '<div class="fb-cats">' + cats + '</div>' +
      context +
      '<textarea class="modal-textarea fb-text" id="fb-text" maxlength="600" placeholder="' + esc(cat.ph) + '">' + esc(text) + '</textarea>' +
      '<div class="fb-count"><span id="fb-count">' + text.length + '</span> / 600</div>' +
      '<input class="fb-input" id="fb-contact" maxlength="60" placeholder="联系方式（选填，QQ / 贴吧 ID，方便回访）" value="' + esc(contact) + '">' +
      '<label class="fb-anon"><input type="checkbox" id="fb-anon"' + (anon ? ' checked' : '') + '> 匿名提交（不显示贴吧昵称）</label>' +
      '<div class="modal-note">提交后会进入青大模拟器的建议池；特别好的特色事件会写进后续版本，并在更新日志里致谢。</div>' +
      '<div class="modal-actions">' +
        '<button class="a-btn ghost" data-act="close-modal">取消</button>' +
        '<button class="a-btn primary" data-act="submit-feedback">提交建议</button>' +
      '</div>'
  }

  function openFeedback(ctx) {
    App.fbCtx = ctx || {}
    var draft = readJson(FB_DRAFT, null)
    var fresh = draft && draft.text && Date.now() - Number(draft.at || 0) < 7 * 86400000
    App.fbCat = fresh && draft.cat ? draft.cat : (ctx && ctx.source === 'ending' ? 'idea' : 'memory')
    openModal(feedbackHtml(App.fbCtx))
    var ta = $('#fb-text')
    if (ta) {
      ta.addEventListener('input', function () {
        var n = $('#fb-count')
        if (n) n.textContent = String(ta.value.length)
      })
    }
  }

  function saveFeedbackDraft() {
    var ta = $('#fb-text')
    if (!ta) return
    var contact = $('#fb-contact')
    var anon = $('#fb-anon')
    writeJson(FB_DRAFT, {
      text: ta.value.slice(0, 600),
      contact: contact ? contact.value.slice(0, 60) : '',
      anon: !!(anon && anon.checked),
      cat: App.fbCat,
      at: Date.now()
    })
  }

  async function submitFeedback() {
    var ta = $('#fb-text')
    if (!ta) return
    var text = String(ta.value || '').trim()
    if (text.length < 6) { toast('再多写几个字吧'); ta.focus(); return }
    var btn = document.querySelector('[data-act="submit-feedback"]')
    if (btn) { btn.disabled = true; btn.textContent = '提交中…' }
    var contactEl = $('#fb-contact')
    var anonEl = $('#fb-anon')
    var anonymous = !!(anonEl && anonEl.checked)
    var cat = fbCat(App.fbCat)
    var ctx = App.fbCtx || {}
    var body = {
      title: '【' + cat.short + '】' + text.slice(0, 24),
      content: JSON.stringify({
        game: 'qdu-adventure',
        type: cat.id,
        text: text.slice(0, 600),
        contact: contactEl ? contactEl.value.trim().slice(0, 60) : '',
        endingId: ctx.endingId || '',
        endingTitle: ctx.endingTitle || '',
        source: ctx.source || 'home',
        version: VERSION
      }),
      tag: 'nav-adventure-feedback',
      ptype: 'adventure-feedback',
      author: anonymous ? '匿名同学' : String(TB.nick() || '匿名同学').slice(0, 24),
      anonymous: anonymous,
      resource: { game: 'qdu-adventure', type: cat.id }
    }
    var rows = await sbFetch('wall_posts', { method: 'POST', body: body, timeout: 15000 })
    if (rows) {
      removeKey(FB_DRAFT)
      TB.haptic()
      openModal('<div class="fb-done"><div class="fb-done-ico">🎉</div><h3>收到了，谢谢你</h3>' +
        '<p>你的「' + esc(cat.short) + '」已经进入建议池。' +
        (cat.id === 'memory' ? '如果被写进后续版本，你会在更新日志里看到它。' : '开发者会定期整理，修 Bug、排优先级。') +
        '</p></div><div class="modal-actions"><button class="a-btn primary" data-act="close-modal">好</button></div>')
      return
    }
    saveFeedbackDraft()
    if (btn) { btn.disabled = false; btn.textContent = '提交建议' }
    openModal('<div class="fb-done"><div class="fb-done-ico">📮</div><h3>这次没提交上</h3>' +
      '<p>内容已经留在本机。可以复制后去贴吧发帖，或者稍后再试。</p></div>' +
      '<div class="modal-actions">' +
        '<button class="a-btn ghost" data-act="close-modal">关闭</button>' +
        '<button class="a-btn primary" data-act="copy-feedback">复制内容</button>' +
      '</div>')
  }

  function copyFeedback() {
    var draft = readJson(FB_DRAFT, null)
    var text = draft && draft.text ? draft.text : ''
    if (!text) { toast('没有可复制的内容'); return }
    copyText(text).then(function (ok) {
      toast(ok ? '已复制，去贴吧发帖吧' : '复制失败，请手动选择')
    })
  }

  function openAbout() {
    openModal(
      '<h3>青大模拟器</h3>' +
      '<p class="modal-sub">版本 ' + VERSION + ' · 独立贴吧小应用</p>' +
      '<p>一款以青岛大学为背景的文字冒险。14 个专业、临床医学五年制、计算机 AI 时间线、纺织升学考公、贴吧线、张雪峰 2026 热点、大坑烧烤、56 个结局与延长路线。</p>' +
      '<p>结局页有七轴雷达图、生活费结余、称号徽章与四年侧写。保研 / 考研本校 / 直博可以继续读研读博，每一阶段都能选择继续或就此结局。</p>' +
      '<div class="ending-hint">非官方校园同人作品，与青岛大学官方无关。故事纯属虚构，数据与榜单仅供娱乐。</div>' +
      '<div class="modal-actions"><button class="a-btn primary" data-act="close-modal">知道了</button></div>'
    )
  }
  function shareApp() {
    var text = '我在《青大模拟器》里走完了四年：56 个结局、14 个专业、临床五年制、贴吧线。来贴吧小应用，看看你的四年会通向哪里。'
    TB.share({
      title: '青大模拟器',
      desc: text.slice(0, 220),
      img: SHARE_IMG,
      url_query: { target_page: 'index' }
    }).then(function (ok) {
      if (!ok) {
        copyText(text).then(function () { toast('分享文案已复制，去贴吧发给同学吧') })
      }
    })
  }

  /* ---------- 渲染与事件 ---------- */
  function render() {
    if (!App.ready) return
    var page = parseRoute()
    if (page === 'game') return
    App.route = page
    var html = page === 'book' ? bookView() : page === 'rank' ? rankView() : page === 'me' ? meView() : homeView()
    $('#stage').innerHTML = '<div class="page">' + html + '</div>'
    renderTabbar(page)
    window.scrollTo(0, 0)
    if (page === 'rank') loadRank(false)
    if (page === 'home') loadHomeRank()
    updateCloudUI()
  }

  function startNew() {
    var state = readJson(K.state, null)
    if (state && state.started) {
      openConfirm('开始新的一局？', '当前这一局的进度会被覆盖，但已经解锁的结局、图鉴与榜单成绩都会保留。', 'confirm-start')
    } else {
      removeKey(K.state)
      go('game')
    }
  }

  function handleAction(act) {
    switch (act) {
      case 'start-new': startNew(); break
      case 'continue': go('game'); break
      case 'go-book': go('book'); break
      case 'go-rank': go('rank'); break
      case 'book-filter':
        App.bookFilter = 'all'
        render()
        break
      case 'rank-tab':
        App.rankTab = arguments[1] || App.rankTab
        render()
        break
      case 'rank-refresh':
        loadRank(true)
        toast('正在刷新榜单')
        break
      case 'cloud-push': pushCloud(true); break
      case 'cloud-pull': pullCloud(true).then(function (ok) { if (ok) render() }); break
      case 'share-app': shareApp(); break
      case 'open-feedback': openFeedback({ source: 'home' }); break
      case 'submit-feedback': submitFeedback(); break
      case 'copy-feedback': copyFeedback(); break
      case 'toggle-theme': toggleTheme(); break
      case 'export-save': openExport(); break
      case 'import-save': openImport(); break
      case 'clear-save':
        openConfirm('清除本机进度？', '只清除当前这一局的存档，已解锁的结局册、榜单成绩与云端存档都会保留。', 'confirm-clear')
        break
      case 'about': openAbout(); break
      case 'close-app': TB.close(); break
      case 'close-modal': closeModal(); break
      case 'confirm-start': removeKey(K.state); closeModal(); go('game'); break
      case 'confirm-clear': removeKey(K.state); closeModal(); render(); toast('已清除当前进度'); break
      case 'copy-export':
        var ta = $('#export-text')
        if (ta) copyText(ta.value).then(function (ok) { toast(ok ? '已复制存档 JSON' : '复制失败，请手动全选') })
        break
      case 'do-import': doImport(); break
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (e) {
      var tab = e.target.closest('[data-tab]')
      if (tab) {
        go(tab.getAttribute('data-tab'))
        return
      }
      var chip = e.target.closest('[data-filter]')
      if (chip) {
        App.bookFilter = chip.getAttribute('data-filter') || 'all'
        render()
        return
      }
      var rankTab = e.target.closest('[data-tab-id]')
      if (rankTab) {
        App.rankTab = rankTab.getAttribute('data-tab-id')
        render()
        return
      }
      var fbEnding = e.target.closest('[data-fb-ending]')
      if (fbEnding) {
        openFeedback({
          source: 'ending',
          endingId: fbEnding.getAttribute('data-fb-ending'),
          endingTitle: fbEnding.getAttribute('data-fb-ending-title')
        })
        return
      }
      var fbCatBtn = e.target.closest('[data-fb-cat]')
      if (fbCatBtn) {
        App.fbCat = fbCatBtn.getAttribute('data-fb-cat') || 'idea'
        document.querySelectorAll('[data-fb-cat]').forEach(function (el) {
          el.classList.toggle('on', el === fbCatBtn)
        })
        var fbTa = $('#fb-text')
        if (fbTa) fbTa.placeholder = fbCat(App.fbCat).ph
        return
      }
      var ending = e.target.closest('[data-ending]')
      if (ending) {
        openEnding(ending.getAttribute('data-ending'))
        return
      }
      var act = e.target.closest('[data-act]')
      if (act) {
        handleAction(act.getAttribute('data-act'), act.getAttribute('data-tab-id'))
        return
      }
      if (e.target.id === 'modal') closeModal()
    })
    window.addEventListener('hashchange', onRoute)
    window.addEventListener('error', function (e) {
      try {
        writeJson(K.error, {
          at: Date.now(),
          msg: String(e.message || e.error || ''),
          src: String(e.filename || ''),
          line: e.lineno || 0
        })
      } catch (err) { /* noop */ }
    })
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden' && App.gameMounted) scheduleCloud(false)
    })
  }

  async function init() {
    initTheme()
    TB.init()
    setupBridge()
    bindEvents()
    App.cloudAt = Number((readJson(K.cloud, {}) || {}).at) || 0
    if (TB.isInApp) {
      try { await pullCloud(false) } catch (e) { /* noop */ }
    }
    App.ready = true
    if (!location.hash) location.hash = '#/home'
    onRoute()
  }

  init()
})();
