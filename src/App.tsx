import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  BrainCircuit, 
  ChevronRight, 
  Image as ImageIcon, 
  Loader2, 
  Search, 
  CheckCircle2, 
  XCircle,
  ArrowRight,
  GraduationCap,
  Atom,
  FlaskConical,
  Dna,
  Calculator,
  Languages,
  Menu,
  X,
  MessageSquare,
  HelpCircle,
  Sparkles,
  ArrowLeft,
  Sun,
  Moon,
  LogIn,
  LogOut,
  Settings,
  User as UserIcon
} from 'lucide-react';
import { cn } from './lib/utils';
import { getTutorResponse } from './services/geminiService';
import { TutorResponse, Subject, QuizQuestion, ExplanationStep, Language, DiscussionPoint, UserProfile, QuizResult } from './types';
import ReactMarkdown from 'react-markdown';
import { 
  auth, 
  googleProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  db, 
  doc, 
  getDoc, 
  setDoc,
  addDoc,
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  handleFirestoreError,
  OperationType
} from './firebase';
import { User } from 'firebase/auth';

const SUBJECTS: Subject[] = [
  { id: 'physics', name: 'Physics', icon: 'Atom', color: 'text-blue-600' },
  { id: 'chemistry', name: 'Chemistry', icon: 'FlaskConical', color: 'text-emerald-600' },
  { id: 'biology', name: 'Biology', icon: 'Dna', color: 'text-rose-600' },
  { id: 'math', name: 'Higher Math', icon: 'Calculator', color: 'text-violet-600' },
];

const IconMap: Record<string, any> = {
  Atom,
  FlaskConical,
  Dna,
  Calculator
};

