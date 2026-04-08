import { useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { User as UserIcon, Mail, Shield, Award, Star, ChevronRight, Save } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../lib/utils';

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

export const Profile = ({ profile }: { profile: UserProfile | null }) => {
  const [level, setLevel] = useState(profile?.level || 'Beginner');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), { level });
      setFeedback("Profile updated successfully!");
      setTimeout(() => setFeedback(null), 3000);
    } catch (error) {
      console.error("Error updating profile", error);
      setFeedback("Error updating profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Your Profile</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 text-center">
            <img 
              src={profile?.photoURL || `https://ui-avatars.com/api/?name=${profile?.displayName}`} 
              alt="Profile" 
              className="w-24 h-24 rounded-full mx-auto mb-4 border-4 border-indigo-50"
              referrerPolicy="no-referrer"
            />
            <h2 className="text-xl font-bold text-gray-900">{profile?.displayName}</h2>
            <p className="text-gray-500 text-sm mb-4">{profile?.email}</p>
            <div className="inline-block px-3 py-1 bg-indigo-100 text-indigo-600 rounded-lg text-xs font-bold uppercase tracking-wider">
              {profile?.isPremium ? 'Premium Member' : 'Free Plan'}
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center space-x-2">
              <Award size={18} className="text-indigo-600" />
              <span>Achievements</span>
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center space-x-3">
                  <Star size={16} className="text-yellow-500" />
                  <span className="text-sm font-medium">Fast Learner</span>
                </div>
                <span className="text-xs text-gray-400">Locked</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                <div className="flex items-center space-x-3">
                  <Shield size={16} className="text-blue-500" />
                  <span className="text-sm font-medium">Grammar Pro</span>
                </div>
                <span className="text-xs text-gray-400">Locked</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Learning Settings</h3>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">English Proficiency Level</label>
                <div className="grid grid-cols-3 gap-3">
                  {['Beginner', 'Intermediate', 'Advanced'].map((l) => (
                    <button
                      key={l}
                      onClick={() => setLevel(l as any)}
                      className={cn(
                        "py-3 px-4 rounded-xl text-sm font-bold transition-all border-2",
                        level === l 
                          ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100" 
                          : "bg-white border-gray-100 text-gray-600 hover:border-indigo-200"
                      )}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-gray-400">This will adjust the difficulty of your lessons and AI interactions.</p>
              </div>

              <div className="pt-6 border-t border-gray-100 space-y-4">
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="w-full flex items-center justify-center space-x-2 bg-indigo-600 text-white py-4 rounded-2xl font-bold hover:bg-indigo-700 transition-all disabled:opacity-50"
                >
                  {isSaving ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Save size={20} />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
                {feedback && (
                  <motion.p 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "text-center text-sm font-medium",
                      feedback.includes("Error") ? "text-red-600" : "text-green-600"
                    )}
                  >
                    {feedback}
                  </motion.p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-indigo-50 p-8 rounded-3xl border border-indigo-100 relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-xl font-bold text-indigo-900 mb-2">Upgrade to Premium</h3>
              <p className="text-indigo-700 mb-6 max-w-md">Get unlimited AI tutor usage, advanced lessons, and personalized learning paths.</p>
              <button className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 transition-colors">
                View Plans
              </button>
            </div>
            <Star className="absolute -right-8 -bottom-8 text-indigo-200 opacity-50 w-48 h-48" />
          </div>
        </div>
      </div>
    </div>
  );
};
