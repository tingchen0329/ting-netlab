'use strict';
/* 背景音樂：旋律是自編的，用 Web Audio 在裝置上即時合成，沒有音檔，所以離線可用，也沒有版權問題。
   預設開啟。瀏覽器規定使用者操作過畫面才能出聲，所以通常在第一次點畫面或按鍵時開始播放。 */
{
  const BPM = 104, BEAT = 60 / BPM, BAR = BEAT * 4, RATE = 32000;
  /* 每段 8 小節，另外多算 2 小節的回音，和下一段的開頭重疊，接起來才聽不出接縫 */
  const BARS = 8, TAIL = 2;
  const VOLUME = 0.5;

  /* 和弦：[低音, 五度音, 伴奏的三個音]，數字是 MIDI 音高（60 = 中央 C） */
  const CHORD = {
    F: [41, 48, [57, 60, 64]], Dm: [50, 45, [53, 57, 60]], Gm: [43, 50, [53, 58, 62]], C7: [48, 43, [52, 58, 62]],
    F6: [41, 48, [57, 60, 62]], Bb: [46, 53, [57, 62, 65]], C: [48, 43, [55, 60, 64]], Am: [45, 52, [55, 60, 64]]
  };
  /* 旋律：每小節 8 個八分音符，數字是 F 大調五聲音階的第幾個音，「.」是休止 */
  const SCALE = [65, 67, 69, 72, 74, 77, 79, 81, 84, 86];
  const A = 'F Dm Gm C7 F Dm Gm/C7 F6', B = 'Bb C Am Dm Bb C F C7';
  const PARTS = [
    [A, '5.78..7. 5.4.5... 4.56..5. 6.3.4... 5.78..9. 8.7.5... 6.5.4.3. 5..5....'],
    [A, '5.78..7. 5.4.5... 4.56..5. 6.3.4... 5.78.987 7.5.4.5. 6.7.6.4. 5.......'],
    [B, '4...5.6. 6..3.... 7...6.3. 5..4.... 4...5.7. 8..6.... 7.8.7.5. 6...3...'],
    [B, '']   /* 沒有主旋律，改用輕柔的分解和弦，讓耳朵休息 */
  ];
  const ORDER = [0, 1, 2, 0, 3];   /* 播放順序，約 92 秒循環一次 */

  /* 把一段曲子先混成聲音再播放，3D 動畫忙碌時音樂也不會斷斷續續。
     分段處理是因為同時排入的音符越多越慢：慢的裝置整首一次算完要十幾秒，一段不到一秒 */
  function render(part) {
    const [chords, tune] = PARTS[part], bars = chords.split(' '), notesOf = tune.split(' '), calm = !tune;
    const x = new OfflineAudioContext(2, Math.ceil((BARS + TAIL) * BAR * RATE), RATE);
    const mix = x.createDynamicsCompressor(); mix.connect(x.destination);
    const echo = x.createDelay(1), back = x.createGain(), soft = x.createBiquadFilter();
    echo.delayTime.value = BEAT * 0.75; back.gain.value = 0.25; soft.frequency.value = 1800;
    echo.connect(soft).connect(back).connect(echo); soft.connect(mix);
    const bus = (gain, pan, wet) => { const g = x.createGain(), p = x.createStereoPanner(); g.gain.value = gain; p.pan.value = pan; g.connect(p).connect(mix); if (wet) { const w = x.createGain(); w.gain.value = wet; g.connect(w).connect(echo); } return g; };
    const lead = bus(0.3, 0.12, 0.3), keys = bus(0.1, -0.18, 0.15), arp = bus(0.14, 0.25, 0.4), bass = bus(0.34, 0, 0), drum = bus(0.3, 0, 0), shake = bus(0.09, 0.3, 0);

    /* 一個音：很快到達最大音量，再自然衰減 */
    const env = (t, vol, len, to, attack = 0.005) => { const g = x.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0005, t + len); g.connect(to); return g; };
    const tone = (type, hz, t, vol, len, to, attack) => { const o = x.createOscillator(); o.type = type; o.frequency.value = hz; o.connect(env(t, vol, len, to, attack)); o.start(t); o.stop(t + len); return o; };
    const hz = m => 440 * 2 ** ((m - 69) / 12);
    const pluck = (m, t, vol, to) => { tone('sine', hz(m), t, vol, 0.75, to); tone('sine', hz(m) * 4, t, vol * 0.18, 0.12, to); };
    const chord = (notes, t, vol, len) => { for (const m of notes) { tone('sine', hz(m), t, vol, len, keys, 0.015); tone('sine', hz(m) * 2, t, vol * 0.22, len * 0.5, keys, 0.01); } };
    const kick = t => tone('sine', 110, t, 0.8, 0.2, drum).frequency.exponentialRampToValueAtTime(48, t + 0.12);
    const wood = t => tone('triangle', 820, t, 0.22, 0.07, drum, 0.002);
    const noise = x.createBuffer(1, RATE * 0.1, RATE), hiss = noise.getChannelData(0), high = x.createBiquadFilter();
    for (let i = 0; i < hiss.length; i++) hiss[i] = Math.random() * 2 - 1;
    high.type = 'highpass'; high.frequency.value = 6000; high.connect(shake);
    const shaker = (t, vol) => { const s = x.createBufferSource(); s.buffer = noise; s.connect(env(t, vol, 0.06, high)); s.start(t); };

    for (let n = 0; n < BARS; n++) {
      const c = bars[n].split('/').map(k => CHORD[k]), line = notesOf[n];
      /* 第 i 個八分音符的時間；反拍稍微延後，聽起來比較輕快 */
      const at = i => n * BAR + (i + (i % 2 ? 0.16 : 0)) * BEAT / 2;
      for (let i = 0; i < 8; i++) {
        const [root, fifth, notes] = c[i < 4 ? 0 : c.length - 1];
        if (i === 0) chord(notes, at(i), 1, 1.1);
        if (i === 3 || i === 6) chord(notes, at(i), 0.65, 0.45);
        if (i === 0 || i === 4) tone('triangle', hz(i && c.length === 1 ? fifth : root), at(i), 0.8, 0.8, bass, 0.012);
        if (i === 7 && !calm) tone('triangle', hz(root), at(i), 0.5, 0.25, bass, 0.012);
        if (!calm && i % 4 === 0) kick(at(i));
        if (!calm && i % 4 === 2) wood(at(i));
        shaker(at(i), i % 2 ? 1 : 0.5);
        if (calm) pluck(notes[[0, 1, 2, 1][i % 4]] + 12, at(i), i % 4 ? 0.6 : 0.85, arp);
        else if (line[i] !== '.') pluck(SCALE[line[i]], at(i), i % 4 ? 0.8 : 1, lead);
      }
    }
    return x.startRendering();
  }

  const S = NL.store, btn = document.getElementById('bgm'), can = 'AudioContext' in window && 'OfflineAudioContext' in window;
  let ctx = null, vol = null, begun = false, playing = false, timer = 0;
  const cache = [];
  const on = () => S.s.pref.music, live = () => playing && ctx.state === 'running';

  /* data-s：on 播放中、wait 等使用者操作畫面、off 已關閉 */
  function paint() {
    btn.dataset.s = !on() ? 'off' : live() ? 'on' : 'wait';
    btn.setAttribute('aria-pressed', on());
    btn.title = { on: '關閉背景音樂', wait: '點畫面任一處開始播放', off: '開啟背景音樂' }[btn.dataset.s];
  }
  /* 失敗時（例如裝置沒有音效輸出）收起按鈕，不影響學習 */
  const fail = () => { btn.hidden = true; };

  /* 播放第 n 段；t 是預定的開始時間，傳回實際開始的時間 */
  async function play(n, t) {
    const part = ORDER[n % ORDER.length], s = ctx.createBufferSource();
    s.buffer = await (cache[part] ||= render(part));
    const at = Math.max(t, ctx.currentTime);
    s.connect(vol); s.start(at);
    /* 這段的回音播完時，下一段已經在播，這時排入再下一段；不用計時器，暫停多久都不會亂掉 */
    s.onended = () => { play(n + 2, at + 2 * BARS * BAR).catch(fail); };
    return at;
  }
  async function begin() {
    const at = await play(0, 0);
    playing = true; sync();
    await play(1, at + BARS * BAR);
  }
  /* 依「開關」與「分頁是否在前景」決定播放或暫停；任何時候重複呼叫都安全 */
  function sync() {
    clearTimeout(timer);
    const want = on() && !document.hidden;
    if (want) {
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      else if (!begun) { begun = true; begin().catch(fail); }
    }
    if (playing) {
      vol.gain.cancelScheduledValues(ctx.currentTime);
      vol.gain.setTargetAtTime(want ? VOLUME : 0, ctx.currentTime, want ? 0.5 : 0.06);
    }
    if (document.hidden) ctx.suspend().catch(() => {});
    else if (!want) timer = setTimeout(() => ctx.suspend().catch(() => {}), 400);
    paint();
  }
  function start() {
    if (!ctx) {
      /* iPhone：和其他 App 的聲音並存，並遵守靜音切換鍵 */
      if (navigator.audioSession) navigator.audioSession.type = 'ambient';
      ctx = new AudioContext(); vol = ctx.createGain(); vol.gain.value = 0; vol.connect(ctx.destination);
      ctx.onstatechange = () => { if (ctx.state === 'running' && on() && !begun) sync(); else paint(); };
    }
    sync();
  }
  const safe = f => { try { f(); } catch { fail(); } };

  NL.music = { render, parts: PARTS.length };
  if (!can) fail();
  else {
    btn.onclick = () => {
      /* 還在等待時按下按鈕，代表想聽音樂，所以直接播放而不是關閉 */
      if (btn.dataset.s !== 'wait') { S.s.pref.music = !on(); S.save(); }
      safe(start);
    };
    /* 第一次操作時開始播放；電話或系統中斷音樂後，也靠下一次操作恢復 */
    const touch = e => {
      if (!on() || (ctx && ctx.state === 'running') || btn.contains(e.target)) return;
      safe(start);
      if (!S.ls.get('netlab.musictip')) { S.ls.set('netlab.musictip', 1); NL.toast('背景音樂已開啟，按「音樂」可以關閉'); }
    };
    for (const t of ['pointerup', 'click', 'keydown']) addEventListener(t, touch, { capture: true, passive: true });
    document.addEventListener('visibilitychange', () => { if (ctx) safe(sync); });
    /* 瀏覽器允許自動播放時（例如常用的網站），一開啟就播放 */
    if (on()) safe(start); else paint();
  }
}
