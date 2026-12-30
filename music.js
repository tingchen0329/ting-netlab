'use strict';
/* 背景音樂：循環播放 music.mp3，由選單的「音樂」按鈕開關，預設開啟。
   瀏覽器規定使用者操作過畫面才能出聲，所以通常在第一次點畫面或按鍵時開始播放。
   曲目的作者與授權標示在首頁最下方，完整說明在 licenses/music.txt。 */
{
  const S = NL.store, btn = document.getElementById('bgm'), audio = new Audio();
  const on = () => S.s.pref.music;

  /* 按鈕狀態 data-s：on 播放中、wait 等使用者操作畫面、off 已關閉 */
  function paint() {
    const s = btn.dataset.s = !on() ? 'off' : audio.paused ? 'wait' : 'on';
    btn.setAttribute('aria-pressed', on());
    btn.title = { on: '關閉背景音樂', wait: '點畫面任一處開始播放', off: '開啟背景音樂' }[s];
  }
  /* 依「開關」與「分頁是否在前景」決定播放或暫停；任何時候重複呼叫都安全 */
  function sync() {
    if (!on() || document.hidden) audio.pause();
    /* 還不能出聲時 play() 會被拒絕，維持等待狀態，下一次操作畫面再試 */
    else if (audio.paused) audio.play().catch(paint);
    paint();
  }

  audio.loop = true;
  audio.volume = 0.4;
  /* 關閉音樂的人不必下載音檔 */
  audio.preload = on() ? 'auto' : 'none';
  for (const t of ['play', 'pause']) audio.addEventListener(t, paint);
  /* 音檔無法載入時收起按鈕，不影響學習 */
  audio.addEventListener('error', () => { btn.hidden = true; });
  /* iPhone：和其他 App 的聲音並存，並遵守靜音切換鍵 */
  if (navigator.audioSession) navigator.audioSession.type = 'ambient';
  audio.src = 'music.mp3';

  btn.onclick = () => {
    /* 還在等待時按下按鈕，代表想聽音樂，所以直接播放而不是關閉 */
    if (btn.dataset.s !== 'wait') { S.s.pref.music = !on(); S.save(); }
    sync();
  };
  /* 第一次操作時開始播放；來電或系統中斷音樂後，也靠下一次操作恢復 */
  const touch = e => {
    if (!on() || !audio.paused || btn.hidden || btn.contains(e.target)) return;
    sync();
    if (!S.ls.get('netlab.musictip')) { S.ls.set('netlab.musictip', 1); NL.toast('背景音樂已開啟，按「音樂」可以關閉'); }
  };
  for (const t of ['pointerup', 'click', 'keydown']) addEventListener(t, touch, { capture: true, passive: true });
  document.addEventListener('visibilitychange', sync);

  NL.music = { audio };
  /* 瀏覽器允許自動播放時（例如常用的網站），一開啟就播放 */
  sync();
}
