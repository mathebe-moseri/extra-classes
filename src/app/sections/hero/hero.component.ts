import { Component, AfterViewInit, OnInit, OnDestroy, HostListener, ViewChild, ElementRef, NgZone } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { JoinFormService } from '../../join-form.service';
import { ActivatedRoute, Router } from '@angular/router'; import { RevealDirective } from '../../shared/reveal.directive';
import { smoothScrollToId } from '../../shared/smooth-scroll';
import { NumberPatternsComponent } from '../topics/Mathematics/number-patterns/number-patterns.component';
import { HttpClientModule } from '@angular/common/http';
import { AuthService } from '../../auth.service';
import { QuizLauncherService } from '../../quiz-launcher.service';
import { MeasurementComponent } from '../topics/Mathematics/measurement/measurement.component';
import { AlgebraComponent } from '../topics/Mathematics/algebra/algebra.component';
import { QuizProgressService } from '../../quiz-progress.service';
import { LearnerAPiService } from '../../learner-api.service'; import { SoilDegradationComponent } from '../topics/Agriculture/soil-degradation/soil-degradation.component';
import { PhysicsComponent } from '../topics/Physical Sciences/physics/physics.component'; import { OralAssessmentComponent } from '../topics/Mathematics/oral-assessment/oral-assessment.component';
import { SepediLiteratureComponent } from '../topics/sepedi-literature/sepedi-literature.component';
import { WatchComponent } from '../study-guide/watch/watch.component';
import { LearnComponent } from '../study-guide/learn/learn.component';


// Stacked fraction: frac('O', 'H') shows O over H with a fraction bar
const frac = (top: string, bottom: string) =>
  `<span class="frac"><span>${top}</span><span>${bottom}</span></span>`;

// (a ÷ b) ÷ c and a ÷ (b ÷ c) as stacked fractions
const divLeft = (a: string, b: string, c: string) => frac(frac(a, b), c);
const divRight = (a: string, b: string, c: string) => frac(a, frac(b, c));

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, FormsModule, WatchComponent, LearnComponent],
  providers: [AuthService, LearnerAPiService],
  templateUrl: './hero.component.html',
  styleUrls: ['./hero.component.css']
})
export class HeroComponent implements OnInit, AfterViewInit, OnDestroy {

  /* ---------------- VIDEO CONTROL ---------------- */
  @ViewChild('applyVideo') applyVideo?: ElementRef<HTMLVideoElement>;
  private videoObserver?: IntersectionObserver;

  // Only one video may play at a time: when one starts, pause all the others
  private onAnyPlay = (e: Event) => {
    const playing = e.target;
    if (!(playing instanceof HTMLVideoElement)) return;
    document.querySelectorAll('video').forEach(v => {
      if (v !== playing && !v.paused) v.pause();
    });
  };

  private pauseAllVideos() {
    document.querySelectorAll('video').forEach(v => {
      if (!v.paused) v.pause();
    });
  }

  /* ---------------- QUIZ STATE ---------------- */
  showQuiz = false;
  showQuizCompletedPopup = false;
  showPartBreak = false;       // true while the "Part complete" card is showing
  userAnswer: number | null = null;
  feedback = '';
  isCorrect = false;
  answered = false;            // true once the learner has checked an answer
  get answersEnabled(): boolean { return this.auth.isLoggedIn(); }   // logged-in learners can see answers
  revealed = false;            // true once the learner has used Check answer on this question
  imageLoaded = false;
  quizCompleted = false;
  totalCorrect = 0;
  correctByPart: number[] = [0, 0, 0];   // correct answers per part
  selectedOption: number | null = null;

  /* ---------------- SAVED PROGRESS ---------------- */
  // v2: the question list changed, so old saved positions are ignored
  private readonly PROGRESS_KEY = 'trig-quiz-progress-v3';
  showResumePrompt = false;
  savedProgress: { index: number; totalCorrect: number; correctByPart: number[]; seed: number } | null = null;

  get savedQuestionNumber(): number {
    const i = Math.min(this.savedProgress?.index ?? 0, this.quizQuestions.length - 1);
    const n = this.quizQuestions.slice(0, i + 1).filter(q => q.type !== 'info').length;
    return Math.max(n, 1);
  }

  get savedPartName(): string {
    const q = this.quizQuestions[this.savedProgress?.index ?? 0];
    return q ? this.parts[q.part] : '';
  }

  private saveProgress(index: number) {
    if (this.singlePart !== null) return;   // one-topic quizzes are not resumable
    if (index <= 0) { this.clearProgress(); return; } try {
      localStorage.setItem(this.PROGRESS_KEY, JSON.stringify({
        index,
        totalCorrect: this.totalCorrect,
        correctByPart: this.correctByPart,
        seed: this.seed
      }));
    } catch { /* storage blocked: quiz still works, just can't resume */ }
  }

  private readProgress() {
    try {
      const raw = localStorage.getItem(this.PROGRESS_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw);
      const valid =
        Number.isInteger(p.index) && p.index > 0 && p.index <= this.quizQuestions.length &&
        Number.isFinite(p.totalCorrect) && Number.isInteger(p.seed) &&
        Array.isArray(p.correctByPart) && p.correctByPart.length === this.parts.length;
      return valid ? p : null;
    } catch { return null; }
  }

  private clearProgress() {
    try { localStorage.removeItem(this.PROGRESS_KEY); } catch { }
  }

  currentQuestionIndex = 0;
  currentQuestion: any;
  completedMessage = '';

  timeLeft = 0;
  timeTotal = 0;
  private timerId: any = null;

  ngOnDestroy() {
    this.stopTimer();
    this.videoObserver?.disconnect();
    document.removeEventListener('play', this.onAnyPlay, true);
  }

  private timeFor(q: any): number {
    if (q.time) return q.time;                         // manual override
    if (q.type === 'mcq') {
      const words = [q.text, ...q.options].join(' ').split(/\s+/).length;
      const secs = Math.min(35, Math.max(15, Math.round(8 + words * 0.6)));
      return secs + (q.image ? 5 : 0);                 // extra time to read a diagram
    }
    return 90;                                         // typed calculations
  }

  startTimer() {
    this.stopTimer();
    if (this.isInfoQuestion) return;                   // the definition is not timed
    this.timeTotal = this.timeFor(this.currentQuestion);
    this.timeLeft = this.timeTotal;
    this.timerId = setInterval(() => {
      this.timeLeft--;
      if (this.timeLeft <= 0) this.timeUp();
    }, 1000);
  }

  stopTimer() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  timeUp() {
    this.stopTimer();
    if (this.answered) return;
    this.answered = true;
    this.isCorrect = false;
    this.feedback = "⏰ Time's up! Tap Next to carry on.";
    this.logAnswer('No answer (time ran out)');
    this.saveProgress(this.currentQuestionIndex + 1);
  }

  copied = false;              // shows "Copied" on the account number button

  /* ---------------- TOPIC DROPDOWN ---------------- */
  /* ---------------- GRADE > SUBJECT > TOPIC ---------------- */
  grades = [8, 9, 10, 11, 12];
  comingSoonGrades = [8, 9, 11, 12];
  get isComingSoon(): boolean {
    return this.selectedGrade !== null && this.comingSoonGrades.includes(this.selectedGrade);
  }

  menuOpen = false;
  // CHANGE the grades: [...] on each line so they match where the topic belongs.
  // Keep the id values exactly as they are, the quiz buttons depend on them.
  catalogue = [
    { id: 'algebra', name: 'Algebra', subject: 'Mathematics', grades: [9, 10], icon: '🧮', desc: 'Grade 9 to 10: expressions, equations and graphs' },
    { id: 'patterns', name: 'Number patterns', subject: 'Mathematics', grades: [8, 9, 10, 11, 12], icon: '🔢', desc: 'Finding any term with Tn = a + (n − 1)d' },
    { id: 'measurement', name: 'Measurement', subject: 'Mathematics', grades: [8, 9, 10], icon: '📦', desc: 'Surface area and volume of solids' },
    { id: 'trig', name: 'Trigonometry', subject: 'Mathematics', grades: [9, 10], icon: '📐', desc: 'Triangles, their rules and SOH CAH TOA' },
    // { id: 'soil', name: 'Soil Degradation', subject: 'Agriculture', grades: [10, 11, 12], icon: '🌱', desc: 'Understanding soil degradation and its effects' },
    { id: 'oral', name: 'Oral assessment', subject: 'Mathematics', grades: [9, 10], icon: '🎤', desc: 'Answer questions out loud with the AI' },
    { id: 'sepedi', name: 'Sepedi Literature', subject: 'Mathematics', grades: [9, 10], icon: '📖', desc: 'Sepedi literature (temporary)' },
    { id: 'physics-motion', name: 'Motion in one dimension', subject: 'Physics', grades: [10], icon: '🚗', desc: 'Displacement, velocity, acceleration, graphs and free fall' },
    { id: 'physics-energy', name: 'Mechanical energy', subject: 'Physics', grades: [10], icon: '⚡', desc: 'Potential energy, kinetic energy and conservation' },
    { id: 'physics-em', name: 'Electromagnetic radiation', subject: 'Physics', grades: [10], icon: '📡', desc: 'Waves, the spectrum, uses and dangers' },
  ];

  selectedGrade: number | null = null;
  selectedSubject = '';
  scienceOptions = ['Physics', 'Chemistry'];
  selectedScienceBranch = '';
  gradeError = false;
  subjectError = false;

  // The subjects offered in the demo dropdown
  get subjectsForGrade(): string[] {
    if (this.selectedGrade === null) return [];
    return ['Mathematics', 'Physics', 'Chemistry'];
  }

  // Topics for the chosen grade AND subject (the dropdown in the HTML still uses "topics")
  get topics() {
    const g = this.selectedGrade;
    if (g === null || !this.selectedSubject) return [];
    return this.catalogue.filter(t => t.subject === this.selectedSubject && t.grades.includes(g));
  }



  selectGrade(g: number) {
    this.selectedGrade = g;
    this.gradeError = false;
    this.subjectError = false;
    this.selectedSubject = '';
    this.subjectOpen = false;
    this.selectedTopic = '';
    this.topicOpen = false;
    this.topicError = false;
    // If the grade has only one subject, pick it for them
    const subs = this.subjectsForGrade;
    if (subs.length === 1 && !this.isComingSoon) this.selectedSubject = subs[0];
  }

  selectSubject(s: string) {
    this.selectedSubject = s;
    this.subjectOpen = false;
    this.subjectError = false;
    this.selectedTopic = '';
    this.topicOpen = false;
    this.topicError = false;
  }
  selectedTopic = '';
  topicOpen = false;   // true while the topic list is showing
  subjectOpen = false; // true while the subject list is showing
  topicError = false;  // true when "Test your knowledge" is pressed with no topic chosen

  get selectedTopicName(): string {
    return this.topics.find(t => t.id === this.selectedTopic)?.name ?? '';
  }

  get selectedTopicIcon(): string {
    return this.topics.find(t => t.id === this.selectedTopic)?.icon ?? '';
  }

  selectTopic(id: string) {
    this.selectedTopic = id;
    this.topicOpen = false;
    this.topicError = false;
  }
  showNumberPatterns = false;  // will open the new Number Patterns component (step 2)
  showMeasurement = false;
  showAlgebra = false;
  showSoilDegradation = false;
  showPhysics = false;
  showOral = false;
  showSepedi = false;
  physicsTopic = 'all';   // which Physics topic the learner picked

  startTopicQuiz() {
    if (this.selectedGrade === null) {
      this.gradeError = true;
      return;
    }
    if (this.isComingSoon) return;
    if (!this.selectedSubject) {
      this.subjectError = true;
      this.subjectOpen = true;
      return;
    }
    if (!this.selectedTopic) {
      this.topicError = true;
      this.topicOpen = true;
      return;
    }
    this.pauseAllVideos();
    if (this.selectedTopic === 'patterns') {
      this.showNumberPatterns = true;
      return;
    }
    if (this.selectedTopic === 'measurement') {
      this.showMeasurement = true;
      return;
    }
    if (this.selectedTopic === 'algebra') {
      this.showAlgebra = true;
      return;
    }
    if (this.selectedTopic === 'soil') {
      this.showSoilDegradation = true;
      return;
    }
    if (this.selectedTopic.startsWith('physics')) {
      this.physicsTopic = this.selectedTopic === 'physics' ? 'all' : this.selectedTopic.replace('physics-', '');
      this.showPhysics = true;
      return;
    }
    if (this.selectedTopic === 'oral') {
      this.showOral = true;
      return;
    }
    if (this.selectedTopic === 'sepedi') {
      this.showSepedi = true;
      return;
    }
    this.openQuiz();           // trigonometry: your existing quiz
  }

  constructor(private joinForm: JoinFormService, private auth: AuthService,
    private route: ActivatedRoute, private router: Router,
    private launcher: QuizLauncherService, private progress: QuizProgressService,
    private learnerApi: LearnerAPiService, private zone: NgZone) { }
  ngOnInit() {
    this.shuffleMulti();
    this.joinForm.testimonialsRequested$.subscribe(() => this.openTestimonials());

    // Make sure progress is saved under this learner, even if they skip the dashboard
    if (this.auth.isLoggedIn()) {
      this.auth.me().subscribe({
        next: p => { this.progress.setOwner(p.email); this.progress.pull().subscribe({ error: () => { } }); },
        error: () => { }
      });
    }

    // Opened from the dashboard Start buttons
    const pending = this.launcher.take();
    if (pending) { this.fromDashboard = true; this.launch(pending); }

    // Coming back from the Community page: open the popup they asked for
    this.route.queryParamMap.subscribe(p => {
      const wantsJoin = p.get('join');
      const wantsLogin = p.get('login'); const wantsContact = p.get('contact');
      if (!wantsJoin && !wantsLogin && !wantsContact) return;
      this.router.navigate([], { queryParams: { join: null, login: null, contact: null }, queryParamsHandling: 'merge', replaceUrl: true });
      if (wantsJoin) this.openJoin(); else if (wantsContact) this.openContact('whatsapp'); else this.openLogin();
    });

    // Still works for /?quiz=types typed in the address bar
    this.route.queryParamMap.subscribe(p => {
      const q = p.get('quiz');
      if (!q) return;
      this.router.navigate([], { queryParams: { quiz: null }, queryParamsHandling: 'merge', replaceUrl: true });
      this.launch(q);
    });
  }

  /* ---------------- OPENED FROM THE DASHBOARD ---------------- */
  singlePart: number | null = null;   // set when a learner starts one topic only

  fromDashboard = false;   // true when the quiz was opened from the dashboard

  returnIfFromDashboard() {
    if (this.fromDashboard) {
      this.fromDashboard = false;
      this.goDashboard();
    }
  }

  private launch(quiz: string) {
    this.pauseAllVideos();
    switch (quiz) {
      case 'patterns': this.showNumberPatterns = true; break;
      case 'measurement': this.showMeasurement = true; break;
      case 'algebra': this.showAlgebra = true; break;
      case 'oral': this.showOral = true; break;
      case 'parts': this.startPart(0); break;
      case 'types': this.startPart(1); break;
      case 'rules': this.startPart(2); break;
      default: this.openQuiz();   // 'all', 'trig', 'compare'
    }
  }

  // Quiz with only one part's questions
  startPart(p: number) {
    this.showResumePrompt = false;
    this.showPartBreak = false;
    this.singlePart = p;
    this.totalCorrect = 0;
    this.correctByPart = this.parts.map(() => 0);
    this.answerLog = [];
    this.showReview = false;
    this.seed = Math.floor(Math.random() * 2147483647);
    this.buildQuestions(this.seed);
    this.quizQuestions = this.quizQuestions.filter(q => q.part === p);
    this.currentQuestionIndex = 0;
    this.loadQuestion();
    this.showQuiz = true;
  }

  // parts that have questions in the current quiz (hides empty parts on the results screen)
  get visibleParts() { return this.partStats.filter(p => p.total > 0); }

  goDashboard() { this.router.navigate(['/dashboard']); }

  // Set to true when the database is back and registrations reopen
  registrationsOpen = true; showClosedNotice = false;

  /* ---------------- ONE-ON-ONE BOOKING ---------------- */

  showBooking = false;
  bookingSent = false;
  bookingError = '';
  bookingName = '';
  bookingWhatsapp = '';
  bookingSending = false; bookingGrade = '';
  bookingSubject = '';
  bookingTopic = ''; bookingDate = '';
  bookingTime = '';
  bookingPay: '' | 'eft' | 'online' = '';
  readonly bookingGrades = [8, 9, 10, 11, 12];
  readonly bookingSubjects = ['Mathematics', 'Physics', 'Chemistry'];

  // menuOpen = false;

  private pad(n: number): string { return n < 10 ? '0' + n : '' + n; }

  // Earliest date a learner can pick: tomorrow
  get bookingMinDate(): string {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return `${d.getFullYear()}-${this.pad(d.getMonth() + 1)}-${this.pad(d.getDate())}`;
  }

  private get bookingDateObj(): Date | null {
    if (!this.bookingDate) return null;
    const [y, m, d] = this.bookingDate.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  get bookingIsWeekend(): boolean {
    const day = this.bookingDateObj?.getDay();
    return day === 0 || day === 6;
  }

  // Mon to Fri 18h00 - 22h00, weekends 14h00 - 17h00 (start times, 1 hour each)
  get bookingSlots(): string[] {
    if (!this.bookingDate) return [];
    return this.bookingIsWeekend ? ['14:00', '15:00', '16:00'] : ['18:00', '19:00', '20:00', '21:00'];
  }

  get bookingPrice(): number { return this.bookingIsWeekend ? 100 : 80; }

  get bookingDateLabel(): string {
    return this.bookingDateObj?.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' }) ?? '';
  }

  openBooking() {
    this.pauseAllVideos();
    this.bookingSent = false;
    this.bookingError = '';
    this.showBooking = true;
    this.calendarOpen = false;
    this.initCalendar();
  }

  closeBooking() { this.showBooking = false; }

  /* ---------------- BOOKING CALENDAR ---------------- */
  calendarOpen = false;
  calMonth = new Date();
  calCells: ({ day: number; iso: string; disabled: boolean; weekend: boolean } | null)[] = [];
  readonly weekdays = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

  get calTitle(): string {
    return this.calMonth.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' });
  }

  get calCanPrev(): boolean {
    const [y, m] = this.bookingMinDate.split('-').map(Number);
    return this.calMonth.getFullYear() * 12 + this.calMonth.getMonth() > y * 12 + (m - 1);
  }

  get calCanNext(): boolean {
    const [y, m] = this.bookingMinDate.split('-').map(Number);
    return this.calMonth.getFullYear() * 12 + this.calMonth.getMonth() < y * 12 + (m - 1) + 3;
  }

  trackCell(_i: number, c: { iso: string } | null) { return c ? c.iso : _i; }

  initCalendar() {
    const base = this.bookingDate || this.bookingMinDate;
    const [y, m] = base.split('-').map(Number);
    this.calMonth = new Date(y, m - 1, 1);
    this.buildCalendar();
  }

  private buildCalendar() {
    const y = this.calMonth.getFullYear();
    const m = this.calMonth.getMonth();
    const lead = (new Date(y, m, 1).getDay() + 6) % 7;   // week starts on Monday
    const count = new Date(y, m + 1, 0).getDate();
    const cells: ({ day: number; iso: string; disabled: boolean; weekend: boolean } | null)[] = [];
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= count; d++) {
      const iso = `${y}-${this.pad(m + 1)}-${this.pad(d)}`;
      const dow = new Date(y, m, d).getDay();
      cells.push({ day: d, iso, disabled: iso < this.bookingMinDate, weekend: dow === 0 || dow === 6 });
    }
    this.calCells = cells;
  }

  prevMonth() {
    if (!this.calCanPrev) return;
    this.calMonth = new Date(this.calMonth.getFullYear(), this.calMonth.getMonth() - 1, 1);
    this.buildCalendar();
  }

  nextMonth() {
    if (!this.calCanNext) return;
    this.calMonth = new Date(this.calMonth.getFullYear(), this.calMonth.getMonth() + 1, 1);
    this.buildCalendar();
  }

  pickDate(iso: string) {
    this.onBookingDate(iso);
    this.calendarOpen = false;
  }

  onBookingDate(value: string) {
    this.bookingDate = value;
    this.bookingTime = '';   // the slots change with the day, so start again
    this.bookingError = '';
  }

  submitBooking() {
    if (this.bookingSending) return;
    if (!this.bookingName.trim() || this.bookingWhatsapp.replace(/\D/g, '').length < 10 ||
      !this.bookingGrade || !this.bookingSubject ||
      !this.bookingTopic.trim() || !this.bookingDate || !this.bookingTime || !this.bookingPay) {
      this.bookingError = 'Please complete every step, including a valid WhatsApp number.';
      return;
    }
    this.bookingSending = true;
    this.bookingError = '';

    const message = [
      'NEW ONE-ON-ONE BOOKING REQUEST',
      '',
      `Learner: ${this.bookingName.trim()}`,
      `WhatsApp: ${this.bookingWhatsapp.trim()}`,
      `Grade: ${this.bookingGrade}`,
      `Subject: ${this.bookingSubject}`,
      `Topic: ${this.bookingTopic.trim()}`,
      `Date: ${this.bookingDateLabel}`,
      `Time: ${this.bookingTime} (1 hour)`,
      `Price: R${this.bookingPrice}`,
      `Payment: ${this.bookingPay === 'eft' ? 'Bank transfer (EFT)' : 'Online payment'}`
    ].join('\n');

    this.learnerApi.sendContactEmail({
      email: 'mathebemoseri@gmail.com',
      message
    }).subscribe({
      next: () => {
        this.bookingSending = false;
        this.bookingSent = true;
      },
      error: () => {
        this.bookingSending = false;
        this.bookingError = 'Could not send your request. Please check your connection and try again.';
      }
    });
  }
  openJoin() {
    if (!this.registrationsOpen) {
      this.showClosedNotice = true;   // registrations closed: show the popup
      return;
    }
    this.joinError = '';
    if (this.demoGrade && this.join.grade === null) this.join.grade = this.demoGrade;
    this.joinOpen = true;
  }

