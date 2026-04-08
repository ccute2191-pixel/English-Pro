import { useState, useEffect } from 'react';
import { 
  BrowserRouter as Router, 
  Routes, 
  Route, 
  Navigate,
  useNavigate
} from 'react-router-dom';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { handleFirestoreError, OperationType } from './lib/errorHandlers';
import { 
  BookOpen, 
  MessageSquare, 
  Languages, 
  User as UserIcon, 
  Trophy, 
  Settings,
  LogOut,
  Menu,
  X,
  Mic,
  Send,
  CheckCircle2,
  Lock,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { getChatResponse, translateText } from './services/geminiService';
import { Lessons } from './components/Lessons';
import { seedLessons } from './lib/seedData';
import { Profile } from './components/Profile';
import { Support } from './components/Support';
import { SentencePractice } from './components/SentencePractice';
import { useSpeechToText } from './hooks/useSpeechToText';

// --- Types ---
interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  xp: number;
  streak: number;
  isPremium: boolean;
}

// --- Components ---

const Navbar = ({ user, profile, onSignOut }: { user: User | null, profile: UserProfile | null, onSignOut: () => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { name: 'Lessons', icon: BookOpen, path: '/lessons' },
    { name: 'Sentences', icon: Languages, path: '/sentences' },
    { name: 'AI Tutor', icon: MessageSquare, path: '/tutor' },
    { name: 'Translate', icon: Languages, path: '/translate' },
    { name: 'Profile', icon: UserIcon, path: '/profile' },
    { name: 'Support', icon: HelpCircle, path: '/support' },
  ];

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <div 
              className="flex-shrink-0 flex items-center cursor-pointer" 
              onClick={() => navigate('/')}
            >
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white font-bold text-xl mr-2">A</div>
              <span className="text-xl font-bold text-gray-900 hidden sm:block">Antigravity English</span>
            </div>
          </div>

          {user && (
            <div className="hidden md:flex items-center space-x-8">
              {navItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => navigate(item.path)}
                  className="text-gray-600 hover:text-indigo-600 flex items-center space-x-2 font-medium transition-colors"
                >
                  <item.icon size={20} />
                  <span>{item.name}</span>
                </button>
              ))}
              <div className="flex items-center space-x-3 pl-4 border-l border-gray-200">
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-900">{profile?.displayName || user.displayName}</p>
                  <p className="text-xs text-indigo-600 font-semibold">{profile?.level || 'Beginner'}</p>
                </div>
                <img 
                  src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
                  alt="Profile" 
                  className="w-10 h-10 rounded-full border-2 border-indigo-100"
                  referrerPolicy="no-referrer"
                />
                <button onClick={onSignOut} className="text-gray-400 hover:text-red-500 transition-colors">
                  <LogOut size={20} />
                </button>
              </div>
            </div>
          )}

          <div className="md:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)} className="text-gray-600">
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-white border-b border-gray-100 overflow-hidden"
          >
            <div className="px-4 pt-2 pb-6 space-y-2">
              {navItems.map((item) => (
                <button
                  key={item.name}
                  onClick={() => { navigate(item.path); setIsOpen(false); }}
                  className="w-full text-left px-4 py-3 text-gray-600 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl flex items-center space-x-3 transition-all"
                >
                  <item.icon size={20} />
                  <span className="font-medium">{item.name}</span>
                </button>
              ))}
              <button
                onClick={onSignOut}
                className="w-full text-left px-4 py-3 text-red-500 hover:bg-red-50 rounded-xl flex items-center space-x-3 transition-all"
              >
                <LogOut size={20} />
                <span className="font-medium">Sign Out</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

const Login = () => {
  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 text-center"
      >
        <div className="w-20 h-20 bg-indigo-600 rounded-3xl flex items-center justify-center text-white font-bold text-4xl mx-auto mb-6 shadow-lg shadow-indigo-200">A</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Welcome Back</h1>
        <p className="text-gray-500 mb-8">Master English with the power of AI. Your journey to fluency starts here.</p>
        
        <button
          onClick={handleLogin}
          className="w-full flex items-center justify-center space-x-3 bg-white border-2 border-gray-100 py-4 px-6 rounded-2xl hover:bg-gray-50 transition-all group"
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-6 h-6" />
          <span className="text-gray-700 font-bold">Continue with Google</span>
        </button>
        
        <p className="mt-8 text-xs text-gray-400">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </p>
      </motion.div>
    </div>
  );
};

