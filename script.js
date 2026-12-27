// ---------- links, filled in from links.js ----------
(function () {
  const list = document.getElementById("linklist");
  (typeof LINKS === "undefined" ? [] : LINKS).forEach(function (l) {
    const li = document.createElement("li");
    const url = (l.url || "").trim();
    const row = document.createElement(url ? "a" : "div");
    const name = document.createElement("strong");
    const about = document.createElement("span");
    name.textContent = l.name;
    about.textContent = url ? l.about : "Not up yet";
    if (url) {
      row.href = /^(https?:|mailto:)/i.test(url) ? url : "https://" + url;
      if (!/^mailto:/i.test(url)) { row.target = "_blank"; row.rel = "noopener"; }
    } else row.className = "soon";
    row.append(name, about);
    li.append(row);
    list.append(li);
  });
})();

// ---------- before and after slider ----------
(function () {
  const box = document.getElementById("compare");
  const range = box.querySelector("input");
  range.addEventListener("input", function () { box.style.setProperty("--x", range.value + "%"); });
})();

// ---------- detection switch ----------
(function () {
  const see = document.getElementById("see");
  see.addEventListener("change", function () {
    see.parentElement.classList.add("used");
    document.getElementById("photo").classList.toggle("off", !see.checked);
  });
})();

