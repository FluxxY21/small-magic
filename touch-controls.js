(function () {
  // 0. Penangkap Error & Aset 404 (Hanya muncul jika terjadi error)
  function showScreenError(msg) {
    let box = document.getElementById('sm-err-box');
    if (!box) {
      box = document.createElement('div');
      box.id = 'sm-err-box';
      box.style.cssText = 'position:fixed;top:10px;left:10px;max-width:65%;max-height:40%;overflow:auto;z-index:99999;background:rgba(160,20,20,0.9);color:#fff;font:11px/1.4 monospace;padding:8px 10px;border-radius:8px;pointer-events:auto;';
      box.innerHTML = '<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><b>LOG ERROR</b><span id="sm-err-close" style="cursor:pointer;padding:0 6px;">[X]</span></div><div id="sm-err-list"></div>';
      document.body.appendChild(box);
      document.getElementById('sm-err-close').onclick = () => box.remove();
    }
    const list = document.getElementById('sm-err-list');
    if (list && list.childElementCount < 8) {
      const line = document.createElement('div');
      line.textContent = '• ' + msg;
      list.appendChild(line);
    }
  }
  window.addEventListener('error', (e) => {
    if (e.target && (e.target.src || e.target.href)) {
      showScreenError('Gagal memuat file: ' + (e.target.src || e.target.href));
    } else if (e.message) {
      showScreenError(e.message);
    }
  }, true);
  window.addEventListener('unhandledrejection', (e) => {
    showScreenError('Promise Error: ' + (e.reason?.message || e.reason));
  });
  // 1. Shim Pointer Lock agar game Three.js mengizinkan kontrol kamera di Android WebView
  let virtualLockedElement = null;
  const origRequestPointerLock = Element.prototype.requestPointerLock;

  Element.prototype.requestPointerLock = function () {
    virtualLockedElement = this;
    document.dispatchEvent(new Event('pointerlockchange'));
    if (origRequestPointerLock) {
      try { origRequestPointerLock.call(this); } catch (_) {}
    }
  };

  Object.defineProperty(document, 'pointerLockElement', {
    configurable: true,
    get: function () {
      return document.webkitPointerLockElement || virtualLockedElement;
    }
  });

  // 2. Inject CSS HUD Kontrol Sentuh
  const style = document.createElement('style');
  style.textContent = `
    * { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
    html, body { touch-action: none; overflow: hidden; margin: 0; padding: 0; }
    #sm-touch-hud {
      position: fixed; inset: 0; pointer-events: none; z-index: 9999;
      font-family: system-ui, -apple-system, sans-serif;
    }
    #sm-look-zone {
      position: absolute; top: 0; right: 0; width: 55%; height: 100%;
      pointer-events: auto;
    }
    #sm-joy-zone {
      position: absolute; bottom: 24px; left: calc(24px + env(safe-area-inset-left));
      width: 130px; height: 130px; border-radius: 50%;
      background: rgba(255, 255, 255, 0.12);
      border: 2px solid rgba(255, 255, 255, 0.28);
      pointer-events: auto;
    }
    #sm-joy-knob {
      position: absolute; top: 50%; left: 50%;
      width: 52px; height: 52px; margin: -26px 0 0 -26px;
      border-radius: 50%; background: rgba(255, 255, 255, 0.55);
      box-shadow: 0 0 10px rgba(0,0,0,0.4);
      pointer-events: none;
    }
    .sm-btn {
      position: absolute; pointer-events: auto;
      display: flex; align-items: center; justify-content: center;
      border-radius: 50%; font-weight: 700; color: #fff;
      background: rgba(20, 24, 34, 0.55);
      border: 2px solid rgba(255, 255, 255, 0.35);
      backdrop-filter: blur(4px);
      text-shadow: 0 1px 3px rgba(0,0,0,0.8);
    }
    .sm-btn:active, .sm-btn.active {
      background: rgba(99, 179, 237, 0.65);
      border-color: #fff; transform: scale(0.94);
    }
    #btn-cast {
      bottom: 28px; right: calc(28px + env(safe-area-inset-right));
      width: 78px; height: 78px; font-size: 14px;
      background: rgba(220, 60, 60, 0.55);
    }
    #btn-ward {
      bottom: 34px; right: calc(120px + env(safe-area-inset-right));
      width: 62px; height: 62px; font-size: 12px;
      background: rgba(56, 130, 246, 0.55);
    }
    #btn-jump {
      bottom: 120px; right: calc(34px + env(safe-area-inset-right));
      width: 58px; height: 58px; font-size: 12px;
    }
    #btn-dash {
      bottom: 112px; right: calc(106px + env(safe-area-inset-right));
      width: 54px; height: 54px; font-size: 11px;
    }
    #sm-top-bar {
      position: absolute; top: 12px; right: calc(16px + env(safe-area-inset-right));
      display: flex; gap: 8px; pointer-events: auto;
    }
    .sm-mini-btn {
      padding: 6px 11px; border-radius: 8px; font-size: 11px; font-weight: 700;
      color: #fff; background: rgba(20, 24, 34, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.3);
    }
    #sm-spell-bar {
      position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
      display: flex; gap: 6px; pointer-events: auto;
    }
    .sm-slot {
      width: 34px; height: 34px; border-radius: 8px; font-size: 12px; font-weight: 700;
      color: #fff; background: rgba(20, 24, 34, 0.6);
      border: 1px solid rgba(255, 255, 255, 0.3);
      display: flex; align-items: center; justify-content: center;
    }
  `;
  document.head.appendChild(style);

  // 3. Buat Elemen HUD
  const hud = document.createElement('div');
  hud.id = 'sm-touch-hud';
  hud.innerHTML = `
    <div id="sm-look-zone"></div>
    <div id="sm-joy-zone"><div id="sm-joy-knob"></div></div>
    <div id="btn-cast" class="sm-btn">CAST</div>
    <div id="btn-ward" class="sm-btn">WARD</div>
    <div id="btn-jump" class="sm-btn">JUMP</div>
    <div id="btn-dash" class="sm-btn">DASH</div>
    <div id="sm-top-bar">
      <div id="btn-prev" class="sm-mini-btn">Q ◀</div>
      <div id="btn-next" class="sm-mini-btn">▶ E</div>
      <div id="btn-rebuild" class="sm-mini-btn">REBUILD (R)</div>
    </div>
    <div id="sm-spell-bar"></div>
  `;
  document.body.appendChild(hud);

  // Tambah slot mantra 1 - 9
  const spellBar = document.getElementById('sm-spell-bar');
  for (let i = 1; i <= 9; i++) {
    const slot = document.createElement('div');
    slot.className = 'sm-slot';
    slot.textContent = i;
    slot.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      triggerKey('Digit' + i, String(i), 48 + i, true);
      setTimeout(() => triggerKey('Digit' + i, String(i), 48 + i, false), 60);
    }, { passive: false });
    spellBar.appendChild(slot);
  }

  // 4. Helper Event Keyboard & Mouse
  const keyState = {};
  function triggerKey(code, key, keyCode, isDown) {
    if (keyState[code] === isDown) return;
    keyState[code] = isDown;
    const ev = new KeyboardEvent(isDown ? 'keydown' : 'keyup', {
      code, key, keyCode, which: keyCode, bubbles: true, cancelable: true
    });
    window.dispatchEvent(ev);
    document.dispatchEvent(ev);
  }

  function triggerMouse(button, isDown) {
    const canvas = document.querySelector('canvas') || document;
    const ev = new MouseEvent(isDown ? 'mousedown' : 'mouseup', {
      button, buttons: isDown ? (button === 2 ? 2 : 1) : 0,
      bubbles: true, cancelable: true
    });
    canvas.dispatchEvent(ev);
    document.dispatchEvent(ev);
  }

  // 5. Logika Virtual Joystick (WASD)
  const joyZone = document.getElementById('sm-joy-zone');
  const joyKnob = document.getElementById('sm-joy-knob');
  let joyTouchId = null;
  const maxRadius = 42;

  joyZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (joyTouchId === null) {
      joyTouchId = e.changedTouches[0].identifier;
      updateJoystick(e.changedTouches[0]);
    }
  }, { passive: false });

  joyZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    e.stopPropagation();
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) updateJoystick(t);
    }
  }, { passive: false });

  function resetJoystick(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === joyTouchId) {
        joyTouchId = null;
        joyKnob.style.transform = 'translate(0px, 0px)';
        triggerKey('KeyW', 'w', 87, false);
        triggerKey('KeyS', 's', 83, false);
        triggerKey('KeyA', 'a', 65, false);
        triggerKey('KeyD', 'd', 68, false);
      }
    }
  }
  joyZone.addEventListener('touchend', resetJoystick);
  joyZone.addEventListener('touchcancel', resetJoystick);

  function updateJoystick(touch) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = touch.clientX - cx;
    let dy = touch.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;

    const deadzone = 14;
    triggerKey('KeyW', 'w', 87, dy < -deadzone);
    triggerKey('KeyS', 's', 83, dy > deadzone);
    triggerKey('KeyA', 'a', 65, dx < -deadzone);
    triggerKey('KeyD', 'd', 68, dx > deadzone);
  }

  // 6. Logika Geser Kamera (Right-Side Touch Look)
  const lookZone = document.getElementById('sm-look-zone');
  let lookTouchId = null;
  let lastX = 0, lastY = 0;
  const sensitivity = 2.2;

  lookZone.addEventListener('touchstart', (e) => {
    const canvas = document.querySelector('canvas');
    if (canvas && !document.pointerLockElement) {
      canvas.requestPointerLock();
    }
    if (lookTouchId === null) {
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastX = t.clientX;
      lastY = t.clientY;
    }
  }, { passive: true });

  lookZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        const moveX = (t.clientX - lastX) * sensitivity;
        const moveY = (t.clientY - lastY) * sensitivity;
        lastX = t.clientX;
        lastY = t.clientY;

        const ev = new MouseEvent('mousemove', {
          movementX: moveX, movementY: moveY, bubbles: true
        });
        document.dispatchEvent(ev);
      }
    }
  }, { passive: false });

  function endLook(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) lookTouchId = null;
    }
  }
  lookZone.addEventListener('touchend', endLook);
  lookZone.addEventListener('touchcancel', endLook);

  // 7. Binding Tombol Aksi
  function bindHoldButton(id, onDown, onUp) {
    const el = document.getElementById(id);
    el.addEventListener('touchstart', (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.add('active');
      onDown();
    }, { passive: false });
    const release = (e) => {
      e.preventDefault();
      el.classList.remove('active');
      onUp();
    };
    el.addEventListener('touchend', release);
    el.addEventListener('touchcancel', release);
  }

  bindHoldButton('btn-cast', () => triggerMouse(0, true), () => triggerMouse(0, false));
  bindHoldButton('btn-ward', () => triggerMouse(2, true), () => triggerMouse(2, false));
  bindHoldButton('btn-jump', () => triggerKey('Space', ' ', 32, true), () => triggerKey('Space', ' ', 32, false));
  bindHoldButton('btn-dash', () => triggerKey('ShiftLeft', 'Shift', 16, true), () => triggerKey('ShiftLeft', 'Shift', 16, false));
  bindHoldButton('btn-prev', () => triggerKey('KeyQ', 'q', 81, true), () => triggerKey('KeyQ', 'q', 81, false));
  bindHoldButton('btn-next', () => triggerKey('KeyE', 'e', 69, true), () => triggerKey('KeyE', 'e', 69, false));
  bindHoldButton('btn-rebuild', () => triggerKey('KeyR', 'r', 82, true), () => triggerKey('KeyR', 'r', 82, false));
})();
