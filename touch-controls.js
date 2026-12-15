(function () {
  // 1. Shim Pointer Lock lengkap (mendukung Promise, synchronous & async pointerlockchange)
  let virtualLockedElement = null;
  const lockGetter = function () {
    return virtualLockedElement;
  };

  try {
    Object.defineProperty(Document.prototype, 'pointerLockElement', {
      configurable: true,
      get: lockGetter
    });
  } catch (_) {}

  try {
    Object.defineProperty(document, 'pointerLockElement', {
      configurable: true,
      get: lockGetter
    });
  } catch (_) {}

  Element.prototype.requestPointerLock = function () {
    const targetEl = (this && this.tagName)
      ? this
      : (document.querySelector('canvas') || document.body);
    virtualLockedElement = targetEl;

    const fireChange = () => {
      document.dispatchEvent(new Event('pointerlockchange'));
      window.dispatchEvent(new Event('pointerlockchange'));
      if (targetEl && targetEl.dispatchEvent) {
        targetEl.dispatchEvent(new Event('pointerlockchange'));
      }
    };

    fireChange();
    setTimeout(fireChange, 20);
    return Promise.resolve();
  };

  document.exitPointerLock = function () {
    virtualLockedElement = null;
    setTimeout(() => {
      document.dispatchEvent(new Event('pointerlockchange'));
      window.dispatchEvent(new Event('pointerlockchange'));
    }, 16);
  };

  // Penangkap khusus error runtime JS (mengabaikan 404 aset)
  window.addEventListener('error', (e) => {
    if (e.message) showRuntimeError(e.message);
  });
  window.addEventListener('unhandledrejection', (e) => {
    showRuntimeError(e.reason?.message || String(e.reason));
  });
  function showRuntimeError(msg) {
    let box = document.getElementById('sm-rt-err');
    if (!box) {
      box = document.createElement('div');
      box.id = 'sm-rt-err';
      box.style.cssText = 'position:fixed;top:8px;left:8px;max-width:60%;z-index:99999;background:rgba(150,20,20,0.88);color:#fff;font:11px/1.35 monospace;padding:6px 10px;border-radius:6px;pointer-events:auto;';
      box.onclick = () => box.remove();
      document.body.appendChild(box);
    }
    box.textContent = 'JS Error: ' + msg;
  }

  // 2. CSS HUD Kontrol Sentuh
  const style = document.createElement('style');
  style.textContent = `
    * { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
    html, body { touch-action: none; overflow: hidden; margin: 0; padding: 0; }
    #sm-touch-hud {
      position: fixed; inset: 0; pointer-events: none; z-index: 9999;
      font-family: system-ui, -apple-system, sans-serif;
    }
    #sm-look-zone {
      position: absolute; top: 0; right: 0; width: 58%; height: 100%;
      pointer-events: auto;
    }
    #sm-start-btn {
      position: absolute; top: 52%; left: 50%; transform: translate(-50%, -50%);
      padding: 14px 36px; border-radius: 999px;
      font-size: 16px; font-weight: 800; letter-spacing: 1.5px;
      color: #fff; background: rgba(234, 179, 8, 0.9);
      border: 2px solid #fef08a;
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.55);
      pointer-events: auto; cursor: pointer;
    }
    #sm-start-btn:active {
      transform: translate(-50%, -50%) scale(0.95);
    }
    #sm-joy-zone {
      position: absolute; bottom: 24px; left: calc(24px + env(safe-area-inset-left));
      width: 130px; height: 130px; border-radius: 50%;
      background: rgba(255, 255, 255, 0.14);
      border: 2px solid rgba(255, 255, 255, 0.3);
      pointer-events: auto;
    }
    #sm-joy-knob {
      position: absolute; top: 50%; left: 50%;
      width: 52px; height: 52px; margin: -26px 0 0 -26px;
      border-radius: 50%; background: rgba(255, 255, 255, 0.6);
      box-shadow: 0 0 10px rgba(0,0,0,0.4);
      pointer-events: none;
    }
    .sm-btn {
      position: absolute; pointer-events: auto;
      display: flex; align-items: center; justify-content: center;
      border-radius: 50%; font-weight: 700; color: #fff;
      background: rgba(20, 24, 34, 0.58);
      border: 2px solid rgba(255, 255, 255, 0.38);
      text-shadow: 0 1px 3px rgba(0,0,0,0.8);
    }
    .sm-btn:active, .sm-btn.active {
      background: rgba(99, 179, 237, 0.7);
      border-color: #fff; transform: scale(0.94);
    }
    #btn-cast {
      bottom: 28px; right: calc(28px + env(safe-area-inset-right));
      width: 78px; height: 78px; font-size: 14px;
      background: rgba(220, 60, 60, 0.6);
    }
    #btn-ward {
      bottom: 34px; right: calc(120px + env(safe-area-inset-right));
      width: 62px; height: 62px; font-size: 12px;
      background: rgba(56, 130, 246, 0.6);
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
      color: #fff; background: rgba(20, 24, 34, 0.62);
      border: 1px solid rgba(255, 255, 255, 0.32);
    }
    #sm-spell-bar {
      position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
      display: flex; gap: 6px; pointer-events: auto;
    }
    .sm-slot {
      width: 34px; height: 34px; border-radius: 8px; font-size: 12px; font-weight: 700;
      color: #fff; background: rgba(20, 24, 34, 0.62);
      border: 1px solid rgba(255, 255, 255, 0.32);
      display: flex; align-items: center; justify-content: center;
    }
  `;
  document.head.appendChild(style);

  // 3. Elemen HUD
  const hud = document.createElement('div');
  hud.id = 'sm-touch-hud';
  hud.innerHTML = `
    <div id="sm-look-zone"></div>
    <div id="sm-start-btn">MULAI MAIN</div>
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

  new MutationObserver(() => {
    if (!document.getElementById('sm-touch-hud') && document.body) {
      document.body.appendChild(hud);
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  // Slot mantra 1 - 9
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

  // 4. Penerus Klik & Aktivasi Game
  function forwardTapToGame(x, y) {
    const canvas = document.querySelector('canvas');
    hud.style.display = 'none';
    const hitEl = document.elementFromPoint(x, y);
    hud.style.display = '';

    const targets = [];
    if (hitEl) targets.push(hitEl);
    if (canvas && !targets.includes(canvas)) targets.push(canvas);
    if (document.body && !targets.includes(document.body)) targets.push(document.body);

    for (const el of targets) {
      if (typeof PointerEvent !== 'undefined') {
        el.dispatchEvent(new PointerEvent('pointerdown', {
          view: window, bubbles: true, cancelable: true,
          clientX: x, clientY: y, button: 0, buttons: 1, detail: 1, pointerType: 'mouse'
        }));
      }
      el.dispatchEvent(new MouseEvent('mousedown', {
        view: window, bubbles: true, cancelable: true,
        clientX: x, clientY: y, button: 0, buttons: 1, detail: 1
      }));
      if (typeof PointerEvent !== 'undefined') {
        el.dispatchEvent(new PointerEvent('pointerup', {
          view: window, bubbles: true, cancelable: true,
          clientX: x, clientY: y, button: 0, buttons: 0, detail: 1, pointerType: 'mouse'
        }));
      }
      el.dispatchEvent(new MouseEvent('mouseup', {
        view: window, bubbles: true, cancelable: true,
        clientX: x, clientY: y, button: 0, buttons: 0, detail: 1
      }));
      el.dispatchEvent(new MouseEvent('click', {
        view: window, bubbles: true, cancelable: true,
        clientX: x, clientY: y, button: 0, detail: 1
      }));
    }

    if (canvas) {
      canvas.requestPointerLock();
    }
  }

  const startBtn = document.getElementById('sm-start-btn');
  function handleStartClick(e) {
    e.stopPropagation();
    startBtn.style.display = 'none';
    forwardTapToGame(window.innerWidth * 0.5, window.innerHeight * 0.5);
  }
  startBtn.addEventListener('click', handleStartClick);
  startBtn.addEventListener('touchend', handleStartClick);

  // 5. Helper Event Keyboard & Mouse/Pointer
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
    const canvas = document.querySelector('canvas') || document.body;
    const buttonsVal = isDown ? (button === 2 ? 2 : 1) : 0;

    if (typeof PointerEvent !== 'undefined') {
      const pev = new PointerEvent(isDown ? 'pointerdown' : 'pointerup', {
        view: window, button, buttons: buttonsVal, pointerType: 'mouse', bubbles: true, cancelable: true
      });
      canvas.dispatchEvent(pev);
      document.dispatchEvent(pev);
    }

    const mev = new MouseEvent(isDown ? 'mousedown' : 'mouseup', {
      view: window, button, buttons: buttonsVal, bubbles: true, cancelable: true
    });
    canvas.dispatchEvent(mev);
    document.dispatchEvent(mev);
  }

  // 6. Logika Virtual Joystick (WASD)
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

  // 7. Logika Geser Kamera & Ketuk Sisi Kanan
  const lookZone = document.getElementById('sm-look-zone');
  let lookTouchId = null;
  let startX = 0, startY = 0;
  let lastX = 0, lastY = 0;
  let hasDragged = false;
  const sensitivity = 2.2;

  lookZone.addEventListener('touchstart', (e) => {
    if (lookTouchId === null) {
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      startX = lastX = t.clientX;
      startY = lastY = t.clientY;
      hasDragged = false;
    }
  }, { passive: true });

  lookZone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) {
          hasDragged = true;
        }
        const moveX = (t.clientX - lastX) * sensitivity;
        const moveY = (t.clientY - lastY) * sensitivity;
        lastX = t.clientX;
        lastY = t.clientY;

        const mev = new MouseEvent('mousemove', {
          view: window, movementX: moveX, movementY: moveY, bubbles: true
        });
        document.dispatchEvent(mev);
        window.dispatchEvent(mev);
      }
    }
  }, { passive: false });

  function endLook(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        lookTouchId = null;
        if (!hasDragged) {
          startBtn.style.display = 'none';
          forwardTapToGame(t.clientX, t.clientY);
        }
      }
    }
  }
  lookZone.addEventListener('touchend', endLook);
  lookZone.addEventListener('touchcancel', endLook);

  // 8. Binding Tombol Aksi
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