const Dashboard = ({ profile }: { profile: UserProfile | null }) => {
  const navigate = useNavigate();
  
  const stats = [
    { label: 'Current Level', value: profile?.level || 'Beginner', icon: Trophy, color: 'text-yellow-500', bg: 'bg-yellow-50' },
    { label: 'Total XP', value: profile?.xp || 0, icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50' },
    { label: 'Day Streak', value: profile?.streak || 0, icon: Mic, color: 'text-orange-500', bg: 'bg-orange-50' },
  ];

  const isAdmin = profile?.email === 'tohinahmed252@gmail.com';

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-10">
        <h1 className="text-3xl font-bold text-gray-900">Hello, {profile?.displayName?.split(' ')[0]}! 👋</h1>
        <p className="text-gray-500 mt-1">Ready to level up your English today?</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {stats.map((stat) => (
          <motion.div 
            key={stat.label}
            whileHover={{ y: -5 }}
            className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex items-center space-x-4"
          >
            <div className={cn("p-4 rounded-2xl", stat.bg)}>
              <stat.icon className={stat.color} size={24} />
            </div>
            <div>
              <p className="text-sm text-gray-500 font-medium">{stat.label}</p>
              <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-indigo-600 rounded-3xl p-8 text-white relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-2xl font-bold mb-2">Practice with AI Tutor</h2>
            <p className="text-indigo-100 mb-6 max-w-xs">Have a real conversation and get instant feedback on your grammar.</p>
            <button 
              onClick={() => navigate('/tutor')}
              className="bg-white text-indigo-600 px-6 py-3 rounded-xl font-bold hover:bg-indigo-50 transition-colors"
            >
              Start Chatting
            </button>
          </div>
          <MessageSquare className="absolute -right-8 -bottom-8 text-indigo-500 opacity-20 w-48 h-48" />
        </div>

        <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-sm">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={() => navigate('/lessons')}
              className="p-4 bg-gray-50 rounded-2xl text-left hover:bg-indigo-50 transition-colors group"
            >
              <BookOpen className="text-indigo-600 mb-2 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-gray-900">Lessons</p>
              <p className="text-xs text-gray-500">Structured learning</p>
            </button>
            <button 
              onClick={() => navigate('/translate')}
              className="p-4 bg-gray-50 rounded-2xl text-left hover:bg-indigo-50 transition-colors group"
            >
              <Languages className="text-indigo-600 mb-2 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-gray-900">Translate</p>
              <p className="text-xs text-gray-500">144+ Languages</p>
            </button>
            <button 
              onClick={() => navigate('/sentences')}
              className="p-4 bg-gray-50 rounded-2xl text-left hover:bg-indigo-50 transition-colors group"
            >
              <Languages className="text-indigo-600 mb-2 group-hover:scale-110 transition-transform" />
              <p className="font-bold text-gray-900">Sentences</p>
              <p className="text-xs text-gray-500">1000+ Practice Items</p>
            </button>
            {isAdmin && (
              <button 
                onClick={() => seedLessons()}
                className="p-4 bg-gray-50 rounded-2xl text-left hover:bg-red-50 transition-colors group"
              >
                <Settings className="text-red-600 mb-2 group-hover:scale-110 transition-transform" />
                <p className="font-bold text-gray-900">Seed Data</p>
                <p className="text-xs text-gray-500">Admin only</p>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const AITutor = ({ profile }: { profile: UserProfile | null }) => {
  const [messages, setMessages] = useState<{ role: 'user' | 'model', text: string }[]>([
    { role: 'model', text: "Hello! I'm your AI English Tutor. How can I help you today? We can just chat, or I can help you with specific grammar questions." }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const { isListening, transcript, startListening, setTranscript, error: speechError } = useSpeechToText();

  useEffect(() => {
    if (transcript) {
      setInput(transcript);
      setTranscript('');
    }
  }, [transcript, setTranscript]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);

    try {
      const history = messages.map(m => ({ role: m.role, parts: [{ text: m.text }] }));
      const response = await getChatResponse(history, userMsg);
      setMessages(prev => [...prev, { role: 'model', text: response || "I'm sorry, I couldn't process that." }]);
    } catch (error) {
      console.error("AI Tutor error", error);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 h-[calc(100vh-80px)] flex flex-col">
      <div className="flex-1 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
        <div className="p-4 border-b border-gray-100 flex items-center space-x-3 bg-indigo-50/30">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
            <MessageSquare size={20} />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">AI English Tutor</h2>
            <div className="flex items-center space-x-1">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
              <span className="text-xs text-gray-500 font-medium">Online</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: msg.role === 'user' ? 20 : -20 }}
              animate={{ opacity: 1, x: 0 }}
              className={cn(
                "flex",
                msg.role === 'user' ? "justify-end" : "justify-start"
              )}
            >
              <div className={cn(
                "max-w-[80%] p-4 rounded-2xl shadow-sm",
                msg.role === 'user' 
                  ? "bg-indigo-600 text-white rounded-tr-none" 
                  : "bg-gray-100 text-gray-800 rounded-tl-none"
              )}>
                <p className="text-sm leading-relaxed">{msg.text}</p>
              </div>
            </motion.div>
          ))}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-gray-100 p-4 rounded-2xl rounded-tl-none flex space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-gray-100 bg-white">
          <div className="flex items-center space-x-2">
            <button 
              onClick={startListening}
              className={cn(
                "p-3 rounded-xl transition-all",
                isListening ? "bg-red-100 text-red-600 animate-pulse" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}
            >
              <Mic size={20} />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSend()}
              placeholder={isListening ? "Listening..." : "Type your message..."}
              className="flex-1 bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
            />
            <button 
              onClick={handleSend}
              disabled={isTyping}
              className="bg-indigo-600 text-white p-3 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              <Send size={20} />
            </button>
          </div>
          {speechError && <p className="text-[10px] text-red-500 mt-1 px-4">{speechError}</p>}
        </div>
      </div>
    </div>
  );
};

const Translate = () => {
  const [text, setText] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const { isListening, transcript, startListening, setTranscript, error: speechError } = useSpeechToText();

  useEffect(() => {
    if (transcript) {
      setText(prev => prev + (prev ? ' ' : '') + transcript);
      setTranscript('');
    }
  }, [transcript, setTranscript]);

  const handleTranslate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await translateText(text, targetLang);
      setResult(res || '');
    } catch (error) {
      console.error("Translation error", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Real-time Translation</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-bold text-gray-700">Source Text (English)</label>
            <button 
              onClick={startListening}
              className={cn(
                "flex items-center space-x-1 px-3 py-1 rounded-lg text-xs font-bold transition-all",
                isListening ? "bg-red-100 text-red-600 animate-pulse" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              )}
            >
              <Mic size={14} />
              <span>{isListening ? "Listening..." : "Voice Input"}</span>
            </button>
          </div>
          {speechError && <p className="text-[10px] text-red-500">{speechError}</p>}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-48 bg-white border border-gray-200 rounded-3xl p-6 focus:ring-2 focus:ring-indigo-500 outline-none transition-all resize-none shadow-sm"
            placeholder="Enter text to translate..."
          />
        </div>

        <div className="space-y-4">
          <label className="block text-sm font-bold text-gray-700">Target Language</label>
          <select 
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-2xl p-4 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm font-medium"
          >
            <option>Spanish</option>
            <option>French</option>
            <option>German</option>
            <option>Hindi</option>
            <option>Chinese</option>
            <option>Japanese</option>
            <option>Arabic</option>
          </select>
          
          <div className="h-48 bg-indigo-50/50 border border-indigo-100 rounded-3xl p-6 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              <p className="text-gray-800 font-medium">{result || 'Translation will appear here...'}</p>
            )}
          </div>
        </div>
      </div>

      <button
        onClick={handleTranslate}
        disabled={loading}
        className="mt-8 w-full bg-indigo-600 text-white py-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50"
      >
        Translate Now
      </button>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        const userDoc = doc(db, 'users', currentUser.uid);
        try {
          const snap = await getDoc(userDoc);
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            const newProfile: UserProfile = {
              uid: currentUser.uid,
              email: currentUser.email || '',
              displayName: currentUser.displayName || 'Learner',
              photoURL: currentUser.photoURL || '',
              level: 'Beginner',
              xp: 0,
              streak: 0,
              isPremium: false,
            };
            await setDoc(userDoc, newProfile);
            setProfile(newProfile);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, 'users');
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSignOut = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <Router>
        <div className="min-h-screen bg-gray-50 font-sans text-gray-900">
          {user && <Navbar user={user} profile={profile} onSignOut={handleSignOut} />}
          
          <Routes>
            <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
            <Route path="/" element={user ? <Dashboard profile={profile} /> : <Navigate to="/login" />} />
            <Route path="/tutor" element={user ? <AITutor profile={profile} /> : <Navigate to="/login" />} />
            <Route path="/translate" element={user ? <Translate /> : <Navigate to="/login" />} />
            <Route path="/lessons" element={user ? <Lessons /> : <Navigate to="/login" />} />
            <Route path="/sentences" element={user ? <SentencePractice /> : <Navigate to="/login" />} />
            <Route path="/profile" element={user ? <Profile profile={profile} /> : <Navigate to="/login" />} />
            <Route path="/support" element={user ? <Support /> : <Navigate to="/login" />} />
          </Routes>
        </div>
      </Router>
    </ErrorBoundary>
  );
}
