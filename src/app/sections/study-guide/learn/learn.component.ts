import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LESSONS } from './learn-lessons';
import { BODMAS_LESSONS } from './bodmas-lessons';


@Component({
  selector: 'app-learn',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './learn.component.html',
  styleUrls: ['./learn.component.css']
})
export class LearnComponent implements OnInit {
  @Output() next = new EventEmitter<void>();       // "Next: explain it out loud"
  @Output() openTrial = new EventEmitter<void>();  // close demo + open Start Free
  @Output() exit = new EventEmitter<void>();       // resume prompt "Close"

  // Swap back to LESSONS here to show the old lessons again
  lessons: any[] = JSON.parse(JSON.stringify(BODMAS_LESSONS));

  exStage: 'lesson' | 'quiz' | 'next' | 'wrap' | 'done' = 'lesson';
  exSection = 0;
  exIndex = 0;
  exScore = 0;
  exPicked: number | null = null;
  exChecked: number[] = [];
  exSubmitted = false;
  exLog: { question: string; ok: boolean; explanation: string }[] = [];
  exReview = 0;
  exStreak = 0;
  showExResume = false;
  bodmasOpen = false;
  exSaved: {
    stage: 'lesson' | 'quiz'; section: number; index: number; score: number;
    log: { question: string; ok: boolean; explanation: string }[]
  } | null = null;

  confetti: { left: number; color: string; size: number; delay: number; duration: number }[] = [];
  private confettiTimer: any = null;

  private readonly EX_KEY = 'practice-demo-progress-v5';
  private readonly STREAK_KEY = 'practice-demo-streak-v1';
  soundOn = (() => {
    try { return localStorage.getItem('practice-demo-sound-v1') !== 'off'; } catch { return true; }
  })();
  private audioCtx: AudioContext | null = null;

  ngOnInit() {
    this.shuffleMulti();
    this.initPractice();   // shows "Welcome back" if saved progress exists
  }
  /* ---------- getters ---------- */
  get exAnswered(): boolean { return this.exSubmitted; }

  get exIsCorrect(): boolean {
    const q = this.exQuestion;
    if (q.multi) {
      return this.exChecked.length === q.answers.length &&
        q.answers.every((a: number) => this.exChecked.includes(a));
    }
    return this.exPicked === q.correct;
  }

  get hasExSelection(): boolean {
    return this.exSubmitted || (this.exQuestion.multi ? this.exChecked.length > 0 : this.exPicked !== null);
  }

  get exLesson() { return this.lessons[this.exSection]; }
  get exQuestion(): any { return this.exLesson.questions[this.exIndex]; }
  get exSectionTotal() { return this.exLesson.questions.length; }
  get exTotal() { return this.lessons.reduce((n, l) => n + l.questions.length, 0); }

  get exNextLabel(): string {
    if (this.exIndex < this.exSectionTotal - 1) return 'Next question';
    if (this.exSection < this.lessons.length - 1) return 'Finish ' + this.exLesson.name;
    return 'See my score';
  }

  get exXp(): number { return this.exScore * 10; }

  get exFinalMessage(): string {
    if (!this.exTotal) return '';
    const r = this.exScore / this.exTotal;
    if (r === 1) return 'You know the BODMAS rule really well.';
    if (r >= 0.6) return 'Read the lessons once more to get them all.';
    if (r > 0) return 'Read the lessons again and have another go.';
    return 'You did not get any right this time. Read the lessons again and try once more. You can do it.';
  }

  get exDoneIndex(): number {
    return this.exStage === 'wrap' ? this.exSection : this.exSection - 1;
  }
  get exDoneName(): string { return this.lessons[this.exDoneIndex]?.name ?? ''; }
  get exDoneSectionTotal(): number { return this.lessons[this.exDoneIndex]?.questions.length ?? 0; }

  get exDoneSectionScore(): number {
    const prev = this.exDoneIndex;
    if (prev < 0) return 0;
    const start = this.lessons.slice(0, prev).reduce((n, l) => n + l.questions.length, 0);
    const len = this.lessons[prev].questions.length;
    return this.exLog.slice(start, start + len).filter(l => l.ok).length;
  }

  get exDoneTier(): 'perfect' | 'good' | 'retry' {
    const total = this.exDoneSectionTotal;
    if (!total) return 'retry';
    const ratio = this.exDoneSectionScore / total;
    if (ratio === 1) return 'perfect';
    return ratio >= 0.6 ? 'good' : 'retry';
  }

  get exDoneHeadline(): string {
    const n = this.exDoneName;
    if (this.exDoneTier === 'perfect') return `${n} mastered`;
    return '';
  }

  get exDoneMessage(): string {
    if (this.exStage === 'wrap') return this.exDoneTier === 'perfect' ? 'You have finished all the lessons.' : '';
    return '';
  }

  get exWrong() { return this.exLog.filter(l => !l.ok); }
  get exPassed(): boolean { return this.exTotal > 0 && this.exScore / this.exTotal >= 0.7; }
  get exPerfect(): boolean { return this.exTotal > 0 && this.exScore === this.exTotal; }

