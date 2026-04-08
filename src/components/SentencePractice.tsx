import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, limit } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { motion, AnimatePresence } from 'motion/react';
import { Languages, Volume2, Search, PlusCircle, Play, Mic, CheckCircle, ArrowLeft, RefreshCw, Star } from 'lucide-react';
import { cn } from '../lib/utils';
import { generateSentences } from '../lib/seedData';
import { useSpeechToText } from '../hooks/useSpeechToText';
import { evaluatePronunciation } from '../services/geminiService';

interface Sentence {
  id: string;
  text: string;
  translation: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  category: string;
}

export const SentencePractice = () => {
  const [sentences, setSentences] = useState<Sentence[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  
  // Practice Mode State
  const [isPracticeMode, setIsPracticeMode] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [evaluation, setEvaluation] = useState<{ score: number, feedback: string } | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const { isListening, transcript, startListening, setTranscript, error: speechError } = useSpeechToText();

  const isAdmin = auth.currentUser?.email === 'tohinahmed252@gmail.com';

  useEffect(() => {
    let q = query(collection(db, 'sentences'), orderBy('createdAt', 'desc'), limit(200));
    
    const unsubscribe = onSnapshot(q, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Sentence));
      setSentences(docs);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (transcript && isPracticeMode) {
      handleEvaluate(transcript);
      setTranscript('');
    }
  }, [transcript, isPracticeMode]);

  const handleEvaluate = async (text: string) => {
    const currentSentence = filteredSentences[currentIndex];
    if (!currentSentence) return;
    
    setIsEvaluating(true);
    try {
      const result = await evaluatePronunciation(currentSentence.text, text);
      setEvaluation(result);
    } catch (error) {
      console.error("Evaluation error", error);
    } finally {
      setIsEvaluating(false);
    }
  };

  const filteredSentences = sentences.filter(s => {
    const matchesLevel = selectedLevel === 'All' || s.level === selectedLevel;
    const matchesCategory = selectedCategory === 'All' || s.category === selectedCategory;
    const matchesSearch = s.text.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.translation.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesLevel && matchesCategory && matchesSearch;
  });

  const categories = ['All', ...new Set(sentences.map(s => s.category))];

  const handleGenerate = async () => {
    setIsGenerating(true);
    setFeedback(null);
    try {
      await generateSentences(50);
      setFeedback("50 new sentences generated successfully!");
      setTimeout(() => setFeedback(null), 3000);
    } catch (error) {
      console.error("Error generating sentences", error);
      setFeedback("Error generating sentences. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  const startPractice = () => {
    if (filteredSentences.length > 0) {
      setIsPracticeMode(true);
      setCurrentIndex(0);
      setEvaluation(null);
    }
  };

  const nextSentence = () => {
    if (currentIndex < filteredSentences.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setEvaluation(null);
    } else {
      setIsPracticeMode(false);
    }
  };

  if (isPracticeMode && filteredSentences[currentIndex]) {
    const sentence = filteredSentences[currentIndex];
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button 
          onClick={() => setIsPracticeMode(false)}
          className="flex items-center space-x-2 text-indigo-600 font-bold mb-8 hover:text-indigo-700 transition-colors"
        >
          <ArrowLeft size={20} />
          <span>Exit Practice</span>
        </button>

        <motion.div
          key={sentence.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 md:p-12 rounded-3xl shadow-sm border border-gray-100 text-center"
        >
          <div className="flex justify-center space-x-2 mb-6">
            <span className={cn(
              "px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider",
              sentence.level === 'Beginner' ? "bg-green-100 text-green-600" :
              sentence.level === 'Intermediate' ? "bg-blue-100 text-blue-600" :
              "bg-purple-100 text-purple-600"
            )}>
              {sentence.level}
            </span>
            <span className="px-3 py-1 bg-gray-100 text-gray-500 rounded-lg text-xs font-bold uppercase tracking-wider">
              {sentence.category}
            </span>
          </div>

          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 leading-tight">{sentence.text}</h2>
          <p className="text-xl text-indigo-600 font-medium mb-12">{sentence.translation}</p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={() => speak(sentence.text)}
              className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-gray-100 text-gray-700 px-8 py-4 rounded-2xl font-bold hover:bg-gray-200 transition-all"
            >
              <Volume2 size={24} />
              <span>Listen</span>
            </button>
            <button 
              onClick={startListening}
              disabled={isListening || isEvaluating}
              className={cn(
                "w-full sm:w-auto flex items-center justify-center space-x-2 px-8 py-4 rounded-2xl font-bold transition-all",
                isListening ? "bg-red-100 text-red-600 animate-pulse" : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100"
              )}
            >
              <Mic size={24} />
              <span>{isListening ? "Listening..." : "Speak Now"}</span>
            </button>
          </div>

          {speechError && (
            <p className="mt-4 text-sm text-red-500 font-medium">{speechError}</p>
          )}

          {isEvaluating && (
            <div className="mt-8 flex flex-col items-center">
              <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-2"></div>
              <p className="text-gray-500 font-medium">Evaluating your pronunciation...</p>
            </div>
          )}

          {evaluation && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8 p-6 bg-indigo-50 rounded-2xl border border-indigo-100 text-left"
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-indigo-900 flex items-center space-x-2">
                  <Star className="text-yellow-500" size={18} fill="currentColor" />
                  <span>Score: {evaluation.score}/100</span>
                </h3>
              </div>
              <p className="text-indigo-800 text-sm">{evaluation.feedback}</p>
              <button 
                onClick={nextSentence}
                className="mt-6 w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center justify-center space-x-2"
              >
                <span>Next Sentence</span>
                <Play size={18} />
              </button>
            </motion.div>
          )}
        </motion.div>

        <div className="mt-8 text-center text-gray-400 font-medium">
          Sentence {currentIndex + 1} of {filteredSentences.length}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Sentence Bank</h1>
          <p className="text-gray-500">Master English by practicing common sentences and their translations.</p>
        </div>
        <div className="flex items-center space-x-3">
          <button 
            onClick={startPractice}
            disabled={filteredSentences.length === 0}
            className="bg-green-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-green-700 transition-all disabled:opacity-50 flex items-center space-x-2"
          >
            <Play size={18} />
            <span>Start Practice</span>
          </button>
          {isAdmin && (
            <div className="flex flex-col items-end gap-2">
              <button 
                onClick={handleGenerate}
                disabled={isGenerating}
                className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center space-x-2"
              >
                {isGenerating ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <PlusCircle size={18} />
                )}
                <span>Generate 50</span>
              </button>
              {feedback && (
                <motion.p 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "text-[10px] font-medium absolute -bottom-5",
                    feedback.includes("Error") ? "text-red-600" : "text-green-600"
                  )}
                >
                  {feedback}
                </motion.p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm mb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search sentences..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
          <div className="flex space-x-2">
            <select 
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="flex-1 bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium text-gray-700"
            >
              <option value="All">All Levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
          <div className="flex space-x-2">
            <select 
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="flex-1 bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none transition-all font-medium text-gray-700"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center p-12">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredSentences.map((sentence) => (
            <motion.div
              key={sentence.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:border-indigo-200 transition-all group"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-2">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider",
                    sentence.level === 'Beginner' ? "bg-green-100 text-green-600" :
                    sentence.level === 'Intermediate' ? "bg-blue-100 text-blue-600" :
                    "bg-purple-100 text-purple-600"
                  )}>
                    {sentence.level}
                  </span>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    {sentence.category}
                  </span>
                </div>
                <button 
                  onClick={() => speak(sentence.text)}
                  className="text-gray-400 hover:text-indigo-600 transition-colors"
                >
                  <Volume2 size={20} />
                </button>
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2 leading-tight">{sentence.text}</h3>
              <p className="text-indigo-600 font-medium">{sentence.translation}</p>
            </motion.div>
          ))}
        </div>
      )}

      {!loading && filteredSentences.length === 0 && (
        <div className="text-center py-20">
          <RefreshCw size={48} className="mx-auto text-gray-200 mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No sentences found</h3>
          <p className="text-gray-500">Try adjusting your filters or search term.</p>
        </div>
      )}
    </div>
  );
};
