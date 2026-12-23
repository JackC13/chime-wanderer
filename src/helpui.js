// 操作說明: its own page (DOM overlay #help), opened from the title and from 設定 (game.helpOpen). The pictures are the real
// buttons of the deck, so what you read is what your thumb will find.
import { buttonSprite, drawBurst } from './lantern.js';

const DPR = Math.min(globalThis.devicePixelRatio || 1, 2), LABEL = { light: '輕', heavy: '重', guard: '防', dodge: '閃', special: '震' };
const icon = (id) => { const c = document.createElement('canvas'); c.width = c.height = 52 * DPR; const g = c.getContext('2d'); g.scale(DPR, DPR); g.translate(26, 26);
  if (LABEL[id]) { const s = buttonSprite({ action: id, label: LABEL[id], r: 23 }, DPR, false); g.drawImage(s.cv, -s.h, -s.h, s.h * 2, s.h * 2); }
  else if (id === 'tell' || id === 'bang') drawBurst(g, 0, 0, 13, id === 'bang' ? 'bang' : '');
  else {                                              // the cross pad (or the stick), with the arrow meant lit
    g.fillStyle = '#4a2416'; g.strokeStyle = 'rgba(255,190,110,0.6)'; g.lineWidth = 1.2; g.beginPath(); if (id.startsWith('stick')) g.arc(0, 0, 23, 0, 7); else { g.rect(-8, -24, 16, 48); g.rect(-24, -8, 48, 16); } g.stroke(); g.fill();
    if (id.startsWith('stick')) { const up = id === 'stickup'; g.fillStyle = '#ffcf7a'; for (const s of [-1, 1]) { g.save(); g.rotate(up ? (s > 0 ? Math.PI : 0) : s * Math.PI / 2); g.beginPath(); g.moveTo(0, -21); g.lineTo(5, -14); g.lineTo(-5, -14); g.fill(); g.restore(); } g.fillStyle = '#ffe7b4'; g.beginPath(); g.arc(up ? 0 : 5, up ? -5 : 0, 9, 0, 7); g.fill(); } else for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.fillStyle = (id === 'jump' ? i === 0 : i % 2) ? '#ffcf7a' : '#8a5a30'; g.beginPath(); g.moveTo(0, -21); g.lineTo(5.5, -13); g.lineTo(-5.5, -13); g.fill(); g.restore(); }
  } return c; };

export class HelpUI {
  constructor(game) {
    this.game = game; this.el = document.getElementById('help'); this.body = this.el.querySelector('#hpBody'); this.shown = false;
    this.el.querySelector('#hpBack').onclick = () => { game.sfx.play('ui'); this.close(); };
    addEventListener('keydown', (e) => { if (this.shown && (e.code === 'Escape' || e.code === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); this.close(); } }, true);
  }
  close() { this.game.helpOpen = false; this.frame(); }
  frame() { const w = !!this.game.helpOpen; if (w === this.shown) return; this.shown = w; this.el.hidden = !w; if (w) { this.render(); this.body.scrollTop = 0; } }
  render() {
    const g = this.game, t = g.input.touchMode, port = g.view.portrait, M = g.player.def.moves, A = g.player.def.actions, n = (k) => M[A[k]].name;
    const row = (ic, key, b, s) => `<div class="mv">${t || !key ? `<i data-ic="${ic}"></i>` : `<kbd>${key}</kbd>`}<div><b>${b}</b><span>${s}</span></div></div>`;
    this.body.innerHTML = `<section class="hp pl"><h3>${t ? (port ? '移動：十字鍵' : '移動：在左半邊拖曳') : '移動'}</h3>
        ${row(t && !port ? 'stick' : 'pad', 'A D', '走近、退開', t && !port ? '拇指往左右推' : '左右兩個方向')}${row(t && !port ? 'stickup' : 'jump', 'W S', '跳與蹲', t && !port ? '往上推是跳，往下拉是蹲' : '上是跳，下是蹲')}</section>
      <section class="hp pl"><h3>出手</h3>${row('light', 'J', `輕　${n('light')}`, '快，連按可以接第二下')}${row('heavy', 'K', `重　${n('heavy')}`, '慢而重，看準空檔再出')}${row('special', 'U', `震　${n('special')}`, '耗氣多的絕招')}</section>
      <section class="hp pl"><h3>守</h3>${row('guard', 'I', '防　按住格擋', '快被打中的一瞬間才按，就是完美格擋，會自動回砸')}${row('dodge', 'L', '閃　翻滾閃避', '剛好閃過是完美閃避，下一擊更重')}</section>
      <section class="hp pl"><h3>看懂對手</h3>${row('tell', '', '紅光亮起，就要出手', '光在哪裡，那裡就會打過來')}${row('bang', '', '紅色驚嘆號，擋不住', '跳開或閃開，不要防')}<div class="mv" style="grid-template-columns:1fr"><div><b>氣</b><span>血條下的金色細條。出重手、翻滾和格擋都耗氣，用光會喘，先退開等它回來。</span></div></div></section>${port ? '<p class="hint">橫拿也可以玩。設定裡可以換左手模式。</p>' : ''}`;
    this.body.querySelectorAll('[data-ic]').forEach((i) => i.replaceWith(icon(i.dataset.ic)));
  }
}
