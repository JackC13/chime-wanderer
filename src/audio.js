// Tiny WebAudio synth for SFX — no audio files. Bell tones fit the world (七口鐘).
export class Sfx {
  constructor() { this.ctx = null; this.enabled = true; }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.45;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 0.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    // iOS: 'suspended' until a gesture, 'interrupted' after a call / backgrounding → resume on the next tap.
    // A one-sample silent buffer inside the gesture is what older iOS needs to really start the output.
    if (this.ctx.state !== 'running') {
      try { this.ctx.resume().catch(() => {}); } catch { /* ignore */ }
      if (!this.warmed) {
        try { const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, 22050); s.connect(this.ctx.destination); s.start(0); this.warmed = true; } catch { /* ignore */ }
      }
    }
  }

  env(g, t, vol, attack, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  tone(freq, dur, { type = 'sine', vol = 0.3, to = null, delay = 0, attack = 0.005 } = {}) {
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    this.env(g, t, vol, attack, dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }

  noise(dur, { vol = 0.3, freq = 1200, q = 1, type = 'bandpass', to = null, delay = 0 } = {}) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
    this.env(g, t, vol, 0.003, dur);
    s.connect(f).connect(g).connect(this.master); s.start(t); s.stop(t + dur + 0.05);
  }

  bell(freq, dur, vol = 0.25, delay = 0) {
    [[1, 1], [2.0, 0.5], [2.76, 0.35], [5.4, 0.15]].forEach(([m, a]) =>
      this.tone(freq * m, dur / (m * 0.6 + 0.4), { vol: vol * a, delay, attack: 0.004 }));
  }

  bark(delay) {   // 哮天犬: two short growl-barks
    [0, 0.13].forEach((d) => { this.tone(240, 0.09, { type: 'sawtooth', vol: 0.09, to: 150, delay: delay + d }); this.noise(0.07, { vol: 0.12, freq: 700, q: 1.2, delay: delay + d }); });
  }

  play(name, arg = 0) {
    if (!this.ctx || !this.enabled) return;
    switch (name) {
      case 'whiff': this.noise(0.09, { vol: 0.12, freq: 900, to: 2400, q: 0.8 }); break;
      case 'whiffHeavy': this.noise(0.16, { vol: 0.18, freq: 400, to: 1400, q: 0.7 }); break;
      case 'hit':
        this.noise(0.07, { vol: 0.4, freq: 1800, q: 0.9 });
        this.tone(190, 0.09, { vol: 0.35, to: 80 });
        break;
      case 'hitHeavy':
        this.noise(0.14, { vol: 0.5, freq: 700, type: 'lowpass' });
        this.tone(130, 0.22, { vol: 0.5, to: 40 });
        this.tone(70, 0.25, { type: 'square', vol: 0.08, to: 35 });
        break;
      case 'block':
        this.tone(1100, 0.05, { type: 'triangle', vol: 0.2, to: 700 });
        this.noise(0.04, { vol: 0.2, freq: 3500, type: 'highpass' });
        break;
      case 'perfect': this.bell(1320, 0.9, 0.3); this.bell(1980, 0.6, 0.15, 0.03); break;
      case 'warn': this.bell(880, 0.35, 0.12); break;
      case 'chime': this.bell(1175, 0.3, 0.1); this.bell(1568, 0.25, 0.06, 0.06); break;   // 羽's lantern telegraph
      // 鳴: plucked-string telegraph (a falling pair of plucks) — not a bell, so it reads apart from 岩伯 / 羽
      case 'pluck': this.tone(988, 0.22, { type: 'triangle', vol: 0.12, to: 960 }); this.tone(740, 0.3, { type: 'triangle', vol: 0.09, to: 730, delay: 0.07 }); break;
      case 'pluck3': [988, 880, 740].forEach((f, i) => this.tone(f, 0.2, { type: 'triangle', vol: 0.11, to: f * 0.98, delay: i * 0.06 })); break;
      case 'twang': this.tone(392, 0.16, { type: 'sawtooth', vol: 0.06, to: 300 }); this.noise(0.08, { vol: 0.12, freq: 3200, to: 1200, q: 1.2 }); break;
      case 'twang2': this.tone(440, 0.14, { type: 'sawtooth', vol: 0.05, to: 330 }); this.noise(0.07, { vol: 0.1, freq: 3400, to: 1300, q: 1.2 }); break;
      // 甘寧's belt bells: a quick bright jangle (two for 鈴響連珠) — high and tinny, apart from every other tell
      case 'jingle': [2093, 2637, 2349].forEach((f, i) => this.bell(f, 0.22, 0.06, i * 0.035)); break;
      case 'jingle2': [2093, 2637, 2349, 2794, 2349].forEach((f, i) => this.bell(f, 0.22, 0.06, i * 0.04)); break;
      // 二郎's stance switch: the third eye shuts (a low drawn-in breath), then the new stance's voice
      case 'eyeShut': this.tone(330, 0.3, { type: 'triangle', vol: 0.1, to: 165 }); this.noise(0.18, { vol: 0.08, freq: 900, to: 300, q: 0.6 }); break;
      case 'stanceDao': this.bell(196, 1.0, 0.22); this.tone(98, 0.5, { vol: 0.16, to: 70 }); break;                // 劈山: a deep gong
      case 'stanceYing': this.tone(1760, 0.35, { type: 'triangle', vol: 0.1, to: 2400 }); this.tone(2200, 0.3, { type: 'triangle', vol: 0.07, to: 1500, delay: 0.12 }); this.noise(0.25, { vol: 0.08, freq: 3000, to: 900, q: 0.5 }); break;   // 化鷹: a hawk's cry + wing rush
      case 'stanceDan': this.tone(523, 0.2, { type: 'sawtooth', vol: 0.06, to: 392 }); this.tone(784, 0.25, { type: 'triangle', vol: 0.1, delay: 0.08 }); this.bark(0.2); break;   // 金彈: a twang + the hound
      case 'bark': this.bark(0); break;
      // 悟空: a phase change (the great bell answers), 一棒擎天 rising / slamming, 七十二變 puff
      case 'phase': this.bell(131, 2.4, 0.35); this.bell(196, 1.8, 0.18, 0.05); this.tone(65, 1.2, { vol: 0.2, to: 50 }); break;
      case 'pillarRise': this.tone(110, 1.0, { type: 'sawtooth', vol: 0.06, to: 440 }); this.noise(1.0, { vol: 0.06, freq: 300, to: 2400, q: 0.6 }); break;
      case 'pillarSlam': this.noise(0.5, { vol: 0.5, freq: 500, type: 'lowpass' }); this.tone(60, 0.6, { vol: 0.5, to: 30 }); this.bell(131, 1.6, 0.2, 0.05); break;
      case 'bian': this.noise(0.3, { vol: 0.14, freq: 1800, to: 500, q: 0.5 }); this.tone(880, 0.2, { type: 'triangle', vol: 0.08, to: 1320 }); break;
      case 'bellLand': this.bell(1760, 0.25, 0.08); break;
      case 'bellRing': this.bell(1397, 0.9, 0.2); this.bell(2093, 0.6, 0.1, 0.04); break;
      case 'mistStep': this.noise(0.22, { vol: 0.1, freq: 2600, to: 700, q: 0.5 }); this.tone(520, 0.18, { type: 'triangle', vol: 0.05, to: 780 }); break;
      case 'armor': this.tone(520, 0.12, { type: 'square', vol: 0.08 }); this.noise(0.06, { vol: 0.2, freq: 2500 }); break;
      case 'shock': this.tone(80, 0.35, { vol: 0.45, to: 35 }); this.noise(0.3, { vol: 0.3, freq: 500, type: 'lowpass', to: 120 }); break;
      case 'dodge': this.noise(0.14, { vol: 0.14, freq: 1500, to: 500, q: 0.7 }); break;
      case 'perfectDodge': this.tone(660, 0.4, { type: 'triangle', vol: 0.15, to: 330 }); break;
      case 'jump': this.tone(260, 0.07, { vol: 0.08, to: 420 }); break;
      case 'land': this.noise(0.05, { vol: 0.12, freq: 400, type: 'lowpass' }); break;
      case 'exhaust': this.tone(420, 0.3, { type: 'sawtooth', vol: 0.06, to: 180 }); break;
      case 'ko': this.bell(196, 2.6, 0.4); this.bell(294, 2.0, 0.2, 0.05); this.noise(0.3, { vol: 0.4, freq: 300, type: 'lowpass' }); break;
      case 'win': [523, 659, 784, 1046].forEach((f, i) => this.bell(f, 1.6, 0.18, 0.35 + i * 0.22)); break;
      case 'lose': [392, 330, 262].forEach((f, i) => this.bell(f, 1.4, 0.15, 0.3 + i * 0.3)); break;
      case 'start': this.bell(587, 1.2, 0.2); this.bell(880, 1.0, 0.12, 0.15); break;
      // 磐山: stone knock for the jab string, a low gong under the 崩岩 glow, a two-tone alarm + rumble for the unblockable 震地
      case 'knock': this.noise(0.05, { vol: 0.22, freq: 1400, q: 2 }); this.bell(660, 0.25, 0.08, 0.02); break;
      case 'gong': this.bell(262, 0.9, 0.2); this.tone(131, 0.5, { vol: 0.14, to: 120 }); break;
      case 'alarm':
        [0, 0.12].forEach((d) => this.tone(1046, 0.09, { type: 'square', vol: 0.06, delay: d }));
        this.noise(0.4, { vol: 0.16, freq: 220, type: 'lowpass', delay: 0.05 });
        break;
      // ending: each bell of the run rings in turn, rising
      case 'endBell': this.bell([523, 659, 784, 1046, 1175, 1318, 1568][arg] || 880, 2.0, 0.2); break;
      case 'ui': this.tone(700, 0.06, { type: 'triangle', vol: 0.12 }); break;
    }
  }
}