const TRANSLATIONS = {
  English: {
    title: "HSC Tutor",
    subjectsHeader: "2027 Syllabus Subjects",
    systemStatus: "System Status",
    grounded: "Syllabus Grounded",
    searchPlaceholder: (subject: string, mode: string) => 
      mode === 'quiz' ? `Generate a quiz for ${subject}...` :
      mode === 'discuss' ? `Discuss a ${subject} topic...` :
      `Solve a ${subject} doubt...`,
    generate: "Generate",
    readyTitle: "Ready for High-Stakes Prep?",
    readyDesc: "Select a subject and enter a topic to generate a syllabus-aligned quiz or upload a complex problem for a logic breakdown.",
    consulting: "Consulting Syllabus...",
    subjectLabel: "Subject",
    logicBreakdown: "Logic Breakdown",
    submit: "Submit Assessment",
    finalScore: "Final Score",
    exceptional: "Exceptional. You've mastered this syllabus sub-topic.",
    solidEffort: "Solid effort. Review the logic breakdowns to refine your understanding.",
    tryAnother: "Try Another Topic",
    scientificPrinciple: "Scientific Principle",
    newProblem: "New Problem",
    uploadTitle: "Upload problem image",
    landingTitle: "Master your HSC preparation",
    landingSubtitle: "The most advanced AI tutor for the Bangladesh NCTB Science Syllabus.",
    startLearning: "Start Learning",
    modes: {
      quiz: "Quiz Mode",
      discuss: "Topic Discussion",
      doubt: "Doubt Solver"
    },
    back: "Back",
    quizCountLabel: "Questions",
    quickQuiz: "Quick Subject Quiz",
    quickQuizDesc: "Generate a comprehensive quiz for the entire subject.",
    login: "Get Started",
    logout: "Logout",
    settings: "Settings",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    welcome: "Welcome back,",
    history: "Quiz History",
    noHistory: "No quizzes completed yet.",
    score: "Score",
    date: "Date"
  },
  Bangla: {
    title: "এইচএসসি টিউটর",
    subjectsHeader: "২০২৭ সিলেবাসের বিষয়সমূহ",
    systemStatus: "সিস্টেম স্ট্যাটাস",
    grounded: "সিলেবাস ভিত্তিক",
    searchPlaceholder: (subject: string, mode: string) => 
      mode === 'quiz' ? `${subject} এর কুইজ তৈরি করুন...` :
      mode === 'discuss' ? `${subject} এর একটি বিষয় আলোচনা করুন...` :
      `${subject} এর একটি সন্দেহ সমাধান করুন...`,
    generate: "তৈরি করুন",
    readyTitle: "প্রস্তুতির জন্য তৈরি?",
    readyDesc: "একটি বিষয় নির্বাচন করুন এবং একটি সিলেবাস-সংযুক্ত কুইজ তৈরি করতে একটি টপিক লিখুন অথবা একটি জটিল সমস্যার লজিক ব্রেকডাউনের জন্য ছবি আপলোড করুন।",
    consulting: "সিলেবাস যাচাই করা হচ্ছে...",
    subjectLabel: "বিষয়",
    logicBreakdown: "লজিক ব্রেকডাউন",
    submit: "মূল্যায়ন জমা দিন",
    finalScore: "চূড়ান্ত স্কোর",
    exceptional: "অসাধারণ। আপনি এই সিলেবাসের উপ-বিষয়টি আয়ত্ত করেছেন।",
    solidEffort: "ভালো প্রচেষ্টা। আপনার বোঝার উন্নতির জন্য লজিক ব্রেকডাউনগুলো পর্যালোচনা করুন।",
    tryAnother: "অন্য টপিক চেষ্টা করুন",
    scientificPrinciple: "বৈজ্ঞানিক নীতি",
    newProblem: "নতুন সমস্যা",
    uploadTitle: "সমস্যার ছবি আপলোড করুন",
    landingTitle: "আপনার এইচএসসি প্রস্তুতি আয়ত্ত করুন",
    landingSubtitle: "বাংলাদেশ এনসিটিবি বিজ্ঞান সিলেবাসের জন্য সবচেয়ে উন্নত এআই টিউটর।",
    startLearning: "শেখা শুরু করুন",
    modes: {
      quiz: "কুইজ মোড",
      discuss: "বিষয় আলোচনা",
      doubt: "সন্দেহ সমাধান"
    },
    back: "ফিরে যান",
    quizCountLabel: "প্রশ্ন সংখ্যা",
    quickQuiz: "দ্রুত বিষয় কুইজ",
    quickQuizDesc: "পুরো বিষয়ের জন্য একটি বিস্তৃত কুইজ তৈরি করুন।",
    login: "শুরু করুন",
    logout: "লগআউট",
    settings: "সেটিংস",
    theme: "থিম",
    light: "লাইট",
    dark: "ডার্ক",
    welcome: "স্বাগতম,",
    history: "কুইজের ইতিহাস",
    noHistory: "এখনও কোনো কুইজ সম্পন্ন হয়নি।",
    score: "স্কোর",
    date: "তারিখ"
  }
};

type AppMode = 'quiz' | 'discuss' | 'doubt';

