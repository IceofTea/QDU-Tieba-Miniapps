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
  var ENDING_TOTAL = Number(STATS.endings) || ENDINGS.length || 57
  var CLASSIC = DATA.classic || null
  var CLASSIC_IDS = CLASSIC && Array.isArray(CLASSIC.ids) ? CLASSIC.ids : []
  var CLASSIC_TOTAL = CLASSIC_IDS.length
  var TOTAL_ENDING = ENDING_TOTAL + CLASSIC_TOTAL
  var LEGEND_TOTAL = Number(STATS.legends) || 10
  var VERSION = '1.1.4'
  var SHARE_IMG = 'https://iceoftea.github.io/QDU-Nav/adventure-icon.png'

  /* 青大冷知识 / 生存指南：来自青大贴吧、小红书校园帖与公开信息整理
     （剑湖鸿雁与龙舟队、两校区食堂与快递点、2025 年 9 月 7566 台空调、
      青大路红绿灯与浮山爬坡、麦岛地铁 / 青岛站 / 青岛北站、学分制收费与住宿档位等） */
  var CAMPUS_FACTS = [
    { tag: '剑湖日常', title: '剑湖不只有「鸭」', text: '金家岭校区的剑湖里有鸿雁、大白鹅和鱼，偶尔还能看到龙舟队在水面训练。大家嘴上叫「剑湖鸭」，喂面包时记得别喂太多。' },
    { tag: '食堂地图', title: '两个校区，各有各的食堂', text: '浮山校区有仁园、滢园、莘园、泓园、浏园、浩园，还有敏行楼 / 国际餐厅和清真餐厅；金家岭校区有一餐（水上餐厅）、二餐（风味）、三餐（清真）和四餐。' },
    { tag: '宿舍升级', title: '空调是 2025 年才全覆盖的', text: '2025 年 9 月，学校完成 7566 台空调安装，学生宿舍实现空调全覆盖。2022 级正好在大四上吹上，2021 级毕业前只赶上施工，之前全靠风扇和勇气。' },
    { tag: '早八生存', title: '东西院之间要等红绿灯', text: '东西院之间的青大路有红绿灯，早八站在路口等灯是很多人的共同记忆。浮山校区依山而建，从宿舍到教学楼常要爬坡，记得给走路留足时间。' },
    { tag: '交通攻略', title: '回家别买错火车站', text: '浮山校区离麦岛地铁站近，进城去台东、栈桥都方便。买火车票优先看青岛站 / 青岛北站，别手滑买到青岛西站——离学校是真的远。' },
    { tag: '经济口径', title: '学费与住宿费的真实档位', text: '青大 2020 年起实行学分制收费：专业注册学费 400–2300 元/年 + 100 元/学分，住宿费按 500 / 800 / 1000 元三档。游戏里为方便记账，统一按学费 5500 + 住宿 1000 的简化口径计算。' },
    { tag: '图书馆', title: '刷脸进馆，座位要预约', text: '图书馆进出刷脸 / 刷卡，考试周的座位要提前预约。靠窗的位置最抢手，闭馆前十分钟广播一响，整层楼会同时开始收拾书包。' },
    { tag: '快递', title: '取快递也得爬坡', text: '浮山校区在西院快递大厅取件，金家岭校区在西院菜鸟驿站。开学季包裹能堆到门口，错峰去取能少排二十分钟队。' },
    { tag: '散步地图', title: '湖不止剑湖一个', text: '除了金家岭的剑湖，浮山校区还有慧湖。湖边背书、散步的人很多，傍晚风大，记得带件外套。' },
    { tag: '宿舍记忆', title: '宿舍楼的名字', text: '汇园、滢园、泓园、浏园、浩园，还有松山公寓、浮山公寓……大二从金家岭搬到浮山那一年，打包箱永远比行李多。' }
  ]

  var K = {
    state: 'qdu_adv_detail_v1',
    meta: 'qdu_adv_detail_meta_v1',
    best: 'qdu_adv_app_best_v1',
    cloud: 'qdu_adv_app_cloud_v1',
    error: 'qdu_adv_app_error_v1',
    theme: 'qdu_adv_theme',
    classicState: 'qdu_adv_state_v1',
    classicEndings: 'qdu_adv_endings_v1'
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
    classicMounted: false,
    classicState: null,
    factIndex: 0,
    classicPosterCanvas: null,
    classicPosterUrl: '',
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
    if (id === 'classic') return '简单版'
    for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].id === id) return GROUPS[i].label
    return '结局'
  }
  function endingById(id) {
    for (var i = 0; i < ENDINGS.length; i++) if (ENDINGS[i].id === id) return ENDINGS[i]
    if (String(id).indexOf('classic:') === 0) return classicEndingMeta(id)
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
      Math.max(1, TOTAL_ENDING + LEGEND_TOTAL * 0.5) * 100)
  }
  function readMeta() {
    var m = readJson(K.meta, {}) || {}
    return {
      endings: unique(Array.isArray(m.endings) ? m.endings : []),
      legends: unique(Array.isArray(m.legends) ? m.legends : []),
      classic: unique(Array.isArray(m.classic) ? m.classic : []),
      runs: Math.max(0, Number(m.runs) || 0)
    }
  }
  function readBest() {
    var b = readJson(K.best, {}) || {}
    return {
      endings: Math.max(0, Number(b.endings) || 0),
      money: Math.max(0, Number(b.money) || 0),
      completion: Math.max(0, Number(b.completion) || 0),
      salary: Math.max(0, Number(b.salary) || 0),
      kaoyan: Math.max(0, Number(b.kaoyan) || 0),
      baoyan: Math.max(0, Number(b.baoyan) || 0)
    }
  }

  /* ---------- 简单版（与网站同源）数据与存档 ---------- */
  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, Number(n) || 0))
  }
  function classicNode(id) {
    return CLASSIC && CLASSIC.nodes ? (CLASSIC.nodes[id] || null) : null
  }
  function classicEndingMeta(id) {
    var raw = String(id || '').indexOf('classic:') === 0 ? String(id).slice(8) : String(id || '')
    var n = classicNode(raw)
    return {
      id: 'classic:' + raw,
      rawId: raw,
      group: 'classic',
      emoji: (n && n.emoji) || '🎒',
      title: (n && n.title) || '简单版结局',
      desc: (n && n.text) || '',
      hint: '简单版 · 四章通关'
    }
  }
  function readClassicEndings() {
    var arr = readJson(K.classicEndings, [])
    if (!Array.isArray(arr)) arr = []
    var meta = readJson(K.meta, {}) || {}
    var mirrored = Array.isArray(meta.classic) ? meta.classic : []
    return unique(arr.concat(mirrored)).filter(function (id) { return CLASSIC_IDS.indexOf(id) >= 0 })
  }
  function writeClassicEndings(list) {
    var clean = unique(list).filter(function (id) { return CLASSIC_IDS.indexOf(id) >= 0 })
    writeJson(K.classicEndings, clean)
    var meta = readMeta()
    meta.classic = clean
    writeJson(K.meta, meta)
  }
  function classicDefaultState() {
    return {
      node: (CLASSIC && CLASSIC.start) || 'start',
      attrs: { study: 40, social: 40, body: 40, mind: 50 },
      flags: [],
      log: [],
      grad: '',
      started: true,
      done: false,
      ending: '',
      lastNote: '',
      lastDelta: ''
    }
  }
  function readClassicState() {
    if (!CLASSIC) return null
    var st = readJson(K.classicState, null)
    if (!st || !classicNode(st.node)) return null
    var base = classicDefaultState()
    return {
      node: st.node || base.node,
      attrs: Object.assign({}, base.attrs, st.attrs || {}),
      flags: Array.isArray(st.flags) ? st.flags : [],
      log: Array.isArray(st.log) ? st.log : [],
      grad: st.grad || '',
      started: st.started !== false,
      done: !!st.done,
      ending: st.ending || '',
      lastNote: st.lastNote || '',
      lastDelta: st.lastDelta || ''
    }
  }
  function saveClassicState(st) {
    if (!st) return
    try { writeJson(K.classicState, st) } catch (e) { /* noop */ }
  }
  function classicEndingNode(attrs, flags) {
    var a = attrs || {}
    var f = flags || []
    if (a.study >= 85 && (f.indexOf('research') >= 0 || f.indexOf('baoyan') >= 0)) return 'end_academic'
    if ((f.indexOf('startup') >= 0 && a.social >= 75) || (a.social >= 85 && a.study >= 55)) return 'end_startup'
    if (f.indexOf('intern') >= 0 && a.study >= 68) return 'end_bigco'
    if ((f.indexOf('comeback') >= 0 && a.study < 60) || (a.study < 55 && a.mind >= 70)) return 'end_comeback'
    if (a.social >= 80) return 'end_leader'
    if (a.body >= 70) return 'end_sport'
    if (f.indexOf('partner_egg') >= 0 && a.mind >= 65) return 'end_self'
    if (f.indexOf('duck_friend') >= 0 && a.mind >= 60) return 'end_duck'
    if (f.indexOf('foodie') >= 0 && a.body >= 55) return 'end_food'
    if (f.indexOf('trip_sea') >= 0 && a.mind >= 70) return 'end_sea'
    if (a.mind >= 80) return 'end_happy'
    return 'end_normal'
  }
  function classicCompanions(st) {
    var a = st.attrs || {}
    var f = st.flags || []
    var has = function (x) { return f.indexOf(x) >= 0 }
    var social = Number(a.social) || 0
    var mind = Number(a.mind) || 0
    var invited = st.grad !== 'alone' && st.grad !== ''
    var out = []
    if (invited || mind >= 80) {
      out.push({
        emoji: '👨‍👩‍👧', name: '家人',
        text: has('trip_home')
          ? '爸妈提前一天到了青岛。妈妈帮你把学士服的领子翻好，爸爸举着手机拍了很多张。中午他们请你吃了顿饭，点的都是你爱吃的。'
          : '爸妈还是来了。妈妈说你这四年瘦了，爸爸说「挺好，像个大人的样子」。他们没待到晚上，走之前把你的宿舍收拾了一遍。'
      })
    }
    if (invited && (has('roomie') || social >= 55)) {
      out.push({
        emoji: '🛏️', name: '室友',
        text: social >= 75
          ? '室友们穿着同款学士服挤在一起，有人负责喊口号，有人负责按快门。散场后你们在图书馆门口又拍了一张丑照。'
          : '室友们都来了，站成一排等你。拍完照有人说「以后常聚」，谁都知道这句话不一定算数，但还是都应了。'
      })
    }
    if (invited && (has('club') || has('leader') || has('startup') || social >= 68)) {
      out.push({
        emoji: '🤝', name: '朋友',
        text: '朋友从别的校区赶来，抱着一束花在台阶下等你。你们合影时才发现，上一次见面还是半年前。'
      })
    }
    if (has('partner')) {
      out.push({
        emoji: '💗', name: '对象',
        text: 'TA 提前到了，帮你把学士帽扶正。拍完照你们没有急着走，在图书馆门口坐到人群散得差不多。'
      })
    }
    return out
  }
  function classicGradLead(grad, count) {
    if (grad === 'alone') return count ? '你本来打算一个人拍完就走。结果还是有人记得这一天。' : '你一个人拍完了毕业照。'
    if (grad === 'all') return count >= 3 ? '你在群里发了定位，也给家里打了电话。该来的人都来了。' : '你在群里发了定位，也给家里打了电话。人没有来齐，但来的都是真的想来的。'
    return count >= 2 ? '你只给几个真正想见的人发了消息。他们都来了。' : '你只给几个真正想见的人发了消息。'
  }
  function bestFor(tab) {
    var best = readBest()
    var meta = readMeta()
    var classicCount = readClassicEndings().length
    if (tab === 'adventure-money') return best.money
    if (tab === 'adventure-salary') return best.salary
    if (tab === 'adventure-kaoyan') return best.kaoyan
    if (tab === 'adventure-baoyan') return best.baoyan
    if (tab === 'adventure-complete') return Math.max(best.completion, calcCompletion(meta.endings.length + classicCount, meta.legends.length))
    return Math.max(best.endings, meta.endings.length + classicCount)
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
    refreshUser: function () {
      if (!this.has('getUserInfo')) return false
      try {
        var u = this.sdk.getUserInfo()
        if (!u || (!u.user_name && !u.user_avatar)) return false
        var changed = !this.user || this.user.user_name !== u.user_name || this.user.user_avatar !== u.user_avatar
        this.user = u
        return changed
      } catch (e) { return false }
    },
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
    },
    saveImage: function (dataUrl, fileName) {
      return new Promise(function (resolve) {
        if (TB.has('saveImage')) {
          try {
            TB.sdk.saveImage({
              imgUrl: dataUrl,
              success: function () { toast('已保存到相册'); resolve(true) },
              fail: function () { toast('保存失败，可长按图片保存'); resolve(false) }
            })
            return
          } catch (e) { /* 回退到下载 */ }
        }
        try {
          var a = document.createElement('a')
          a.href = dataUrl
          a.download = fileName || 'qdu-adventure-poster.jpg'
          document.body.appendChild(a)
          a.click()
          a.remove()
          toast('已开始下载图片')
          resolve(true)
        } catch (e) { toast('保存失败，可长按图片保存'); resolve(false) }
      })
    },
    publishCanvasPost: async function (canvas, opts) {
      if (!this.has('publishCanvasPost')) return false
      try {
        await this.callAsync('publishCanvasPost', Object.assign({ canvas: canvas }, opts || {}))
        return true
      } catch (e) {
        toast('发帖失败：' + ((e && e.message) || '请重试'))
        return false
      }
    },
    invite: function () {
      if (this.has('inviteFriends')) {
        try { this.call('inviteFriends', { url_query: { target_page: 'index' } }); return true } catch (e) { /* noop */ }
      }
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

  function safeAvatar(url) {
    var u = String(url || '').trim()
    // 贴吧头像可能是协议相对地址（//himg...），统一补成 https 再放行
    if (/^\/\//.test(u)) u = 'https:' + u
    return /^https?:\/\//i.test(u) ? u.slice(0, 500) : ''
  }

  var GameScore = {
    cache: {},
    at: {},
    async submit(game, score, msg) {
      if (!game || !(Number(score) > 0)) return false
      // 榜单展示贴吧头像与昵称：发布时把 getUserInfo 的字段一起写进 content
      var nick = String(TB.nick() || '匿名同学').trim().slice(0, 24) || '匿名同学'
      var body = {
        title: String(game).slice(0, 20),
        content: JSON.stringify({
          game: game,
          score: Math.round(Number(score)),
          msg: String(msg || '').slice(0, 40),
          nick: nick,
          uid: String(TB.userId() || '').slice(0, 64),
          avatar: safeAvatar(TB.avatar())
        }),
        tag: 'nav-game-score',
        ptype: 'game-score',
        author: nick,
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
        var name = String(o.nick || r.author || '同学').slice(0, 24)
        var uid = String(o.uid || '').slice(0, 64)
        var key = uid || name
        var prev = map.get(key)
        if (!prev || score > prev.score) {
          map.set(key, {
            name: name,
            uid: uid,
            avatar: safeAvatar(o.avatar),
            score: score,
            msg: o.msg || '',
            created_at: r.created_at
          })
        }
      })
      var list = Array.from(map.values()).sort(function (a, b) { return b.score - a.score }).slice(0, 50)
      this.cache[game] = list
      this.at[game] = Date.now()
      return list.slice(0, limit || 10)
    }
  }

  function submitScores(endings, money, completion, career) {
    var msg = '结局 ' + endings + '/' + TOTAL_ENDING + ' · 生活费 ' + money + ' · 完成度 ' + completion + '%'
    GameScore.submit('adventure-endings', endings, msg)
    GameScore.submit('adventure-money', Math.max(1, money), msg)
    GameScore.submit('adventure-complete', Math.max(1, completion), msg)
    if (career) {
      var salary = Math.max(0, Math.round(Number(career.salary) || 0))
      var kScore = Math.max(0, Math.round(Number(career.kaoyanScore) || 0))
      var bScore = Math.max(0, Math.round(Number(career.baoyanScore) || 0))
      if (salary) GameScore.submit('adventure-salary', salary, '起薪 ¥' + salary + ' · ' + (career.path || '毕业去向'))
      if (kScore) GameScore.submit('adventure-kaoyan', kScore, '考研 · ' + (career.gradTier || '已上岸') + ' · 起薪 ¥' + salary)
      if (bScore) GameScore.submit('adventure-baoyan', bScore, '保研 · ' + (career.gradTier || '已上岸') + ' · 起薪 ¥' + salary)
    }
  }
  function submitNativeRank(endings, money, completion) {
    if (!TB.has('addRankRecord')) return
    var score = Math.min(999999, completion * 1000 + endings * 100 + Math.min(9999, money))
    TB.callAsync('addRankRecord', {
      score: Math.max(1, Math.round(score)),
      user_msg: '青大模拟器 · 结局 ' + endings + '/' + TOTAL_ENDING + ' · 结余 ' + money
    }).catch(function () { /* 榜单未开启时静默 */ })
  }

  /* ---------- 云同步 ---------- */
  var cloudTimer = null
  function cloudPayload() {
    var state = readJson(K.state, null)
    var meta = readMeta()
    var classicState = readClassicState()
    if (!state && !meta.endings.length && !meta.legends.length && !meta.classic.length && !classicState) return null
    var payload = { v: 2, at: Date.now(), state: state, meta: meta, classicState: classicState }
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
          classic: unique(localMeta.classic.concat((remote.meta && remote.meta.classic) || [])),
          runs: Math.max(localMeta.runs, Number(remote.meta && remote.meta.runs) || 0)
        })
        if (!readJson(K.state, null) && remote.state) writeJson(K.state, remote.state)
        if (!readJson(K.classicState, null) && remote.classicState) writeJson(K.classicState, remote.classicState)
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
      var classics = readClassicEndings()
      var totalCount = meta.endings.length + classics.length
      var completion = calcCompletion(totalCount, meta.legends.length)
      var money = Math.max(0, Math.round(Number(p.money) || 0))
      var career = p.career || null
      if (!p.modUsed) {
        var best = readBest()
        best.endings = Math.max(best.endings, totalCount)
        best.money = Math.max(best.money, money)
        best.completion = Math.max(best.completion, completion)
        if (career) {
          best.salary = Math.max(best.salary, Math.round(Number(career.salary) || 0))
          best.kaoyan = Math.max(best.kaoyan, Math.round(Number(career.kaoyanScore) || 0))
          best.baoyan = Math.max(best.baoyan, Math.round(Number(career.baoyanScore) || 0))
        }
        writeJson(K.best, best)
        submitScores(totalCount, money, completion, career)
        submitNativeRank(totalCount, money, completion)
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
    window.__QDU_ADV_SAVE_IMAGE__ = function (dataUrl, fileName) {
      return TB.saveImage(dataUrl, fileName)
    }
    window.__QDU_ADV_PUBLISH_CANVAS__ = function (canvas, opts) {
      return TB.publishCanvasPost(canvas, opts).then(function (ok) {
        if (!ok) toast('端外不支持直接发帖，已复制文案并准备保存图片')
        return ok
      })
    }
  }

  /* ---------- 路由 ---------- */
  function parseRoute() {
    var h = String(location.hash || '').replace(/^#\/?/, '')
    var page = h.split('/')[0] || 'home'
    return ['home', 'book', 'rank', 'me', 'game', 'classic'].indexOf(page) >= 0 ? page : 'home'
  }
  function go(page) { location.hash = '#/' + page }
  function onRoute() {
    var page = parseRoute()
    App.route = page
    if (page === 'game') { enterGame(); return }
    if (page === 'classic') { enterClassic(); return }
    if (App.gameMounted) leaveGame()
    if (App.classicMounted) leaveClassic()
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

  /* ---------- 简单版：四章文字冒险（与网站同源） ---------- */
  function enterClassic() {
    if (!CLASSIC) { toast('简单版资源加载失败'); go('home'); return }
    App.classicMounted = true
    App.classicState = readClassicState()
    document.body.classList.add('classic-mode')
    $('#tabbar').hidden = true
    $('#stage').hidden = false
    classicRender()
  }
  function leaveClassic() {
    App.classicMounted = false
    App.classicState = null
    document.body.classList.remove('classic-mode')
    $('#tabbar').hidden = false
    $('#stage').hidden = false
  }
  function classicRender() {
    var stage = $('#stage')
    if (!stage) return
    stage.innerHTML = '<div class="page">' + classicView() + '</div>'
    window.scrollTo(0, 0)
  }
  function classicAttrName(k) {
    var name = k
    ;(CLASSIC.attrs || []).forEach(function (a) { if (a.k === k) name = a.n })
    return name
  }
  function classicAttrBar(k, v) {
    var color = { study: '#1b66c9', social: '#b45309', body: '#0f766e', mind: '#7c3aed' }[k] || '#1b66c9'
    var val = clamp(v, 0, 100)
    return '<div class="classic-attr"><span class="ca-n">' + esc(classicAttrName(k)) + '</span>' +
      '<span class="ca-bar"><i style="width:' + val + '%;background:' + color + '"></i></span>' +
      '<b>' + val + '</b></div>'
  }
  function classicView() {
    var st = App.classicState
    if (!st) {
      return '<div class="classic-wrap">' +
        '<div class="classic-head"><button class="a-btn ghost" data-act="go-home">‹ 返回首页</button><span class="classic-badge">简单版</span></div>' +
        '<div class="classic-hero"><div class="ch-ico">🎒</div><h1>简单版 · 四章</h1>' +
        '<p>4 章、18 个决策节点、12 个结局。与网站同源：学业、社交、体力、心态四项属性；走到结局会自动提交到贴吧结局图鉴榜，和完整版一起排名。</p></div>' +
        '<div class="classic-actions"><button class="a-btn primary block" data-act="classic-start">开始简单版</button>' +
        '<button class="a-btn ghost block" data-act="go-home">先回首页</button></div></div>'
    }
    if (st.done) {
      var e = classicEndingMeta(st.ending)
      var attrs = st.attrs || {}
      var comp = classicCompanions(st)
      var gradLead = classicGradLead(st.grad, comp.length)
      var gradHtml = comp.map(function (p) {
        return '<div class="classic-grad-row"><span class="cg-emoji">' + esc(p.emoji) + '</span><div class="cg-main"><b>' + esc(p.name) + '</b><p>' + esc(p.text) + '</p></div></div>'
      }).join('') || '<div class="classic-grad-row"><span class="cg-emoji">📷</span><div class="cg-main"><b>一个人</b><p>你把手机递给路过的同学，请他帮你拍了一张。照片里只有你，和身后那栋上了四年的楼。</p></div></div>'
      var got = readClassicEndings().length
      return '<div class="classic-wrap">' +
        '<div class="classic-head"><button class="a-btn ghost" data-act="go-home">‹ 返回首页</button><span class="classic-badge">简单版 · 结局</span></div>' +
        '<div class="classic-ending"><div class="ce-emoji">' + esc(e.emoji) + '</div>' +
        '<h1>' + esc(e.title) + '</h1>' +
        '<p>' + esc(e.desc) + '</p>' +
        '<div class="classic-attrs">' + ['study', 'social', 'body', 'mind'].map(function (k) { return classicAttrBar(k, attrs[k] || 0) }).join('') + '</div>' +
        '<div class="classic-grad"><h3>毕业照那天</h3><p class="classic-grad-lead">' + esc(gradLead) + '</p>' + gradHtml + '</div>' +
        '<div class="classic-tip">本局已上榜：结局图鉴榜与完成度榜已更新。简单版已解锁 ' + got + ' / ' + CLASSIC_TOTAL + ' 个结局，和完整版一起计数。</div>' +
        '<div class="classic-actions"><button class="a-btn primary block" data-act="classic-poster">🖼️ 生成结局海报</button>' +
        '<button class="a-btn ghost block" data-act="classic-share">分享这个结局</button>' +
        '<button class="a-btn ghost block" data-act="classic-invite">邀请同学来测测</button>' +
        '<button class="a-btn ghost block" data-act="go-rank">看看榜单</button>' +
        '<button class="a-btn ghost block" data-act="go-game">试试完整版</button>' +
        '<button class="a-btn ghost block" data-act="classic-restart">再走一遍简单版</button></div></div></div>'
    }
    var n = classicNode(st.node) || {}
    var choices = (n.choices || []).map(function (c, i) {
      return '<button class="classic-choice" data-classic-choice="' + i + '">' +
        '<span class="cc-t">' + esc(c.t) + '</span>' +
        '<span class="cc-arrow">›</span></button>'
    }).join('')
    var ch = Math.min(4, Math.max(1, Number(n.ch) || 1))
    return '<div class="classic-wrap">' +
      '<div class="classic-head"><button class="a-btn ghost" data-act="go-home">‹ 返回首页</button><span class="classic-badge">简单版 · 第 ' + ch + ' / 4 章</span></div>' +
      '<div class="classic-attrs">' + ['study', 'social', 'body', 'mind'].map(function (k) { return classicAttrBar(k, st.attrs[k] || 0) }).join('') + '</div>' +
      '<div class="classic-card"><div class="cc-ch">第 ' + ch + ' 章</div>' +
      '<h2>' + esc(n.title || '青大四年') + '</h2>' +
      '<p class="classic-text">' + esc(n.text || '') + '</p>' +
      (st.lastNote ? '<div class="classic-note">' + esc(st.lastNote) + (st.lastDelta ? ' <b>' + esc(st.lastDelta) + '</b>' : '') + '</div>' : '') +
      '<div class="classic-options">' + choices + '</div></div>' +
      '<div class="classic-progress">已走过 ' + st.log.length + ' 个选择 · 简单版共 12 个结局</div></div>'
  }
  function classicStart() {
    App.classicState = classicDefaultState()
    saveClassicState(App.classicState)
    classicRender()
  }
  function classicChoose(i) {
    var st = App.classicState
    if (!st || st.done) return
    var n = classicNode(st.node)
    var c = n && n.choices && n.choices[i]
    if (!c) return
    var attrs = Object.assign({}, st.attrs)
    var parts = []
    var keys = Object.keys(c.e || {})
    for (var x = 0; x < keys.length; x++) {
      var k = keys[x]
      var before = Number(attrs[k]) || 0
      var after = clamp(before + Number(c.e[k]), 0, 100)
      attrs[k] = after
      parts.push(classicAttrName(k) + ' ' + (after - before >= 0 ? '+' : '') + (after - before))
    }
    var flags = st.flags.slice()
    if (c.f && flags.indexOf(c.f) < 0) flags.push(c.f)
    var next = c.next
    var done = false
    var ending = ''
    if (next === 'final') {
      next = classicEndingNode(attrs, flags)
      done = true
      ending = next
    }
    var nextState = {
      node: done ? ending : next,
      attrs: attrs,
      flags: flags,
      log: st.log.concat([{ n: st.node, t: c.t }]),
      grad: c.grad || st.grad || '',
      started: true,
      done: done,
      ending: ending,
      lastNote: c.note || '',
      lastDelta: parts.join(' · ')
    }
    App.classicState = nextState
    saveClassicState(nextState)
    if (done) recordClassic(ending)
    TB.haptic()
    classicRender()
  }
  function recordClassic(id) {
    var list = readClassicEndings()
    if (list.indexOf(id) < 0) { list.push(id); writeClassicEndings(list) }
    var meta = readMeta()
    meta.runs = meta.runs + 1
    writeJson(K.meta, meta)
    var count = meta.endings.length + readClassicEndings().length
    var completion = calcCompletion(count, meta.legends.length)
    var best = readBest()
    best.endings = Math.max(best.endings, count)
    best.completion = Math.max(best.completion, completion)
    writeJson(K.best, best)
    GameScore.submit('adventure-endings', count, '结局 ' + count + '/' + TOTAL_ENDING + ' · 简单版')
    GameScore.submit('adventure-complete', Math.max(1, completion), '完成度 ' + completion + '% · 简单版')
    submitNativeRank(count, 0, completion)
    scheduleCloud(true)
  }

  /* ---------- 简单版：结局海报 / 分享 / 邀请（SDK 优先，端外降级） ---------- */
  function classicShareText() {
    var st = App.classicState || {}
    var e = classicEndingMeta(st.ending)
    var attrs = st.attrs || {}
    var comp = classicCompanions(st).map(function (p) { return p.name })
    return '我在《青大模拟器》简单版解锁了「' + e.title + '」\n' +
      '学业 ' + (attrs.study || 0) + ' · 社交 ' + (attrs.social || 0) + ' · 体力 ' + (attrs.body || 0) + ' · 心态 ' + (attrs.mind || 0) + '\n' +
      (comp.length ? '毕业照：' + comp.join('、') + '来了\n' : '') +
      '四章文字冒险 · 12 个结局，来测测你的青大四年。'
  }
  function drawClassicPoster(st, e) {
    var attrs = st.attrs || {}
    var comp = classicCompanions(st)
    var gradLead = classicGradLead(st.grad, comp.length)
    var got = readClassicEndings().length
    var W = 1080, H = 1440
    var canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = H
    var ctx = canvas.getContext('2d')
    function rr(x, y, w, h, r) {
      var rad = Math.min(r, w / 2, h / 2)
      ctx.beginPath()
      ctx.moveTo(x + rad, y)
      ctx.arcTo(x + w, y, x + w, y + h, rad)
      ctx.arcTo(x + w, y + h, x, y + h, rad)
      ctx.arcTo(x, y + h, x, y, rad)
      ctx.arcTo(x, y, x + w, y, rad)
      ctx.closePath()
    }
    function txt(text, x, y, size, weight, color, align) {
      ctx.font = weight + ' ' + size + 'px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif'
      ctx.fillStyle = color
      ctx.textAlign = align || 'left'
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(String(text == null ? '' : text), x, y)
    }
    function wrap(text, maxW, maxLines) {
      var rows = [], line = ''
      var chars = String(text || '').split('')
      for (var i = 0; i < chars.length; i++) {
        var ch = chars[i]
        if (ctx.measureText(line + ch).width > maxW && line) {
          rows.push(line); line = ch
          if (rows.length >= maxLines) break
        } else line += ch
      }
      if (line && rows.length < maxLines) rows.push(line)
      if (rows.length === maxLines && chars.join('').length > rows.join('').length + 2) {
        rows[maxLines - 1] = rows[maxLines - 1].slice(0, -1) + '…'
      }
      return rows
    }
    var bg = ctx.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#0a2a58'); bg.addColorStop(0.55, '#144a8f'); bg.addColorStop(1, '#071b36')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    ctx.beginPath(); ctx.arc(900, 160, 320, 0, Math.PI * 2); ctx.fillStyle = 'rgba(147,197,253,0.16)'; ctx.fill()
    ctx.beginPath(); ctx.arc(140, 1270, 290, 0, Math.PI * 2); ctx.fillStyle = 'rgba(251,191,36,0.10)'; ctx.fill()
    txt('青岛大学 · 非官方校园同人', 76, 84, 25, '600', 'rgba(224,242,254,0.78)')
    txt('QDU SIMULATOR · 简单版', W - 76, 84, 25, '700', 'rgba(147,197,253,0.92)', 'right')
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.fillRect(76, 110, W - 152, 2)
    ctx.font = '700 27px "PingFang SC", "Microsoft YaHei", sans-serif'
    var label = '简单版 · 四章结局'
    var labelW = ctx.measureText(label).width + 48
    rr(76, 152, labelW, 54, 27); ctx.fillStyle = 'rgba(96,165,250,0.26)'; ctx.fill()
    txt(label, 76 + labelW / 2, 189, 27, '700', '#dbeafe', 'center')
    txt('已解锁 ' + got + ' / ' + CLASSIC_TOTAL + ' 个结局', W - 76, 189, 27, '600', 'rgba(253,230,138,0.95)', 'right')
    txt(e.emoji || '🎒', W / 2, 390, 136, '400', '#ffffff', 'center')
    ctx.font = '800 78px "PingFang SC", "Microsoft YaHei", sans-serif'
    var tSize = 78
    while (ctx.measureText(e.title || '').width > 900 && tSize > 44) {
      tSize -= 4
      ctx.font = '800 ' + tSize + 'px "PingFang SC", "Microsoft YaHei", sans-serif'
    }
    txt(e.title || '青大结局', W / 2, 490, tSize, '800', '#ffffff', 'center')
    ctx.fillStyle = 'rgba(253,230,138,0.85)'
    ctx.fillRect(W / 2 - 44, 518, 88, 4)
    ctx.font = '500 30px "PingFang SC", "Microsoft YaHei", sans-serif'
    var rows = wrap(e.desc || '', 912, 6)
    rows.forEach(function (row, i) { txt(row, 84, 584 + i * 48, 30, '500', 'rgba(226,239,255,0.9)') })
    var y = 584 + rows.length * 48 + 22
    var pts = [
      '毕业照：' + (comp.length ? comp.map(function (p) { return p.emoji + ' ' + p.name }).join(' · ') : '📷 一个人'),
      gradLead,
      '四章走过 ' + (st.log || []).length + ' 个选择 · 这是第 ' + got + ' 个收录的结局'
    ]
    pts.forEach(function (s) {
      ctx.beginPath(); ctx.arc(94, y - 9, 5, 0, Math.PI * 2); ctx.fillStyle = '#fbbf24'; ctx.fill()
      ctx.font = '600 27px "PingFang SC", "Microsoft YaHei", sans-serif'
      var t = s
      while (ctx.measureText(t).width > 880 && t.length > 4) t = t.slice(0, -2)
      if (t !== s) t = t.slice(0, -1) + '…'
      txt(t, 114, y, 27, '600', 'rgba(219,234,254,0.92)')
      y += 42
    })
    var attrList = [['study', '学业'], ['social', '社交'], ['body', '体力'], ['mind', '心态']]
    var cw = 196, gap = 14
    var sx = (W - (cw * 4 + gap * 3)) / 2
    var cy = 1168
    attrList.forEach(function (a, i) {
      var x = sx + i * (cw + gap)
      rr(x, cy, cw, 92, 18); ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill()
      txt(a[1], x + cw / 2, cy + 34, 23, '600', 'rgba(191,219,254,0.82)', 'center')
      txt(clamp(attrs[a[0]] || 0, 0, 100), x + cw / 2, cy + 76, 36, '800', '#ffffff', 'center')
    })
    ctx.fillStyle = 'rgba(255,255,255,0.18)'
    ctx.fillRect(76, 1302, W - 152, 2)
    txt('简单版四章 · ' + CLASSIC_TOTAL + ' 个结局 · 与完整版一起计数', W / 2, 1350, 25, '600', 'rgba(219,234,254,0.85)', 'center')
    txt('来青大模拟器，把四年读得更细一点 · 故事纯属虚构', W / 2, 1396, 24, '600', 'rgba(253,230,138,0.82)', 'center')
    return canvas
  }
  function openClassicPoster() {
    var st = App.classicState
    if (!st || !st.done) return
    var e = classicEndingMeta(st.ending)
    try {
      App.classicPosterCanvas = drawClassicPoster(st, e)
      App.classicPosterUrl = App.classicPosterCanvas.toDataURL('image/jpeg', 0.92)
    } catch (err) { toast('海报生成失败，可直接分享文案'); return }
    TB.haptic()
    openModal(
      '<h3>🖼️ 简单版结局海报</h3>' +
      '<p class="modal-sub">3:4 · 1080×1440 · 可保存到相册或直接发到贴吧</p>' +
      '<img class="classic-poster-img" src="' + App.classicPosterUrl + '" alt="简单版结局海报">' +
      '<div class="modal-actions poster-actions">' +
      '<button class="a-btn primary" data-act="classic-poster-save">保存图片</button>' +
      '<button class="a-btn" data-act="classic-poster-pub">发到贴吧</button>' +
      '<button class="a-btn ghost" data-act="classic-invite">邀请同学</button>' +
      '<button class="a-btn ghost" data-act="close-modal">关闭</button>' +
      '</div>' +
      '<div class="modal-note">在贴吧 App 内可保存到相册或带图发帖；端外会下载图片，也可复制文案分享。</div>'
    )
  }
  function saveClassicPoster() {
    if (!App.classicPosterUrl) return
    TB.saveImage(App.classicPosterUrl, 'qdu-adventure-classic-poster.jpg')
  }
  function publishClassicPoster() {
    var canvas = App.classicPosterCanvas
    if (!canvas) return
    var e = classicEndingMeta(App.classicState && App.classicState.ending)
    TB.publishCanvasPost(canvas, {
      title: '【青大模拟器】简单版结局「' + e.title + '」',
      content: '四章文字冒险走完了。来青大模拟器测测你的四年会通向哪里。',
      url_query: { target_page: 'index' }
    }).then(function (ok) {
      if (ok) { toast('已打开贴吧发帖页'); closeModal(); return }
      copyText(classicShareText()).then(function () { toast('已复制文案，保存图片后去贴吧发帖吧') })
    })
  }
  function shareClassicEnding() {
    var st = App.classicState
    if (!st || !st.done) return
    var e = classicEndingMeta(st.ending)
    var text = classicShareText()
    TB.share({ title: '青大模拟器 · ' + e.title, desc: text.slice(0, 220), img: SHARE_IMG, url_query: { target_page: 'index' } }).then(function (ok) {
      if (!ok) copyText(text).then(function () { toast('结局文案已复制，去贴吧分享吧') })
    })
  }
  function inviteClassic() {
    if (TB.invite()) { toast('已唤起贴吧邀请，喊同学来走四年'); return }
    var e = classicEndingMeta(App.classicState && App.classicState.ending)
    var text = '我在《青大模拟器》简单版解锁了「' + e.title + '」。四章文字冒险，来测测你的青大四年。'
    copyText(text).then(function (ok) { toast(ok ? '邀请文案已复制，去贴吧发给同学吧' : '复制失败，请手动分享') })
  }

  /* ---------- 页面：品牌 / 导航 ---------- */
  function brandRow() {
    return '<div class="brand-row">' +
      '<div class="brand-logo">青</div>' +
      '<div class="brand-main"><b>青大模拟器</b><span>从报到到毕业典礼</span></div>' +
      '<div class="brand-spacer"></div>' +
      '<button class="theme-btn" data-act="toggle-theme" aria-label="切换深浅色" title="切换深浅色">' + (currentTheme() === 'dark' ? '☀️' : '🌙') + '</button>' +
      '<span class="brand-chip">' + TOTAL_ENDING + ' 结局</span>' +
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

  /* ---------- 首页青大冷知识（轮换） ---------- */
  function factInner(i) {
    var f = CAMPUS_FACTS[i] || CAMPUS_FACTS[0]
    return '<div class="cf-head"><span class="cf-badge">青大冷知识</span><span class="cf-idx">' + (i + 1) + ' / ' + CAMPUS_FACTS.length + '</span></div>' +
      '<b class="cf-title">' + esc(f.title) + '</b>' +
      '<p class="cf-text">' + esc(f.text) + '</p>' +
      '<div class="cf-foot"><span class="cf-tag">' + esc(f.tag) + '</span><button class="cf-next" data-act="next-fact">换一条 ↻</button></div>'
  }
  function factCard() {
    var i = ((Number(App.factIndex) || 0) % CAMPUS_FACTS.length + CAMPUS_FACTS.length) % CAMPUS_FACTS.length
    return '<section class="section campus-fact-section"><div class="campus-fact" id="campus-fact">' + factInner(i) + '</div></section>'
  }
  function nextFact() {
    App.factIndex = ((Number(App.factIndex) || 0) + 1) % CAMPUS_FACTS.length
    var box = $('#campus-fact')
    if (box) box.innerHTML = factInner(App.factIndex)
    TB.haptic()
  }

  function homeView() {
    var meta = readMeta()
    var best = readBest()
    var state = readJson(K.state, null)
    var classicGot = readClassicEndings()
    var classicState = readClassicState()
    var unlocked = meta.endings.length + classicGot.length
    var completion = Math.max(best.completion, calcCompletion(unlocked, meta.legends.length))
    var pct = Math.round(unlocked / TOTAL_ENDING * 100)
    var recent = meta.endings.slice(-2).reverse().map(function (id) { return endingById(id) }).filter(Boolean)
    var classicRecent = classicGot.slice(-2).reverse().map(function (id) { return classicEndingMeta(id) })
    var recentHtml = classicRecent.concat(recent).slice(0, 3).map(function (e) {
      return '<div class="recent-ending">' +
        '<div class="re-emoji">' + esc(e.emoji || '✨') + '</div>' +
        '<div class="re-main"><b>' + esc(e.title) + '</b><span>' + esc(groupLabel(e.group)) + ' · ' + esc(e.hint || '') + '</span></div>' +
        '<span class="re-tag">已解锁</span></div>'
    }).join('') || '<div class="rank-empty" style="padding:18px 6px"><b>还没有解锁结局</b>开始第一局，四年之后见。</div>'

    var groups = {}
    ENDINGS.forEach(function (e) { groups[e.group] = (groups[e.group] || 0) + 1 })

    var classicStarted = !!(classicState && classicState.started)
    var classicNow = classicStarted ? (classicNode(classicState.node) || {}) : {}
    var classicChapter = Math.min(4, Math.max(1, Number(classicNow.ch) || 1))
    var classicEntryTitle = classicStarted ? '继续简单版' : '简单版 · 四章'
    var classicEntrySub = classicStarted
      ? '第 ' + classicChapter + ' 章 · ' + (classicNow.title || '四章冒险')
      : '18 个选择 · 12 个结局 · 约 5 分钟'

    return brandRow() +
      '<section class="hero">' +
        '<div class="hero-kicker">青岛大学 · 四年生活模拟</div>' +
        '<h1>从报到那天的海风，<br><em>到毕业典礼的晚风。</em></h1>' +
        '<p>四十个月，一笔一笔算生活费，一次一次做选择。你会遇见封校、网课、军训、四六级、毕业照，也会遇见几个真正记得住的人。</p>' +
        '<div class="hero-actions">' +
          '<button class="a-btn primary" data-act="start-new">开始新的一局</button>' +
          '<button class="a-btn ghost" data-act="continue">' + (state && state.started ? '继续上次' : '第一局') + '</button>' +
        '</div>' +
        '<div class="hero-stats">' +
          '<div class="hero-stat"><b>40</b><span>个月的大学生活</span></div>' +
          '<div class="hero-stat"><b>' + (STATS.majors || 14) + '</b><span>个专业开局</span></div>' +
          '<div class="hero-stat"><b>' + TOTAL_ENDING + '</b><span>个结局收录</span></div>' +
        '</div>' +
      '</section>' +
      feedbackBanner() +
      factCard() +
      (state && state.started ? '<div class="section">' + resumeCard(state) + '</div>' : '') +
      '<section class="section simple-section">' +
        '<div class="section-head"><h2>换一种玩法</h2><span>轻量文字版</span></div>' +
        '<button class="simple-entry" data-act="go-classic">' +
          '<span class="se-icon">🎒</span>' +
          '<span class="se-main"><b>' + classicEntryTitle + '</b><span>' + esc(classicEntrySub) + '</span></span>' +
          '<span class="se-go">' + (classicStarted ? '继续 ›' : '开始 ›') + '</span>' +
        '</button>' +
      '</section>' +
      '<section class="section">' +
        '<div class="section-head"><h2>你的图鉴</h2><span>' + unlocked + ' / ' + TOTAL_ENDING + ' 个结局</span></div>' +
        '<div class="progress-card">' + ring(pct) +
          '<div class="progress-main"><b>完成度 ' + completion + '%</b>' +
            '<p>完整版 ' + ENDING_TOTAL + ' 个结局 + 简单版 ' + CLASSIC_TOTAL + ' 个结局，共 ' + TOTAL_ENDING + ' 个；结局与校园传说都会计入完成度。用修改器完成的局不计入榜单，但仍会收进图鉴。</p>' +
            '<div class="progress-chips">' +
              '<span class="progress-chip">毕业 <b>' + (groups.graduate || 0) + '</b></span>' +
              '<span class="progress-chip">彩蛋 <b>' + (groups.egg || 0) + '</b></span>' +
              '<span class="progress-chip">错误 <b>' + (groups.bad || 0) + '</b></span>' +
              '<span class="progress-chip">延长 <b>' + (groups.extended || 0) + '</b></span>' +
              '<span class="progress-chip">简单 <b>' + classicGot.length + ' / ' + CLASSIC_TOTAL + '</b></span>' +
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
        '<div class="section-head"><h2>四年里，你会遇见</h2><span>不是功能清单</span></div>' +
        '<div class="feature-grid">' +
          '<div class="feature-card"><div class="fc-icon">🍚</div><b>每个月怎么过</b><span>食堂、外卖、兼职、社交，钱和精力都要自己安排</span></div>' +
          '<div class="feature-card"><div class="fc-icon">🧭</div><b>你想成为谁</b><span>保研、考研、就业、摆烂，每条路都有代价</span></div>' +
          '<div class="feature-card"><div class="fc-icon">📸</div><b>谁陪你毕业</b><span>室友、朋友、家人、对象，关系会在毕业照那天给出答案</span></div>' +
          '<div class="feature-card"><div class="fc-icon">🌊</div><b>青岛的四年</b><span>封校、核酸、海军节、校园跑，真实时间线会找上你</span></div>' +
        '</div>' +
      '</section>' +
      '<p class="scope-note">这一版先把四十个月的日常、经济与选择做扎实；爱情、班委、学生会没有做成完整养成线，只以事件片段出现。<button class="scope-link" data-act="scope">范围说明 ›</button></p>' +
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
    var classicGot = readClassicEndings()
    var got = {}
    meta.endings.forEach(function (id) { got[id] = true })
    classicGot.forEach(function (id) { got['classic:' + id] = true })
    var totalGot = meta.endings.length + classicGot.length
    var pct = Math.round(totalGot / TOTAL_ENDING * 100)
    var all = ENDINGS.concat(CLASSIC_IDS.map(function (id) { return classicEndingMeta(id) }))
    var filters = [{ id: 'all', label: '全部' }]
      .concat(GROUPS.map(function (g) { return { id: g.id, label: g.label } }))
      .concat([{ id: 'classic', label: '简单版' }])
    var counts = {}
    var gotCounts = {}
    all.forEach(function (e) {
      counts[e.group] = (counts[e.group] || 0) + 1
      if (got[e.id]) gotCounts[e.group] = (gotCounts[e.group] || 0) + 1
    })
    var filtered = all.filter(function (e) { return App.bookFilter === 'all' || e.group === App.bookFilter })
    var cards = filtered.map(function (e, i) {
      var unlocked = !!got[e.id]
      return '<button class="ending-card ' + (unlocked ? 'unlocked' : 'locked') + '" data-ending="' + esc(e.id) + '" data-group="' + esc(e.group) + '">' +
        '<div class="ec-top"><span class="ec-no">NO.' + ('0' + (i + 1)).slice(-2) + '</span>' +
        '<span class="ec-group">' + esc(groupLabel(e.group)) + '</span></div>' +
        '<div class="ec-head"><span class="ec-emoji">' + (unlocked ? esc(e.emoji || '✨') : '🔒') + '</span>' +
        '<b>' + (unlocked ? esc(e.title) : '未解锁') + '</b></div>' +
        '<p>' + (unlocked ? esc(e.desc || e.hint || '已解锁') : esc(e.hint || '继续游玩解锁')) + '</p>' +
        '<div class="ec-foot">' + (unlocked ? '已收录 · 点击回看' : '还差一次选择') + '</div>' +
        '</button>'
    }).join('')
    var groupChips = GROUPS.map(function (g) {
      return '<span class="book-stat"><i>' + (gotCounts[g.id] || 0) + '</i> / ' + (counts[g.id] || 0) + ' ' + esc(g.label) + '</span>'
    }).join('') + '<span class="book-stat legend"><i>' + meta.legends.length + '</i> / ' + LEGEND_TOTAL + ' 校园传说</span>'
    return brandRow() +
      '<div class="book-hero">' +
        '<div class="bh-mark">📖</div>' +
        '<div class="bh-main">' +
          '<span class="bh-kicker">QDU · ENDING COLLECTION</span>' +
          '<b class="bh-title">结局图鉴</b>' +
          '<p>每一个结局，都是你在青大可能走成的一种人生。没解锁的卡背里，也藏着一条你还没走过的路。</p>' +
          '<div class="bh-progress"><i style="width:' + Math.min(100, pct) + '%"></i></div>' +
          '<span class="bh-note">已解锁 ' + totalGot + ' / ' + TOTAL_ENDING + ' 个结局 · 已游玩 ' + meta.runs + ' 局 · 完成度 ' + calcCompletion(totalGot, meta.legends.length) + '%</span>' +
        '</div>' +
        ring(pct, 72) +
      '</div>' +
      '<div class="book-stats">' + groupChips + '</div>' +
      '<div class="chips">' + filters.map(function (f) {
        var n = f.id === 'all' ? all.length : (counts[f.id] || 0)
        return '<button class="chip ' + (App.bookFilter === f.id ? 'active' : '') + '" data-act="book-filter" data-filter="' + esc(f.id) + '">' + esc(f.label) + '<em>' + n + '</em></button>'
      }).join('') + '</div>' +
      '<div class="ending-grid">' + cards + '</div>' +
      '<div class="rank-foot">未解锁的结局只显示线索，不剧透正文。换一个专业、年级或选择，也许会遇见它。简单版 12 个结局与网站同源，可在首页「简单版」进入。</div>'
  }

  function openEnding(id) {
    var e = endingById(id)
    if (!e) return
    var meta = readMeta()
    var isClassic = String(id).indexOf('classic:') === 0
    var rawId = isClassic ? String(id).slice(8) : String(id)
    var unlocked = isClassic
      ? readClassicEndings().indexOf(rawId) >= 0
      : meta.endings.indexOf(id) >= 0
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
    if (id === 'adventure-salary') return '毕业起薪'
    if (id === 'adventure-kaoyan') return '考研院校'
    if (id === 'adventure-baoyan') return '保研去向'
    return '结局图鉴'
  }
  function rankUnit(id) {
    if (id === 'adventure-money') return '元'
    if (id === 'adventure-complete') return '%'
    if (id === 'adventure-salary') return '元/月'
    if (id === 'adventure-kaoyan' || id === 'adventure-baoyan') return '档位分'
    return '结局'
  }
  function avatarHtml(name, avatar, cls) {
    var initial = String(name || '同').trim().slice(0, 1) || '同'
    var url = safeAvatar(avatar)
    return '<span class="' + (cls || 'rank-avatar') + '">' +
      (url ? '<img src="' + esc(url) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'">' : '') +
      '<i>' + esc(initial) + '</i></span>'
  }
  function rankRowHtml(r, i) {
    var cls = i === 0 ? 'top1' : i === 1 ? 'top2' : i === 2 ? 'top3' : ''
    return '<div class="rank-row">' +
      '<div class="rank-no ' + cls + '">' + (i + 1) + '</div>' +
      avatarHtml(r.name, r.avatar) +
      '<div class="rank-main"><b>' + esc(r.name || '同学') + '</b><span>' + esc(r.msg || '青大模拟器') + '</span></div>' +
      '<div class="rank-score"><b>' + fmt(r.score) + '</b><span>' + rankUnit(App.rankTab) + '</span></div>' +
      '</div>'
  }
  function rankView() {
    var tabs = [
      { id: 'adventure-endings', label: '结局图鉴' },
      { id: 'adventure-money', label: '生活费结余' },
      { id: 'adventure-complete', label: '完成度' },
      { id: 'adventure-salary', label: '毕业起薪' },
      { id: 'adventure-kaoyan', label: '考研院校' },
      { id: 'adventure-baoyan', label: '保研去向' }
    ]
    var myBest = bestFor(App.rankTab)
    return brandRow() +
      '<h1 class="page-title">青大模拟器榜</h1>' +
      '<p class="page-sub">同一个四年，不同的走法。每个玩家只记录最好成绩。</p>' +
      '<div class="rank-tabs">' + tabs.map(function (t) {
        return '<button class="rank-tab ' + (App.rankTab === t.id ? 'active' : '') + '" data-act="rank-tab" data-tab-id="' + esc(t.id) + '">' + esc(t.label) + '</button>'
      }).join('') + '</div>' +
      '<div class="my-rank-card">' +
        avatarHtml(TB.nick(), TB.avatar(), 'rank-avatar mr-avatar') +
        '<div class="my-rank-main"><b>' + esc(TB.nick()) + '</b><span id="my-rank-text">等待榜单加载…</span></div>' +
        '<div class="my-rank-value"><b id="my-rank-value">' + fmt(myBest) + '</b><span>' + rankUnit(App.rankTab) + '</span></div>' +
      '</div>' +
      '<div class="rank-list" id="rank-list"><div class="rank-empty"><b>榜单加载中…</b>正在从公共社区取回成绩。</div></div>' +
      '<button class="a-btn ghost block rank-refresh" data-act="rank-refresh">刷新榜单</button>' +
      '<div class="rank-foot"><b>怎么上榜？</b>走到结局后自动提交，不玩修改器就能参与。<br>' +
      '结局图鉴看解锁数量；生活费结余看毕业时还剩多少；完成度把结局与校园传说一起算。<br>' +
      '毕业起薪看税前月薪；考研院校和保研去向按 985 / 211 / 本校 / 调剂换算成档位分。<br>' +
      '榜单来自 QDU 公共社区，端内端外都能查看；头像与昵称取自贴吧账号，未授权时用首字头像。同分时按提交时间排序。</div>'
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
      if ((rows[i].uid && rows[i].uid === TB.userId()) || rows[i].name === TB.nick()) { myIndex = i; break }
    }
    var mt = $('#my-rank-text')
    if (mt) mt.textContent = myIndex >= 0 ? '当前第 ' + (myIndex + 1) + ' 名 · ' + rows[myIndex].msg : '暂未进入前 20 · 继续挑战'
  }

  /* ---------- 页面：我的 ---------- */
  function meView() {
    var meta = readMeta()
    var best = readBest()
    var classicGot = readClassicEndings()
    var totalEndings = meta.endings.length + classicGot.length
    var avatar = safeAvatar(TB.avatar())
    var completion = Math.max(best.completion, calcCompletion(totalEndings, meta.legends.length))
    var initial = TB.nick().slice(0, 1) || '青'
    return brandRow() +
      '<div class="me-card">' +
        '<div class="me-avatar">' + (avatar ? '<img src="' + esc(avatar) + '" alt="" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'">' : '') + '<i>' + esc(initial) + '</i></div>' +
        '<div class="me-main"><b>' + esc(TB.nick()) + '</b><span>' + (TB.isInApp ? '贴吧账号 · 云端进度已开启' : '端外预览 · 进度只存本机') + '</span>' +
          '<span class="me-badge ' + (TB.isInApp ? '' : 'out') + '">' + (TB.isInApp ? '● 贴吧小应用' : '○ 浏览器预览') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="me-stats">' +
        '<div class="me-stat"><b>' + totalEndings + '</b><span>结局 / ' + TOTAL_ENDING + '</span></div>' +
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
        '<div class="setting-row" data-act="share-app"><div class="setting-icon">📤</div><div class="setting-main"><b>分享小应用</b><span>把 ' + TOTAL_ENDING + ' 个结局丢给同学</span></div><span class="setting-arrow">›</span></div>' +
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
    var payload = {
      v: 2,
      at: Date.now(),
      state: readJson(K.state, null),
      meta: readMeta(),
      best: readBest(),
      classicState: readClassicState()
    }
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
    if (!obj || (!obj.state && !obj.meta && !obj.classicState)) { toast('JSON 格式不对，缺少 state 或 meta'); return }
    if (obj.state) writeJson(K.state, obj.state)
    if (obj.classicState) writeJson(K.classicState, obj.classicState)
    if (obj.meta) {
      var m = obj.meta || {}
      writeJson(K.meta, {
        endings: unique(m.endings || []),
        legends: unique(m.legends || []),
        classic: unique(m.classic || []),
        runs: Math.max(0, Number(m.runs) || 0)
      })
    }
    if (obj.best) {
      writeJson(K.best, {
        endings: Math.max(0, Number(obj.best.endings) || 0),
        money: Math.max(0, Number(obj.best.money) || 0),
        completion: Math.max(0, Number(obj.best.completion) || 0),
        salary: Math.max(0, Number(obj.best.salary) || 0),
        kaoyan: Math.max(0, Number(obj.best.kaoyan) || 0),
        baoyan: Math.max(0, Number(obj.best.baoyan) || 0)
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
      '<p>一款以青岛大学为背景的四年生活模拟。你会在不同校区之间搬一次宿舍，经历封校、网课、海军节、外卖商战、校园跑停摆与恢复；每个月安排生活费，每个学期等一张成绩单。</p>' +
      '<p>结局不只取决于成绩，也取决于毕业照那天谁还站在你身边。共 ' + TOTAL_ENDING + ' 个结局（含简单版 12 个），配七轴雷达图、毕业去向与起薪、四年账单；保研 / 考研本校 / 直博还能继续读研读博。</p>' +
      '<div class="ending-hint">非官方校园同人作品，与青岛大学官方无关。故事纯属虚构，数据与榜单仅供娱乐。</div>' +
      '<div class="modal-actions"><button class="a-btn primary" data-act="close-modal">知道了</button></div>'
    )
  }
  function openScope() {
    openModal(
      '<h3>这一版的重点与边界</h3>' +
      '<p class="modal-sub">关于爱情、班委、学生会三条线</p>' +
      '<p>这一版先把「四十个月怎么过」做扎实：每月预算、期末成绩、疫情时间线、毕业去向，以及毕业照那天谁会来。三条线如果都做成完整养成系统，单局会变得很长，也容易把经济与期末主线冲散，所以这次没有做。</p>' +
      '<p>它们目前以事件片段出现：一次心动和「一面之缘」、恋爱纪念日、毕业照上的陪伴；班委在群里催填校园集结号、发月饼和粽子券、收综测材料；学生会的活动部、外快与竞选。你能遇见这些片段，但不能像主线一样长期经营一段关系或一个组织。</p>' +
      '<p>这是有意的取舍，不是漏做。下一版如果继续，我们更倾向先选一条做深，而不是三条都浅尝辄止。想先看哪条，欢迎在「提建议」里说。</p>' +
      '<div class="modal-actions"><button class="a-btn primary" data-act="close-modal">知道了</button></div>'
    )
  }
  function shareApp() {
    var text = '我在《青大模拟器》里走完了四年。封校、早八、四六级、毕业照，每一步都做过选择。来看看你的四年会通向哪里。'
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
    if (page === 'game' || page === 'classic') return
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
      case 'go-classic': go('classic'); break
      case 'go-game': go('game'); break
      case 'classic-start': classicStart(); break
      case 'classic-restart': classicStart(); break
      case 'classic-poster': openClassicPoster(); break
      case 'classic-poster-save': saveClassicPoster(); break
      case 'classic-poster-pub': publishClassicPoster(); break
      case 'classic-share': shareClassicEnding(); break
      case 'classic-invite': inviteClassic(); break
      case 'next-fact': nextFact(); break
      case 'go-home': go('home'); break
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
      case 'scope': openScope(); break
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
      var classicChoice = e.target.closest('[data-classic-choice]')
      if (classicChoice) {
        classicChoose(Number(classicChoice.getAttribute('data-classic-choice')))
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
    App.factIndex = Math.floor(Math.random() * CAMPUS_FACTS.length)
    if (TB.isInApp) {
      try { await pullCloud(false) } catch (e) { /* noop */ }
    }
    App.ready = true
    if (!location.hash) location.hash = '#/home'
    onRoute()
    // 贴吧 SDK 注入或用户信息可能晚于首帧：延迟补一次，避免榜单显示占位昵称
    setTimeout(function () {
      var wasInApp = TB.isInApp
      if (!TB.isInApp) TB.init()
      var changed = TB.refreshUser()
      if (!changed && wasInApp === TB.isInApp) return
      if (App.route === 'game' || App.route === 'classic') return
      var modal = $('#modal')
      if (modal && modal.firstElementChild) return
      render()
    }, 900)
  }

  init()
})();