  closeClosedNotice() {
    this.showClosedNotice = false;
  }

  /* ---------------- START FREE POPUP ---------------- */
  joinOpen = false;
  joinSubmitting = false;
  joinError = '';
  joinGrades = [7, 8, 9, 10, 11, 12];   // separate from `grades`, which the demo dropdown uses
  joinSubjects = ['Mathematics', 'Physics', 'Chemistry'];
  join = { firstName: '', surname: '', grade: null as number | null, subject: '', school: '', email: '', cell: '' };
  joinDone = false;   // true after a successful sign-up
  /* ---------------- COMMUNITY POPUP: written reviews ---------------- */
  stars = [1, 2, 3, 4, 5];

  // IMPORTANT: replace these samples with real reviews (with permission).
  communityReviews = [
    {
      name: 'Letsoalo Oratile.', role: 'Grade 10 learner', stars: 3, note: '', bg: '#dbeafe', skin: '#8d5a3b', hair: '#1f1a17', shirt: '#1e3a8a',
      text: 'The lessons are short and easy to follow. When I get stuck, I can pause and watch the step again until it makes sense.'
    },
    // {
    //   name: 'Thandi N.', role: 'Parent', stars: 0, note: 'Using Ithute for 3 months', bg: '#fde7c8', skin: '#6b4226', hair: '#1f1a17', shirt: '#be185d',
    //   text: 'My daughter now does her maths practice on her own after school. I like that it follows what she is taught in class.'
    // },
    // {
    //   name: 'Kabelo S.', role: 'Grade 12 learner', stars: 4, note: '', bg: '#dcfce7', skin: '#a9714b', hair: '#2b211b', shirt: '#0a6fc2',
    //   text: 'I use it to revise before tests. The quizzes show me which topics I still need to work on.'
    // },
    // {
    //   name: 'Sipho D.', role: 'Parent', stars: 0, note: 'Started with the free trial', bg: '#e0e7ff', skin: '#7a4a2e', hair: '#1f1a17', shirt: '#334155',
    //   text: 'The free trial let us try it first with no card, and it is much more affordable than extra classes for us.'
    // },
    // {
    //   name: 'Naledi P.', role: 'Grade 9 learner', stars: 5, note: '', bg: '#fce7f3', skin: '#9c6644', hair: '#1f1a17', shirt: '#7c3aed',
    //   text: 'Algebra used to scare me. Going one step at a time helped me stop panicking and start understanding.'
    // },
    // {
    //   name: 'Tebogo R.', role: 'Grade 11 learner', stars: 0, note: 'Using Ithute for 6 weeks', bg: '#fef3c7', skin: '#b07a52', hair: '#2b211b', shirt: '#15803d',
    //   text: 'I can learn on my phone at any time, even at home in the evenings, which works well for me.'
    // },
  ];
  initials(name: string): string {
    return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }

  /* ---------------- CONTACT US POPUP ---------------- */
  contactOpen = false;
  contactSending = false;
  contactSent = false;
  contactError = '';
  contact: { name: string; method: 'whatsapp' | 'email'; whatsapp: string; email: string; message: string } =
    { name: '', method: 'whatsapp', whatsapp: '', email: '', message: '' };

  setContactMethod(m: 'whatsapp' | 'email') {
    this.contact.method = m;
    this.contactError = '';
  }

  closeContact() {
    this.contactOpen = false;
  }

  submitContact() {
    if (this.contactSending) return;
    const c = this.contact;

    if (!c.name.trim()) { this.contactError = 'Please enter your name.'; return; }
    if (c.method === 'whatsapp' && c.whatsapp.replace(/\D/g, '').length < 10) {
      this.contactError = 'Please enter a valid WhatsApp number.'; return;
    }
    if (c.method === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email.trim())) {
      this.contactError = 'Please enter a valid email address.'; return;
    }
    if (c.message.trim().length < 5) { this.contactError = 'Please type your message.'; return; }

    this.contactError = '';
    this.contactSending = true;

    const message = [
      'NEW MESSAGE FROM THE WEBSITE',
      '',
      `Name: ${c.name.trim()}`,
      `Reply by: ${c.method === 'whatsapp' ? 'WhatsApp' : 'Email'}`,
      c.method === 'whatsapp' ? `WhatsApp: ${c.whatsapp.trim()}` : `Email: ${c.email.trim()}`,
      '',
      'Message:',
      c.message.trim()
    ].join('\n');