  get exResumeWhere(): string {
    const s = this.exSaved;
    if (!s) return '';
    const name = this.lessons[s.section].name;
    return s.stage === 'lesson' ? `the ${name} lesson` : `${name}, question ${s.index + 1}`;
  }

  /* ---------- answering ---------- */
  toggleEx(i: number) {
    if (this.exSubmitted) return;
    this.exChecked = this.exChecked.includes(i)
      ? this.exChecked.filter(x => x !== i)
      : [...this.exChecked, i];
  }

  pickExOption(i: number) {
    if (this.exSubmitted) return;
    this.exPicked = i;
  }

  private commitEx() {
    if (this.exIsCorrect) this.exScore++;
    this.logEx(this.exIsCorrect);
  }

  private logEx(ok: boolean) {
    this.exLog.push({ question: this.exQuestion.question, ok, explanation: this.exQuestion.explanation });
  }

  submitEx() {
    if (this.exSubmitted || !this.hasExSelection) return;
    this.commitEx();
    this.exSubmitted = true;
    this.showExFeedback();
  }

  private showExFeedback() {
    setTimeout(() => {
      document.querySelector('.ex-fb')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  }

  prevReview() { if (this.exReview > 0) this.exReview--; }
  nextReview() { if (this.exReview < this.exWrong.length - 1) this.exReview++; }

  /* ---------- moving through the lessons ---------- */
  startExQuiz() {
    this.bodmasOpen = false;
    this.exStage = 'quiz';
    this.exIndex = 0;
    this.exPicked = null;
    this.exChecked = [];
    this.exSubmitted = false;
    this.saveEx();
  }

  nextExQuestion() {
    if (!this.exSubmitted) {
      if (!this.hasExSelection) return;
      this.commitEx();
    }

    if (this.exIndex < this.exSectionTotal - 1) {
      this.exIndex++;
    } else if (this.exSection < this.lessons.length - 1) {
      this.exSection++;
      this.exIndex = 0;
      this.exStage = 'next';
      this.touchStreak();
    } else {
      this.exStage = 'wrap';
      this.touchStreak();
    }
    setTimeout(() => document.querySelector('.sm-focus .cp-scroll')?.scrollTo({ top: 0 }));
    this.exPicked = null;
    this.exChecked = [];
    this.exSubmitted = false;
    this.saveEx();
  }

  startNextLesson() {
    this.exStage = 'lesson';
    this.saveEx();
  }

  showOverall() {
    this.exStage = 'done';
    this.saveEx();
    if (this.exPassed) this.celebrate();
  }

  resetExercise() {
    this.shuffleMulti();
    this.exStage = 'lesson';
    this.exSection = 0;
    this.exIndex = 0;
    this.exScore = 0;
    this.exLog = [];
    this.exReview = 0;
    this.exPicked = null;
    this.exChecked = [];
    this.exSubmitted = false;
  }

  private shuffleMulti() {
    const strip = (s: string) => s.replace(/^[A-G]\.\s+/, '');
    for (const lesson of this.lessons) {
      for (const q of lesson.questions) {
        if (!q.multi) continue;
        const items = q.options.map((text: string, i: number) => ({ text: strip(text), ok: q.answers.includes(i) }));
        for (let i = items.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [items[i], items[j]] = [items[j], items[i]];
        }
        q.options = items.map((o: any) => o.text);
        q.answers = items.map((o: any, i: number) => (o.ok ? i : -1)).filter((i: number) => i >= 0);
      }
    }
  }

  /* ---------- saved progress ---------- */
  private saveEx() {
    if (this.exStage === 'done' || this.exStage === 'wrap') { this.clearEx(); return; }
    if (this.exStage === 'lesson' && this.exSection === 0) return;
    try {
      localStorage.setItem(this.EX_KEY, JSON.stringify({
        stage: this.exStage === 'next' ? 'lesson' : this.exStage, section: this.exSection, index: this.exIndex,
        score: this.exScore, log: this.exLog
      }));
    } catch { }
  }

  private readEx() {
    try {
      const raw = localStorage.getItem(this.EX_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      const lesson = this.lessons[p.section];
      const valid = lesson && (p.stage === 'lesson' || p.stage === 'quiz') &&
        Number.isInteger(p.index) && p.index >= 0 && p.index < lesson.questions.length &&
        Number.isFinite(p.score) && Array.isArray(p.log);
      return valid ? p : null;
    } catch { return null; }
  }

  private clearEx() {
    try { localStorage.removeItem(this.EX_KEY); } catch { }
  }

  resumeExercise() {
    const s = this.exSaved;
    this.showExResume = false;
    if (!s) { return; }
    this.exStage = s.stage;
    this.exSection = s.section;
    this.exIndex = s.index;
    this.exScore = s.score;
    this.exLog = [...s.log];
    this.exPicked = null;
    this.exChecked = [];
    this.exSubmitted = false;
  }

  restartExercise() {
    this.clearEx();
    this.exSaved = null;
    this.showExResume = false;
    this.resetExercise();
  }

  closeExResume() {
    this.showExResume = false;
    this.exit.emit();
  }

  // The hero calls this when the learner opens the Learn tab
  initPractice() {
    const fresh = this.exStage === 'lesson' && this.exSection === 0 && this.exLog.length === 0;
    const saved = fresh ? this.readEx() : null;
    if (saved) {
      this.exSaved = saved;
      this.showExResume = true;
    }
  }

  /* ---------- streak ---------- */
  private pad(n: number): string { return n < 10 ? '0' + n : '' + n; }

  private dayKey(d: Date): string {
    return `${d.getFullYear()}-${this.pad(d.getMonth() + 1)}-${this.pad(d.getDate())}`;
  }

  private touchStreak() {
    const todayKey = this.dayKey(new Date());
    const y = new Date();
    y.setDate(y.getDate() - 1);
    const yesterdayKey = this.dayKey(y);

    let last = '';
    let count = 0;
    try {
      const raw = localStorage.getItem(this.STREAK_KEY);
      if (raw) { const p = JSON.parse(raw); last = p.last; count = Number(p.count) || 0; }
    } catch { }

    if (last === todayKey) { /* already counted today */ }
    else if (last === yesterdayKey) count++;
    else count = 1;
    if (count < 1) count = 1;

    this.exStreak = count;
    if (this.exStage === 'done' || this.exDoneTier === 'perfect') this.celebrate();
    try { localStorage.setItem(this.STREAK_KEY, JSON.stringify({ last: todayKey, count })); } catch { }
  }

  /* ---------- sound ---------- */
  private brass(freq: number, start: number, len: number, volume = 0.1) {
    if (volume > -1) return;   // fanfare notes switched off

    const ctx = this.audioCtx;
    if (!ctx) return;
    const t0 = ctx.currentTime + start;
    const gain = ctx.createGain();
    const soft = ctx.createGain();
    soft.gain.value = 0.25;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + len);
    const low = ctx.createOscillator();
    low.type = 'sine';
    low.frequency.value = freq;
    const high = ctx.createOscillator();
    high.type = 'triangle';
    high.frequency.value = freq * 2;
    low.connect(gain);
    high.connect(soft);
    soft.connect(gain);
    gain.connect(ctx.destination);
    [low, high].forEach(o => { o.start(t0); o.stop(t0 + len + 0.05); });
  }

  private sparkle(freq: number, start: number) {
    const ctx = this.audioCtx;
    if (!ctx) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.5, t0 + 0.15);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.06, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.25);
  }

