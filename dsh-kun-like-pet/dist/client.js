// =============================================================================
// Kun Like 桌宠 · DSH 组合级全局插件（Client 半 / bundle）
// lazy-CJS bundle 协议：window.__ModuleLoader__.load({ id, factory })
// 由 dsh-client-modules 原样伺服为 /plugins/dsh-kun-like-pet/client.js
//
// 与 src/client.js（动态插件源码）的差异：
//   1. 套上 __ModuleLoader__.load 注册协议（bundle 必须是这个形状才能被加载）
//   2. inject 加 'slots' —— 客户端运行时对动态 ctx 做白名单，ctx.slots 必须 inject 才有
//   3. React 从 require('react') 取，不再依赖裸全局
//   4. styles.insert 改为直接注入 <style> 元素（含 ctx.effect 清理）
//   5. 状态轮询 host.call('pet-state') 改为 fetch('/kun-pet/state')（同源 HTTP，host 侧新路由）
// =============================================================================
window.__ModuleLoader__.load({
  id: 'dsh-kun-like-pet',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    var React = require('react')

    var PET_CSS = `
.kun-pet-bubble {
  position: absolute;
  left: 50%;
  bottom: 100%;
  margin-bottom: 12px;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.96);
  color: #333333;
  border: 1px solid rgba(0, 0, 0, 0.08);
  border-radius: 12px;
  padding: 6px 12px;
  font-size: 13px;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
  white-space: nowrap;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.14);
  pointer-events: none;
  z-index: 2;
}
.kun-pet-bubble::after {
  content: '';
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  border: 7px solid transparent;
  border-top-color: rgba(255, 255, 255, 0.96);
}
`

    // 8 列 × 9 行精灵图契约：每行一种状态动画（帧时长单位 ms）
    var ROWS = {
      idle: { row: 0, count: 6, frames: [280, 110, 110, 140, 140, 320] },
      runRight: { row: 1, count: 8, frames: [120, 120, 120, 120, 120, 120, 120, 220] },
      runLeft: { row: 2, count: 8, frames: [120, 120, 120, 120, 120, 120, 120, 220] },
      wave: { row: 3, count: 4, frames: [140, 140, 140, 280] },
      jump: { row: 4, count: 5, frames: [140, 140, 140, 140, 280] },
      failed: { row: 5, count: 8, frames: [140, 140, 140, 140, 140, 140, 140, 240] },
      waiting: { row: 6, count: 6, frames: [150, 150, 150, 150, 150, 260] },
      working: { row: 7, count: 6, frames: [120, 120, 120, 120, 120, 220] },
      review: { row: 8, count: 6, frames: [150, 150, 150, 150, 150, 280] },
    }

    var MODE_ANIM = {
      idle: 'idle',
      working: 'working',
      review: 'review',
      waiting: 'waiting',
      failed: 'failed',
      celebrating: 'wave',
    }

    var BUBBLES = {
      idle: '休息中~ 有事叫我',
      working: '努力工作中…',
      review: '思考中…',
      waiting: '在等你回复哦~',
      failed: '呜…出错了 (._.)',
      celebrating: '完成啦！你干嘛~哎哟',
      dragging: '呜哇~ 别拽我！',
      poke: '诶嘿~',
    }

    var petCtx = null

    function apply(ctx) {
      petCtx = ctx
      // ---------- style injection（替代动态版的 styles.insert） ----------
      var styleEl = null
      try {
        styleEl = document.createElement('style')
        styleEl.setAttribute('data-kun-pet', 'true')
        styleEl.textContent = PET_CSS
        document.head.appendChild(styleEl)
      } catch (err) {
        console.error('[kun-pet] style injection failed:', err)
      }
      if (styleEl && typeof ctx.effect === 'function') {
        ctx.effect(function () {
          return function () {
            if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl)
          }
        }, 'kun-pet: styles')
      }

      if (!ctx.slots) return
      ctx.slots.inject('shell.overlay', function () {
        return ctx.slots.register(
          { name: 'shell.overlay', id: 'kun-pet', order: 100, label: 'Kun Like 桌宠' },
          function () { return React.createElement(KunPet) },
        )
      })
    }

    var CW = 192
    var CH = 208
    var SCALE = 0.85
    var W = CW * SCALE
    var H = CH * SCALE

    var celebrateFlip = 0
    var lastCelebrateSeq = -1
    var dragData = null
    var audioEl = null
    var reactionTimer = null
    var viewportEl = null

    function viewportSize() {
      if (viewportEl) {
        var r = viewportEl.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) return { w: r.width, h: r.height }
      }
      return { w: 1400, h: 900 }
    }

    function KunPet() {
      var stState = React.useState({ mode: 'idle', seq: -1, spriteUrl: null, voiceUrl: null })
      var st = stState[0]
      var setSt = stState[1]
      var frameState = React.useState(0)
      var frame = frameState[0]
      var setFrame = frameState[1]
      var posState = React.useState(null)
      var pos = posState[0]
      var setPos = posState[1]
      var draggingState = React.useState(false)
      var dragging = draggingState[0]
      var setDragging = draggingState[1]
      var dragDirState = React.useState('runRight')
      var dragDir = dragDirState[0]
      var setDragDir = dragDirState[1]
      var reactionState = React.useState(null)
      var reaction = reactionState[0]
      var setReaction = reactionState[1]
      var celebrateAnimState = React.useState('wave')
      var celebrateAnim = celebrateAnimState[0]
      var setCelebrateAnim = celebrateAnimState[1]

      React.useEffect(function () {
        var alive = true
        var sync = async function () {
          try {
            var res = await fetch('/kun-pet/state')
            if (!res.ok) return
            var s = await res.json()
            if (!alive || !s) return
            setSt(function (prev) {
              var seq = typeof s.seq === 'number' ? s.seq : 0
              if (prev.seq === seq && prev.spriteUrl === s.spriteUrl && prev.voiceUrl === s.voiceUrl) return prev
              return {
                mode: String(s.mode || 'idle'),
                seq: seq,
                spriteUrl: s.spriteUrl || null,
                voiceUrl: s.voiceUrl || null,
              }
            })
          } catch (err) {
            // transient fetch error, retry next tick
          }
        }
        sync()
        var stop = petCtx.interval(sync, 400)
        return function () { alive = false; stop() }
      }, [])

      function playVoice() {
        if (!audioEl || !st.voiceUrl) return
        try {
          audioEl.currentTime = 0
          var p = audioEl.play()
          if (p && typeof p.catch === 'function') p.catch(function () {})
        } catch (err) {
          // autoplay may be blocked until the first user gesture
        }
      }

      function doReaction(animName, ms) {
        setReaction(animName)
        if (reactionTimer) reactionTimer()
        reactionTimer = petCtx.timeout(function () {
          reactionTimer = null
          setReaction(null)
        }, ms)
      }

      // Celebration sound is played by the HOST (system-wide), so the client
      // only animates here — no double playback.
      React.useEffect(function () {
        if (st.mode !== 'celebrating' || st.seq === lastCelebrateSeq) return
        lastCelebrateSeq = st.seq
        celebrateFlip = celebrateFlip + 1
        setCelebrateAnim(celebrateFlip % 2 === 0 ? 'jump' : 'wave')
      }, [st.mode, st.seq])

      React.useEffect(function () {
        return function () {
          if (reactionTimer) reactionTimer()
        }
      }, [])

      var anim
      var bubble
      if (dragging) {
        anim = dragDir
        bubble = BUBBLES.dragging
      } else if (reaction) {
        anim = reaction
        bubble = BUBBLES.poke
      } else if (st.mode === 'celebrating') {
        anim = celebrateAnim
        bubble = BUBBLES.celebrating
      } else {
        anim = MODE_ANIM[st.mode] || 'idle'
        bubble = BUBBLES[st.mode] || BUBBLES.idle
      }
      var spec = ROWS[anim] || ROWS.idle

      React.useEffect(function () {
        setFrame(0)
        var disposed = false
        var stopTimer = null
        var step = function (i) {
          if (disposed) return
          setFrame(i)
          var delay = spec.frames[i] || 150
          stopTimer = petCtx.timeout(function () { step((i + 1) % spec.count) }, delay)
        }
        step(0)
        return function () {
          disposed = true
          if (stopTimer) stopTimer()
        }
      }, [anim])

      function onPointerDown(e) {
        if (typeof e.button === 'number' && e.button !== 0) return
        var el = e.currentTarget
        try { el.setPointerCapture(e.pointerId) } catch (err) { /* ignore */ }
        var rect = el.getBoundingClientRect()
        dragData = {
          x: e.clientX,
          y: e.clientY,
          left: rect.left,
          top: rect.top,
          moved: false,
        }
        setDragging(true)
      }

      function onPointerMove(e) {
        if (!dragData) return
        var dx = e.clientX - dragData.x
        var dy = e.clientY - dragData.y
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragData.moved = true
        if (dx > 4) setDragDir('runRight')
        else if (dx < -4) setDragDir('runLeft')
        var vp = viewportSize()
        var left = Math.min(Math.max(dragData.left + dx, -W * 0.7), vp.w - W * 0.3)
        var top = Math.min(Math.max(dragData.top + dy, -H * 0.5), vp.h - H * 0.5)
        setPos({ left: left, top: top })
      }

      function onPointerEnd() {
        var d = dragData
        dragData = null
        setDragging(false)
        if (d && !d.moved) {
          doReaction('wave', 2400)
          playVoice()
        }
      }

      var col = frame % spec.count
      var bgX = -(col * W)
      var bgY = -(spec.row * H)

      var wrapStyle = {
        position: 'fixed',
        width: W,
        height: H,
        zIndex: 1000,
        pointerEvents: 'auto',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        touchAction: 'none',
      }
      if (pos) {
        wrapStyle.left = pos.left
        wrapStyle.top = pos.top
      } else {
        wrapStyle.right = 20
        wrapStyle.bottom = 20
      }

      var spriteStyle = {
        position: 'absolute',
        left: 0,
        top: 0,
        width: W,
        height: H,
        backgroundImage: st.spriteUrl ? 'url("' + st.spriteUrl + '")' : 'none',
        backgroundSize: String(W * 8) + 'px ' + String(H * 9) + 'px',
        backgroundPosition: String(bgX) + 'px ' + String(bgY) + 'px',
        backgroundRepeat: 'no-repeat',
        imageRendering: 'pixelated',
        cursor: dragging ? 'grabbing' : 'grab',
      }

      var children = [
        st.spriteUrl
          ? React.createElement('div', { key: 'sprite', style: spriteStyle })
          : React.createElement('div', {
              key: 'emoji',
              style: { position: 'absolute', left: 0, top: 0, width: W, height: H, fontSize: 110, lineHeight: 1.6, textAlign: 'center' },
            }, '🐤'),
        React.createElement('div', { key: 'bubble', className: 'kun-pet-bubble' }, bubble),
        React.createElement('div', {
          key: 'viewport',
          ref: function (el) { viewportEl = el },
          style: {
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            pointerEvents: 'none',
            visibility: 'hidden',
          },
        }),
      ]
      if (st.voiceUrl) {
        children.push(React.createElement('audio', {
          key: 'voice',
          src: st.voiceUrl,
          preload: 'auto',
          ref: function (el) { audioEl = el },
        }))
      }

      return React.createElement('div', {
        onPointerDown: onPointerDown,
        onPointerMove: onPointerMove,
        onPointerUp: onPointerEnd,
        onPointerCancel: onPointerEnd,
        style: wrapStyle,
        title: 'Kun Like 桌宠 · 拖动移动 · 点击互动',
      }, children)
    }

    exports.inject = ['timer', 'slots']
    exports.apply = apply
    return module.exports
  },
})
