import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, increment, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { BookOpen, Play, CheckCircle, Lock, ChevronRight, ArrowLeft, Mic, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { handleFirestoreError, OperationType } from '../lib/errorHandlers';
import { useSpeechToText } from '../hooks/useSpeechToText';
import { evaluatePronunciation } from '../services/geminiService';

interface Lesson {
  id: string;
  title: string;
  description: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  category: string;
  content: string;
  audioUrl?: string;
  order: number;
}

interface UserProgress {
  lessonId: string;
  completed: boolean;
  score: number;
}

import { generateMoreLessons } from '../lib/seedData';

export const Lessons = () => {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [progress, setProgress] = useState<Record<string, UserProgress>>({});
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isGenerating, setIsGenerating] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const { isListening, transcript, startListening, setTranscript, error: speechError } = useSpeechToText();
  const [evaluation, setEvaluation] = useState<{ score: number, feedback: string } | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  useEffect(() => {
    if (transcript && selectedLesson) {
      handleEvaluate(transcript);
      setTranscript('');
    }
  }, [transcript, selectedLesson]);

  const handleEvaluate = async (text: string) => {
    if (!selectedLesson) return;
    setIsEvaluating(true);
    try {
      const result = await evaluatePronunciation(selectedLesson.content.split('.')[0], text);
      setEvaluation(result);
    } catch (error) {
      console.error("Evaluation error", error);
    } finally {
      setIsEvaluating(false);
    }
  };

  useEffect(() => {
    const q = query(collection(db, 'lessons'), orderBy('order', 'asc'));
    const unsubLessons = onSnapshot(q, (snap) => {
      const docs = snap.docs.map(d => ({ id: d.id, ...d.data() } as Lesson));
      setLessons(docs);
      setLoading(false);
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'lessons'));

    let unsubProgress = () => {};
    if (auth.currentUser) {
      const pq = collection(db, 'users', auth.currentUser.uid, 'progress');
      unsubProgress = onSnapshot(pq, (snap) => {
        const prog: Record<string, UserProgress> = {};
        snap.docs.forEach(d => {
          prog[d.id] = d.data() as UserProgress;
        });
        setProgress(prog);
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'progress'));
    }

    return () => {
      unsubLessons();
      unsubProgress();
    };
  }, []);

  const handleComplete = async (lessonId: string) => {
    if (!auth.currentUser) return;
    try {
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const progRef = doc(db, 'users', auth.currentUser.uid, 'progress', lessonId);
      
      // Update progress
      await setDoc(progRef, { completed: true, score: 100 }, { merge: true });
      // Award XP
      await updateDoc(userRef, { xp: increment(50) });
      
      setSelectedLesson(null);
    } catch (error) {
      console.error("Error completing lesson", error);
    }
  };

  const handleGenerate = async () => {
    setIsGenerating(true);
    setFeedback(null);
    try {
      await generateMoreLessons(10);
      setFeedback("10 new lessons generated successfully!");
      setTimeout(() => setFeedback(null), 3000);
    } catch (error) {
      console.error("Generation error", error);
      setFeedback("Error generating lessons. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const categories = ['All', ...new Set(lessons.map(l => l.category || 'General'))];
  const isAdmin = auth.currentUser?.email === 'tohinahmed252@gmail.com';

  if (loading) return <div className="flex justify-center p-12"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <AnimatePresence mode="wait">
        {!selectedLesson ? (
          <motion.div
            key="list"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Your Learning Path</h1>
                <p className="text-gray-500">Follow the structured lessons to master English.</p>
              </div>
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
                      <Star size={18} />
                    )}
                    <span>Generate AI Lessons</span>
                  </button>
                  {feedback && (
                    <motion.p 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="text-xs font-medium text-green-600"
                    >
                      {feedback}
                    </motion.p>
                  )}
                </div>
              )}
            </div>

            <div className="flex overflow-x-auto pb-4 mb-8 space-x-2 no-scrollbar">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all",
                    selectedCategory === cat 
                      ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" 
                      : "bg-white border border-gray-100 text-gray-600 hover:border-indigo-200"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {['Beginner', 'Intermediate', 'Advanced'].map((level) => {
                const filteredLessons = lessons.filter(l => 
                  l.level === level && 
                  (selectedCategory === 'All' || l.category === selectedCategory)
                );

                if (filteredLessons.length === 0) return null;

                return (
                  <div key={level} className="space-y-4">
                    <h2 className="text-xl font-bold text-gray-800 mt-8 mb-4 flex items-center space-x-2">
                      <span className="w-2 h-6 bg-indigo-600 rounded-full"></span>
                      <span>{level} Level</span>
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredLessons.map((lesson) => {
                        const isCompleted = progress[lesson.id]?.completed;
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => setSelectedLesson(lesson)}
                            className={cn(
                              "p-6 rounded-3xl border text-left transition-all flex items-center justify-between group",
                              isCompleted 
                                ? "bg-green-50 border-green-100 hover:bg-green-100" 
                                : "bg-white border-gray-100 hover:border-indigo-200 hover:shadow-md"
                            )}
                          >
                            <div className="flex items-center space-x-4">
                              <div className={cn(
                                "w-12 h-12 rounded-2xl flex items-center justify-center",
                                isCompleted ? "bg-green-500 text-white" : "bg-indigo-50 text-indigo-600"
                              )}>
                                {isCompleted ? <CheckCircle size={24} /> : <Play size={24} />}
                              </div>
                              <div>
                                <h3 className="font-bold text-gray-900">{lesson.title}</h3>
                                <div className="flex items-center space-x-2">
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded">
                                    {lesson.category || 'General'}
                                  </span>
                                  <p className="text-sm text-gray-500 line-clamp-1">{lesson.description}</p>
                                </div>
                              </div>
                            </div>
                            <ChevronRight className="text-gray-300 group-hover:text-indigo-600 transition-colors" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="detail"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden"
          >
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-indigo-50/30">
              <button 
                onClick={() => setSelectedLesson(null)}
                className="flex items-center space-x-2 text-indigo-600 font-bold hover:text-indigo-700 transition-colors"
              >
                <ArrowLeft size={20} />
                <span>Back to Lessons</span>
              </button>
              <div className="px-3 py-1 bg-indigo-100 text-indigo-600 rounded-lg text-xs font-bold uppercase tracking-wider">
                {selectedLesson.level}
              </div>
            </div>

            <div className="p-8 md:p-12">
              <h1 className="text-4xl font-bold text-gray-900 mb-4">{selectedLesson.title}</h1>
              <p className="text-xl text-gray-500 mb-10">{selectedLesson.description}</p>

              <div className="prose prose-indigo max-w-none mb-12">
                <div className="bg-gray-50 p-8 rounded-3xl border border-gray-100 text-lg leading-relaxed text-gray-800 whitespace-pre-wrap">
                  {selectedLesson.content}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center space-y-4 sm:space-y-0 sm:space-x-4">
                <button 
                  onClick={() => handleComplete(selectedLesson.id)}
                  className="w-full sm:w-auto bg-indigo-600 text-white px-10 py-4 rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center space-x-2"
                >
                  <CheckCircle size={24} />
                  <span>Mark as Completed</span>
                </button>
                <button className="w-full sm:w-auto bg-gray-100 text-gray-700 px-10 py-4 rounded-2xl font-bold text-lg hover:bg-gray-200 transition-all flex items-center justify-center space-x-2">
                  <Play size={24} />
                  <span>Listen to Audio</span>
                </button>
                <button 
                  onClick={startListening}
                  disabled={isListening || isEvaluating}
                  className={cn(
                    "w-full sm:w-auto px-10 py-4 rounded-2xl font-bold text-lg transition-all flex items-center justify-center space-x-2",
                    isListening ? "bg-red-100 text-red-600 animate-pulse" : "bg-orange-100 text-orange-600 hover:bg-orange-200"
                  )}
                >
                  <Mic size={24} />
                  <span>{isListening ? "Listening..." : "Practice Speaking"}</span>
                </button>
              </div>

              {speechError && (
                <p className="mt-2 text-sm text-red-600 font-medium text-center sm:text-left">{speechError}</p>
              )}

              {isEvaluating && (
                <div className="mt-8 p-6 bg-gray-50 rounded-3xl border border-gray-100 text-center">
                  <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                  <p className="text-gray-500 font-medium">AI is evaluating your pronunciation...</p>
                </div>
              )}

              {evaluation && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-8 p-8 bg-indigo-50 rounded-3xl border border-indigo-100"
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-bold text-indigo-900 flex items-center space-x-2">
                      <Star className="text-yellow-500" fill="currentColor" />
                      <span>Pronunciation Score: {evaluation.score}/100</span>
                    </h3>
                  </div>
                  <p className="text-indigo-800 leading-relaxed">{evaluation.feedback}</p>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
