import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Mic2, 
  Settings2, 
  Languages, 
  User, 
  LayoutDashboard, 
  LogOut, 
  Info,
  Zap,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  CreditCard,
  Crown
} from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import { auth, signInWithGoogle } from '@/src/lib/firebase';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { LANGUAGES, VOICES, EMOTIONS } from '@/src/constants/data';
import { countWords, cn } from '@/src/lib/utils';
import { generateSpeech } from '@/src/services/ttsService';
import { ensureUserProfile, logUsage, getUserProfile } from '@/src/services/userService';
import { AudioPlayer } from '@/src/components/AudioPlayer';

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [text, setText] = useState('');
  const [language, setLanguage] = useState('en-US');
  const [voice, setVoice] = useState(VOICES[0].name);
  const [emotion, setEmotion] = useState(EMOTIONS[0].id);
  const [isGenerating, setIsGenerating] = useState(false);
  const [audioData, setAudioData] = useState<string | null>(null);
  const [view, setView] = useState<'generate' | 'dashboard'>('generate');

  const wordCount = countWords(text);
  const freeLimit = 100;
  const remainingFree = userProfile ? Math.max(0, freeLimit - userProfile.freeWordsUsed) : freeLimit;

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const profile = await ensureUserProfile(u.uid, u.email!, u.displayName || 'User');
        setUserProfile(profile);
      } else {
        setUserProfile(null);
      }
    });
    return unsub;
  }, []);

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast.error('Doya kore text likhun');
      return;
    }

    if (wordCount > remainingFree && !userProfile?.isPro) {
      toast.error(`Puro text generate korte payment proyojon. Apnar kache ${remainingFree} word free baki ache.`);
      return;
    }

    setIsGenerating(true);
    try {
      const selectedEmotion = EMOTIONS.find(e => e.id === emotion);
      const processedText = `${selectedEmotion?.prefix || ''}${text}`;
      
      const selectedVoice = VOICES.find(v => v.name === voice);
      const audio = await generateSpeech(processedText, selectedVoice?.id || VOICES[0].id, selectedVoice?.pitch);
      setAudioData(audio);

      if (user) {
        logUsage(user.uid, text, wordCount, language, selectedVoice?.id || VOICES[0].id, emotion)
          .then(async () => {
            const updatedProfile = await getUserProfile(user.uid);
            setUserProfile(updatedProfile);
          })
          .catch(err => {
            console.warn("Usage log failed, but voice was generated", err);
          });
      } else {
        toast.success('Generated! Login korle stats track kora jabe.');
      }
      
      toast.success('Voice generation shofol hoyeche!');
    } catch (err: any) {
      const errorMessage = err.message || 'Kothao vul hoyeche. Doya kore abar chesta korun.';
      toast.error(errorMessage);
      console.error("Generation Error:", err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans selection:bg-blue-500/30">
      <Toaster position="top-right" />
      
      {/* Header */}
      <nav className="h-16 border-b border-white/5 flex items-center justify-between px-6 sticky top-0 bg-neutral-950/80 backdrop-blur-md z-50">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-linear-to-br from-blue-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Mic2 className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg leading-tight tracking-tight">AI Voice Generator</h1>
            <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-semibold flex items-center gap-1">
              <Zap className="w-2 h-2 fill-emerald-400 text-emerald-400" /> Human Realistic TTS
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setView(view === 'generate' ? 'dashboard' : 'generate')}
                className="p-2 hover:bg-white/5 rounded-lg transition-colors text-neutral-400 hover:text-white"
              >
                {view === 'generate' ? <LayoutDashboard className="w-5 h-5" /> : <TrendingUp className="w-5 h-5" />}
              </button>
              <div className="flex items-center gap-2 bg-white/5 pl-2 pr-1 py-1 rounded-full border border-white/5">
                <span className="text-xs font-medium px-2">{userProfile?.displayName}</span>
                <img src={user.photoURL || ''} alt="avatar" className="w-7 h-7 rounded-full" />
                <button onClick={() => signOut(auth)} className="p-1.5 hover:bg-white/10 rounded-full">
                  <LogOut className="w-4 h-4 text-red-400" />
                </button>
              </div>
            </div>
          ) : (
            <button 
              onClick={signInWithGoogle}
              className="px-4 py-2 bg-white text-black text-sm font-semibold rounded-full hover:bg-neutral-200 transition-colors flex items-center gap-2"
            >
              Sign In
            </button>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <AnimatePresence mode="wait">
          {view === 'generate' ? (
            <motion.div 
              key="generate"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="lg:col-span-8 flex flex-col gap-6"
            >
              <div className="flex flex-col gap-2">
                <h2 className="text-3xl font-bold tracking-tight">Create your voice.</h2>
                <p className="text-neutral-400">Convert your scripts into natural, human-like voice in seconds.</p>
              </div>

              {(!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex gap-4 items-center">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-red-400">API Key Missing</span>
                    <span className="text-xs text-red-400/80">Doya kore AI Studio-r 'Secrets' panel e <b>GEMINI_API_KEY</b> set korun jate app ti kaj kore.</span>
                  </div>
                </div>
              )}

              <div className="glass-card flex flex-col min-h-[400px]">
                <textarea 
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Ekhane likhun (e.g., 'Hello, apnar din kemon katchhe?')"
                  className="flex-1 p-6 bg-transparent resize-none focus:outline-none text-lg leading-relaxed placeholder:text-neutral-600"
                />
                
                <div className="p-4 border-t border-white/5 flex items-center justify-between bg-white/[0.02]">
                  <div className="flex items-center gap-4 text-xs font-mono text-neutral-500 uppercase tracking-wider">
                    <div className="flex items-center gap-1.5">
                      <TrendingUp className={cn("w-3.5 h-3.5", wordCount > remainingFree ? "text-red-400" : "text-emerald-400")} />
                      <span>Used: <b className={cn(wordCount > remainingFree ? "text-red-400" : "text-white")}>{wordCount}</b> / {remainingFree} free words</span>
                    </div>
                  </div>
                  <button 
                    onClick={handleGenerate}
                    disabled={isGenerating || !text.trim()}
                    className={cn(
                      "px-8 py-3 rounded-xl font-bold flex items-center gap-3 transition-all",
                      isGenerating ? "bg-white/10 text-neutral-500 cursor-not-allowed" : "bg-linear-to-r from-blue-500 to-indigo-600 text-white shadow-xl shadow-blue-500/20 active:scale-95"
                    )}
                  >
                    {isGenerating ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 fill-white" />
                        Generate Voice
                      </>
                    )}
                  </button>
                </div>
              </div>

              {audioData && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <AudioPlayer base64Data={audioData} />
                </motion.div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="lg:col-span-8 flex flex-col gap-8"
            >
              <div className="flex justify-between items-end">
                <div className="flex flex-col gap-2">
                  <h2 className="text-3xl font-bold tracking-tight">Usage Statistics</h2>
                  <p className="text-neutral-400">Track your account limits and history.</p>
                </div>
                <button className="px-4 py-2 glass-card hover:bg-white/10 flex items-center gap-2 text-sm font-medium">
                  <CreditCard className="w-4 h-4" /> Add Credits
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="glass-card p-6 flex flex-col gap-1">
                  <span className="text-neutral-500 text-xs uppercase font-bold tracking-widest">Free Words Remaining</span>
                  <span className="text-3xl font-mono font-bold text-emerald-400">{remainingFree}</span>
                </div>
                <div className="glass-card p-6 flex flex-col gap-1">
                  <span className="text-neutral-500 text-xs uppercase font-bold tracking-widest">Total Words Generated</span>
                  <span className="text-3xl font-mono font-bold text-white">{userProfile?.totalWordsGenerated || 0}</span>
                </div>
                <div className="glass-card p-6 border-blue-500/30 bg-blue-500/5 flex flex-col gap-1">
                  <span className="text-blue-400 text-xs uppercase font-bold tracking-widest">Account Status</span>
                  <span className="text-xl font-bold text-white flex items-center gap-2 uppercase tracking-wide">
                    {userProfile?.isPro ? <><Crown className="w-5 h-5 text-yellow-400" /> Pro Member</> : 'Free Plan'}
                  </span>
                </div>
              </div>

              <div className="glass-card p-6">
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-neutral-400" /> Recent Activity
                </h3>
                <div className="flex flex-col gap-3">
                   <div className="text-center py-10 text-neutral-500 border-2 border-dashed border-white/5 rounded-xl">
                      History feature coming soon for pro users.
                   </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sidebar Controls */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="glass-card p-6 flex flex-col gap-6 sticky top-24">
            <h3 className="font-bold flex items-center gap-2 border-b border-white/5 pb-4">
              <Settings2 className="w-4 h-4 text-blue-400" /> Voice Settings
            </h3>
            
            <div className="flex flex-col gap-4">
              {/* Language */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-neutral-500 flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5" /> Text Language
                </label>
                <div className="relative group">
                  <select 
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-colors appearance-none"
                  >
                    {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
                  </select>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-neutral-500 group-hover:text-white transition-colors">
                    ▼
                  </div>
                </div>
              </div>

              {/* Voice */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-neutral-500 flex items-center gap-1.5">
                  <Mic2 className="w-3.5 h-3.5" /> AI Speaker
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {VOICES.map((v) => (
                    <button
                      key={v.name}
                      onClick={() => setVoice(v.name)}
                      className={cn(
                        "flex items-center justify-between px-4 py-3 rounded-xl border transition-all text-sm group text-left",
                        voice === v.name 
                          ? "bg-blue-500/10 border-blue-500 text-white shadow-[0_0_20px_-5px_rgba(59,130,246,0.3)]" 
                          : "bg-white/5 border-white/5 text-neutral-400 hover:border-white/20 hover:text-white"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-2 h-2 rounded-full",
                          voice === v.name ? "bg-blue-400 animate-pulse" : "bg-neutral-600"
                        )} />
                        <span>{v.name}</span>
                      </div>
                      {voice === v.name && <CheckCircle2 className="w-4 h-4 text-blue-400" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Emotion */}
              <div className="flex flex-col gap-2">
                <label className="text-[10px] uppercase font-bold tracking-widest text-neutral-500 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" /> Speaking Style
                </label>
                <select 
                  value={emotion}
                  onChange={(e) => setEmotion(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-500 transition-colors"
                >
                  {EMOTIONS.map(e => <option key={e.id} value={e.id}>{e.label}</option>)}
                </select>
              </div>
            </div>

            <div className="mt-4 pt-6 border-t border-white/5">
               <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl flex gap-4 items-start">
                  <div className="bg-emerald-500 p-2 rounded-lg">
                    <Zap className="w-4 h-4 text-white fill-white" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-white uppercase tracking-tight">Beta Program</span>
                    <span className="text-[11px] text-emerald-400/80 leading-relaxed">Hindi and Bangla support is currently in high-resolution preview mode.</span>
                  </div>
               </div>
            </div>
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 p-8 text-center text-xs text-neutral-600 font-mono tracking-widest uppercase">
        AI Voice Generator • Built with Gemini 3.1 & Firebase • 2026
      </footer>
    </div>
  );
}