// ---------- driving ----------
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const floor = $("floor"), chair = $("chair"), cat = $("cat"), kitchen = $("kitchen"), stick = $("stick"), ball = $("ball"), knob = $("knob"), say = $("say");
  const canvas = $("tracks"), ctx = canvas.getContext("2d");
  const firstWords = say.textContent;
  let W, H, w, h, dpr;                         // floor and chair size
  const c = { x: 0, y: 0, a: 0, v: 0, turn: 0 };  // chair: position, angle, speed, turning
  const k = { x: 0, y: 0, a: 0, run: 0 };         // cat
  const pull = { x: 0, y: 0 };                   // joystick, -1 to 1
  const keys = {};
  let held = false, arrived = false, last = 0, running = false;

  function place() {
    const old = W ? { x: c.x / W, y: c.y / H, kx: k.x / W, ky: k.y / H } : null;
    W = floor.clientWidth; H = floor.clientHeight; w = chair.offsetWidth; h = w * 170 / 220;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const small = W <= 800;
    if (old) { c.x = old.x * W; c.y = old.y * H; k.x = old.kx * W; k.y = old.ky * H; }
    else {
      k.x = W * (small ? .4 : .66); k.y = H * (small ? .66 : .7); k.a = -.4;
      // drive in from off screen so there are already tracks behind it
      const end = { x: W * (small ? .27 : .33), y: H * (small ? .84 : .8) };
      const steps = 90; let p = null;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps, x = -w + (end.x + w) * t, y = end.y + Math.sin(t * 3.1) * H * .07;
        if (p) { c.a = Math.atan2(y - p.y, x - p.x); c.x = x; c.y = y; print(); }
        p = { x: x, y: y };
      }
    }
    draw();
  }
  function print() {                              // two tyre marks
    const s = Math.sin(c.a), o = Math.cos(c.a), back = -w * .26, side = h * .39;
    ctx.fillStyle = "rgba(6,22,60,.34)";
    [-1, 1].forEach(function (d) {
      ctx.save(); ctx.translate(c.x + back * o - side * d * s, c.y + back * s + side * d * o); ctx.rotate(c.a);
      ctx.fillRect(-2, -h * .075, 3, h * .06); ctx.fillRect(0, h * .015, 3, h * .06); ctx.restore();
    });
  }
  function draw() {
    chair.style.transform = "translate(" + (c.x - w / 2) + "px," + (c.y - h / 2) + "px) rotate(" + c.a + "rad)";
    const cw = cat.clientWidth || 80;
    cat.style.transform = "translate(" + (k.x - cw / 2) + "px," + (k.y - cw / 3) + "px) rotate(" + k.a + "rad)";
    ball.style.transform = "translate(" + pull.x * 34 + "px," + pull.y * 34 + "px)";
    knob.setAttribute("cx", 106 - pull.y * 6); knob.setAttribute("cy", 86 + pull.x * 6);
    const swing = Math.max(-35, Math.min(35, c.turn * 16));
    $("castA").setAttribute("transform", "rotate(" + swing + " 176 24)");
    $("castB").setAttribute("transform", "rotate(" + swing + " 176 146)");
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if (!held) {
      const kx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), ky = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      const n = Math.hypot(kx, ky) || 1, ease = 1 - Math.pow(.0001, dt);
      pull.x += (kx / n - pull.x) * ease; pull.y += (ky / n - pull.y) * ease;
      if (Math.abs(pull.x) < .01) pull.x = 0; if (Math.abs(pull.y) < .01) pull.y = 0;
    }
    const top = Math.max(210, W * .2), heavy = 1 - Math.pow(.03, dt);   // it's a heavy chair
    c.v += (-pull.y * top - c.v) * heavy;
    c.turn += (pull.x * 2.3 - c.turn) * (1 - Math.pow(.006, dt));
    c.a += c.turn * dt;
    const mx = Math.cos(c.a) * c.v * dt, my = Math.sin(c.a) * c.v * dt, r = w * .48;
    const nx = Math.max(r, Math.min(W - r, c.x + mx)), ny = Math.max(r, Math.min(H - r, c.y + my));
    if (Math.abs(nx - c.x - mx) + Math.abs(ny - c.y - my) > .5) c.v *= .8;
    const moved = Math.hypot(nx - c.x, ny - c.y) + Math.abs(c.turn * dt) * 20;
    c.x = nx; c.y = ny; if (moved > .4) print();

    // the cat moves out of the way, in its own time
    const dx = k.x - c.x, dy = k.y - c.y, d = Math.hypot(dx, dy) || 1;
    if (d < w * 1.15 && moved > .1) k.run = .55;
    if (k.run > 0) {
      k.run -= dt;
      let away = Math.atan2(dy, dx);
      const m = 60; if (k.x < m || k.x > W - m || k.y < H * .3 || k.y > H - m) away = Math.atan2(H * .6 - k.y, W * .5 - k.x) + .9;
      let turn = away - k.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); k.a += turn * Math.min(1, dt * 9);
      k.x = Math.max(40, Math.min(W - 40, k.x + Math.cos(k.a) * 330 * dt)); k.y = Math.max(H * .25, Math.min(H - 40, k.y + Math.sin(k.a) * 330 * dt));
    }

    // parked in the kitchen?
    const zx = kitchen.offsetLeft, zy = kitchen.offsetTop;
    const inside = c.x > zx && c.x < zx + kitchen.offsetWidth && c.y > zy && c.y < zy + kitchen.offsetHeight;
    if (inside !== arrived) {
      arrived = inside; kitchen.classList.toggle("here", inside);
      if (inside) say.textContent = "You made it. Our job is to get it there without you, and we're not there yet.";
      else say.textContent = firstWords;
    }
    draw();
    const busy = held || pull.x || pull.y || Math.abs(c.v) > .5 || Math.abs(c.turn) > .01 || k.run > 0;
    if (busy) requestAnimationFrame(frame); else { c.v = 0; c.turn = 0; running = false; }
  }
  function go() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  function drag(e) {
    const b = stick.getBoundingClientRect(), R = b.width * .32;
    let x = (e.clientX - b.left - b.width / 2) / R, y = (e.clientY - b.top - b.height / 2) / R;
    const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
    pull.x = x; pull.y = y; go();
  }
  stick.addEventListener("pointerdown", function (e) { held = true; stick.setPointerCapture(e.pointerId); drag(e); });
  stick.addEventListener("pointermove", function (e) { if (held) drag(e); });
  ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) { stick.addEventListener(t, function () { held = false; go(); }); });

  const letters = { KeyW: "up", KeyA: "left", KeyS: "down", KeyD: "right" };
  const arrows = { ArrowUp: "up", ArrowLeft: "left", ArrowDown: "down", ArrowRight: "right" };
  addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // arrow keys only drive when the joystick is selected, so they still scroll the page
    const m = letters[e.code] || (document.activeElement === stick && arrows[e.code]);
    if (!m || floor.getBoundingClientRect().bottom < 200) return;
    if (arrows[e.code]) e.preventDefault();
    keys[m] = true; go();
  });
  addEventListener("keyup", function (e) { const m = letters[e.code] || arrows[e.code]; if (m) keys[m] = false; });
  addEventListener("blur", function () { for (const m in keys) keys[m] = false; });

  place();
  let lastW = innerWidth;
  addEventListener("resize", function () { if (innerWidth !== lastW || Math.abs(floor.clientHeight - H) > 120) { lastW = innerWidth; place(); } });
  if (document.fonts) document.fonts.ready.then(draw);
})();