  private clap(start: number, volume: number) {
    const ctx = this.audioCtx;
    if (!ctx) return;
    const t0 = ctx.currentTime + start;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 3);
    }
    const src = ctx.createBufferSource();
    const band = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = buf;
    band.type = 'bandpass';
    band.frequency.value = 1200 + Math.random() * 1800;
    band.Q.value = 0.8;
    gain.gain.value = volume;
    src.connect(band);
    band.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
  }

  private applause(start: number, seconds: number, claps: number) {
    for (let i = 0; i < claps; i++) {
      this.clap(start + Math.random() * seconds, 0.12 + Math.random() * 0.2);
    }
  }

  private playCelebration(big: boolean) {
    try {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx!.state === 'suspended') this.audioCtx!.resume();

      const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5;

      if (!big) {
        this.brass(C5, 0, 0.12);
        this.brass(E5, 0.13, 0.12);
        this.brass(G5, 0.26, 0.12);
        [C5, E5, G5, C6].forEach(f => this.brass(f, 0.4, 0.9, 0.08));
        [2093, 2637, 3136, 2349].forEach((f, i) => this.sparkle(f, 0.45 + i * 0.12));
        this.applause(0.5, 1.2, 25);
      } else {
        this.brass(G5 / 2, 0, 0.12);
        this.brass(C5, 0.13, 0.12);
        this.brass(E5, 0.26, 0.12);
        this.brass(G5, 0.39, 0.3);
        this.brass(E5, 0.75, 0.12);
        this.brass(G5, 0.88, 0.12);
        this.brass(C6, 1.01, 0.3);
        [C5, E5, G5, C6, 1318.5].forEach(f => this.brass(f, 1.4, 1.6, 0.07));
        for (let i = 0; i < 10; i++) {
          this.sparkle(1800 + Math.random() * 2200, 1.4 + i * 0.18);
        }
        this.applause(1.2, 3.2, 80);
      }
    } catch { /* sound blocked: the confetti still plays */ }
  }

  /* ---------- confetti ---------- */
  private celebrate() {
    const colors = ['#B08D57', '#D9C08A', '#0E1B33', '#2F4A7A', '#E8D9B5'];
    const count = this.exStage === 'done' ? 50 : 28;
    this.confetti = Array.from({ length: count }, () => ({
      left: Math.random() * 100,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 6 + Math.random() * 6,
      delay: Math.random() * 0.6,
      duration: 2 + Math.random() * 1.6
    }));
    clearTimeout(this.confettiTimer);
    this.confettiTimer = setTimeout(() => (this.confetti = []), 4500);
    if (this.soundOn && this.exStage === 'done') this.playCelebration(true);
  }
}