export default function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [language, setLanguage] = useState<Language>('English');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<Subject>(SUBJECTS[0]);
  const [appMode, setAppMode] = useState<AppMode>('quiz');
  const [quizCount, setQuizCount] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<TutorResponse | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [quizHistory, setQuizHistory] = useState<QuizResult[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = TRANSLATIONS[language];

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        // Fetch or create user profile
        const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
        if (userDoc.exists()) {
          const data = userDoc.data() as UserProfile;
          setUserProfile(data);
          if (data.theme) setTheme(data.theme);
          if (data.language) setLanguage(data.language);
        } else {
          const newProfile: UserProfile = {
            uid: currentUser.uid,
            email: currentUser.email || '',
            displayName: currentUser.displayName,
            photoURL: currentUser.photoURL,
            theme: 'light',
            language: 'English'
          };
          await setDoc(doc(db, 'users', currentUser.uid), {
            ...newProfile,
            createdAt: serverTimestamp()
          });
          setUserProfile(newProfile);
        }
      } else {
        setUserProfile(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Quiz History Listener
  useEffect(() => {
    if (!user) {
      setQuizHistory([]);
      return;
    }

    const q = query(
      collection(db, 'quizResults'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const history = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as QuizResult[];
      setQuizHistory(history);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'quizResults');
    });

    return () => unsubscribe();
  }, [user]);

  // Theme Application
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setShowLanding(true);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    if (user) {
      await setDoc(doc(db, 'users', user.uid), { theme: newTheme }, { merge: true });
    }
  };

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;

    setLoading(true);
    setResponse(null);
    setQuizAnswers({});
    setShowResults(false);

    const modePrompt = 
      appMode === 'quiz' ? `Generate a ${quizCount}-question quiz for ${selectedSubject.name} topic: ${searchQuery}` :
      appMode === 'discuss' ? `Provide a deep dive discussion for ${selectedSubject.name} topic: ${searchQuery}` :
      `Solve this doubt for ${selectedSubject.name} topic: ${searchQuery}`;

    try {
      const res = await getTutorResponse(modePrompt, language);
      setResponse(res);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickQuiz = async () => {
    setLoading(true);
    setResponse(null);
    setQuizAnswers({});
    setShowResults(false);
    setAppMode('quiz');

    try {
      const res = await getTutorResponse(`Generate a comprehensive ${quizCount}-question quiz for the entire subject: ${selectedSubject.name} (HSC 2027 Syllabus).`, language);
      setResponse(res);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64 = reader.result as string;
      setLoading(true);
      setResponse(null);
      try {
        const res = await getTutorResponse(`Analyze this problem from ${selectedSubject.name} syllabus.`, language, true, base64);
        setResponse(res);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAnswerSelect = (questionIndex: number, optionIndex: number) => {
    if (showResults) return;
    setQuizAnswers(prev => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const calculateScore = () => {
    if (!response || response.data_type !== 'quiz') return 0;
    let correct = 0;
    (response.content as QuizQuestion[]).forEach((q, i) => {
      if (quizAnswers[i] === q.answer_index) correct++;
    });
    return correct;
  };

  const handleQuizSubmit = async () => {
    setShowResults(true);
    if (user && response && response.data_type === 'quiz') {
      const score = calculateScore();
      const total = (response.content as QuizQuestion[]).length;
      
      try {
        await addDoc(collection(db, 'quizResults'), {
          userId: user.uid,
          subject: selectedSubject.name,
          topic: response.topic,
          score,
          total,
          timestamp: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'quizResults');
      }
    }
  };

  return (
    <div className="flex h-screen bg-academic-bg overflow-hidden font-sans">
      <AnimatePresence>
        {showLanding && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="fixed inset-0 z-[100] bg-academic-bg flex flex-col items-center justify-center p-6 text-center"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="max-w-2xl"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-academic-accent/10 text-academic-accent text-xs font-bold uppercase tracking-widest mb-8">
                <Sparkles className="w-4 h-4" />
                HSC 2027 Bangladesh Syllabus
              </div>
              <h1 className="text-5xl md:text-7xl font-serif italic font-black text-academic-ink mb-6 leading-tight">
                {t.landingTitle}
              </h1>
              <p className="text-xl text-academic-muted mb-12 max-w-lg mx-auto leading-relaxed">
                {t.landingSubtitle}
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <button
                  onClick={() => setShowLanding(false)}
                  className="bg-academic-ink text-white px-10 py-5 rounded-2xl text-lg font-bold hover:bg-black transition-all shadow-2xl shadow-black/20 flex items-center justify-center gap-3 group"
                >
                  {t.login}
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
                
                <div className="flex bg-white dark:bg-academic-ink p-1 rounded-2xl border border-academic-border shadow-sm">
                  {(['English', 'Bangla'] as Language[]).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setLanguage(lang)}
                      className={cn(
                        "px-6 py-3 text-sm font-bold uppercase tracking-wider rounded-xl transition-all",
                        language === lang 
                          ? "bg-academic-ink text-white shadow-lg" 
                          : "text-academic-muted hover:text-academic-ink"
                      )}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
            
            <div className="absolute bottom-12 left-0 right-0 flex justify-center gap-8 opacity-40 grayscale pointer-events-none overflow-hidden px-4">
              {SUBJECTS.map(s => {
                const Icon = IconMap[s.icon];
                return <Icon key={s.id} className="w-12 h-12" />;
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sidebar - Desktop & Mobile */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-72 bg-white dark:bg-academic-ink border-r border-academic-border flex flex-col transition-transform duration-300 lg:relative lg:translate-x-0",
        isSidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
      )}>
        <div className="p-6 border-b border-academic-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-academic-ink dark:bg-academic-accent p-2 rounded-lg">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <h1 className="font-serif italic font-bold text-xl tracking-tight text-academic-ink dark:text-white">{t.title}</h1>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 hover:bg-academic-bg rounded-lg">
            <X className="w-5 h-5 text-academic-muted" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
          {user && (
            <div className="px-2 flex items-center gap-3 mb-4">
              <img src={user.photoURL || ''} alt="" className="w-10 h-10 rounded-full border border-academic-border" referrerPolicy="no-referrer" />
              <div className="min-w-0">
                <p className="text-[10px] text-academic-muted uppercase font-bold tracking-wider">{t.welcome}</p>
                <p className="text-sm font-bold text-academic-ink dark:text-white truncate">{user.displayName}</p>
              </div>
            </div>
          )}

          <div>
            <p className="text-[10px] uppercase tracking-widest text-academic-muted font-semibold px-2 mb-4">
              {t.subjectsHeader}
            </p>
            <div className="space-y-1">
              {SUBJECTS.map((subject) => {
                const Icon = IconMap[subject.icon];
                return (
                  <button
                    key={subject.id}
                    onClick={() => {
                      setSelectedSubject(subject);
                      if (window.innerWidth < 1024) setIsSidebarOpen(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 group",
                      selectedSubject.id === subject.id 
                        ? "bg-academic-ink dark:bg-academic-accent text-white shadow-lg shadow-black/10" 
                        : "hover:bg-academic-border dark:hover:bg-white/5 text-academic-muted hover:text-academic-ink dark:hover:text-white"
                    )}
                  >
                    <Icon className={cn("w-5 h-5", selectedSubject.id === subject.id ? "text-white" : subject.color)} />
                    <span className="font-medium text-sm">{subject.name}</span>
                    {selectedSubject.id === subject.id && (
                      <motion.div layoutId="active-indicator" className="ml-auto">
                        <ChevronRight className="w-4 h-4" />
                      </motion.div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[10px] uppercase tracking-widest text-academic-muted font-semibold px-2 mb-4">
              Learning Mode
            </p>
            <div className="grid grid-cols-1 gap-2">
              <button
                onClick={() => {
                  setShowHistory(false);
                  setResponse(null);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all border",
                  !showHistory 
                    ? "bg-academic-accent/5 dark:bg-academic-accent/10 border-academic-accent text-academic-accent" 
                    : "border-transparent text-academic-muted hover:bg-academic-border dark:hover:bg-white/5"
                )}
              >
                <BrainCircuit className="w-4 h-4" />
                <span className="text-sm font-medium">Learning Hub</span>
              </button>

              <button
                onClick={() => {
                  setShowHistory(true);
                  if (window.innerWidth < 1024) setIsSidebarOpen(false);
                }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all border",
                  showHistory 
                    ? "bg-academic-accent/5 dark:bg-academic-accent/10 border-academic-accent text-academic-accent" 
                    : "border-transparent text-academic-muted hover:bg-academic-border dark:hover:bg-white/5"
                )}
              >
                <BookOpen className="w-4 h-4" />
                <span className="text-sm font-medium">{t.history}</span>
              </button>
            </div>
          </div>

          {!showHistory && (
            <div>
              <p className="text-[10px] uppercase tracking-widest text-academic-muted font-semibold px-2 mb-4">
                Modes
              </p>
              <div className="grid grid-cols-1 gap-2">
                {(['quiz', 'discuss', 'doubt'] as AppMode[]).map((mode) => (
                  <div key={mode} className="space-y-2">
                    <button
                      onClick={() => setAppMode(mode)}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all border",
                        appMode === mode 
                          ? "bg-academic-accent/5 dark:bg-academic-accent/10 border-academic-accent text-academic-accent" 
                          : "border-transparent text-academic-muted hover:bg-academic-border dark:hover:bg-white/5"
                      )}
                    >
                      {mode === 'quiz' && <BookOpen className="w-4 h-4" />}
                      {mode === 'discuss' && <MessageSquare className="w-4 h-4" />}
                      {mode === 'doubt' && <HelpCircle className="w-4 h-4" />}
                      <span className="text-sm font-medium">{t.modes[mode]}</span>
                    </button>
                    
                    {mode === 'quiz' && appMode === 'quiz' && (
                      <motion.div 
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="px-3 py-2 bg-academic-bg dark:bg-white/5 rounded-xl border border-academic-border"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-bold text-academic-muted uppercase">{t.quizCountLabel}</span>
                          <span className="text-xs font-mono font-bold text-academic-ink dark:text-white">{quizCount}</span>
                        </div>
                        <input 
                          type="range" 
                          min="10" 
                          max="50" 
                          step="5"
                          value={quizCount}
                          onChange={(e) => setQuizCount(parseInt(e.target.value))}
                          className="w-full h-1 bg-academic-border dark:bg-white/10 rounded-lg appearance-none cursor-pointer accent-academic-ink dark:accent-academic-accent"
                        />
                      </motion.div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4">
            <button
              onClick={handleQuickQuiz}
              className="w-full group relative overflow-hidden bg-white dark:bg-white/5 border border-academic-border p-4 rounded-2xl hover:border-academic-accent transition-all text-left"
            >
              <div className="relative z-10">
                <div className="flex items-center gap-2 text-academic-accent mb-1">
                  <Sparkles className="w-4 h-4" />
                  <span className="text-[10px] font-bold uppercase tracking-wider">{t.quickQuiz}</span>
                </div>
                <p className="text-xs text-academic-muted leading-tight">
                  {t.quickQuizDesc}
                </p>
              </div>
              <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                <BrainCircuit className="w-12 h-12 text-academic-ink dark:text-white" />
              </div>
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-academic-border space-y-4">
          {!user && (
            <button
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-2 py-3 bg-academic-ink dark:bg-academic-accent text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-black transition-all"
            >
              <LogIn className="w-4 h-4" />
              {t.login}
            </button>
          )}
          <div className="flex items-center justify-between px-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-academic-bg dark:bg-white/5 border border-academic-border text-academic-muted hover:text-academic-ink dark:hover:text-white transition-all"
              title={t.theme}
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>
            {user && (
              <button
                onClick={handleLogout}
                className="p-2 rounded-xl bg-academic-bg dark:bg-white/5 border border-academic-border text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
                title={t.logout}
              >
                <LogOut className="w-5 h-5" />
              </button>
            )}
          </div>

          <div className="flex bg-academic-bg dark:bg-white/5 p-1 rounded-xl border border-academic-border">
            {(['English', 'Bangla'] as Language[]).map((lang) => (
              <button
                key={lang}
                onClick={() => setLanguage(lang)}
                className={cn(
                  "flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all",
                  language === lang 
                    ? "bg-white dark:bg-academic-accent text-academic-ink dark:text-white shadow-sm" 
                    : "text-academic-muted hover:text-academic-ink dark:hover:text-white"
                )}
              >
                {lang}
              </button>
            ))}
          </div>

          <div className="bg-academic-bg dark:bg-white/5 rounded-xl p-4 border border-academic-border">
            <p className="text-[10px] font-mono text-academic-muted uppercase mb-2">{t.systemStatus}</p>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-medium text-academic-ink dark:text-white">{t.grounded}</span>
            </div>
          </div>
          
          <button 
            onClick={() => setShowLanding(true)}
            className="w-full flex items-center justify-center gap-2 py-2 text-xs font-bold text-academic-muted hover:text-academic-ink dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3 h-3" />
            {t.back}
          </button>
        </div>
      </aside>

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-sm lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 bg-academic-bg relative overflow-y-auto">
        {/* Header / Search */}
        <header className="sticky top-0 z-10 bg-academic-bg/80 dark:bg-academic-bg/80 backdrop-blur-md border-b border-academic-border p-4 lg:p-6">
          <div className="max-w-3xl mx-auto flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 bg-white dark:bg-academic-ink border border-academic-border rounded-xl shadow-sm"
            >
              <Menu className="w-5 h-5 text-academic-muted" />
            </button>
            
            <form onSubmit={handleSearch} className="flex-1 relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-academic-muted group-focus-within:text-academic-accent transition-colors" />
              <input
                type="text"
                placeholder={t.searchPlaceholder(selectedSubject.name, appMode)}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white dark:bg-white/5 border border-academic-border rounded-2xl py-3 lg:py-4 pl-12 pr-12 lg:pr-32 focus:outline-none focus:ring-2 focus:ring-academic-accent/20 focus:border-academic-accent transition-all shadow-sm text-sm lg:text-base text-academic-ink dark:text-white"
              />
              <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1 lg:gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2 hover:bg-academic-bg dark:hover:bg-white/5 rounded-lg text-academic-muted transition-colors hidden sm:block"
                  title={t.uploadTitle}
                >
                  <ImageIcon className="w-5 h-5" />
                </button>
                <button
                  type="submit"
                  disabled={loading || !searchQuery.trim()}
                  className="bg-academic-ink dark:bg-academic-accent text-white p-2 lg:px-4 lg:py-2 rounded-xl text-sm font-medium hover:bg-black dark:hover:bg-blue-600 disabled:opacity-50 transition-all flex items-center gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                  <span className="hidden lg:inline">{t.generate}</span>
                </button>
              </div>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                className="hidden" 
                accept="image/*"
              />
            </form>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 p-4 lg:p-8 max-w-4xl mx-auto w-full">
          <AnimatePresence mode="wait">
            {showHistory ? (
              <motion.div
                key="history"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-3xl font-serif italic font-bold text-academic-ink dark:text-white">{t.history}</h2>
                  <button 
                    onClick={() => setShowHistory(false)}
                    className="text-sm font-bold text-academic-accent hover:underline"
                  >
                    {t.back}
                  </button>
                </div>

                {!user ? (
                  <div className="text-center py-20 bg-white dark:bg-white/5 border border-dashed border-academic-border rounded-3xl">
                    <LogIn className="w-12 h-12 text-academic-muted mx-auto mb-4" />
                    <p className="text-academic-muted mb-6">{t.login} to view your history</p>
                    <button
                      onClick={handleLogin}
                      className="bg-academic-ink dark:bg-academic-accent text-white px-8 py-3 rounded-xl font-bold hover:bg-black transition-all"
                    >
                      {t.login}
                    </button>
                  </div>
                ) : quizHistory.length === 0 ? (
                  <div className="text-center py-20 bg-white dark:bg-white/5 border border-dashed border-academic-border rounded-3xl">
                    <BookOpen className="w-12 h-12 text-academic-muted mx-auto mb-4" />
                    <p className="text-academic-muted">{t.noHistory}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4">
                    {quizHistory.map((result) => (
                      <div key={result.id} className="bg-white dark:bg-white/5 border border-academic-border rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-academic-accent transition-all">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 bg-academic-accent/10 text-academic-accent rounded">
                              {result.subject}
                            </span>
                            <span className="text-[10px] font-mono text-academic-muted">
                              {result.timestamp?.toDate().toLocaleDateString()}
                            </span>
                          </div>
                          <h4 className="font-serif italic font-bold text-academic-ink dark:text-white">{result.topic}</h4>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-mono text-academic-muted uppercase">{t.score}</p>
                          <p className="text-2xl font-serif italic font-black text-academic-ink dark:text-white">
                            {result.score} / {result.total}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            ) : !response && !loading && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center py-12 lg:py-20"
              >
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white dark:bg-white/5 border border-academic-border shadow-sm mb-6">
                  {appMode === 'quiz' && <BookOpen className="w-8 h-8 text-academic-accent" />}
                  {appMode === 'discuss' && <MessageSquare className="w-8 h-8 text-academic-accent" />}
                  {appMode === 'doubt' && <HelpCircle className="w-8 h-8 text-academic-accent" />}
                </div>
                <h2 className="text-2xl lg:text-3xl font-serif italic font-bold mb-4 text-academic-ink dark:text-white">{t.readyTitle}</h2>
                <p className="text-academic-muted max-w-md mx-auto text-sm lg:text-base">
                  {t.readyDesc}
                </p>
              </motion.div>
            )}

            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20"
              >
                <Loader2 className="w-10 h-10 animate-spin text-academic-accent mb-4" />
                <p className="text-sm font-mono uppercase tracking-widest text-academic-muted">{t.consulting}</p>
              </motion.div>
            )}

            {response && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8 pb-20"
              >
                {/* Response Header */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-academic-border pb-6 gap-4">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 bg-academic-ink dark:bg-academic-accent text-white rounded">
                        {response.data_type}
                      </span>
                      <span className={cn(
                        "text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded border",
                        response.difficulty === 'Easy' ? "border-emerald-200 text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-400" :
                        response.difficulty === 'Medium' ? "border-amber-200 text-amber-700 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-400" :
                        "border-rose-200 text-rose-700 bg-rose-50 dark:bg-rose-500/10 dark:text-rose-400"
                      )}>
                        {response.difficulty}
                      </span>
                    </div>
                    <h3 className="text-xl lg:text-2xl font-serif italic font-bold text-academic-ink dark:text-white">{response.topic}</h3>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] font-mono text-academic-muted uppercase">{t.subjectLabel}</p>
                    <p className="font-medium text-sm text-academic-ink dark:text-white">{selectedSubject.name}</p>
                  </div>
                </div>

                {/* Quiz Content */}
                {response.data_type === 'quiz' && (
                  <div className="space-y-12">
                    {(response.content as QuizQuestion[]).map((q, i) => (
                      <div key={i} className="space-y-4">
                        <div className="flex gap-4">
                          <span className="font-mono text-academic-muted">0{i + 1}</span>
                          <p className="font-medium text-base lg:text-lg text-academic-ink dark:text-white">{q.q}</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pl-0 sm:pl-10">
                          {q.options.map((option, optIdx) => {
                            const isSelected = quizAnswers[i] === optIdx;
                            const isCorrect = q.answer_index === optIdx;
                            const showResult = showResults;

                            return (
                              <button
                                key={optIdx}
                                onClick={() => handleAnswerSelect(i, optIdx)}
                                className={cn(
                                  "text-left px-4 py-3 rounded-xl border transition-all duration-200 text-sm",
                                  !showResult && isSelected ? "border-academic-ink dark:border-academic-accent bg-academic-ink dark:bg-academic-accent text-white" :
                                  !showResult ? "border-academic-border bg-white dark:bg-white/5 text-academic-ink dark:text-white hover:border-academic-muted" :
                                  showResult && isCorrect ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-900 dark:text-emerald-400" :
                                  showResult && isSelected && !isCorrect ? "border-rose-500 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-400" :
                                  "border-academic-border bg-white dark:bg-white/5 opacity-50 text-academic-ink dark:text-white"
                                )}
                              >
                                <div className="flex items-center justify-between">
                                  <span>{option}</span>
                                  {showResult && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                                  {showResult && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-rose-500" />}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                        {showResults && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="pl-0 sm:pl-10 pt-2"
                          >
                            <div className="bg-academic-border/30 dark:bg-white/5 rounded-xl p-4 border border-academic-border">
                              <p className="text-[10px] font-mono text-academic-muted uppercase mb-1">{t.logicBreakdown}</p>
                              <p className="text-sm italic text-academic-ink dark:text-white/80">{q.logic}</p>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    ))}

                    {!showResults ? (
                      <button
                        onClick={handleQuizSubmit}
                        disabled={Object.keys(quizAnswers).length < (response.content as QuizQuestion[]).length}
                        className="w-full bg-academic-ink dark:bg-academic-accent text-white py-4 rounded-2xl font-bold hover:bg-black dark:hover:bg-blue-600 transition-all disabled:opacity-50 shadow-xl shadow-black/10"
                      >
                        {t.submit}
                      </button>
                    ) : (
                      <div className="bg-white dark:bg-white/5 border-2 border-academic-ink dark:border-academic-accent rounded-3xl p-8 text-center shadow-2xl">
                        <p className="text-sm font-mono text-academic-muted uppercase mb-2">{t.finalScore}</p>
                        <h4 className="text-4xl lg:text-6xl font-serif italic font-black mb-4 text-academic-ink dark:text-white">
                          {calculateScore()} / {(response.content as QuizQuestion[]).length}
                        </h4>
                        <p className="text-academic-muted mb-6 text-sm lg:text-base">
                          {calculateScore() === (response.content as QuizQuestion[]).length 
                            ? t.exceptional 
                            : t.solidEffort}
                        </p>
                        <button
                          onClick={() => {
                            setResponse(null);
                            setQuizAnswers({});
                            setShowResults(false);
                          }}
                          className="text-academic-accent font-bold hover:underline"
                        >
                          {t.tryAnother}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Discussion Content */}
                {response.data_type === 'discussion' && (
                  <div className="space-y-8">
                    {(response.content as DiscussionPoint[]).map((point, i) => (
                      <div key={i} className="bg-white dark:bg-white/5 border border-academic-border rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow">
                        <h4 className="text-lg font-serif italic font-bold mb-3 flex items-center gap-3 text-academic-ink dark:text-white">
                          <span className="w-6 h-6 rounded-full bg-academic-ink dark:bg-academic-accent text-white flex items-center justify-center text-[10px] font-mono">
                            {i + 1}
                          </span>
                          {point.title}
                        </h4>
                        <div className="markdown-body mb-4 text-academic-ink dark:text-white/90">
                          <ReactMarkdown>{point.content}</ReactMarkdown>
                        </div>
                        <div className="bg-academic-bg dark:bg-white/5 rounded-xl p-4 border border-academic-border">
                          <p className="text-[10px] font-mono text-academic-muted uppercase mb-1">{t.scientificPrinciple}</p>
                          <p className="text-sm italic text-academic-ink dark:text-white/80">{point.logic}</p>
                        </div>
                      </div>
                    ))}
                    <div className="pt-10 text-center">
                      <button
                        onClick={() => setResponse(null)}
                        className="bg-academic-ink dark:bg-academic-accent text-white px-8 py-3 rounded-xl font-bold hover:bg-black dark:hover:bg-blue-600 transition-all"
                      >
                        {t.newProblem}
                      </button>
                    </div>
                  </div>
                )}

                {/* Doubt Solve Content */}
                {response.data_type === 'doubt_solve' && (
                  <div className="space-y-8">
                    {(response.content as ExplanationStep[]).map((step, i) => (
                      <div key={i} className="flex gap-4 lg:gap-6 group">
                        <div className="flex flex-col items-center">
                          <div className="w-8 h-8 rounded-full bg-academic-ink dark:bg-academic-accent text-white flex items-center justify-center text-xs font-mono">
                            {i + 1}
                          </div>
                          {i < (response.content as ExplanationStep[]).length - 1 && (
                            <div className="w-px flex-1 bg-academic-border my-2" />
                          )}
                        </div>
                        <div className="flex-1 pb-8">
                          <div className="bg-white dark:bg-white/5 border border-academic-border rounded-2xl p-6 shadow-sm group-hover:shadow-md transition-shadow">
                            <div className="markdown-body mb-4 text-academic-ink dark:text-white/90">
                              <ReactMarkdown>{step.q}</ReactMarkdown>
                            </div>
                            <div className="bg-academic-bg dark:bg-white/5 rounded-xl p-4 border border-academic-border">
                              <p className="text-[10px] font-mono text-academic-muted uppercase mb-1">{t.scientificPrinciple}</p>
                              <p className="text-sm italic text-academic-ink dark:text-white/80">{step.logic}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className="pt-10 text-center">
                      <button
                        onClick={() => setResponse(null)}
                        className="bg-academic-ink dark:bg-academic-accent text-white px-8 py-3 rounded-xl font-bold hover:bg-black dark:hover:bg-blue-600 transition-all"
                      >
                        {t.newProblem}
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