    this.learnerApi.sendContactEmail({
      email: 'mathebemoseri@gmail.com',
      message
    }).subscribe({
      next: () => { this.contactSending = false; this.contactSent = true; },
      error: () => {
        this.contactSending = false;
        this.contactError = 'Could not send your message. Please check your connection and try again.';
      }
    });
  }

  /* ---------------- LOGIN POPUP ---------------- */
  loginOpen = false;
  loginSubmitting = false;
  loginError = '';
  showLoginPw = false;
  login = { email: '', password: '' };

  closeLogin() {
    this.loginOpen = false;
    this.showLoginPw = false;
    this.showChangePw = false;
    this.newPw = '';
    this.confirmPw = '';
    this.changeError = '';
  }

  showChangePw = false;
  newPw = '';
  confirmPw = '';
  changeError = '';
  changeBusy = false;

  submitNewPassword() {
    if (this.changeBusy) return;
    this.changeError = '';
    if (this.newPw.length < 8) {
      this.changeError = 'Your password must be at least 8 characters.';
      return;
    }
    if (this.newPw !== this.confirmPw) {
      this.changeError = 'The two passwords do not match.';
      return;
    }
    this.changeBusy = true;
    this.auth.changePassword(this.newPw).subscribe({
      next: () => {
        this.changeBusy = false;
        this.closeLogin();
        this.goDashboard();
      },
      error: () => {
        this.changeBusy = false;
        this.changeError = 'We could not save your password. Please try again.';
      }
    });
  }

  submitLogin(form: any) {
    if (this.loginSubmitting) return;
    if (form.invalid) {
      this.loginError = 'Please enter your email and password.';
      return;
    }
    this.loginError = '';
    this.loginSubmitting = true;

    this.auth.login(this.login.email.trim(), this.login.password).subscribe({
      next: (res: any) => {
        this.loginSubmitting = false;
        this.login.password = '';
        if (res?.mustChangePassword) {
          this.showChangePw = true;
          return;
        }
        this.loginOpen = false;
        this.goDashboard();
      },
      error: (err) => {
        this.loginSubmitting = false;
        this.loginError = err?.error?.message || 'Wrong email or password. Please try again.';
      }
    });
  }

  closeJoin() {
    this.joinOpen = false;
    this.joinDone = false;
  }

  submitJoin(form: any) {
    if (this.joinSubmitting) return;
    if (form.invalid) {
      this.joinError = 'Please fill in all the fields with a valid email.';
      return;
    }
    this.joinError = '';
    this.joinSubmitting = true;

    if (this.join.cell.trim() && this.join.cell.replace(/\D/g, '').length < 10) {
      this.joinError = 'Please enter a valid cellphone number, or leave it blank.';
      this.joinSubmitting = false;
      return;
    }

    this.learnerApi.addLearner({
      LearnerFirstName: this.join.firstName.trim(),
      LearnerSurname: this.join.surname.trim(),
      Grade: String(this.join.grade),
      Email: this.join.email.trim(),
      SchoolName: this.join.school.trim(),
      ParentFullName: '',
      ParentCell: '',
      LearnerCell: this.join.cell.trim()
    }).subscribe({
      next: (res: any) => {
        this.joinSubmitting = false;
        if (!res?.success) {
          this.joinError = res?.message || 'We could not sign you up. Please try again.';
          return;
        }
        this.joinDone = true;
        this.join = { firstName: '', surname: '', grade: null, subject: '', school: '', email: '', cell: '' };
      },
      error: () => {
        this.joinSubmitting = false;
        this.joinError = 'We could not sign you up. Check your internet connection and try again.';
      }
    });
  }

  openLogin() {
    this.loginError = '';
    this.login = { email: '', password: '' };
    this.joinOpen = false;
    this.loginOpen = true;
  }

  scrollToApply() {
    smoothScrollToId('apply-video', 'center');
  }

  openContact(type: 'whatsapp' | 'email') {
    this.contact = { name: '', method: type, whatsapp: '', email: '', message: '' };
    this.contactError = '';
    this.contactSent = false;
    this.contactSending = false;
    this.contactOpen = true;
  }

  scrollToAbout() {
    const el = document.getElementById('about-us');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async copyAccount() {
    try {
      await navigator.clipboard.writeText('9388305991');
      this.copied = true;
      setTimeout(() => (this.copied = false), 2000);
    } catch {
      /* clipboard blocked: the number is still on screen to copy by hand */
    }
  }

  // Tapping anywhere outside the topic picker closes its list
  @HostListener('document:click', ['$event'])
  onDocumentClick(e: Event) {
    const el = e.target as HTMLElement;
    if (this.topicOpen && !el.closest('#topic-picker')) this.topicOpen = false;
    if (this.subjectOpen && !el.closest('#subject-picker')) this.subjectOpen = false;
  }

  // Escape closes whichever popup is open
  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.menuOpen) { this.menuOpen = false; return; }
    if (this.contactOpen) this.closeContact();
    else if (this.loginOpen) this.closeLogin(); else if (this.joinOpen) this.closeJoin(); else if (this.showBooking) this.closeBooking();
    else if (this.subjectOpen) this.subjectOpen = false; else if (this.topicOpen) this.topicOpen = false; else if (this.showClosedNotice) this.closeClosedNotice();
    else if (this.showResumePrompt) this.closeResumePrompt();
    else if (this.showQuizCompletedPopup) this.closeQuizCompletedPopup();
    else if (this.showNumberPatterns) this.showNumberPatterns = false;
    else if (this.showMeasurement) this.showMeasurement = false;
    else if (this.showAlgebra) this.showAlgebra = false;
    else if (this.showPhysics) this.showPhysics = false;
    else if (this.showSepedi) this.showSepedi = false;
    else if (this.showTestimonials) this.closeTestimonials();
  }

  /* ---------------- QUIZ CONTENT ---------------- */

  // The parts of "Introduction to Trigonometry"
  parts: string[] = ['The parts of a triangle', 'Types of triangles', 'Rules of a triangle'];

  /* ===== PART 1: THE PARTS OF A TRIANGLE ===== */
  private partOneQuestions: any[] = [
    /* ---------- LEARN: what is a triangle? ---------- */
    {
      type: 'info',
      text: 'What is a triangle?',
      answer: 'A triangle is a closed shape with three straight sides, three vertices (corners), three angles and the space inside it is called its area.',
      image: '/images/triangle-labelled.svg'
    },

    /* ---------- UNDERSTAND THE DEFINITION ---------- */
    {
      type: 'mcq',
      text: 'How many straight sides does a triangle have?',
      options: ['2', '3', '4', 'It depends on the triangle'],
      correct: 1,
      explanation: 'Every triangle has exactly 3 straight sides. "Tri" means three!'
    },
    {
      type: 'mcq',
      text: 'What is the maths word for a corner?',
      options: ['Side', 'Area', 'Vertex', 'Degree'],
      correct: 2,
      explanation: 'A corner is called a vertex. More than one are called vertices.'
    },
    {
      type: 'mcq',
      text: 'Your friend draws 3 straight lines, but leaves a gap at one corner. Is it a triangle?',
      options: [
        'Yes, any 3 lines make a triangle',
        'Yes, as long as it has 3 corners',
        'Only if all the lines are equal',
        'No, a triangle must be a closed shape'
      ],
      correct: 3,
      explanation: 'A triangle is a closed shape, so all three sides must join up with no gaps.'
    },

    /* ---------- NAME THE PARTS (triangle ABC) ---------- */
    {
      type: 'mcq',
      text: 'Which of the following lists the vertices of triangle ABC?',
      options: ['AB, AC and BC', '1, 2 and 3', 'A, B and C', 'Angle, side and area'],
      correct: 2,
      explanation: 'The vertices (corners) of triangle ABC are the points A, B and C.',
      image: '/images/triangle-abc.svg'
    },
    {
      type: 'mcq',
      text: 'Which of these is a vertex of triangle ABC?',
      options: ['The line BC', 'The shaded space inside', 'Point C', 'The total of 180°'],
      correct: 2,
      explanation: 'Point C is a corner, so it is a vertex.',
      image: '/images/triangle-abc.svg'
    },
    {
      type: 'mcq',
      text: 'Which of these is a side of triangle ABC?',
      options: ['Point A', 'Line AB', 'The shaded space inside', 'The angle at C'],
      correct: 1,
      explanation: 'Line AB is a straight line joining two vertices, so it is a side.',
      image: '/images/triangle-abc.svg'
    },
    {
      type: 'mcq',
      text: 'Sides AB and AC meet at which vertex?',
      options: ['Vertex B', 'Vertex C', 'Vertex A', 'They never meet'],
      correct: 2,
      explanation: 'Both sides start at A, so that is where they meet.',
      image: '/images/triangle-abc.svg'
    },

    /* ---------- SPOT THE PART ---------- */
    {
      type: 'mcq',
      text: 'One side is glowing orange. Which side is it?',
      options: ['Side AB', 'Side AC', 'Side BC', 'Vertex B'],
      correct: 2,
      explanation: 'The orange line runs along the bottom, between B and C. That is side BC.',
      image: '/images/highlight-side.svg'
    },
    {
      type: 'mcq',
      text: 'A red dot is glowing on one corner. Which vertex is it?',
      options: ['Vertex A', 'Vertex B', 'Vertex C', 'It is a side'],
      correct: 1,
      explanation: 'The red dot is on the bottom-left corner, which is labelled B.',
      image: '/images/highlight-vertex.svg'
    },
    {
      type: 'mcq',
      text: 'What part of the triangle is the orange slice at corner B?',
      options: ['A side', 'The area', 'A vertex', 'An angle'],
      correct: 3,
      explanation: 'The orange slice shows the opening between two sides at a vertex. That is an angle (∠B).',
      image: '/images/highlight-angle.svg'
    },
    {
      type: 'mcq',
      text: 'The whole inside of this triangle is coloured in dark blue. What is that called?',
      options: ['Vertex', 'Area', 'Side', 'Angle'],
      correct: 1,
      explanation: 'The space inside a closed shape is its area.',
      image: '/images/highlight-area.svg'
    },

    /* ---------- AREA AND ANGLES ---------- */
    {
      type: 'mcq',
      text: 'What does the area of a triangle tell us?',
      options: [
        'How many corners it has',
        'How far it is around the outside edge',
        'How much space is inside it',
        'How wide its angles are'
      ],
      correct: 2,
      explanation: 'Area is the amount of space inside the shape.'
    },
    {
      type: 'mcq',
      text: 'Which unit do we use to measure area?',
      options: ['cm', 'kg', '°', 'cm²'],
      correct: 3,
      explanation: 'Area is measured in square units, like cm² or m².'
    },
    {
      type: 'mcq',
      text: 'Angles are measured in...',
      options: ['Square centimetres (cm²)', 'Kilograms (kg)', 'Degrees (°)', 'Litres (ℓ)'],
      correct: 2,
      explanation: 'We measure angles in degrees, written with the ° symbol.'
    },

    /* ---------- CHALLENGE ---------- */
    {
      type: 'mcq',
      text: 'Which sentence about a triangle is TRUE?',
      options: [
        'A triangle has 3 sides, 4 vertices and 3 angles',
        'A triangle has 4 sides, 3 vertices and 3 angles',
        'A triangle has 3 sides, 3 vertices and 1 angle',
        'A triangle has 3 sides, 3 vertices and 3 angles'
      ],
      correct: 3,
      explanation: 'Three sides, three vertices and three angles. You know your triangles!'
    },
  ];

  /* ===== PART 2: TYPES OF TRIANGLES ===== */
  private partTwoQuestions: any[] = [
    {
      type: 'info',
      text: 'Types of triangles',
      pageLabel: 'Type',
      rules: [
        {
          title: 'Equilateral',
          text: 'All 3 sides are equal, so all 3 angles are equal too: 60° each.',
          image: '/images/type-equilateral.svg',
          fun: ''
        },
        {
          title: 'Isosceles',
          text: 'Exactly 2 sides are equal, and the 2 angles opposite them are equal.',
          image: '/images/type-isosceles.svg',
          fun: ''
        },
        {
          title: 'Scalene',
          text: 'All 3 sides are different lengths, and all 3 angles are different.',
          image: '/images/type-scalene.svg',
          fun: ''
        },
        {
          title: 'Acute',
          text: 'All 3 angles are less than 90°.',
          image: '/images/type-acute.svg',
          fun: ''
        },
        {
          title: 'Right-angled',
          text: 'One angle is exactly 90°. The side opposite it is the hypotenuse.',
          image: '/images/type-right.svg',
          fun: ''
        },
        {
          title: 'Obtuse',
          text: 'One angle is bigger than 90°. The other two must be small.',
          image: '/images/type-obtuse.svg',
          fun: ''
        },
      ]
    },

    {
      type: 'mcq',
      text: 'A triangle has sides of 5 cm, 5 cm and 8 cm. What type is it?',
      image: '/images/p2-sides-5-5-8.svg',
      options: ['Equilateral', 'Isosceles', 'Scalene', 'Right-angled'],
      correct: 1,
      explanation: 'Exactly two sides are equal, so it is isosceles.'
    },
    {
      type: 'mcq',
      text: 'A triangle has angles of 30°, 40° and 110°. What type is it?',
      image: '/images/p2-angles-30-40-110.svg',
      options: ['Acute', 'Right-angled', 'Obtuse', 'Equilateral'],
      correct: 2,
      explanation: '110° is bigger than 90°, so the triangle is obtuse.'
    },
    {
      type: 'mcq',
      text: 'One angle of a triangle is 90°. What do the other two angles add up to?',
      image: '/images/p2-right-angle-others.svg',
      options: ['45°', '90°', '120°', '180°'],
      correct: 1,
      explanation: '180° − 90° = 90°. The other two angles share the remaining 90°.'
    },
    {
      type: 'mcq',
      text: 'A triangle has three different side lengths. What type is it?',
      options: ['Equilateral', 'Isosceles', 'Scalene', 'Acute'],
      correct: 2,
      explanation: 'A scalene triangle has no equal sides.'
    },

    /* ---------- EQUAL SIDES, EQUAL ANGLES ---------- */
    {
      type: 'calc',
      time: 60,
      text: 'An isosceles triangle has a top angle of 40°. What is each base angle? (in degrees)',
      image: '/images/p2-isosceles-top.svg',
      answer: 70
    },
    {
      type: 'mcq',
      text: 'A triangle has two angles of 50° each. What must be true?',
      options: [
        'It has two equal sides (it is isosceles)',
        'It has three equal sides',
        'All three sides are different',
        'It must have a right angle'
      ],
      correct: 0,
      explanation: 'Equal angles mean equal opposite sides. The third angle is 80°, so it is isosceles but not equilateral.'
    },
    {
      type: 'mcq',
      text: 'Each angle of an equilateral triangle is...',
      options: ['30°', '45°', '60°', '90°'],
      correct: 2,
      explanation: `Three equal angles that add up to 180° gives ${frac('180°', '3')} = 60° each.`
    },
  ];
  /* ===== PART 3: RULES OF A TRIANGLE ===== */
  private partThreeQuestions: any[] = [
    /* ---------- LEARN: the rules (12 rule pages) ---------- */
    {
      type: 'info',
      text: 'The rules of a triangle',
      rules: [
        {
          title: 'Angles',
          text: 'Interior angles of a triangle always adds up to 180°.',
          image: '/images/rule-angles.svg',
          fun: '',
          extra: {
            title: 'Straight line',
            text: 'Angles that sit together on a straight line adds up to 180°.',
            image: '/images/rule-angles-line.svg',
            fun: ''
          }
        },
        {
          title: 'Exterior angle',
          text: 'An exterior (outside) angle equals the two inside angles it is NOT next to.',
          image: '/images/rule-exterior.svg',
          fun: '',
          extra: {
            title: 'Exterior angles',
            text: 'The three exterior angles, one at each corner, adds up to 360°.',
            image: '/images/rule-exterior-sum.svg',
            fun: ''
          }
        },
        {
          title: 'Sides',
          text: 'Any two sides added together are longer than the third side.',
          image: '/images/rule-sides.svg',
          fun: ''
        },
        {
          title: 'Longest side',
          text: 'The longest side is opposite the largest angle.',
          image: '/images/rule-longest.svg',
          fun: ''
        },
        {
          title: 'Pythagoras',
          text: 'In a right-angled triangle: a² + b² = c², where c is the longest side.',
          image: '/images/rule-pythagoras.svg',
          fun: ''
        },
        {
          title: 'Midsegment',
          text: 'A line joining the midpoints of two sides is parallel to the third side and half as long.',
          image: '/images/rule-midsegment.svg',
          fun: ''
        },
        {
          title: 'Medians',
          text: 'The three medians meet at one point, the centroid. It splits each median in the ratio 2 : 1.',
          image: '/images/rule-centroid.svg',
          fun: ''
        },
        {
          title: 'Perimeter',
          text: 'Perimeter = a + b + c (the distance around the outside).',
          image: '/images/rule-perimeter.svg',
          fun: ''
        },
        {
          title: 'Area',
          text: 'Area = ½ × base × height.',
          image: '/images/rule-area.svg',
          fun: ''
        },
        {
          title: 'SOH CAH TOA',
          text: `Only on a right-angled triangle`,
          image: '/images/rule-soh-cah-toa.svg',
          fun: ''
        }
      ]
    },

    /* ---------- ANGLE RULES ---------- */
    {
      type: 'mcq',
      text: 'The three angles inside any triangle always add up to...',
      options: ['90°', '180°', '270°', '360°'],
      correct: 1,
      explanation: 'The interior angles of every triangle add up to 180°.'
    },
    {
      type: 'calc',
      time: 60,
      text: 'Two angles of a triangle are 50° and 60°. What is the third angle? (in degrees)',
      image: '/images/p2-third-angle.svg',
      answer: 70
    },
    {
      type: 'mcq',
      text: 'A learner says a triangle has angles of 80°, 60° and 50°. Is this possible?',
      options: [
        'Yes, any three angles make a triangle',
        'Yes, because all the angles are less than 90°',
        'No, they add up to 190° and not 180°',
        'No, a triangle can only have one angle of 80°'
      ],
      correct: 2,
      explanation: '80° + 60° + 50° = 190°. The angles of a triangle must add up to exactly 180°.'
    },

    /* ---------- EXTERIOR ANGLES ---------- */
    {
      type: 'mcq',
      text: 'An exterior angle of a triangle is equal to...',
      options: [
        'The sum of the two interior angles it is not next to',
        'The interior angle next to it',
        '180° minus the longest side',
        'The sum of all three interior angles'
      ],
      correct: 0,
      explanation: 'An exterior angle equals the sum of the two opposite (non-adjacent) interior angles.'
    },
    {
      type: 'calc',
      time: 60,
      text: 'Two inside angles of a triangle are 40° and 65°. What is the exterior angle at the third corner? (in degrees)',
      image: '/images/p2-exterior-calc.svg',
      answer: 105
    },
    {
      type: 'calc',
      time: 60,
      text: 'An exterior angle is 130°. One of the two far inside angles is 80°. What is the other one? (in degrees)',
      image: '/images/p2-exterior-find.svg',
      answer: 50
    },
    {
      type: 'mcq',
      text: 'If you take one exterior angle at each vertex, they add up to...',
      options: ['180°', '270°', '360°', '540°'],
      correct: 2,
      explanation: 'The exterior angles of a triangle (one at each vertex) always add up to 360°.'
    },

    /* ---------- SIDE RULES ---------- */
    {
      type: 'mcq',
      text: 'Which set of side lengths can form a triangle?',
      options: ['1 cm, 2 cm, 3 cm', '2 cm, 2 cm, 5 cm', '3 cm, 4 cm, 5 cm', '2 cm, 3 cm, 6 cm'],
      correct: 2,
      explanation: 'Two shorter sides must add up to MORE than the longest side. 3 + 4 = 7, which is more than 5.'
    },
    {
      type: 'mcq',
      text: 'Two sides of a triangle are 4 cm and 6 cm. The third side must be...',
      options: [
        'Exactly 10 cm',
        'Between 2 cm and 10 cm',
        'Less than 2 cm',
        'More than 10 cm'
      ],
      correct: 1,
      explanation: 'The third side must be shorter than 4 + 6 = 10 and longer than 6 − 4 = 2.'
    },
    {
      type: 'mcq',
      text: 'In a triangle, the longest side is always opposite the...',
      options: ['Smallest angle', 'Largest angle', 'Smallest side', 'Vertex at the top'],
      correct: 1,
      explanation: 'The longest side is opposite the largest angle.'
    },
    {
      type: 'mcq',
      text: 'In triangle ABC, angle B is the smallest angle. Which side is the shortest?',
      image: '/images/p2-smallest-angle.svg',
      options: ['Side AB', 'Side AC', 'Side BC', 'We cannot tell'],
      correct: 1,
      explanation: 'The shortest side is opposite the smallest angle. The side opposite B is AC.'
    },

    /* ---------- PYTHAGORAS ---------- */
    {
      type: 'mcq',
      text: "Pythagoras' rule a² + b² = c² only works for...",
      options: ['Every triangle', 'Right-angled triangles', 'Equilateral triangles', 'Obtuse triangles'],
      correct: 1,
      explanation: 'It only works when the triangle has a 90° angle. c is the side opposite that angle.'
    },
    {
      type: 'calc',
      time: 60,
      text: 'A right-angled triangle has short sides of 6 cm and 8 cm. How long is the longest side? (in cm)',
      image: '/images/p2-pythagoras-6-8.svg',
      answer: 10
    },
    {
      type: 'mcq',
      text: 'Which set of sides makes a right-angled triangle?',
      options: ['5, 12, 14', '6, 8, 10', '4, 5, 7', '2, 3, 4'],
      correct: 1,
      explanation: '6² + 8² = 36 + 64 = 100 = 10². The others do not fit a² + b² = c².'
    },

    /* ---------- PERIMETER AND AREA ---------- */
    {
      type: 'calc',
      time: 60,
      text: 'A triangle has sides of 5 cm, 7 cm and 9 cm. What is its perimeter? (in cm)',
      image: '/images/p2-perimeter-5-7-9.svg',
      answer: 21
    },
    {
      type: 'mcq',
      text: 'Which unit do we use for the perimeter of a triangle?',
      options: ['cm²', 'cm', '°', 'kg'],
      correct: 1,
      explanation: 'Perimeter is a length, so it is measured in cm, m or km. Area uses square units.'
    },
    {
      type: 'mcq',
      text: 'Which formula gives the area of a triangle?',
      options: ['a + b + c', 'base × height', '½ × base × height', '180° − base'],
      correct: 2,
      explanation: 'Area of a triangle = ½ × base × height.'
    },
    {
      type: 'calc',
      time: 60,
      text: 'A triangle has a base of 10 cm and a height of 6 cm. What is its area? (in cm²)',
      image: '/images/p2-area-10-6.svg',
      answer: 30
    },

    /* ---------- LINES INSIDE A TRIANGLE ---------- */
    {
      type: 'mcq',
      text: 'A line joins the midpoints of two sides of a triangle. What do we know about it?',
      image: '/images/p2-midsegment.svg',
      options: [
        'It is parallel to the third side and half its length',
        'It is parallel to the third side and the same length',
        'It is perpendicular to the third side',
        'It is always longer than the third side'
      ],
      correct: 0,
      explanation: 'The midsegment theorem: the line is parallel to the third side and half its length.'
    },
    {
      type: 'calc',
      time: 60,
      text: 'The bottom side of a triangle is 18 cm. How long is the midsegment that is parallel to it? (in cm)',
      image: '/images/p2-midsegment-18.svg',
      answer: 9
    },
    {
      type: 'mcq',
      text: 'The three medians of a triangle meet at the centroid. It splits each median in the ratio...',
      image: '/images/p2-centroid.svg',
      options: ['1 : 1', '2 : 1', '3 : 1', '3 : 2'],
      correct: 1,
      explanation: 'The centroid is twice as far from the corner as it is from the middle of the opposite side.'
    },
    {
      type: 'calc',
      time: 60,
      text: 'A median is 21 cm long. How far is the centroid from the corner? (in cm)',
      image: '/images/p2-median-21.svg',
      answer: 14
    },

    /* ---------- SOH CAH TOA ---------- */
    {
      type: 'info',
      text: 'Naming the sides',
      rules: [{
        title: 'Name the sides',
        text: 'Stand at the angle θ. Opposite is across from θ, Adjacent is next to θ, and Hypotenuse is the longest side.',
        image: '/images/rule-trig-sides.svg',
        fun: '',
        extra: {
          title: 'SOH CAH TOA',
          text: `sin θ = ${frac('O', 'H')}, cos θ = ${frac('A', 'H')}, tan θ = ${frac('O', 'A')}`,
          image: '/images/rule-soh-cah-toa.svg',
          fun: ''
        }
      }]
    },

    /* ---------- CHALLENGE ---------- */
    {
      type: 'mcq',
      text: 'Which statement is TRUE for every triangle?',
      options: [
        'The angles add up to 360°',
        'Two sides added together are longer than the third side',
        'All three sides are the same length',
        'The area is base × height'
      ],
      correct: 1,
      explanation: 'The sum of any two sides is always greater than the third side. You know your rules!'
    },
  ];

  // All questions in order, each tagged with its part (0 = Part 1, 1 = Part 2)
  private baseQuestions: any[] = [
    ...this.partOneQuestions.map(q => ({ ...q, part: 0 })),
    ...this.partTwoQuestions.map(q => ({ ...q, part: 1 })),
    ...this.partThreeQuestions.map(q => ({ ...q, part: 2 })),
  ];

  // The list the quiz actually uses (shuffled when a quiz starts or resumes)
  quizQuestions: any[] = [...this.baseQuestions];
  private seed = 0;

  private rng(seed: number) {
    return () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  private shuffle<T>(arr: T[], rand: () => number): T[] {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Same seed = same order, so a resumed quiz matches the one that was started
  private buildQuestions(seed: number) {
    const rand = this.rng(seed);
    const result: any[] = [];

    // Shuffle the options of one multiple-choice question and fix the correct index
    const mix = (q: any) => {
      if (q.type !== 'mcq') return q;
      const opts = this.shuffle<{ text: string; ok: boolean }>(
        q.options.map((text: string, i: number) => ({ text, ok: i === q.correct })),
        rand
      );
      return { ...q, options: opts.map(o => o.text), correct: opts.findIndex(o => o.ok) };
    };

    for (let p = 0; p < this.parts.length; p++) {
      let segment: any[] = [];
      const flush = () => {
        result.push(...this.shuffle(segment, rand).map(mix));
        segment = [];
      };
      for (const q of this.baseQuestions.filter(x => x.part === p)) {
        if (q.type === 'info') { flush(); result.push(q); }
        else segment.push(q);
      }
      flush();
    }
    this.quizQuestions = result;
  }

  get isInfoQuestion(): boolean {
    return this.currentQuestion?.type === 'info';
  }

  get isMcq(): boolean {
    return this.currentQuestion?.type === 'mcq';
  }

  // Number shown to the learner: only real questions are counted, intro cards are not
  get questionNumber(): number {
    return this.quizQuestions
      .slice(0, this.currentQuestionIndex + 1)
      .filter(q => q.type !== 'info').length;
  }

  /* ---------------- RULE PAGES (Part 2 intro) ---------------- */
  ruleIndex = 0;       // which rule page is showing (0 = first)
  showExtra = false;   // true while the second info page of a rule is showing

  get shownImage(): string {
    return this.showExtra ? this.currentRule?.extra?.image : this.currentRule?.image;
  }

  get shownText(): string {
    return this.showExtra ? this.currentRule?.extra?.text : this.currentRule?.text;
  }

  // NEW: title shown in the blue header of the rule card
  get shownTitle(): string {
    return (this.showExtra ? this.currentRule?.extra?.title : null) ?? this.currentRule?.title ?? '';
  }

  // NEW: the 💡 fun fact shown under the rule
  get shownFun(): string {
    return (this.showExtra ? this.currentRule?.extra?.fun : this.currentRule?.fun) ?? '';
  }

  get nextRuleLabel(): string {
    if (this.currentRule?.extra && !this.showExtra) return 'Next →';
    const word = this.currentQuestion?.pageLabel === 'Type' ? 'type' : 'rule';
    return this.isLastRule ? 'Start the questions' : `Next ${word} →`;
  }

  // true only on the Part 2 intro card that has the list of rules
  get isRulesIntro(): boolean {
    return this.isInfoQuestion && !!this.currentQuestion?.rules;
  }

  get currentRule(): any {
    return this.currentQuestion?.rules?.[this.ruleIndex];
  }

  get isLastRule(): boolean {
    return this.ruleIndex >= (this.currentQuestion?.rules?.length ?? 1) - 1;
  }

  // on the last rule, "Next" moves on to the first Part 2 question
  nextRule() {
    if (this.currentRule?.extra && !this.showExtra) {
      this.showExtra = true;
      return;
    }
    if (this.isLastRule) {
      this.nextQuestion();
    } else {
      this.ruleIndex++;
      this.showExtra = false;
    }
  }

  prevRule() {
    if (this.showExtra) {
      this.showExtra = false;
      return;
    }
    if (this.ruleIndex > 0) {
      this.ruleIndex--;
      this.showExtra = !!this.currentRule?.extra;
    }
  }

  // which part the learner is in (1 or 2)
  get currentPartNumber(): number {
    return (this.currentQuestion?.part ?? 0) + 1;
  }

  // 0-based part shown as current in the stepper (moves on while the Part complete card is open)
  get shownPart(): number {
    return (this.currentQuestion?.part ?? 0) + (this.showPartBreak ? 1 : 0);
  }

  // text on the Next button
  get nextLabel(): string {
    if (this.currentQuestionIndex === this.quizQuestions.length - 1) return 'Finish';
    const next = this.quizQuestions[this.currentQuestionIndex + 1];
    if (next && next.part !== this.currentQuestion?.part) return `Finish Part ${this.currentPartNumber}`;
    if (this.isInfoQuestion) return 'Start the questions';
    return 'Next';
  }

  // the intro cards are not scored, everything else is
  get scoredTotal(): number {
    return this.quizQuestions.filter(q => q.type !== 'info').length;
  }

  // score for each part, shown on the results screen
  get partStats(): { number: number; name: string; correct: number; total: number }[] {
    return this.parts.map((name, p) => ({
      number: p + 1,
      name,
      correct: this.correctByPart[p] ?? 0,
      total: this.quizQuestions.filter(q => q.part === p && q.type !== 'info').length
    }));
  }

  // percentage for the part that was just finished (used by the Part complete card)
  get partPercent(): number {
    const s = this.partStats[this.currentPartNumber - 1];
    return s && s.total ? Math.floor((s.correct / s.total) * 100) : 0;
  }

  get partMessage(): string {
    const p = this.partPercent;
    if (p >= 85) return 'Excellent work!';
    if (p >= 70) return "Great job, you're on track.";
    if (p >= 50) return 'Good effort. The next part will build on this.';
    return 'Tricky one. Keep going, you can retry at the end.';
  }

  passMark = 70;

  // exact percentage, used to decide pass or fail
  private get rawPercent(): number {
    return this.scoredTotal ? (this.totalCorrect / this.scoredTotal) * 100 : 0;
  }

  // whole number shown to the learner (rounded down so 69.6% never shows as 70%)
  get scorePercent(): number {
    return Math.floor(this.rawPercent);
  }

  get totalWrong(): number {
    return this.scoredTotal - this.totalCorrect;
  }

  get passed(): boolean {
    return this.rawPercent >= this.passMark;
  }

  get marksNeeded(): number {
    return Math.ceil((this.scoredTotal * this.passMark) / 100);
  }

  ngAfterViewInit() {
    // Preload every picture so the quiz never shows a blank image
    this.quizQuestions.forEach((q: any) => {
      if (q.image) {
        const img = new Image();
        img.src = q.image;
      }

      q.rules?.forEach((r: any) => {
        const img = new Image();
        img.src = r.image;
        if (r.extra?.image) {
          const img2 = new Image();
          img2.src = r.extra.image;
        }
      });
    });

    // Only one video plays at a time
    document.addEventListener('play', this.onAnyPlay, true);

    // Pause the How to apply video when less than 25% of it is on screen
    const video = this.applyVideo?.nativeElement;
    if (video) {
      this.videoObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach(entry => {
            if (entry.intersectionRatio < 0.25 && !video.paused) {
              video.pause();
            }
          });
        },
        { threshold: [0, 0.25] }
      );
      this.videoObserver.observe(video);
    }
  }

  /* ---------------- QUIZ METHODS ---------------- */
  openQuiz() {
    this.pauseAllVideos();
    this.singlePart = null;
    this.quizQuestions = [...this.baseQuestions];
    const saved = this.readProgress(); if (saved) {
      this.savedProgress = saved;
      this.showResumePrompt = true;   // ask: resume / start over / close
      return;
    }
    this.startFresh();
  }

  startFresh() {
    this.clearProgress();
    this.showResumePrompt = false;
    this.showPartBreak = false;
    this.currentQuestionIndex = 0;
    this.totalCorrect = 0;
    this.correctByPart = this.parts.map(() => 0);
    this.answerLog = [];
    this.showReview = false;
    this.seed = Math.floor(Math.random() * 2147483647); this.buildQuestions(this.seed);
    this.loadQuestion();
    this.showQuiz = true;
    this.stopTimer();
  }

  resumeQuiz() {
    const s = this.savedProgress;
    if (!s) { this.startFresh(); return; }

    this.showResumePrompt = false;
    this.showPartBreak = false;
    this.totalCorrect = s.totalCorrect;
    this.correctByPart = [...s.correctByPart];

    // They answered the very last question but never pressed Finish
    if (s.index >= this.quizQuestions.length) {
      this.clearProgress();
      this.showQuizCompletedPopup = true;
      return;
    }

    this.seed = s.seed;
    this.buildQuestions(this.seed);
    this.currentQuestionIndex = s.index;
    this.loadQuestion();
    this.showQuiz = true;
  }

  closeResumePrompt() {
    this.showResumePrompt = false;    // progress stays saved
    this.returnIfFromDashboard();
  }

  closeQuiz() {
    this.showQuiz = false;
    this.feedback = '';
    this.userAnswer = null;
    this.isCorrect = false;
    this.answered = false;
    this.revealed = false;
    this.quizCompleted = false;
    this.selectedOption = null;
    this.returnIfFromDashboard();
  }

  loadQuestion() {
    this.currentQuestion = this.quizQuestions[this.currentQuestionIndex];
    this.userAnswer = null;
    this.feedback = '';
    this.isCorrect = false;
    this.answered = false;
    this.revealed = false;
    this.imageLoaded = false;
    this.ruleIndex = 0;
    this.showExtra = false;
    this.selectedOption = null;
    this.startTimer();
    this.saveProgress(this.currentQuestionIndex);
  }

  /* ---------------- REVIEW AND HISTORY (logged-in learners) ---------------- */
  answerLog: { part: number; text: string; given: string; correct: string; ok: boolean; explanation: string }[] = [];
  showReview = false;
  private readonly HISTORY_KEY = 'trig-quiz-history-v1';

  private logAnswer(given: string) {
    const q = this.currentQuestion;

    // Remember this question for the dashboard, even if the quiz is never finished
    if (this.auth.isLoggedIn()) {
      const totals: Record<string, number> = {};
      this.parts.forEach((name, p) => {
        totals[name] = this.baseQuestions.filter(x => x.part === p && x.type !== 'info').length;
      });
      this.progress.record('all', `${q.part}|${q.text}`, this.parts[q.part], this.isCorrect,
        this.baseQuestions.filter(x => x.type !== 'info').length, totals);
    }
    this.answerLog.push({
      part: q.part,
      text: q.text,
      given,
      correct: q.type === 'mcq' ? q.options[q.correct] : String(q.answer),
      ok: this.isCorrect,
      explanation: q.explanation ?? ''
    });
  }

  private saveAttempt() {
    if (!this.auth.isLoggedIn()) return;
    this.auth.saveAttempt({
      quiz: this.singlePart === null ? 'Introduction to Trigonometry' : 'Introduction to Trigonometry: ' + this.parts[this.singlePart], correct: this.totalCorrect,
      total: this.scoredTotal,
      details: JSON.stringify({
        byPart: this.partStats.map(p => ({ name: p.name, correct: p.correct, total: p.total })),
        answers: this.answerLog
      })
    }).subscribe({ error: () => { /* save failed: the quiz still works */ } });
  }

  // parts below the pass mark, shown as "Work on"
  get weakParts() {
    return this.partStats.filter(p => p.total && (p.correct / p.total) * 100 < this.passMark);
  }

  // one place to count a correct answer, overall and for its part
  private markCorrect() {
    this.isCorrect = true;
    this.totalCorrect++;
    this.correctByPart[this.currentQuestion.part]++;
  }

  checkAnswer() {
    if (this.isInfoQuestion || this.isMcq) return;
    if (this.userAnswer === null || this.answered) return;
    this.answered = true;
    this.stopTimer();

    if (Math.abs(this.userAnswer - this.currentQuestion.answer) < 0.05) {
      this.markCorrect();
    } else {
      this.isCorrect = false;
    }
    this.logAnswer(String(this.userAnswer));

    this.saveProgress(this.currentQuestionIndex + 1);
  }

  nextQuestion() {
    if (this.currentQuestionIndex < this.quizQuestions.length - 1) {
      const next = this.quizQuestions[this.currentQuestionIndex + 1];
      if (next.part !== this.currentQuestion.part) {
        // end of a part: show the Part complete card
        this.showPartBreak = true;
        return;
      }
      this.currentQuestionIndex++;
      this.loadQuestion();
    } else {
      this.stopTimer();
      this.clearProgress();
      this.saveAttempt();
      this.quizCompleted = true;
      this.showQuiz = false;
      this.showQuizCompletedPopup = true;
    }
  }

  continueToNextPart() {
    this.showPartBreak = false;
    this.currentQuestionIndex++;
    this.loadQuestion();
  }

  // Jump to the first question of a part (used by the Part 1 / 2 / 3 buttons)
  goToPart(p: number) {
    // Already working on this part: do nothing, so a stray tap can't wipe progress
    if (p === this.currentPartNumber - 1 && !this.showPartBreak) return;

    const index = this.quizQuestions.findIndex(q => q.part === p);
    if (index === -1) return;

    // Starting a part again clears the scores from that part onward,
    // so answering those questions a second time is never counted twice
    for (let i = p; i < this.parts.length; i++) {
      this.totalCorrect -= this.correctByPart[i] ?? 0;
      this.correctByPart[i] = 0;
    }

    this.showPartBreak = false;
    this.answerLog = this.answerLog.filter(a => a.part < p);
    this.currentQuestionIndex = index;
    this.loadQuestion();
  }

  retryQuiz() {
    if (this.singlePart !== null) { this.showQuizCompletedPopup = false; this.startPart(this.singlePart); return; } this.showQuizCompletedPopup = false;
    this.openQuiz();
  }

  closeQuizCompletedPopup() {
    this.stopTimer();
    this.showQuizCompletedPopup = false;
    this.quizCompleted = false;
    this.totalCorrect = 0;
    this.correctByPart = this.parts.map(() => 0);
    this.currentQuestionIndex = 0;
    this.returnIfFromDashboard();
  }

  downloadPDF() {
    const link = document.createElement('a');
    link.href = 'test.pdf';
    link.download = 'SesiMathebe-Extra Classes.pdf';
    link.click();
  }

  chooseOption(i: number) {
    if (this.answered || !this.isMcq) return;
    this.selectedOption = i;
    this.answered = true;
    this.stopTimer();

    if (i === this.currentQuestion.correct) {
      this.markCorrect();
    } else {
      this.isCorrect = false;
    }
    this.logAnswer(this.currentQuestion.options[i]);

    this.saveProgress(this.currentQuestionIndex + 1);
  }

  // Only works once an admin has enabled answers. It reveals the result but never changes the mark.
  revealAnswer() {
    if (!this.answersEnabled || !this.answered || this.revealed) return;
    this.revealed = true;

    if (this.isMcq) {
      this.feedback = this.isCorrect
        ? `✅ Correct! ${this.currentQuestion.explanation}`
        : `❌ Wrong. ${this.currentQuestion.explanation}`;
    } else {
      this.feedback = this.isCorrect
        ? '✅ Correct! Well done.'
        : `❌ Wrong. The answer is ${this.currentQuestion.answer}.`;
    }
  }

  optionClass(i: number): string {
    if (!this.answered) {
      return 'border-slate-200 bg-white text-slate-800 hover:border-sky-400';
    }

    // Answers hidden: only show which option the learner picked, in a neutral colour
    if (!this.revealed) {
      return i === this.selectedOption
        ? 'border-sky-500 bg-sky-50 text-sky-800'
        : 'border-slate-200 bg-white text-slate-400';
    }

    // Answers revealed (admin enabled + learner pressed Check answer)
    if (i === this.currentQuestion.correct) {
      return 'border-emerald-500 bg-emerald-50 text-emerald-800';
    }
    if (i === this.selectedOption) {
      return 'border-red-400 bg-red-50 text-red-700';
    }
    return 'border-slate-200 bg-white text-slate-400';
  }

  /* ---------------- TESTIMONIALS ---------------- */
  showTestimonials = false;
  currentTestimonial = 0;

  testimonials = [
    { label: 'Learner · Grade 12', src: 'https://pub-160d390f07564ee9a8c40e86ce875025.r2.dev/testimonial4.mp4' },
    { label: 'Learner · Grade 11', src: 'https://pub-160d390f07564ee9a8c40e86ce875025.r2.dev/testimonial5.mp4' },
    { label: 'Learner · Grade 10', src: 'https://pub-160d390f07564ee9a8c40e86ce875025.r2.dev/testimonial1.mp4' },
    { label: 'Learner · First Year', src: 'https://pub-160d390f07564ee9a8c40e86ce875025.r2.dev/testimonial3.mp4' },


  ];

  openTestimonials() {
    this.pauseAllVideos();
    this.currentTestimonial = 0;
    this.showTestimonials = true;
  }

  samplesOpen = false;
  sampleTab = 0;
  guideView: 'menu' | 'watch' = 'menu';   // Study guide shows the four options first
  exercisePicked: number | null = null;   // replaces showExerciseAnswer

  guideOptions = [
    { tab: 0, label: 'Watch', text: 'A short video lesson on the topic' },
    { tab: 1, label: 'Learn', text: 'Read the rules and practise questions' },
    { tab: 2, label: 'Explain', text: 'Say your answer out loud' },
    { tab: 5, label: 'Quiz', text: '3 quick questions with instant answers' },
  ];

  // Forced order: each step opens only after the one before it is finished
  stepOrder = [0, 1, 2, 5, 6, 3, 4];
  doneSteps: number[] = [];

  canOpen(tab: number): boolean {
    const i = this.stepOrder.indexOf(tab);
    return i <= 0 || this.doneSteps.includes(this.stepOrder[i - 1]);
  }

  isDone(tab: number): boolean { return this.doneSteps.includes(tab); }

  stepNames: Record<number, string> = { 0: 'Watch', 1: 'Learn', 2: 'Explain', 5: 'Quiz', 6: 'Past papers', 3: 'Test', 4: 'Compete' };
  lockMsg = '';
  private lockTimer: any = null;

  // First step still not finished before this one
  blockedBy(tab: number): string {
    const i = this.stepOrder.indexOf(tab);
    const missing = this.stepOrder.slice(0, i).find(t => !this.doneSteps.includes(t));
    return missing === undefined ? '' : this.stepNames[missing];
  }

  showLock(tab: number) {
    this.lockMsg = `Finish ${this.blockedBy(tab)} first to unlock ${this.stepNames[tab]}.`;
    clearTimeout(this.lockTimer);
    this.lockTimer = setTimeout(() => (this.lockMsg = ''), 3000);
  }

  // Marks a step finished and moves on to the next one
  completeStep(tab: number, next: number) {
    if (!this.doneSteps.includes(tab)) this.doneSteps.push(tab);
    this.setSampleTab(next);
  }

  openGuideOption(tab: number) {
    if (!this.canOpen(tab)) { this.showLock(tab); return; }
    if (tab === 0) {
      this.guideView = 'watch';
      if (!this.exploredTabs.includes(0)) this.exploredTabs.push(0);
    } else {
      this.setSampleTab(tab);
    }
  }

  // Exercise tab state: lesson, then questions, then results
  exStage: 'lesson' | 'quiz' | 'next' | 'wrap' | 'done' = 'lesson'; exIndex = 0;
  exScore = 0;
  exPicked: number | null = null;

  exChecked: number[] = [];
  exSubmitted = false;

  // get exQuestion(): any { return this.variableLesson.questions[this.exIndex]; }

  get exAnswered(): boolean {
    return this.exSubmitted;
  }

  get exIsCorrect(): boolean {
    const q = this.exQuestion;
    if (q.multi) {
      return this.exChecked.length === q.answers.length &&
        q.answers.every((a: number) => this.exChecked.includes(a));
    }
    return this.exPicked === q.correct;
  }

  toggleEx(i: number) {
    if (this.exSubmitted) return;
    this.exChecked = this.exChecked.includes(i)
      ? this.exChecked.filter(x => x !== i)
      : [...this.exChecked, i];
  }

  // true once the learner has picked something (one answer or ticks)
  get hasExSelection(): boolean {
    return this.exSubmitted || (this.exQuestion.multi ? this.exChecked.length > 0 : this.exPicked !== null);
  }

  // Records the answer in the score and review log (no feedback shown)
  private commitEx() {
    if (this.exIsCorrect) this.exScore++;
    this.logEx(this.exIsCorrect);
  }

  // "Check answer": record it and show the feedback
  submitEx() {
    if (this.exSubmitted || !this.hasExSelection) return;
    this.commitEx();
    this.exSubmitted = true;
    this.showExFeedback();
  }
  get exLesson() { return this.lessons[this.exSection]; }
  get exQuestion(): any { return this.exLesson.questions[this.exIndex]; }

  // questions in the current section
  get exSectionTotal() { return this.exLesson.questions.length; }

  // questions in all sections
  get exTotal() { return this.lessons.reduce((n, l) => n + l.questions.length, 0); }

  // questions already finished in earlier sections
  get exBefore() {
    return this.lessons.slice(0, this.exSection).reduce((n, l) => n + l.questions.length, 0);
  }

  get exNextLabel(): string {
    if (this.exIndex < this.exSectionTotal - 1) return 'Next question';
    if (this.exSection < this.lessons.length - 1) return 'Finish ' + this.exLesson.name;
    return 'See my score';
  }

  /* ---------------- XP, STREAK, LOCKED TABS ---------------- */
  // 10 XP for every correct answer
  get exXp(): number { return this.exScore * 10; }

  // Headline on the final score screen, matched to how the learner did
  get exFinalHeadline(): string {
    if (!this.exTotal) return '';
    const r = this.exScore / this.exTotal;
    if (r === 1) return 'Outstanding work';
    if (r >= 0.6) return 'Well done';
    if (r > 0) return 'Good effort';
    return 'Let’s try again';
  }

  // Message under the headline
  get exFinalMessage(): string {
    if (!this.exTotal) return '';
    const r = this.exScore / this.exTotal;
    if (r === 1) return 'You know all the properties of numbers.';
    if (r >= 0.6) return 'Read the lessons once more to get them all.';
    if (r > 0) return 'Read the lessons again and have another go.';
    return 'You did not get any right this time. Read the lessons again and try once more. You can do it.';
  }

  // Index of the lesson that was just finished (the last lesson stays on its own index)
  get exDoneIndex(): number {
    return this.exStage === 'wrap' ? this.exSection : this.exSection - 1;
  }

  // Name of the lesson that was just finished (e.g. "Variables")
  get exDoneName(): string {
    return this.lessons[this.exDoneIndex]?.name ?? '';
  }

  // Score for the lesson that was just finished (used on the "Lesson complete" screen)
  get exDoneSectionTotal(): number {
    return this.lessons[this.exDoneIndex]?.questions.length ?? 0;
  }

  get exDoneSectionScore(): number {
    const prev = this.exDoneIndex;
    if (prev < 0) return 0;
    const start = this.lessons.slice(0, prev).reduce((n, l) => n + l.questions.length, 0);
    const len = this.lessons[prev].questions.length;
    return this.exLog.slice(start, start + len).filter(l => l.ok).length;
  }

  // How well the learner did in the lesson they just finished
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
    if (this.exDoneTier === 'good') return '';
    return ``;
  }

  get exDoneMessage(): string {
    const n = this.exDoneName;
    if (this.exStage === 'wrap') return this.exDoneTier === 'perfect' ? 'You have finished all the lessons.' : '';
    if (this.exDoneTier === 'perfect') return ``; if (this.exDoneTier === 'good') return ``;
    return ``;
  }

  // Tabs that need the paid version. Remove a number to unlock that tab in the demo.
  lockedTabs = [4];
  isLocked(i: number): boolean { return this.lockedTabs.includes(i); }

  upsellText = [
    '',
    '',
    'Answer questions out loud and get instant feedback from the AI.',
    'Test yourself with quizzes and see which topics you still need to work on.',
    'Compete with learners in your grade every week and climb the leaderboard.'
  ];

  // ✓ / ✗ shown inside the tick boxes
  exBoxMark(i: number): string {
    const q = this.exQuestion;
    if (this.exSubmitted) {
      if (q.answers.includes(i)) return '✓';
      return this.exChecked.includes(i) ? '✗' : '';
    }
    return this.exChecked.includes(i) ? '✓' : '';
  }

  // Scrolls the feedback into view so the Next button is never hidden on small phones
  private showExFeedback() {
    setTimeout(() => {
      document.querySelector('.ex-fb')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  }

  // Daily streak: same day = unchanged, next day = +1, missed a day = back to 1
  exStreak = 0;
  private readonly STREAK_KEY = 'practice-demo-streak-v1';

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

  /* ---------------- SOUND ---------------- */
  private readonly SOUND_KEY = 'practice-demo-sound-v1';
  soundOn = (() => {
    try { return localStorage.getItem('practice-demo-sound-v1') !== 'off'; } catch { return true; }
  })();
  private audioCtx: AudioContext | null = null;

  toggleSound() {
    this.soundOn = !this.soundOn;
    try { localStorage.setItem(this.SOUND_KEY, this.soundOn ? 'on' : 'off'); } catch { }
  }

  // Brassy horn note: two slightly detuned saw waves through a filter that opens up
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

  // Tiny high "twinkle", like party sparkles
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

  // One hand clap: a very short burst of filtered noise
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

  // Lots of random claps = applause
  private applause(start: number, seconds: number, claps: number) {
    for (let i = 0; i < claps; i++) {
      this.clap(start + Math.random() * seconds, 0.12 + Math.random() * 0.2);
    }
  }

  // Lesson finished = short fanfare. Final score = big fanfare with applause.
  private playCelebration(big: boolean) {
    try {
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      if (!this.audioCtx) this.audioCtx = new Ctx();
      if (this.audioCtx!.state === 'suspended') this.audioCtx!.resume();

      const C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5;

      if (!big) {
        // ta - ta - ta - TAAA
        this.brass(C5, 0, 0.12);
        this.brass(E5, 0.13, 0.12);
        this.brass(G5, 0.26, 0.12);
        [C5, E5, G5, C6].forEach(f => this.brass(f, 0.4, 0.9, 0.08));
        [2093, 2637, 3136, 2349].forEach((f, i) => this.sparkle(f, 0.45 + i * 0.12));
        this.applause(0.5, 1.2, 25);
      } else {
        // first fanfare
        this.brass(G5 / 2, 0, 0.12);
        this.brass(C5, 0.13, 0.12);
        this.brass(E5, 0.26, 0.12);
        this.brass(G5, 0.39, 0.3);
        // second, higher fanfare and a long held chord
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

  /* ---------------- CONFETTI ---------------- */  confetti: { left: number; color: string; size: number; delay: number; duration: number }[] = [];
  private confettiTimer: any = null;

  // Small burst after a lesson, bigger burst on the final score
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

  // Results kept for the review at the end
  exLog: { question: string; ok: boolean; explanation: string }[] = [];
  exReview = 0;   // which question the learner is viewing on the score screen
  // only the questions the learner got wrong are shown in the review
  get exWrong() { return this.exLog.filter(l => !l.ok); }
  prevReview() { if (this.exReview > 0) this.exReview--; }
  nextReview() { if (this.exReview < this.exWrong.length - 1) this.exReview++; } private logEx(ok: boolean) {
    this.exLog.push({ question: this.exQuestion.question, ok, explanation: this.exQuestion.explanation });
  }
  startExQuiz() {
    this.bodmasOpen = false;
    this.exStage = 'quiz';
    this.exIndex = 0;
    this.exPicked = null;
    this.exChecked = [];
    this.exSubmitted = false;
    this.saveEx();
  }

  pickExOption(i: number) {
    if (this.exSubmitted) return;   // locked once checked
    this.exPicked = i;
  }

  nextExQuestion() {
    // Continued without checking: record the answer, but show no feedback
    if (!this.exSubmitted) {
      if (!this.hasExSelection) return;
      this.commitEx();
    }

    if (this.exIndex < this.exSectionTotal - 1) {
      // next question in the same section
      this.exIndex++;
    } else if (this.exSection < this.lessons.length - 1) {
      // section finished: show the "Next lesson" screen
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

  // Go back to the lesson just finished and try its questions again
  reviewLesson() {
    const prev = this.exSection - 1;
    if (prev < 0) return;
    const start = this.lessons.slice(0, prev).reduce((n, l) => n + l.questions.length, 0);
    const len = this.lessons[prev].questions.length;
    const wasRight = this.exLog.slice(start, start + len).filter(l => l.ok).length;
    this.exScore -= wasRight;
    this.exLog = this.exLog.slice(0, start);
    this.exSection = prev;
    this.exIndex = 0;
    this.exStage = 'lesson';
    this.exPicked = null;
    this.exChecked = [];
    this.exSubmitted = false;
    if (prev === 0) this.clearEx(); else this.saveEx();
  }

  startNextLesson() {
    this.exStage = 'lesson';
    this.saveEx();
  }

  // From the last lesson's marked screen to the overall score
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
  showOralAnswer = false;
  quizPicked: number | null = null;

  /* ---------------- QUIZ DEMO: Variables (tricky, timed, feedback only at the end) ---------------- */
  qzStage: 'intro' | 'ask' | 'speakIntro' | 'speak' | 'report' = 'intro';
  qzIndex = 0;
  qzPicked: number | null = null;
  qzChecked: number[] = [];
  qzTyped = '';
  qzSteps = '';          // the learner's working, one step per line
  qzCalcOpen = false;    // true while the calculator is showing
  qzOrder: number[] = [];
  qzTimeLeft = 0;
  qzTimeTotal = 0;
  private qzTimerId: any = null;
  qzAnswers: { skill: string; ok: boolean; shown: string; why: string }[] = [];
  qzSpokenIndex = 0;
  qzSpokenResults: { heard: string; gotAnswer: boolean; gotIdea: boolean }[] = [];

  qzQuestions: any[] = [
    {
      type: 'type', skill: 'Distributive property', time: 40,
      q: 'Use the distributive property to work out 4(12 + 9).',
      accept: ['84'],
      shown: '84',
      why: '4(12 + 9) = 4 × 12 + 4 × 9 = 48 + 36 = 84.'
    },
    {
      type: 'type', skill: 'Distributive, backwards', time: 40,
      q: 'Work out 9 × 64 + 9 × 36.',
      accept: ['900'],
      shown: '900',
      why: 'Take out the 9: 9 × (64 + 36) = 9 × 100 = 900.'
    },
    {
      type: 'multi', skill: 'Which properties work', time: 35,
      q: 'Tick every true statement.',
      options: ['25 × 4 = 4 × 25', '100 − 40 = 40 − 100', '(2 + 3) + 4 = 2 + (3 + 4)', '48 ÷ 6 = 6 ÷ 48'],
      answers: [0, 2],
      shown: '25 × 4 = 4 × 25 and (2 + 3) + 4 = 2 + (3 + 4)',
      why: 'You can swap or regroup when you add or multiply. You cannot swap when you subtract or divide.'
    },
    {
      type: 'mc', skill: 'Zero and one', time: 25,
      q: 'Which of these is undefined?',
      options: ['0 ÷ 5', '5 ÷ 0', '5 × 0', '5 − 5'],
      correct: 1,
      shown: '5 ÷ 0',
      why: 'You cannot divide by 0, so 5 ÷ 0 is undefined. But 0 ÷ 5 = 0, which is fine.'
    },
    {
      type: 'order', skill: 'Quick calculations', time: 50,
      q: 'Work out 25 × 36 × 4 the quick way. Put the steps in order.',
      steps: [
        'Work out 100 × 36 = 3 600',
        'Swap the order so 25 and 4 sit together: 25 × 4 × 36',
        'Work out 25 × 4 = 100'
      ],
      solution: [1, 2, 0],
      shown: 'Swap the order, work out 25 × 4 = 100, then 100 × 36 = 3 600',
      why: 'Multiplication can be swapped and regrouped. Making 25 × 4 = 100 first makes the sum easy.'
    }
  ];

  qzQuestionsOld: any[] = [
    {
      type: 'mc', skill: 'What a variable stands for', time: 25,
      q: 'In 2x + 7 = 15, what does the variable x stand for?',
      options: [
        'Any number, because a variable always changes',
        'One particular number we have not found yet',
        'The number 2',
        'The number 15'
      ],
      correct: 1,
      shown: 'One particular number we have not found yet',
      why: 'A variable can change, or it can be a number we do not know yet. In an equation it stands for one particular unknown number (here, 4).'
    },
    {
      type: 'multi', skill: 'Variables and constants', time: 30,
      q: 'In the formula A = πr², tick everything that is a variable.',
      options: ['A', 'π', 'r', 'The 2 in r²'],
      answers: [0, 2],
      shown: 'A and r',
      why: 'π is a constant (about 3.14) and the 2 is a fixed power. A and r can take different values, so they are variables.'
    },
    {
      type: 'mc', skill: 'Same letter, same value', time: 25,
      q: 'In 2x + 3x = 10, the two x’s stand for…',
      options: [
        'Two different numbers we must find separately',
        'The same number both times',
        'x = 2 in the first term and x = 3 in the second',
        'Numbers that must be negative'
      ],
      correct: 1,
      shown: 'The same number both times',
      why: 'The same letter in the same equation is the same number. 2x + 3x = 5x = 10, so x = 2.'
    },
    {
      type: 'type', skill: 'Hidden coefficients', time: 30,
      q: 'What is the coefficient of x in the term −x?',
      accept: ['-1'],
      shown: '−1',
      why: '−x means −1 × x, so the coefficient is −1. It is not 1 and it is not 0.'
    },
    {
      type: 'mc', skill: 'Substituting negatives', time: 25,
      q: 'If x = −3, what is the value of x²?',
      options: ['−9', '9', '−6', '6'],
      correct: 1,
      shown: '9',
      why: 'x² means (−3) × (−3) = 9. A negative times a negative is positive.'
    },
    {
      type: 'order', skill: 'Subject of a formula', time: 45,
      q: 'Make x the subject of y = 3x + 2.',
      steps: [
        'Divide both sides by 3',
        'Subtract 2 from both sides',
        'Write the answer: x = (y − 2) ÷ 3'
      ],
      solution: [1, 0, 2],
      shown: 'Subtract 2, divide by 3, then write x = (y − 2) ÷ 3',
      why: 'Undo the + 2 first (y − 2 = 3x), then undo the × 3 (x = (y − 2) ÷ 3). The subject ends up alone on one side.'
    },
    {
      type: 'type', skill: 'Variables in word problems', time: 40,
      q: 'Sipho has p apples. Thandi has 3 more than twice Sipho’s apples. If p = 5, how many apples does Thandi have?',
      accept: ['13', '13apples'],
      shown: '13',
      why: 'Thandi has 2p + 3. With p = 5 that is 2 × 5 + 3 = 13.'
    }
  ];

  qzSpoken: any[] = [
    {
      skill: 'The subject of a formula (spoken)',
      question: 'What is the subject of a formula?',
      help: 'Say what it means, then give an example.',
      spoken: 'In maths, what is the subject of a formula? Say what it means, then give an example.',
      model: 'The subject is the variable that stands on its own on one side of the equals sign. In y = 3x + 2, y is the subject.',
      answer: 'alone',
      answerWords: ['on its own', 'by itself', 'alone', 'one side', 'isolated'],
      ideaWords: ['equals', 'example', 'y =', 'coefficient']
    },
    {
      skill: 'What a term is (spoken)',
      question: 'What is a term in algebra?',
      help: 'Say what it is, then give an example.',
      spoken: 'What is a term in algebra? Say what it is, then give an example.',
      model: 'A term is a number, a variable, or a number multiplied by a variable, like 7, x or 3x. Terms are separated by plus and minus signs.',
      answer: 'variable',
      answerWords: ['variable', 'letter', 'multiplied', 'times'],
      ideaWords: ['+', '-', 'separated', 'sign', 'for example']
    },
    {
      skill: 'Counting terms (spoken)',
      question: 'How many terms are in 4a + 9, and in 2x + 7 = 15?',
      help: 'Say both numbers, then say how you counted.',
      spoken: 'How many terms are in 4 a plus 9, and how many terms are in 2 x plus 7 equals 15? Say both numbers, then say how you counted.',
      model: '4a + 9 has 2 terms. 2x + 7 = 15 has 3 terms: 2x, 7 and 15. We count the terms on both sides of the equals sign.',
      answer: '3',
      answerAll: ['2', '3'],
      answerWords: [],
      ideaWords: ['both sides', 'each side', 'equals', 'sides']
    }
  ];

  get qzCurrent(): any { return this.qzQuestions[this.qzIndex]; }
  get qzTimePct(): number { return this.qzTimeTotal ? (this.qzTimeLeft / this.qzTimeTotal) * 100 : 0; }
  get qzMarks(): number { return this.qzAnswers.filter(a => a.ok).length; }

  get qzHasAnswer(): boolean {
    const q = this.qzCurrent;
    if (!q) return false;
    if (q.type === 'mc') return this.qzPicked !== null;
    if (q.type === 'multi') return this.qzChecked.length > 0;
    if (q.type === 'type') return this.qzTyped.trim().length > 0;
    return this.qzOrder.length === q.steps.length;
  }

  // skills to work on: wrong written answers and missed spoken answers
  get qzWeak(): string[] {
    const written = this.qzAnswers.filter(a => !a.ok).map(a => a.skill);
    const spoken = this.qzSpokenResults
      .map((r, i) => (r.gotAnswer ? '' : this.qzSpoken[i].skill))
      .filter(s => !!s);
    return [...written, ...spoken];
  }

  qzNorm(s: string): string {
    return s.toLowerCase().replace(/[−–]/g, '-').replace(/\b(minus|negative)\b/g, '-').replace(/\s+/g, '');
  }

  private qzEvaluate(): boolean {
    const q = this.qzCurrent;
    if (q.type === 'mc') return this.qzPicked === q.correct;
    if (q.type === 'multi') {
      return this.qzChecked.length === q.answers.length && q.answers.every((a: number) => this.qzChecked.includes(a));
    }
    if (q.type === 'type') return q.accept.includes(this.qzNorm(this.qzTyped));
    return this.qzOrder.length === q.solution.length && q.solution.every((s: number, i: number) => this.qzOrder[i] === s);
  }

  qzToggle(i: number) {
    this.qzChecked = this.qzChecked.includes(i) ? this.qzChecked.filter(x => x !== i) : [...this.qzChecked, i];
  }

  // Tap a step to add it. Tapping a chosen step removes it and every step after it.
  qzTap(i: number) {
    const at = this.qzOrder.indexOf(i);
    this.qzOrder = at === -1 ? [...this.qzOrder, i] : this.qzOrder.slice(0, at);
  }

  private qzClearInputs() {
    this.qzPicked = null;
    this.qzChecked = [];
    this.qzTyped = '';
    this.qzSteps = '';
    this.qzCalcOpen = false;
    this.qzOrder = [];
  }

  private qzStartTimer() {
    this.qzStopTimer();
    this.qzTimeTotal = this.qzCurrent.time;
    this.qzTimeLeft = this.qzTimeTotal;
    this.qzTimerId = setInterval(() => {
      this.qzTimeLeft--;
      if (this.qzTimeLeft <= 0) this.qzLock();
    }, 1000);
  }

  private qzStopTimer() {
    if (this.qzTimerId) { clearInterval(this.qzTimerId); this.qzTimerId = null; }
  }

  qzBegin() {
    this.qzAnswers = [];
    this.qzSpokenResults = [];
    this.qzIndex = 0;
    this.qzClearInputs();
    this.qzStage = 'ask';
    this.qzStartTimer();
  }

  // Records the answer without showing whether it was right, then moves on
  qzLock() {
    this.qzStopTimer();
    const q = this.qzCurrent;
    this.qzAnswers.push({ skill: q.skill, ok: this.qzEvaluate(), shown: q.shown, why: q.why });
    if (this.qzIndex < this.qzQuestions.length - 1) {
      this.qzIndex++;
      this.qzClearInputs();
      this.qzStartTimer();
    } else {
      this.qzStage = 'report';
      if (!this.doneSteps.includes(3)) this.doneSteps.push(3);
    }
  }

  qzStartSpoken() {
    this.qzSpokenIndex = 0;
    this.qzSpokenResults = [];
    this.oralHeard = '';
    this.oralNote = '';
    this.oralEditing = false;
    this.qzStage = 'speak';
    if (this.oralSttSupported) setTimeout(() => this.oralSpeak(), 400);
  }

  qzSkipSpoken() {
    this.oralStopListening();
    this.qzSpokenResults = [];
    this.qzStage = 'report';
  }

  qzSpokenDone(r: { heard: string; gotAnswer: boolean; gotIdea: boolean }) {
    this.qzSpokenResults.push(r);
    this.oralHeard = '';
    this.oralNote = '';
    if (this.qzSpokenIndex < this.qzSpoken.length - 1) {
      this.qzSpokenIndex++;
      setTimeout(() => this.oralSpeak(), 500);
    } else {
      this.qzStage = 'report';
    }
  }

  qzReset() {
    this.qzStopTimer();
    this.qzStage = 'intro';
    this.qzIndex = 0;
    this.qzClearInputs();
    this.qzAnswers = [];
    this.qzSpokenIndex = 0;
    this.qzSpokenResults = [];
  }

  /* ---------------- ORAL DEMO (two questions, voice only) ---------------- */
  oralQuestions = [
    {
      question: 'Why can we swap numbers when we add or multiply, but not when we subtract?',
      help: 'Explain in your own words. Give an example.',
      spoken: 'Why can we swap the numbers when we add or multiply, but not when we subtract? Explain in your own words, and give an example.',
      model: 'When we add or multiply, the order does not matter, for example 5 + 2 = 2 + 5. When we subtract, swapping changes the answer: 7 − 3 is 4, but 3 − 7 is not 4.',
      spokenModel: 'When we add or multiply, the order does not matter. For example, 5 plus 2 is the same as 2 plus 5. When we subtract, swapping changes the answer. 7 minus 3 is 4, but 3 minus 7 is not 4.',
      answer: 'order',
      answerWords: ['order', 'swap', 'same answer', 'different answer', 'does not matter', 'doesn t matter', 'any way'],
      ideaWords: ['example', 'for instance', 'such as', 'because', '=']
    },
    {
      question: 'Why can we distribute a number over a bracket with + or −, but not over a bracket with × or ÷?',
      help: 'Say what the number outside the bracket does, then give an example.',
      spoken: 'Why can we distribute a number over a bracket with a plus or a minus, but not over a bracket with a times or a divide? Say what the number outside the bracket does, then give an example.',
      model: 'The number outside multiplies each part in the bracket once. With + and −, that is exactly what the bracket means: 2(3 + 4) = 2 × 3 + 2 × 4 = 14. With ×, the number is already multiplied in once, so distributing multiplies it in twice: 2(3 × 4) = 24, but (2 × 3)(2 × 4) = 48. With ÷, distributing multiplies the top and the bottom, so the answer changes.',
      spokenModel: 'The number outside the bracket multiplies each part inside it once. With a plus or a minus, that is exactly what the bracket means. For example, 2 times the sum of 3 and 4 is 14, and 2 times 3 plus 2 times 4 is also 14. When the bracket has a times, the number is already multiplied in once, so distributing multiplies it in twice. 2 times the product of 3 and 4 is 24, but 2 times 3, multiplied by 2 times 4, is 48. With a divide, distributing multiplies the top and the bottom, so the answer changes.',
      answerWords: ['both', 'each part', 'each term', 'each one', 'each number', 'every', 'twice', '2 times', 'once', '1 time'],
      ideaWords: ['example', 'for instance', 'such as', 'because', '=']
    }
  ];

  oralQuestionsOld = [
    {
      question: 'What is b + b?',
      help: 'Say the answer, then explain how you got it.',
      spoken: 'What is b plus b? Say the answer, then explain how you got it.',
      model: 'b + b = 1b + 1b = 2b. Each b has a coefficient of 1, so 1 + 1 = 2.',
      answer: '2b',
      // Speech recognition writes "2b" in different ways, so all of these count
      answerWords: ['2b', '2 b', 'two b', 'two bs', '2 bs', 'to b', 'too b', '2 be', 'two be', 'tu b'],
      ideaWords: ['coefficient', 'co efficient', 'add', 'together', '1 + 1', '1 plus 1', 'one plus one']
    },
    {
      question: 'What is 3a + 2a?',
      help: 'Say the answer, then explain how you got it.',
      spoken: 'What is 3 a plus 2 a? Say the answer, then explain how you got it.',
      model: '3a + 2a = 5a. The coefficients are 3 and 2, so we add 3 + 2 = 5 and keep the a.',
      answer: '5a',
      answerWords: ['5a', '5 a', 'five a', '5 8', 'five 8', 'five eight', '5 hey', 'five hey'],
      ideaWords: ['coefficient', 'co efficient', 'add', 'together', '3 + 2', '3 plus 2', 'three plus two']
    }
  ];

  oralIndex = 0;
  oralStage: 'intro' | 'ask' | 'result' = 'intro';
  oralEditing = false;
  oralResults: { heard: string; gotAnswer: boolean; gotIdea: boolean }[] = [];
  oralListening = false;
  oralSpeaking = false;
  oralHeard = '';
  oralNote = '';
  private oralRec: any = null;
  private oralWantListening = false;   // true until the learner taps Stop or goes quiet
  private oralSilenceTimer: any = null;

  get oralCurrent(): any {
    return this.sampleTab === 3 ? this.qzSpoken[this.qzSpokenIndex] : this.oralQuestions[this.oralIndex];
  }
  get oralSttSupported(): boolean {
    const w = window as any;
    return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
  }
  get oralTtsSupported(): boolean { return 'speechSynthesis' in window; }

  // number of questions answered correctly
  get oralScore(): number { return this.oralResults.filter(r => r.gotAnswer).length; }

  get oralHeadline(): string {
    const total = this.oralQuestions.length;
    if (this.oralScore === total) return 'Excellent';
    if (this.oralScore > 0) return 'Good work';
    return 'Good try';
  }

  get oralMessage(): string {
    const total = this.oralQuestions.length;
    if (this.oralScore === total) return 'You explained both out loud. That is how we know you really understand.';
    if (this.oralScore > 0) return 'One right. Read the Remember box below to fix the other one.';
    return 'Read the Remember box below, then try again.';
  }

  // There is text to submit and we are not recording
  // Typing is open only when voice is unavailable, or after the learner taps "Fix a word"
  get oralCanType(): boolean {
    return !this.oralSttSupported || this.oralEditing;
  }

  get oralInReview(): boolean {
    return !this.oralListening && this.oralHeard.trim().length > 0;
  }

  get oralPrimaryLabel(): string {
    if (this.oralListening) return 'Stop';
    if (this.oralHeard.trim() || !this.oralSttSupported) return 'Submit answer';
    return 'Speak';
  }

  get oralPrimaryDisabled(): boolean {
    return !this.oralSttSupported && !this.oralHeard.trim();
  }

  oralPrimary() {
    if (this.oralListening) this.oralFinishListening();
    else if (this.oralHeard.trim()) this.oralCheck();
    else this.oralToggleMic();
  }

  oralRedo() {
    this.oralHeard = '';
    this.oralToggleMic();
  }

  oralSpeak() {
    if (!this.oralTtsSupported) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(this.oralCurrent.spoken);
    u.lang = 'en-ZA';
    u.rate = 0.95;
    u.onstart = () => this.zone.run(() => (this.oralSpeaking = true));
    u.onend = () => this.zone.run(() => (this.oralSpeaking = false));
    u.onerror = () => this.zone.run(() => (this.oralSpeaking = false));
    synth.speak(u);
  }

  oralHearing = false;   // true while the model answer is being read aloud

  // The "i" button: reads the model answer out loud. Tap again to stop.
  oralHearAnswer() {
    if (!this.oralTtsSupported) {
      this.oralNote = 'Your browser cannot read the answer out loud.';
      return;
    }
    const synth = window.speechSynthesis;
    if (this.oralHearing) {
      synth.cancel();
      this.oralHearing = false;
      this.oralNote = '';
      return;
    }
    this.oralStopListening();
    const u = new SpeechSynthesisUtterance(this.oralCurrent.spokenModel || this.oralCurrent.model);
    u.lang = 'en-ZA';
    u.rate = 0.95;
    const done = () => this.zone.run(() => {
      this.oralHearing = false;
      if (this.oralNote.startsWith('Playing')) this.oralNote = '';
    });
    u.onstart = () => this.zone.run(() => {
      this.oralHearing = true;
      this.oralNote = 'Playing the answer. Tap i to stop.';
    });
    u.onend = done;
    u.onerror = done;
    synth.speak(u);
  }

  /* Turns what the recogniser writes into maths:
     "bee plus bee" -> "b + b", "two b" -> "2b", "5 8" -> "5a", "B&B" -> "b and b" */
  private oralNormalise(input: string): string {
    const letters: Record<string, string> = { bee: 'b', be: 'b', hey: 'a', ay: 'a', see: 'c', sea: 'c', dee: 'd', why: 'y', ex: 'x' };
    const nums: Record<string, string> = { zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', nine: '9', ten: '10' };
    const twoSounds = ['to', 'too', 'tu'];
    const lead = ['is', 'are', 'get', 'gets', 'equals', 'answer', 'makes'];
    const isDigit = (t?: string) => !!t && /^\d+$/.test(t);
    const isOp = (t?: string) => t === '+' || t === '-' || t === '=';
    const isVar = (t?: string) => !!t && (/^[a-z]$/.test(t) || t in letters);

    const toks = input.toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9+\-= ]/g, ' ')
      .split(/\s+/).filter(Boolean)
      .map(t => t === 'plus' ? '+' : t === 'minus' ? '-' : (t === 'equals' || t === 'equal') ? '=' : t)
      .map(t => nums[t] ?? t);

    const out: string[] = [];
    for (let i = 0; i < toks.length; i++) {
      let t = toks[i];
      const prev = out[out.length - 1];
      const next = toks[i + 1];
      if (twoSounds.includes(t) && isVar(next) && (!prev || isOp(prev) || lead.includes(prev))) {
        t = '2';
      } else if (t === 'eight') {
        t = isDigit(prev) && !isVar(next) ? 'a' : '8';
      } else if (t in letters && (isDigit(prev) || isOp(prev) || isOp(next))) {
        t = letters[t];
      }
      out.push(t);
    }

    // glue a number to the single letter after it: "2 b" -> "2b"
    const merged: string[] = [];
    for (const t of out) {
      const p = merged[merged.length - 1];
      if (/^[a-z]$/.test(t) && isDigit(p)) merged[merged.length - 1] = p + t;
      else merged.push(t);
    }
    return merged.join(' ');
  }

  // Start listening, or stop if already listening
  oralToggleMic() {
    if (this.oralListening) { this.oralFinishListening(); return; }
    if (!this.oralSttSupported) return;
    if (this.oralTtsSupported) window.speechSynthesis.cancel();
    this.oralSpeaking = false;
    this.oralNote = '';
    this.oralHeard = '';
    this.oralEditing = false;
    this.oralWantListening = true;
    this.oralListening = true;
    this.oralBeginRecognition('');
  }

  // One recognition round. When the browser stops after a pause, we start again.
  private oralBeginRecognition(before: string) {
    const w = window as any;
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = 'en-US';
    rec.interimResults = true;
    rec.continuous = false;   // continuous mode repeats words on Android
    rec.maxAlternatives = 3;  // lets us pick the guess that looks like maths

    rec.onresult = (e: any) => this.zone.run(() => {
      if (this.oralRec !== rec) return;
      const res = e.results[e.results.length - 1];
      let best: string = res[0].transcript;
      for (let k = 0; k < res.length; k++) {
        const n = this.oralNormalise(res[k].transcript).split(' ');
        if (n.includes(this.oralCurrent.answer)) { best = res[k].transcript; break; }
      }
      this.oralHeard = (before + ' ' + best.trim()).trim();
      this.oralRestartSilenceTimer();
    });
    rec.onerror = (e: any) => this.zone.run(() => {
      if (this.oralRec !== rec) return;
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.oralWantListening = false;
        this.oralNote = 'The microphone is blocked. Allow it in your browser settings, or type your answer.';
      } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
        this.oralWantListening = false;
        this.oralNote = 'Something went wrong. Tap Speak to try again, or type your answer.';
      }
    });
    rec.onend = () => this.zone.run(() => {
      if (this.oralRec !== rec) return;   // an older session ending must not stop a newer one
      if (this.oralWantListening) {
        const kept = this.oralHeard;
        setTimeout(() => { if (this.oralWantListening) this.oralBeginRecognition(kept); }, 30);
      } else {
        this.oralListening = false;
        if (this.oralHeard) this.oralHeard = this.oralNormalise(this.oralHeard);
      }
    });

    this.oralRec = rec;
    try { rec.start(); } catch { this.oralListening = false; this.oralWantListening = false; }
    this.oralRestartSilenceTimer();
  }

  // 5 seconds of quiet ends the answer by itself
  private oralRestartSilenceTimer() {
    clearTimeout(this.oralSilenceTimer);
    this.oralSilenceTimer = setTimeout(() => this.zone.run(() => this.oralFinishListening()), 7000);
  }

  // Stop listening and mark what was said
  private oralFinishListening() {
    clearTimeout(this.oralSilenceTimer);
    this.oralWantListening = false;
    try { this.oralRec?.stop(); } catch { }
    this.oralListening = false;
    this.oralHeard = this.oralNormalise(this.oralHeard);
    this.oralNote = this.oralHeard
      ? 'Check the words. You can edit them before you submit.'
      : 'We did not hear anything. Tap Speak and talk a little louder, or type your answer.';
  }

  oralStopListening() {
    clearTimeout(this.oralSilenceTimer);
    this.oralWantListening = false;
    try { this.oralRec?.stop(); } catch { }
    this.oralListening = false;
    if (this.oralTtsSupported) window.speechSynthesis.cancel();
    this.oralSpeaking = false;
  }

  // Marks the answer, then moves to the next question or the result
  private oralCheck() {
    const q = this.oralCurrent;
    const norm = this.oralNormalise(this.oralHeard);
    const toks = norm.split(' ');
    const gotAnswer = q.answerAll
      ? q.answerAll.every((k: string) => toks.includes(k))
      : toks.includes(q.answer) || q.answerWords.some((k: string) => norm.includes(k));
    const gotIdea = q.ideaWords.some((k: string) => norm.includes(k));
    this.oralEditing = false;
    if (this.sampleTab === 3) { this.qzSpokenDone({ heard: norm, gotAnswer, gotIdea }); return; }
    this.oralResults.push({ heard: norm, gotAnswer, gotIdea });

    if (this.oralIndex < this.oralQuestions.length - 1) {
      this.oralIndex++;
      this.oralHeard = '';
      this.oralNote = '';
      setTimeout(() => this.oralSpeak(), 500);
    } else {
      this.oralStage = 'result';
    }
  }

  // From the intro screen: show the first question and read it aloud
  oralBegin() {
    this.oralStage = 'ask';
    if (this.oralSttSupported) setTimeout(() => this.oralSpeak(), 400);
  }

  oralReset() {
    this.oralStopListening();
    this.oralStage = 'intro';
    this.oralIndex = 0;
    this.oralResults = [];
    this.oralHeard = '';
    this.oralNote = '';
  }

  /* ---------------- PRACTICE: SAVED PROGRESS ---------------- */
  private readonly EX_KEY = 'practice-demo-progress-v5';
  showExResume = false;
  bodmasOpen = false;   // the "Need a BODMAS refresher?" dropdown
  toggleBodmas() { this.bodmasOpen = !this.bodmasOpen; }

  exSaved: {
    stage: 'lesson' | 'quiz'; section: number; index: number; score: number;
    log: { question: string; ok: boolean; explanation: string }[]
  } | null = null;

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

  get exResumeWhere(): string {
    const s = this.exSaved;
    if (!s) return '';
    const name = this.lessons[s.section].name;
    return s.stage === 'lesson' ? `the ${name} lesson` : `${name}, question ${s.index + 1}`;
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
    this.sampleTab = 0;
  }

  private initPractice() {
    const fresh = this.exStage === 'lesson' && this.exSection === 0 && this.exLog.length === 0;
    const saved = fresh ? this.readEx() : null;
    if (saved) {
      this.exSaved = saved;
      this.showExResume = true;
    }
  }

  sampleTabs = ['Watch', 'Learn', 'Explain', 'Test', 'Compete', 'Quiz', 'Past papers'];

  // The four sections on the demo tab bar (tab = the sampleTab number it opens)
  demoTabs = [
    { label: 'Study guide', tab: 0 },
    { label: 'Past papers', tab: 6 },
    { label: 'Test', tab: 3 },
    { label: 'Compete', tab: 4 },
  ];

  // Practice and Oral use the full-size cream card with the back button
  get isFocusTab(): boolean { return this.sampleTab === 1 || this.sampleTab === 2 || this.sampleTab === 3 || this.sampleTab === 5; }

  sample = {
videoTitle: 'Operations and the BODMAS rule',
    videoSrc: '/videos/watch1.mp4',

    exercise: {
      question: 'What is a variable?',
      options: [
        'A number that never changes, like 5 or 13',
        'The sign that shows two things are equal (=)',
        'A letter that stands for a number that can change or that we do not know yet',
        'The number in front of a letter, like the 3 in 3x',
        'The final answer to an equation'
      ],
      correct: 2,
      explanation: 'A variable is a symbol (like x) that stands for an unknown or changing number. In 2x + 5 = 13, x is the variable.'
    },

    quiz: {
      question: 'Simplify: 3x + 2x',
      options: ['5x', '6x', '5x²'],
      correct: 0,
      explanation: 'Add the like terms: 3x + 2x = 5x.'
    },
    board: [
      { name: 'Learner A', points: 480 },
      { name: 'Learner B', points: 455 },
      { name: 'Learner C', points: 430 }
    ]
  };

  // Exercise tab: a short lesson first, then 5 multiple choice questions
  variableLesson = {
    title: 'Algebra',
    name: 'Variables',
    definition: 'A <strong class="ex-hl">variable</strong> is a symbol, usually a letter like x, y or θ, that stands in for a number we do not know yet or a number that can change.',

    remember: [
      'A variable is a letter or a symbol, not a word.',
    ],
    questions: [
      {
        question: 'Tick all the statements that are true about a variable.',
        multi: true,
        options: [
          'It can stand for a number that changes',
          'It always stays the same and can never change',
          'It is usually written as a letter or a symbol',
          'It can stand for a number we do not know yet'
        ],
        answers: [0, 2, 3],
        correct: -1,
        explanation: 'A variable can be unknown, can change, and is usually a letter or symbol. It does not always stay the same.'
      },
      {
        question: 'Which of these can be used as a variable?',
        hint: 'Greek letters can be variables too.',
        options: ['table', 'plus', 'equals', 'ω'],
        correct: 3,
        explanation: 'ω is a symbol that can stand in for a number, just like x or y. Words like table or plus are not variables.'
      },
      {
        question: 'Thabo sells vetkoek at the school tuckshop. Some days he sells a lot and other days only a few. Which part of the story is the variable?',
        options: [
          'The school tuckshop',
          'How many vetkoek Thabo sells each day',
          'Thabo',
          'The vetkoek'
        ],
        correct: 1,
        explanation: 'The amount he sells is different from day to day, so it can change. That makes it the variable.'
      },
    ]
  };

  coefficientLesson = {
    title: 'Algebra',
    name: 'Coefficients',
    definition: 'A <strong class="hl-coef">coefficient</strong> is the number that multiplies a <strong class="hl-var">variable</strong>. In <strong class="hl-coef">3</strong><strong class="hl-var">𝑥</strong>, the variable is <strong class="hl-var">𝑥</strong> and the coefficient is <strong class="hl-coef">3</strong>, because 3𝑥 means <strong>3</strong> × <strong>𝑥</strong>.',

    remember: [
      'The <strong class="hl-coef">coefficient</strong> is the number written in front of the <strong class="hl-var">variable</strong>.',
      'In <strong class="hl-coef">3</strong><strong class="hl-var">𝑥</strong>, the 3 is the coefficient and 𝑥 is the variable.',
      'If no number is written, the coefficient is <strong class="hl-coef">1</strong>. So <strong class="hl-var">𝑥</strong> means <strong class="hl-coef">1</strong><strong class="hl-var">𝑥</strong>, which is <strong>1</strong> × <strong>𝑥</strong>.'
    ],
    questions: [
      {
        question: 'In the term 8k, which one is the variable and which one is the coefficient?',
        options: [
          'Variable: 8, coefficient: k',
          'Variable: k, coefficient: 8',
          'Variable: 8k, coefficient: 8',
          'There is no variable or coefficient'
        ],
        correct: 1,
        explanation: 'k is the letter that stands for a number, so it is the variable. 8 multiplies it, so 8 is the coefficient.'
      },
      {
        question: 'Tick all the statements that are true about a coefficient.',
        multi: true,
        options: [
          'It is the number that multiplies a variable',
          'In 7y, the coefficient is 7',
          'It is the letter in the term',
          'In 9a, it tells us we have 9 lots of a'
        ],
        answers: [0, 1, 3],
        correct: -1,
        explanation: 'A coefficient is the number that multiplies a variable. In 9a it shows we have 9 lots of a. The letter is the variable, not the coefficient.'
      },
      {
        question: 'Thabo sells each vetkoek for R5 and sells v vetkoek today. He makes 5v rand. Which part of 5v is the coefficient?',
        options: ['v', '5', 'The vetkoek', 'Thabo'],
        correct: 1,
        explanation: 'v is the variable because the number sold changes. The 5 multiplies v (R5 for each vetkoek), so 5 is the coefficient.'
      },
      {
        question: 'What is the coefficient of 𝑥 in the term 𝑥?',
        options: ['0', '1', '𝑥', 'There is no coefficient'],
        correct: 1,
        explanation: '𝑥 means 1 × 𝑥, so the coefficient is 1. When no number is written in front of a variable, it is 1.'
      },
    ]
  };

  expressionLesson = {
    title: 'Algebra',
    name: 'Expressions',
    definition: 'An <strong class="ex-hl">expression</strong> is a maths phrase made up of numbers (like 2, 6 or 15), variables (like a, b or r) and operations (+, −, ×, ÷).',


    remember: [
      'An expression has no equals sign (=).',
      'We simplify or evaluate an expression. We do not solve it.'
    ],
    questions: [
      {
        question: 'Which statement about an expression is true?',
        options: [
          'An expression always has an equals sign',
          'An expression never has an equals sign',
          'An expression always has an answer after it',
          'An expression can be solved to find x'
        ],
        correct: 1,
        explanation: 'An expression never has an equals sign. It is just numbers, variables and operations written together.'
      },
      {
        question: 'Tick all the statements that are true about an expression.',
        multi: true,
        options: [
          'It can have numbers in it',
          'It can have variables in it',
          'It can have operations like + and × in it',
          'It must have an equals sign'
        ],
        answers: [0, 1, 2],
        correct: -1,
        explanation: 'An expression can have numbers, variables and operations. It must never have an equals sign.'
      },
      {
        question: 'Which of these is an expression?',
        options: ['x = 9', '2x + 7 = 15', '5 + 3 = 8', '3y − 4'],
        correct: 3,
        explanation: '3y − 4 has a variable and an operation, and no equals sign. The others all have an = sign, so they are not expressions.'
      },
      {
        question: 'Tick all the expressions.',
        multi: true,
        options: ['5a + 2', 'x + 4 = 10', '7 − 3b', 'm = 6'],
        answers: [0, 2],
        correct: -1,
        explanation: '5a + 2 and 7 − 3b have no equals sign, so they are expressions. The other two have an = sign.'
      },
      {
        question: 'What can we do with the expression 3x + 5?',
        options: [
          'Solve it to find x',
          'Say whether it is true or false',
          'Simplify it or evaluate it',
          'Check that both sides are equal'
        ],
        correct: 2,
        explanation: 'We simplify or evaluate an expression. We cannot solve it, because it has no equals sign and there are no two sides to compare.'
      },
      {
        question: 'Thabo sells each vetkoek for R5 and sells v vetkoek today. Which expression shows how much money he makes?',
        options: ['5v', '5 + v', '5v = 65', 'v − 5'],
        correct: 0,
        explanation: 'Each vetkoek is R5, so v vetkoek bring in 5 × v = 5v. It is an expression because it has no equals sign.'
      },
    ]
  };

  equationLesson = {
    title: 'Algebra',
    name: 'Equations',
    definition: 'An <strong class="ex-hl">equation</strong> says that two expressions are equal. It always has an equals sign (=), and we can solve it to find the value of the variable.',

    remember: [
      'An equation always has an equals sign (=).',
    ],
    questions: [
      {
        question: 'Tick all the statements that are true about an equation.',
        multi: true,
        options: [
          'It has an equals sign',
          'It has two sides that are equal',
          'We can solve it to find the variable',
          'It can never have a variable in it'
        ],
        answers: [0, 1, 2],
        correct: -1,
        explanation: 'An equation has an equals sign, two equal sides, and we can solve it. It usually has a variable, so the last statement is false.'
      },
      {
        question: 'Which of these is an equation?',
        options: ['4a + 1', '7 × b', '2x + 7 = 15', 'x² − 3x'],
        correct: 2,
        explanation: 'An equation has an equals sign. 2x + 7 = 15 says that two expressions are equal.'
      },
      {
        question: 'Tick all the equations.',
        multi: true,
        options: ['x + 4 = 10', '5y − 2', 'm − 6 = 1', '2a + b'],
        answers: [0, 2],
        correct: -1,
        explanation: 'Only x + 4 = 10 and m − 6 = 1 have an equals sign. 5y − 2 and 2a + b are expressions.'
      },
      {
        question: 'Thabo sells each vetkoek for R5 and made R65 today. If v is the number of vetkoek he sold, which equation shows this?',
        options: ['5v', '5 + v', '5v = 65', '65v'],
        correct: 2,
        explanation: '5v is the money he makes. Setting it equal to R65 gives the equation 5v = 65.'
      },
    ]
  };

  // The three sections, in the order the learner sees them
  lessons: any[] = [
    {
      title: 'Step 1 · Learn',
      name: 'Commutative property',
      definition: 'The <strong class="ex-hl">commutative property</strong>  says you can swap the numbers when you add or multiply, and the answer stays the same.',
      remember: [
        'It works <strong>only</strong> with addition and multiplication: <span class="hl-yes">a&nbsp;+&nbsp;b = b&nbsp;+&nbsp;a</span> and <span class="hl-yes">a&nbsp;×&nbsp;b = b&nbsp;×&nbsp;a</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;b&nbsp;≠&nbsp;b&nbsp;−&nbsp;a</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('a', 'b') + '&nbsp;≠&nbsp;' + frac('b', 'a') + '</span>'
      ],

      questions: [
        {
          question: 'The rule is a\u00A0+\u00A0b\u00A0=\u00A0b\u00A0+\u00A0a. Let a\u00A0=\u00A02 and b\u00A0=\u00A03. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2 + 3 = 5',
            'B.\u00A0\u00A0 3 + 2 = 5',
            'C.\u00A0\u00A0 3 + 2 = 5 = 2 + 3',
            'D.\u00A0\u00A0 5 = 3 + 2',
            'E.\u00A0\u00A0 5 = 2 + 3',
            'F.\u00A0\u00A0 5 = 5',
            'G.\u00A0\u00A0 b + a = a + b'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Swapping a and b never changes the answer: 2 + 3 = 3 + 2 = 5.'
        },
        {
          question: 'The rule is a\u00A0×\u00A0b\u00A0=\u00A0b\u00A0×\u00A0a. Let a\u00A0=\u00A02 and b\u00A0=\u00A03. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2 × 3 = 6',
            'B.\u00A0\u00A0 3 × 2 = 6',
            'C.\u00A0\u00A0 3 × 2 = 6 = 2 × 3',
            'D.\u00A0\u00A0 6 = 3 × 2',
            'E.\u00A0\u00A0 6 = 2 × 3',
            'F.\u00A0\u00A0 6 = 6',
            'G.\u00A0\u00A0 b × a = a × b'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Swapping a and b never changes the answer: 2 × 3 = 3 × 2 = 6.'
        },
        {
          question: '<span class="hl-swap">Subtraction cannot be swapped.</span> Let a\u00A0=\u00A02 and b\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 4 − 2 = 2',
            'B.\u00A0\u00A0 2 − 4 ≠ 2',
            'C.\u00A0\u00A0 2 − 4 ≠ 4 − 2',
            'D.\u00A0\u00A0 2 − 4 = −2',
            'E.\u00A0\u00A0 4 − 2 ≠ −2',
            'F.\u00A0\u00A0 4 − 2 ≠ 2 − 4',
            'G.\u00A0\u00A0 b − a ≠ a − b'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Swapping the numbers changes the answer when you subtract: 2 − 4 = −2 but 4 − 2 = 2.'
        },
        {
          question: '<span class="hl-swap">Division cannot be swapped.</span> Let a\u00A0=\u00A02 and b\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            `A.\u00A0\u00A0 ${frac('4', '2')} = 2`,
            `B.\u00A0\u00A0 ${frac('2', '4')} ≠ 2`,
            `C.\u00A0\u00A0 ${frac('2', '4')} ≠ ${frac('4', '2')}`,
            `D.\u00A0\u00A0 ${frac('2', '4')} = 0.5`,
            `E.\u00A0\u00A0 ${frac('4', '2')} ≠ 0.5`,
            `F.\u00A0\u00A0 ${frac('4', '2')} ≠ ${frac('2', '4')}`,
            `G.\u00A0\u00A0 ${frac('b', 'a')} ≠ ${frac('a', 'b')}`
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: `All of them are true. Swapping the numbers changes the answer when you divide: ${frac('2', '4')} = 0.5 but ${frac('4', '2')} = 2.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Associative property',
      definition: 'The <strong class="ex-hl">associative property</strong>  says that when you add or multiply three numbers, it does not matter which two you group first.',
      remember: [
        'It works <strong>only</strong> with addition and multiplication: <span class="hl-yes">(a&nbsp;+&nbsp;b)&nbsp;+&nbsp;c = a&nbsp;+&nbsp;(b&nbsp;+&nbsp;c)</span> and <span class="hl-yes">(a&nbsp;×&nbsp;b)&nbsp;×&nbsp;c = a&nbsp;×&nbsp;(b&nbsp;×&nbsp;c)</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">(a&nbsp;−&nbsp;b)&nbsp;−&nbsp;c&nbsp;≠&nbsp;a&nbsp;−&nbsp;(b&nbsp;−&nbsp;c)</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + divLeft('a', 'b', 'c') + '&nbsp;≠&nbsp;' + divRight('a', 'b', 'c') + '</span>'
      ],
      questions: [
        {
          question: 'The rule is (a\u00A0+\u00A0b)\u00A0+\u00A0c\u00A0=\u00A0a\u00A0+\u00A0(b\u00A0+\u00A0c). Let a\u00A0=\u00A02, b\u00A0=\u00A03 and c\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 (2 + 3) + 4 = 9',
            'B.\u00A0\u00A0 2 + (3 + 4) = 9',
            'C.\u00A0\u00A0 (2 + 3) + 4 = 2 + (3 + 4)',
            'D.\u00A0\u00A0 9 = (2 + 3) + 4',
            'E.\u00A0\u00A0 9 = 2 + (3 + 4)',
            'F.\u00A0\u00A0 9 = 9',
            'G.\u00A0\u00A0 (a + b) + c = a + (b + c)'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Regrouping never changes the answer: (2 + 3) + 4 = 2 + (3 + 4) = 9.'
        },
        {
          question: 'The rule is (a\u00A0×\u00A0b)\u00A0×\u00A0c\u00A0=\u00A0a\u00A0×\u00A0(b\u00A0×\u00A0c). Let a\u00A0=\u00A02, b\u00A0=\u00A03 and c\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 (2 × 3) × 4 = 24',
            'B.\u00A0\u00A0 2 × (3 × 4) = 24',
            'C.\u00A0\u00A0 (2 × 3) × 4 = 2 × (3 × 4)',
            'D.\u00A0\u00A0 24 = (2 × 3) × 4',
            'E.\u00A0\u00A0 24 = 2 × (3 × 4)',
            'F.\u00A0\u00A0 24 = 24',
            'G.\u00A0\u00A0 (a × b) × c = a × (b × c)'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Regrouping never changes the answer: (2 × 3) × 4 = 2 × (3 × 4) = 24.'
        },
        {
          question: '<span class="hl-swap">Subtraction cannot be regrouped.</span> Let a\u00A0=\u00A08, b\u00A0=\u00A04 and c\u00A0=\u00A02. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 (8 − 4) − 2 = 2',
            'B.\u00A0\u00A0 8 − (4 − 2) ≠ 2',
            'C.\u00A0\u00A0 (8 − 4) − 2 ≠ 8 − (4 − 2)',
            'D.\u00A0\u00A0 8 − (4 − 2) = 6',
            'E.\u00A0\u00A0 (8 − 4) − 2 ≠ 6',
            'F.\u00A0\u00A0 8 − (4 − 2) ≠ (8 − 4) − 2',
            'G.\u00A0\u00A0 (a − b) − c ≠ a − (b − c)'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Regrouping changes the answer when you subtract: (8 − 4) − 2 = 2 but 8 − (4 − 2) = 6.'
        },
        {
          question: '<span class="hl-swap">Division cannot be regrouped.</span> Let a\u00A0=\u00A08, b\u00A0=\u00A04 and c\u00A0=\u00A02. Tick all the statements that are true.',
          multi: true,
          options: [
            `A.\u00A0\u00A0 ${divLeft('8', '4', '2')} = 1`,
            `B.\u00A0\u00A0 ${divRight('8', '4', '2')} ≠ 1`,
            `C.\u00A0\u00A0 ${divLeft('8', '4', '2')} ≠ ${divRight('8', '4', '2')}`,
            `D.\u00A0\u00A0 ${divRight('8', '4', '2')} = 4`,
            `E.\u00A0\u00A0 ${divLeft('8', '4', '2')} ≠ 4`,
            `F.\u00A0\u00A0 ${divRight('8', '4', '2')} ≠ ${divLeft('8', '4', '2')}`,
            `G.\u00A0\u00A0 ${divLeft('a', 'b', 'c')} ≠ ${divRight('a', 'b', 'c')}`
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: `All of them are true. Regrouping changes the answer when you divide: ${divLeft('8', '4', '2')} = 1 but ${divRight('8', '4', '2')} = 4.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Distributive property',
      definition: 'The <strong class="ex-hl">distributive property</strong>  says you can multiply a number by each part inside a bracket, and the answer stays the same.',
      remember: [
        'It works <strong>only</strong> when you multiply a bracket of additions or subtractions: <span class="hl-yes">a(b&nbsp;+&nbsp;c) = a&nbsp;×&nbsp;b&nbsp;+&nbsp;a&nbsp;×&nbsp;c</span> and <span class="hl-yes">a(b&nbsp;−&nbsp;c) = a&nbsp;×&nbsp;b&nbsp;−&nbsp;a&nbsp;×&nbsp;c</span>',
        'It does <strong>NOT</strong> work when the bracket is a multiplication: <span class="hl-no">a(b&nbsp;×&nbsp;c)&nbsp;≠&nbsp;(a&nbsp;×&nbsp;b)&nbsp;×&nbsp;(a&nbsp;×&nbsp;c)</span>',
        'It does <strong>NOT</strong> work when the bracket contains division: <span class="hl-no">a(' + frac('b', 'c') + ')&nbsp;≠&nbsp;' + frac('ab', 'ac') + '</span>'
      ],
      questions: [
        {
          question: 'The rule is a(b\u00A0+\u00A0c)\u00A0=\u00A0a\u00A0×\u00A0b\u00A0+\u00A0a\u00A0×\u00A0c. Let a\u00A0=\u00A02, b\u00A0=\u00A03 and c\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2(3 + 4) = 14',
            'B.\u00A0\u00A0 2 × 3 + 2 × 4 = 14',
            'C.\u00A0\u00A0 2(3 + 4) = 2 × 3 + 2 × 4',
            'D.\u00A0\u00A0 14 = 2(3 + 4)',
            'E.\u00A0\u00A0 14 = 2 × 3 + 2 × 4',
            'F.\u00A0\u00A0 14 = 14',
            'G.\u00A0\u00A0 a(b + c) = a × b + a × c'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. The 2 multiplies both numbers in the bracket: 2(3 + 4) = 2 × 3 + 2 × 4 = 14.'
        },
        {
          question: 'The rule is a(b\u00A0−\u00A0c)\u00A0=\u00A0a\u00A0×\u00A0b\u00A0−\u00A0a\u00A0×\u00A0c. Let a\u00A0=\u00A02, b\u00A0=\u00A05 and c\u00A0=\u00A03. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2(5 − 3) = 4',
            'B.\u00A0\u00A0 2 × 5 − 2 × 3 = 4',
            'C.\u00A0\u00A0 2(5 − 3) = 2 × 5 − 2 × 3',
            'D.\u00A0\u00A0 4 = 2(5 − 3)',
            'E.\u00A0\u00A0 4 = 2 × 5 − 2 × 3',
            'F.\u00A0\u00A0 4 = 4',
            'G.\u00A0\u00A0 a(b − c) = a × b − a × c'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. The 2 multiplies both numbers in the bracket: 2(5 − 3) = 2 × 5 − 2 × 3 = 4.'
        },
        {
          question: '<span class="hl-swap">A multiplication bracket cannot be distributed.</span> Let a\u00A0=\u00A02, b\u00A0=\u00A03 and c\u00A0=\u00A04. Tick all the statements that are true.',
          multi: true,
          options: [
            'A.\u00A0\u00A0 2(3 × 4) = 24',
            'B.\u00A0\u00A0 (2 × 3) × (2 × 4) ≠ 24',
            'C.\u00A0\u00A0 2(3 × 4) ≠ (2 × 3) × (2 × 4)',
            'D.\u00A0\u00A0 (2 × 3) × (2 × 4) = 48',
            'E.\u00A0\u00A0 2(3 × 4) ≠ 48',
            'F.\u00A0\u00A0 (2 × 3) × (2 × 4) ≠ 2(3 × 4)',
            'G.\u00A0\u00A0 a(b × c) ≠ (a × b) × (a × c)'
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: 'All of them are true. Distributing changes the answer when the bracket is a multiplication: 2(3 × 4) = 24 but (2 × 3) × (2 × 4) = 48.'
        },
        {
          question: '<span class="hl-swap">A bracket that contains division cannot be distributed.</span> Let a\u00A0=\u00A02, b\u00A0=\u00A04 and c\u00A0=\u00A06. Tick all the statements that are true.',
          multi: true,
          options: [
            `A.\u00A0\u00A0 2 × (${frac('4', '6')}) = ${frac('4', '3')}`,
            `B.\u00A0\u00A0 ${frac('2 × 4', '2 × 6')} ≠ ${frac('4', '3')}`,
            `C.\u00A0\u00A0 2 × (${frac('4', '6')}) ≠ ${frac('2 × 4', '2 × 6')}`,
            `D.\u00A0\u00A0 ${frac('2 × 4', '2 × 6')} = ${frac('2', '3')}`,
            `E.\u00A0\u00A0 2 × (${frac('4', '6')}) ≠ ${frac('2', '3')}`,
            `F.\u00A0\u00A0 ${frac('2 × 4', '2 × 6')} ≠ 2 × (${frac('4', '6')})`,
            `G.\u00A0\u00A0 a × (${frac('b', 'c')}) ≠ ${frac('a × b', 'a × c')}`
          ],
          answers: [0, 1, 2, 3, 4, 5, 6],
          correct: -1,
          explanation: `All of them are true. Distributing changes the answer when the bracket contains division: 2 × (${frac('4', '6')}) = ${frac('4', '3')} but ${frac('2 × 4', '2 × 6')} = ${frac('2', '3')}.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Additive identity property',
      definition: 'The <strong class="ex-hl">additive identity property</strong> says that when you add 0 to a, nothing changes. You get a.',
      remember: [
        'It works with <strong>addition</strong>: <span class="hl-yes">0&nbsp;+&nbsp;a = a</span> and <span class="hl-yes">a&nbsp;+&nbsp;0 = a</span>',
        'It works with <strong>subtraction</strong> only one way: <span class="hl-yes">a&nbsp;−&nbsp;0 = a</span> but <span class="hl-no">0&nbsp;−&nbsp;a&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for multiplication: <span class="hl-no">a&nbsp;×&nbsp;0&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('0', 'a') + '&nbsp;≠&nbsp;a</span>'
      ],
      questions: [
        {
          question: 'What is a + 0?',
          options: ['0', 'a', '0a', '1'],
          correct: 1,
          explanation: 'Adding 0 changes nothing, so 0 + a = a.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['0 + a = a', '0 + 8 = 8', 'a + 0 = a', '0 + a = 0'],
          answers: [0, 1, 2],
          correct: -1,
          explanation: 'Adding 0 always gives the same number back. 0 + a is a, not 0.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Multiplicative identity property',
      definition: 'The <strong class="ex-hl">multiplicative identity property</strong> says that when you multiply a by 1, nothing changes. You get a.',
      remember: [
        'It works with <strong>multiplication</strong>: <span class="hl-yes">1&nbsp;×&nbsp;a = a</span> and <span class="hl-yes">a&nbsp;×&nbsp;1 = a</span>',
        'It works with <strong>division</strong> only one way: <span class="hl-yes">' + frac('a', '1') + '&nbsp;=&nbsp;a</span> but <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;1&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;1&nbsp;≠&nbsp;a</span>'
      ],
      questions: [
        {
          question: 'What is a × 1?',
          options: ['1', 'a', '1 + a', '0'],
          correct: 1,
          explanation: 'Multiplying by 1 changes nothing, so 1 × a = a.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['1 × a = a', '1 × 9 = 9', 'a × 1 = a', '1 × a = 1'],
          answers: [0, 1, 2],
          correct: -1,
          explanation: 'Multiplying by 1 always gives the same number back. 1 × a is a, not 1.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Zero property of multiplication',
      definition: 'The <strong class="ex-hl">zero property of multiplication</strong> says that when you multiply a by 0, the answer is always 0.',
      remember: [
        'It works with <strong>multiplication</strong>: <span class="hl-yes">0&nbsp;×&nbsp;a = 0</span> and <span class="hl-yes">a&nbsp;×&nbsp;0 = 0</span>',
        'It works with <strong>division</strong> only one way: <span class="hl-yes">' + frac('0', 'a') + '&nbsp;=&nbsp;0</span> but <span class="hl-no">' + frac('a', '0') + '&nbsp;is undefined</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;0&nbsp;≠&nbsp;0</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;0&nbsp;≠&nbsp;0</span>'
      ],
      questions: [
        {
          question: 'What is 0 × a?',
          options: ['a', '0', '1', 'It is undefined'],
          correct: 1,
          explanation: 'Anything multiplied by 0 is 0, so 0 × a = 0.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['0 × a = 0', '0 × 25 = 0', 'a × 0 = 0', '0 × a = a'],
          answers: [0, 1, 2],
          correct: -1,
          explanation: 'Multiplying by 0 wipes out the number, so the answer is 0.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Subtracting 0 from a',
      definition: 'When you subtract <strong class="ex-hl">0</strong> from a, nothing changes. You get a.',
      remember: [
        '<span class="hl-yes">a&nbsp;−&nbsp;0 = a</span>',
        'It works with <strong>addition</strong> too: <span class="hl-yes">a&nbsp;+&nbsp;0 = a</span>',
        'It does <strong>NOT</strong> work the other way round: <span class="hl-no">0&nbsp;−&nbsp;a&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for multiplication: <span class="hl-no">a&nbsp;×&nbsp;0&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('a', '0') + '&nbsp;is undefined</span>'
      ],
      questions: [
        {
          question: 'What is a − 0?',
          options: ['0', 'a', '−a', '1'],
          correct: 1,
          explanation: 'Taking 0 away changes nothing, so a − 0 = a.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['a − 0 = a', '9 − 0 = 9', '0 − a = a', 'a − 0 = 0'],
          answers: [0, 1],
          correct: -1,
          explanation: 'a − 0 = a and 9 − 0 = 9. But 0 − a is −a, not a, because you cannot swap when you subtract.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Subtracting a from 0',
      definition: 'When you subtract a from <strong class="ex-hl">0</strong>, you get the negative of a.',
      remember: [
        'It works with <strong>subtraction</strong>: <span class="hl-yes">0&nbsp;−&nbsp;a = −a</span>',
        'You cannot swap it: <span class="hl-no">0&nbsp;−&nbsp;a&nbsp;≠&nbsp;a&nbsp;−&nbsp;0</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">0&nbsp;+&nbsp;a&nbsp;≠&nbsp;−a</span>',
        'It does <strong>NOT</strong> work for multiplication: <span class="hl-no">0&nbsp;×&nbsp;a&nbsp;≠&nbsp;−a</span>',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('0', 'a') + '&nbsp;≠&nbsp;−a</span>'
      ],
      questions: [
        {
          question: 'What is 0 − a?',
          options: ['a', '−a', '0', '1'],
          correct: 1,
          explanation: '0 − a = −a. Starting at 0 and taking away a goes below zero.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['0 − a = −a', '0 − 7 = −7', '0 − a = a', 'a − 0 = a'],
          answers: [0, 1, 3],
          correct: -1,
          explanation: '0 − a = −a and 0 − 7 = −7. Taking 0 away from a changes nothing: a − 0 = a.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Additive inverse',
      definition: 'The <strong class="ex-hl">additive inverse</strong> of a is −a. When you add a number and its additive inverse, the answer is 0.',
      remember: [
        '<span class="hl-yes">a&nbsp;+&nbsp;(−a) = 0</span>',
        'It works with <strong>subtraction</strong>: <span class="hl-yes">a&nbsp;−&nbsp;a = 0</span>',
        'It does <strong>NOT</strong> work for multiplication: <span class="hl-no">a&nbsp;×&nbsp;(−a)&nbsp;≠&nbsp;0</span> (it gives −a<sup>2</sup>)',
        'It does <strong>NOT</strong> work for division: <span class="hl-no">' + frac('a', '−a') + '&nbsp;≠&nbsp;0</span> (it gives −1)'
      ],
      questions: [
        {
          question: 'What is 7 + (−7)?',
          options: ['14', '0', '−14', '1'],
          correct: 1,
          explanation: 'A number plus its additive inverse is always 0, so 7 + (−7) = 0.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['a + (−a) = 0', '5 − 5 = 0', 'a − a = a', '−a + a = 0'],
          answers: [0, 1, 3],
          correct: -1,
          explanation: 'a + (−a) = 0, 5 − 5 = 0 and −a + a = 0. But a − a is 0, not a.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Dividing 0 by a',
      definition: 'When you divide <strong class="ex-hl">0</strong> by a, the answer is 0 (as long as a is not 0).',
      remember: [
        'It works with <strong>division</strong>: <span class="hl-yes">' + frac('0', 'a') + '&nbsp;=&nbsp;0</span> (a is not 0)',
        'It does <strong>NOT</strong> work the other way round: <span class="hl-no">' + frac('a', '0') + '&nbsp;is undefined</span>',
        'It works with <strong>multiplication</strong>: <span class="hl-yes">0&nbsp;×&nbsp;a = 0</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">0&nbsp;+&nbsp;a&nbsp;≠&nbsp;0</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">0&nbsp;−&nbsp;a&nbsp;≠&nbsp;0</span>'
      ],
      questions: [
        {
          question: `What is ${frac('0', 'a')} (when a is not 0)?`,
          options: ['a', '0', 'It is undefined', '1'],
          correct: 1,
          explanation: `0 shared into a groups is still 0, so ${frac('0', 'a')} = 0.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `${frac('0', 'a')} = 0`,
            `${frac('0', '8')} = 0`,
            `${frac('0', 'a')} = a`,
            `${frac('0', '5')} is undefined`
          ],
          answers: [0, 1],
          correct: -1,
          explanation: `${frac('0', 'a')} = 0 and ${frac('0', '8')} = 0. These are fine, they are not undefined.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Dividing by zero',
      definition: 'You can <strong class="ex-hl">NOT</strong> divide a by 0. The answer is undefined.',
      remember: [
        'Only <strong>division</strong> breaks: <span class="hl-no">' + frac('a', '0') + '&nbsp;is undefined</span>',
        'Addition is fine: <span class="hl-yes">a&nbsp;+&nbsp;0 = a</span>',
        'Subtraction is fine: <span class="hl-yes">a&nbsp;−&nbsp;0 = a</span>',
        'Multiplication is fine: <span class="hl-yes">a&nbsp;×&nbsp;0 = 0</span>'
      ],
      questions: [
        {
          question: `What do we say about ${frac('8', '0')}?`,
          options: ['It equals 0', 'It equals 8', 'It is undefined', 'It equals 1'],
          correct: 2,
          explanation: 'You cannot divide by 0, so the answer is undefined.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `${frac('8', '0')} is undefined`,
            `${frac('a', '0')} = 0`,
            `${frac('0', '8')} = 0`,
            `${frac('8', '0')} = 8`
          ],
          answers: [0, 2],
          correct: -1,
          explanation: `${frac('8', '0')} is undefined, but ${frac('0', '8')} = 0. The 0 on top is fine. The 0 at the bottom is not.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Adding 1 to a',
      definition: 'When you add <strong class="ex-hl">1</strong> to a, the 1 stays in the expression. Nothing disappears.',
      remember: [
        'With <strong>addition</strong> the 1 stays and you can swap: <span class="hl-yes">1&nbsp;+&nbsp;a = a&nbsp;+&nbsp;1</span>',
        'With <strong>subtraction</strong> the 1 stays, but you cannot swap: <span class="hl-no">1&nbsp;−&nbsp;a&nbsp;≠&nbsp;a&nbsp;−&nbsp;1</span>',
        'With <strong>multiplication</strong> the 1 disappears: <span class="hl-yes">1&nbsp;×&nbsp;a = a</span>',
        'With <strong>division</strong> the 1 only disappears at the bottom: <span class="hl-yes">' + frac('a', '1') + '&nbsp;=&nbsp;a</span> but <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;a</span>'
      ],
      questions: [
        {
          question: 'What is 1 + a?',
          options: ['a', 'a + 1', '1a', '1'],
          correct: 1,
          explanation: 'Adding 1 to a gives 1 + a. The 1 stays in the expression.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['1 + a = a + 1', '1 + a = a', 'a + 1 = 1 + a', '1 + a = 1'],
          answers: [0, 2],
          correct: -1,
          explanation: 'You can swap the order when you add, so 1 + a = a + 1. But 1 + a is not a, and it is not 1.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Subtracting a from 1',
      definition: 'When you subtract a from <strong class="ex-hl">1</strong>, the 1 stays in the expression.',
      remember: [
        'It works with <strong>subtraction</strong>: <span class="hl-yes">1&nbsp;−&nbsp;a = −a&nbsp;+&nbsp;1</span>',
        'You cannot swap it: <span class="hl-no">1&nbsp;−&nbsp;a&nbsp;≠&nbsp;a&nbsp;−&nbsp;1</span>',
        'Addition can swap: <span class="hl-yes">1&nbsp;+&nbsp;a = a&nbsp;+&nbsp;1</span>',
        'Multiplication, the 1 disappears: <span class="hl-yes">1&nbsp;×&nbsp;a = a</span>',
        'Division cannot swap: <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;' + frac('a', '1') + '</span>'
      ],
      questions: [
        {
          question: 'Which of these is the same as 1 − a?',
          options: ['−a + 1', 'a − 1', 'a', '−1'],
          correct: 0,
          explanation: '1 − a = −a + 1. The order changes, but the minus stays with a. It is not the same as a − 1.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['1 − a = −a + 1', '1 − a = a − 1', '−a + 1 = 1 − a', '1 − a = a'],
          answers: [0, 2],
          correct: -1,
          explanation: '1 − a = −a + 1, so −a + 1 = 1 − a as well. But 1 − a is not a − 1, because you cannot swap the numbers when you subtract.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Dividing 1 by a',
      definition: 'When you divide <strong class="ex-hl">1</strong> by a, you get a fraction with 1 on top and a at the bottom.',
      remember: [
        'It works with <strong>division</strong>: <span class="hl-yes">' + frac('1', 'a') + '&nbsp;=&nbsp;a<sup>−1</sup></span>',
        'You cannot swap it: <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;' + frac('a', '1') + '</span>',
        'It works with <strong>multiplication</strong>: <span class="hl-yes">a&nbsp;×&nbsp;' + frac('1', 'a') + '&nbsp;=&nbsp;1</span>',
        'It is <strong>NOT</strong> addition or subtraction (in general): <span class="hl-no">1&nbsp;+&nbsp;a&nbsp;≠&nbsp;' + frac('1', 'a') + '</span> and <span class="hl-no">1&nbsp;−&nbsp;a&nbsp;≠&nbsp;' + frac('1', 'a') + '</span>'
      ],
      questions: [
        {
          question: `What is ${frac('1', 'a')}?`,
          options: [frac('1', 'a'), frac('a', '1'), 'a', '1'],
          correct: 0,
          explanation: `1 ÷ a is ${frac('1', 'a')}. The first number goes on top.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `a<sup>−1</sup> = ${frac('1', 'a')}`,
            `${frac('1', 'a')} = a`,
            `${frac('1', '4')} = 0.25`,
            `${frac('1', 'a')} = ${frac('a', '1')}`
          ],
          answers: [0, 2],
          correct: -1,
          explanation: `${frac('1', 'a')} stays as ${frac('1', 'a')}. It is not a, and it is not ${frac('a', '1')}, because you cannot swap when you divide.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Dividing a by 1',
      definition: 'When you divide a by <strong class="ex-hl">1</strong>, nothing changes. You get a.',
      remember: [
        'It works with <strong>division</strong>: <span class="hl-yes">' + frac('a', '1') + '&nbsp;=&nbsp;a</span>',
        'You cannot swap it: <span class="hl-no">' + frac('1', 'a') + '&nbsp;≠&nbsp;a</span>',
        'It works with <strong>multiplication</strong>: <span class="hl-yes">a&nbsp;×&nbsp;1 = a</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;1&nbsp;≠&nbsp;a</span>',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;1&nbsp;≠&nbsp;a</span>'
      ],
      questions: [
        {
          question: `What is ${frac('a', '1')}?`,
          options: ['a', '1', frac('1', 'a'), '0'],
          correct: 0,
          explanation: `Dividing by 1 changes nothing, so ${frac('a', '1')} = a.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `${frac('a', '1')} = a`,
            `${frac('9', '1')} = 9`,
            `${frac('a', '1')} = 1`,
            `${frac('a', '1')} = ${frac('1', 'a')}`
          ],
          answers: [0, 1],
          correct: -1,
          explanation: `${frac('a', '1')} = a and ${frac('9', '1')} = 9. It is not ${frac('1', 'a')}, because you cannot swap when you divide.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Multiplicative inverse',
      definition: 'The <strong class="ex-hl">multiplicative inverse</strong> (reciprocal) of a is ' + frac('1', 'a') + '. When you multiply a number by its reciprocal, the answer is 1.',
      remember: [
        '<span class="hl-yes">a&nbsp;×&nbsp;' + frac('1', 'a') + '&nbsp;=&nbsp;1</span> (when a is not 0)',
        '<span class="hl-yes">' + frac('a', 'a') + '&nbsp;=&nbsp;1</span> (when a is not 0)',
        'Zero has <strong>NO</strong> reciprocal: <span class="hl-no">' + frac('1', '0') + '&nbsp;is undefined</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;' + frac('1', 'a') + '&nbsp;≠&nbsp;1</span> (in general)',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;a&nbsp;=&nbsp;0, not 1</span>'
      ],
      questions: [
        {
          question: `What is 5 × ${frac('1', '5')}?`,
          options: ['0', '1', '5', '25'],
          correct: 1,
          explanation: `A number times its reciprocal is always 1, so 5 × ${frac('1', '5')} = 1.`
        },
        {
          question: 'Tick all the true statements (a is not 0).',
          multi: true,
          options: [
            `a × ${frac('1', 'a')} = 1`,
            `${frac('a', 'a')} = 1`,
            `${frac('7', '7')} = 0`,
            `The reciprocal of 4 is ${frac('1', '4')}`
          ],
          answers: [0, 1, 3],
          correct: -1,
          explanation: `Any number divided by itself is 1, so ${frac('7', '7')} = 1, not 0. The reciprocal of 4 is ${frac('1', '4')}.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Multiplying with negatives',
      definition: 'When you multiply with <strong class="ex-hl">negative numbers</strong>, the signs decide whether the answer is positive or negative.',
      remember: [
        '<span class="hl-yes">(−a)(−b)&nbsp;=&nbsp;ab</span> (negative × negative = positive)',
        '<span class="hl-yes">(−a)(b)&nbsp;=&nbsp;−ab</span> (negative × positive = negative)',
        '<span class="hl-yes">−1&nbsp;×&nbsp;a&nbsp;=&nbsp;−a</span> and <span class="hl-yes">−(−a)&nbsp;=&nbsp;a</span>',
        'It does <strong>NOT</strong> work like this: <span class="hl-no">(−a)(−b)&nbsp;≠&nbsp;−ab</span>',
        'With <strong>addition</strong>, two negatives stay negative: <span class="hl-yes">(−a)&nbsp;+&nbsp;(−b) = −(a&nbsp;+&nbsp;b)</span>',
        'With <strong>subtraction</strong>, taking away a negative adds: <span class="hl-yes">(−a)&nbsp;−&nbsp;(−b) = −a&nbsp;+&nbsp;b</span>',
        'With <strong>division</strong>, the same sign rules as multiplication: <span class="hl-yes">' + frac('−a', '−b') + '&nbsp;=&nbsp;' + frac('a', 'b') + '</span> and <span class="hl-yes">' + frac('−a', 'b') + '&nbsp;=&nbsp;−' + frac('a', 'b') + '</span>'
      ],
      questions: [
        {
          question: 'What is (−3) × (−4)?',
          options: ['−12', '12', '−7', '7'],
          correct: 1,
          explanation: 'A negative times a negative is positive, so (−3)(−4) = 12.'
        },
        {
          question: 'What is −1 × a?',
          options: ['a', '−a', '1', '−1'],
          correct: 1,
          explanation: 'Multiplying by −1 flips the sign, so −1 × a = −a.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['(−2)(−5) = 10', '(−2)(5) = −10', '−(−6) = 6', '(−3)(−3) = −9'],
          answers: [0, 1, 2],
          correct: -1,
          explanation: '(−3)(−3) = 9, not −9. Two negatives multiplied always give a positive.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Minus in front of a bracket',
      definition: 'A <strong class="ex-hl">minus sign in front of a bracket</strong> changes the sign of every term inside the bracket.',
      remember: [
        '<span class="hl-yes">−(a&nbsp;+&nbsp;b)&nbsp;=&nbsp;−a&nbsp;−&nbsp;b</span>',
        '<span class="hl-yes">−(a&nbsp;−&nbsp;b)&nbsp;=&nbsp;−a&nbsp;+&nbsp;b</span>',
        'It does <strong>NOT</strong> only change the first term: <span class="hl-no">−(a&nbsp;+&nbsp;b)&nbsp;≠&nbsp;−a&nbsp;+&nbsp;b</span>',
        'With <strong>multiplication</strong>, only one factor changes sign: <span class="hl-yes">−(a&nbsp;×&nbsp;b) = (−a)&nbsp;×&nbsp;b</span> but <span class="hl-no">−(a&nbsp;×&nbsp;b)&nbsp;≠&nbsp;(−a)(−b)</span>',
        'With <strong>division</strong>, only the top or the bottom changes sign: <span class="hl-yes">−' + frac('a', 'b') + '&nbsp;=&nbsp;' + frac('−a', 'b') + '</span> but <span class="hl-no">−' + frac('a', 'b') + '&nbsp;≠&nbsp;' + frac('−a', '−b') + '</span>'
      ],
      questions: [
        {
          question: 'What is −(x + 3)?',
          options: ['−x + 3', '−x − 3', 'x − 3', '−x'],
          correct: 1,
          explanation: 'The minus changes both signs: −(x + 3) = −x − 3. It is the same as −1 × (x + 3).'
        },
        {
          question: 'What is −(5 − y)?',
          options: ['−5 − y', '−5 + y', '5 + y', '5 − y'],
          correct: 1,
          explanation: 'The minus changes both signs: −(5 − y) = −5 + y.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: ['−(a + b) = −a − b', '−(a − b) = −a + b', '−(a + b) = −a + b', '−(2 + 3) = −2 − 3'],
          answers: [0, 1, 3],
          correct: -1,
          explanation: 'Every term inside the bracket changes sign. −(a + b) = −a − b, not −a + b.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Zero product property',
      definition: 'The <strong class="ex-hl">zero product property</strong> says that if two numbers multiply to give 0, then at least one of them must be 0.',
      remember: [
        '<span class="hl-yes">If a&nbsp;×&nbsp;b = 0, then a = 0 or b = 0</span>',
        '<span class="hl-yes">If (x&nbsp;−&nbsp;2)(x&nbsp;+&nbsp;3) = 0, then x&nbsp;−&nbsp;2 = 0 or x&nbsp;+&nbsp;3 = 0</span>',
        'It only works when the answer is 0: <span class="hl-no">If a&nbsp;×&nbsp;b = 6, it does NOT mean a = 6 or b = 6</span>',
        'It does <strong>NOT</strong> work for addition: <span class="hl-no">a&nbsp;+&nbsp;b = 0 does NOT mean a = 0 or b = 0</span> (3&nbsp;+&nbsp;(−3) = 0)',
        'It does <strong>NOT</strong> work for subtraction: <span class="hl-no">a&nbsp;−&nbsp;b = 0 does NOT mean a = 0 or b = 0</span> (5&nbsp;−&nbsp;5 = 0)',
        'With <strong>division</strong>, only the top can be 0: <span class="hl-yes">If ' + frac('a', 'b') + '&nbsp;=&nbsp;0, then a = 0</span> (b is not 0)'
      ],
      questions: [
        {
          question: 'If (x − 4)(x + 1) = 0, what are the possible values of x?',
          options: ['4 only', '−1 only', '4 or −1', '0'],
          correct: 2,
          explanation: 'Either x − 4 = 0, so x = 4, or x + 1 = 0, so x = −1.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            'If a × b = 0, then a = 0 or b = 0',
            'If a × b = 0, then a and b must both be 0',
            'If 3m = 0, then m = 0',
            'If x × y = 12, then x = 12 or y = 12'
          ],
          answers: [0, 2],
          correct: -1,
          explanation: 'Only one of them has to be 0. And the rule only works when the product is 0, not 12.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Division over addition',
      definition: 'When the <strong class="ex-hl">top</strong> of a fraction has an addition or subtraction, you can split it into separate fractions with the same bottom.',
      remember: [
        '<span class="hl-yes">' + frac('a + b', 'c') + '&nbsp;=&nbsp;' + frac('a', 'c') + '&nbsp;+&nbsp;' + frac('b', 'c') + '</span>',
        '<span class="hl-yes">' + frac('a − b', 'c') + '&nbsp;=&nbsp;' + frac('a', 'c') + '&nbsp;−&nbsp;' + frac('b', 'c') + '</span>',
        'With <strong>multiplication</strong> on top you can share the division: <span class="hl-yes">' + frac('a × b', 'c') + '&nbsp;=&nbsp;' + frac('a', 'c') + '&nbsp;×&nbsp;b</span>',
        'With <strong>division</strong> at the bottom you can split it: <span class="hl-yes">' + frac('a', 'b × c') + '&nbsp;=&nbsp;' + divLeft('a', 'b', 'c') + '</span>',
        'It does <strong>NOT</strong> work for the bottom: <span class="hl-no">' + frac('c', 'a + b') + '&nbsp;≠&nbsp;' + frac('c', 'a') + '&nbsp;+&nbsp;' + frac('c', 'b') + '</span>'
      ],
      questions: [
        {
          question: `Which is the same as ${frac('6 + 9', '3')}?`,
          options: [
            `${frac('6', '3')} + ${frac('9', '3')}`,
            `${frac('6', '3')} + 9`,
            `6 + ${frac('9', '3')}`,
            `${frac('3', '6')} + ${frac('3', '9')}`
          ],
          correct: 0,
          explanation: `Each part on top is divided by 3: ${frac('6 + 9', '3')} = ${frac('6', '3')} + ${frac('9', '3')} = 2 + 3 = 5.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            `${frac('8 + 4', '2')} = ${frac('8', '2')} + ${frac('4', '2')}`,
            `${frac('2', '4 + 4')} = ${frac('2', '4')} + ${frac('2', '4')}`,
            `${frac('a + b', 'c')} = ${frac('a', 'c')} + ${frac('b', 'c')}`,
            `${frac('c', 'a + b')} = ${frac('c', 'a')} + ${frac('c', 'b')}`
          ],
          answers: [0, 2],
          correct: -1,
          explanation: `You can only split the top. ${frac('2', '4 + 4')} = ${frac('2', '8')} = 0.25, but ${frac('2', '4')} + ${frac('2', '4')} = 1.`
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Properties of equality',
      definition: 'An equation is like a balanced scale. Whatever you do to <strong class="ex-hl">one side</strong>, you must do to the <strong class="ex-hl">other side</strong> to keep it balanced.',
      remember: [
        'If a = b, then <span class="hl-yes">a&nbsp;+&nbsp;c = b&nbsp;+&nbsp;c</span> and <span class="hl-yes">a&nbsp;−&nbsp;c = b&nbsp;−&nbsp;c</span>',
        'If a = b, then <span class="hl-yes">a&nbsp;×&nbsp;c = b&nbsp;×&nbsp;c</span> and <span class="hl-yes">' + frac('a', 'c') + '&nbsp;=&nbsp;' + frac('b', 'c') + '</span> (c is not 0)',
        'Doing something to only one side <strong>breaks</strong> the equation: <span class="hl-no">a&nbsp;=&nbsp;b does NOT mean a&nbsp;+&nbsp;c&nbsp;=&nbsp;b</span>'
      ],
      questions: [
        {
          question: 'To solve x + 5 = 12, what do we do to both sides?',
          options: ['Add 5', 'Subtract 5', 'Multiply by 5', 'Divide by 5'],
          correct: 1,
          explanation: 'Subtract 5 from both sides to undo the + 5: x = 12 − 5 = 7.'
        },
        {
          question: 'You have 3x = 18. What do you get when you divide both sides by 3?',
          options: ['x = 6', 'x = 15', 'x = 54', 'x = 21'],
          correct: 0,
          explanation: 'Divide both sides by 3: x = 18 ÷ 3 = 6.'
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            'If a = b, then a + c = b + c',
            'If a = b, then 3a = 3b',
            'If a = b, then a + 2 = b',
            'If a = b, then a − c = b − c'
          ],
          answers: [0, 1, 3],
          correct: -1,
          explanation: 'You must do the same thing to both sides. a + 2 = b changes only one side.'
        }
      ]
    },
    {
      title: 'Step 1 · Learn',
      name: 'Exponent properties',
      definition: 'An <strong class="ex-hl">exponent</strong> tells you how many times to multiply a number by itself. Exponents of 1, 0 and negative numbers have special rules.',
      remember: [
        '<span class="hl-yes">a<sup>1</sup>&nbsp;=&nbsp;a</span>',
        '<span class="hl-yes">a<sup>0</sup>&nbsp;=&nbsp;1</span> (when a is not 0)',
        '<span class="hl-yes">a<sup>−n</sup>&nbsp;=&nbsp;' + frac('1', 'a<sup>n</sup>') + '</span>',
        'It does <strong>NOT</strong> work like this: <span class="hl-no">a<sup>0</sup>&nbsp;≠&nbsp;0</span>',
        'With <strong>multiplication</strong>, add the exponents: <span class="hl-yes">a<sup>m</sup>&nbsp;×&nbsp;a<sup>n</sup> = a<sup>m&nbsp;+&nbsp;n</sup></span>',
        'With <strong>division</strong>, subtract the exponents: <span class="hl-yes">a<sup>m</sup>&nbsp;÷&nbsp;a<sup>n</sup> = a<sup>m&nbsp;−&nbsp;n</sup></span>',
        'It does <strong>NOT</strong> work for addition or subtraction: <span class="hl-no">a<sup>m</sup>&nbsp;+&nbsp;a<sup>n</sup>&nbsp;≠&nbsp;a<sup>m&nbsp;+&nbsp;n</sup></span> and <span class="hl-no">a<sup>m</sup>&nbsp;−&nbsp;a<sup>n</sup>&nbsp;≠&nbsp;a<sup>m&nbsp;−&nbsp;n</sup></span>'
      ],
      questions: [
        {
          question: 'What is 5<sup>0</sup>?',
          options: ['0', '1', '5', 'Undefined'],
          correct: 1,
          explanation: 'Any number (except 0) with an exponent of 0 is 1, so 5<sup>0</sup> = 1.'
        },
        {
          question: 'What is 2<sup>−3</sup>?',
          options: [frac('1', '8'), '−8', '−6', frac('1', '6')],
          correct: 0,
          explanation: `A negative exponent means 1 over the number: 2<sup>−3</sup> = ${frac('1', '2<sup>3</sup>')} = ${frac('1', '8')}.`
        },
        {
          question: 'Tick all the true statements.',
          multi: true,
          options: [
            'a<sup>1</sup> = a',
            'a<sup>0</sup> = 1 (a is not 0)',
            'a<sup>0</sup> = 0',
            `a<sup>−1</sup> = ${frac('1', 'a')}`
          ],
          answers: [0, 1, 3],
          correct: -1,
          explanation: 'a<sup>0</sup> is 1, not 0. A negative exponent gives the reciprocal.'
        }
      ]
    }
  ];
  exSection = 0; // which section the learner is on

  // Shuffles the options of every tick-all question and fixes the answers to match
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

  /* ---------------- DEMO GRADE PICKER ---------------- */
  demoGrades = [7, 8, 9, 10, 11, 12];
  demoGrade: number | null = null;
  private readonly DEMO_GRADE_KEY = 'demo-grade-v1';

  // Put your grade-based content here. Anything not listed falls back to the default.
  gradeContent: Record<number, { videoTitle?: string; videoSrc?: string }> = {
    // 7:  { videoTitle: 'Whole numbers', videoSrc: '' },
    // 10: { videoTitle: 'Properties of numbers', videoSrc: '' },
  };

  get demoTitle(): string {
    return (this.demoGrade && this.gradeContent[this.demoGrade]?.videoTitle) || this.sample.videoTitle;
  }
  get demoVideoSrc(): string {
    return (this.demoGrade && this.gradeContent[this.demoGrade]?.videoSrc) || this.sample.videoSrc;
  }

  openSamples() {
    // Remember the grade from last time. Delete this try/catch to ask every time.
    try {
      const g = Number(localStorage.getItem(this.DEMO_GRADE_KEY));
      this.demoGrade = null;   // always ask for the grade first
    } catch { }
    this.samplesOpen = true;
  }

  pickDemoGrade(g: number) {
    this.demoGrade = g;
    try { localStorage.setItem(this.DEMO_GRADE_KEY, String(g)); } catch { }
  }

  // "Change" chip: back to the picker, demo starts fresh for the new grade
  changeDemoGrade() {
    this.demoGrade = null;
    this.doneSteps = [];
    this.exploredTabs = [0];
    this.confetti = [];
    this.lockMsg = '';
    this.guideView = 'menu';
    this.sampleTab = 0;
    this.resetExercise();
    this.oralReset();
    this.qzReset();
    this.resetKq();
  }

  /* ---------------- QUICK QUIZ (study guide step 4) ---------------- */
  // kqQuestions: any[] = [
  //   {
  //     question: 'Which pair of expressions is always equal?',
  //     options: ['9 − 4 and 4 − 9', '9 + 4 and 4 + 9', '9 ÷ 3 and 3 ÷ 9', '9 − 4 and 4 ÷ 9'],
  //     correct: 1,
  //     explanation: 'You can swap the numbers when you add or multiply, but not when you subtract or divide.'
  //   },
  //   {
  //     question: 'Use the distributive property: 3(4 + 5) =',
  //     options: ['3 × 4 + 5', '3 + 4 × 5', '3 × 4 + 3 × 5', '12 + 5'],
  //     correct: 2,
  //     explanation: 'The 3 multiplies both numbers in the bracket: 3 × 4 + 3 × 5 = 27.'
  //   },
  //   {
  //     question: 'Which property says (2 + 3) + 4 = 2 + (3 + 4)?',
  //     options: ['Associative property', 'Commutative property', 'Distributive property', 'Additive identity'],
  //     correct: 0,
  //     explanation: 'Regrouping the numbers does not change the answer. That is the associative property.'
  //   }
  // ];


  kqQuestions: any[] = [
    {
      question: 'What is 5 + 2 × 3?',
      options: ['21', '11', '13', '30'],
      correct: 1,
      explanation: 'M comes before A, so multiply first: 2 × 3 = 6. Then 5 + 6 = 11. Working from left to right gives 21, which is wrong.'
    },
    {
      question: 'What is (8 − 2) × 3?',
      options: ['22', '14', '18', '6'],
      correct: 2,
      explanation: 'Brackets first: 8 − 2 = 6. Then 6 × 3 = 18.'
    },
    {
      question: 'What is 20 − 3²?',
      options: ['289', '11', '14', '17'],
      correct: 1,
      explanation: 'O comes before S, so work out 3² = 9 first. Then 20 − 9 = 11.'
    }
  ];

  /* OLD quick quiz (properties of numbers), kept in case you want it back
  kqQuestionsOld: any[] = [
    {
      question: 'Which pair of expressions is always equal?',
      options: ['9 − 4 and 4 − 9', '9 + 4 and 4 + 9', '9 ÷ 3 and 3 ÷ 9', '9 − 4 and 4 ÷ 9'],
      correct: 1,
      explanation: 'You can swap the numbers when you add or multiply, but not when you subtract or divide.'
    },
    {
      question: 'Use the distributive property: 3(4 + 5) =',
      options: ['3 × 4 + 5', '3 + 4 × 5', '3 × 4 + 3 × 5', '12 + 5'],
      correct: 2,
      explanation: 'The 3 multiplies both numbers in the bracket: 3 × 4 + 3 × 5 = 27.'
    },
    {
      question: 'Which property says (2 + 3) + 4 = 2 + (3 + 4)?',
      options: ['Associative property', 'Commutative property', 'Distributive property', 'Additive identity'],
      correct: 0,
      explanation: 'Regrouping the numbers does not change the answer. That is the associative property.'
    }
  ];
  */
  
  kqIndex = 0;
  kqPicked: number | null = null;
  kqScore = 0;
  kqDone = false;

  get kqQuestion(): any { return this.kqQuestions[this.kqIndex]; }
  get kqNextLabel(): string {
    return this.kqIndex < this.kqQuestions.length - 1 ? 'Next question' : 'See my score';
  }

  pickKq(i: number) {
    if (this.kqPicked !== null) return;
    this.kqPicked = i;
    if (i === this.kqQuestion.correct) this.kqScore++;
  }

  nextKq() {
    if (this.kqIndex < this.kqQuestions.length - 1) {
      this.kqIndex++;
      this.kqPicked = null;
    } else {
      this.kqDone = true;
    }
  }

  resetKq() {
    this.kqIndex = 0;
    this.kqPicked = null;
    this.kqScore = 0;
    this.kqDone = false;
  }

  /* ---------------- PAST PAPERS DEMO ---------------- */
  paper = {
    title: 'Grade 10 Mathematics P1',
    sub: 'November 2024 · solved step by step',
    questions: [
      { label: 'Question 1.1', topic: 'Solve for x', time: '4:12', src: '', free: true },
      { label: 'Question 1.2', topic: 'Factorise', time: '3:40', src: '', free: false },
      { label: 'Question 2', topic: 'Number patterns', time: '6:05', src: '', free: false },
    ]
  };
  ppOpen: number | null = 0;

  openPaperQuestion(i: number) {
    if (this.paper.questions[i].free) { this.ppOpen = i; return; }
    this.closeSamples();
    this.openJoin();   // locked questions lead to the free trial
  }

  // Demo tabs the learner has opened (0 = Video, 1 = Practice, 2 = Oral, 3 = Quiz, 4 = Compete)
  exploredTabs: number[] = [0];

  // true when every Practice question was answered correctly
  get exPassed(): boolean {
    return this.exTotal > 0 && this.exScore / this.exTotal >= 0.7;
  }

  get exPerfect(): boolean {
    return this.exTotal > 0 && this.exScore === this.exTotal;
  }

  // true while there are demos the learner has not opened yet
  get hasUnexploredDemos(): boolean {
    return this.sampleTabs.some((_, i) => !this.exploredTabs.includes(i));
  }

  setSampleTab(i: number) {
    if (!this.canOpen(i)) { this.showLock(i); return; }
    this.oralStopListening();
    if (i !== 3) this.qzReset();
    if (i !== 5) this.resetKq();
    if (i === 0) this.guideView = 'menu';
    this.sampleTab = i;
    if (!this.exploredTabs.includes(i)) this.exploredTabs.push(i);
    if (i === 1) this.initPractice();
  }
  closeSamples() {
    this.samplesOpen = false;
    this.confetti = [];
    this.sampleTab = 0;
    this.guideView = 'menu';
    this.lockMsg = '';
    this.exercisePicked = null;
    this.resetExercise(); this.showOralAnswer = false; this.oralReset(); this.qzReset();
    this.quizPicked = null;
  }

  closeTestimonials() {
    this.showTestimonials = false;
  }
  selectTestimonial(i: number) {
    this.currentTestimonial = i;
  }
  nextTestimonial() {
    this.currentTestimonial = (this.currentTestimonial + 1) % this.testimonials.length;
  }
  prevTestimonial() {
    this.currentTestimonial =
      (this.currentTestimonial - 1 + this.testimonials.length) % this.testimonials.length;
  }
}
