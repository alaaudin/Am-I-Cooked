import React, { useState, useEffect, useRef } from "react";
import { 
  Flame, 
  ShieldCheck, 
  AlertTriangle, 
  Sparkles, 
  Share2, 
  Copy, 
  Check, 
  Settings, 
  Key, 
  RefreshCw, 
  Clock, 
  Terminal, 
  HelpCircle,
  AlertCircle,
  Sun,
  Moon,
  Play,
  Volume2,
  VolumeX,
  TrendingDown,
  Download,
  FileImage
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { toPng } from "html-to-image";
import confetti from "canvas-confetti";

interface SurvivalResult {
  status: string;
  survival_time: string;
  severity_level: number;
  roast: string;
  advice: string;
  meme_keyword: string;
  provider?: "gemini" | "groq" | "local-telemetry";
}

interface TypingTextProps {
  text: string;
  speed?: number;
}

function TypingText({ text, speed = 20 }: TypingTextProps) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    setDisplayedText("");
    let index = 0;
    const interval = setInterval(() => {
      if (index < text.length) {
        setDisplayedText((prev) => prev + text.charAt(index));
        index++;
      } else {
        clearInterval(interval);
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <span>
      {displayedText}
      <span className="inline-block w-[6px] h-[1.1em] ml-1 bg-current animate-pulse align-middle" />
    </span>
  );
}

// Rich pre-curated high-definition original looping videos and reaction GIFs for standard career crisis states
const MOOD_MEDIA = {
  denial: {
    label: "Denial",
    description: "Believing you are irreplaceable",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExM3Y5amZ4Zm1hbDB3Mnl6NHRsb215MnNidTV2MGJmMnV4OHpyOXp1NyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/9M5jK4GXfD6cIpj2Wf/giphy.gif",
    video: "https://assets.mixkit.co/videos/preview/mixkit-typing-on-a-modern-keyboard-close-up-34351-large.mp4",
    fallback: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600"
  },
  panic: {
    label: "Panic",
    description: "Realizing the model is cheaper",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExN3kxa3NhdThubmRhYzIxcTRsNXdzNWFpYjVyZHZ5dGoxdGZtZjVpaCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/HUkHmr0gJF6H6/giphy.gif",
    video: "",
    fallback: "https://images.unsplash.com/photo-1594322436404-5a0526db4d13?auto=format&fit=crop&w=600&q=80"
  },
  cope: {
    label: "Coping",
    description: "Writing prompt guides for LinkedIn",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExZ3Nnb3Y2OGZ5bTJhNmdldmxzOHgzdjE5bDR1OHp0ZnhnNXp5ZnRzMCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o7TKSjRrfIPjei1IQ/giphy.gif",
    video: "",
    fallback: "https://images.unsplash.com/photo-1518173946687-a4c8a383392e?q=80&w=600"
  },
  acceptance: {
    label: "Acceptance",
    description: "Embracing your automated fate",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExbDVqNzdmaDdkOGE1dHlpdDJuMXhpamRvaGN6MnRka2NmdG80cjVpayZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/13699jZW4PJKQE/giphy.gif",
    video: "",
    fallback: "https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=600"
  },
  resignation: {
    label: "Resigned",
    description: "Buying soil to become an organic farmer",
    url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExdW5pOTNoNzg4NDBnaHFzNGtyOHdrMHF4aGM3bmVmdWN3dDBjNm5mbCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/Ztfno2Qtm2Idi/giphy.gif",
    video: "",
    fallback: "https://images.unsplash.com/photo-1500937386664-56d1dfef3854?q=80&w=600"
  }
};

type MoodKey = keyof typeof MOOD_MEDIA;

export default function App() {
  const [jobTitle, setJobTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SurvivalResult | null>(null);
  const [memeUrl, setMemeUrl] = useState<string | null>(null);
  const [copiedShareText, setCopiedShareText] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [customGroqKey, setCustomGroqKey] = useState("");
  const [savedGroqKey, setSavedGroqKey] = useState("");
  
  // Theme state: dark mode defaults to checking system preference first if no saved preference
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("AM_I_COOKED_THEME");
    if (saved !== null) {
      return saved === "dark";
    }
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return true; // Default to dark mode
  });

  // Selected mood media tab state
  const [selectedMood, setSelectedMood] = useState<MoodKey>("denial");

  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const shareCardRef = useRef<HTMLDivElement>(null);
  const storyCardRef = useRef<HTMLDivElement>(null);

  const downloadImage = async (format: "square" | "story") => {
    const ref = format === "square" ? shareCardRef : storyCardRef;
    if (!ref.current) return;
    
    setIsGeneratingImage(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      const dataUrl = await toPng(ref.current, {
        quality: 1.0,
        pixelRatio: 2,
        cacheBust: true,
      });
      
      const link = document.createElement("a");
      link.download = `am_i_cooked_${jobTitle.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${format}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Error generating branded card image:", err);
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // Loading phrase rotation state
  const [loadingPhraseIndex, setLoadingPhraseIndex] = useState(0);
  const loadingPhrases = [
    "Scanning OpenAI's feature roadmap...",
    "Calculating human prompt redundancy...",
    "Drafting your formal transition notification...",
    "Comparing your salary to 1M Claude tokens...",
    "Consulting McKinsey on visual layout restructuring...",
    "Replacing your entire stack with a 15-line shell script...",
    "Optimizing GPU cluster thermal limits...",
    "Converting human hours into API fractions..."
  ];

  // Rotate loading phrases
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (loading) {
      setLoadingPhraseIndex(0);
      interval = setInterval(() => {
        setLoadingPhraseIndex((prev) => (prev + 1) % loadingPhrases.length);
      }, 2500);
    }
    return () => clearInterval(interval);
  }, [loading]);

  // Load custom API keys from localStorage on mount
  useEffect(() => {
    const key = localStorage.getItem("AM_I_COOKED_GROQ_KEY") || "";
    setCustomGroqKey(key);
    setSavedGroqKey(key);
  }, []);

  // System theme preference listener to sync dynamically
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      const savedTheme = localStorage.getItem("AM_I_COOKED_THEME");
      // Only auto-sync if user has not manually overridden theme in local storage
      if (savedTheme === null) {
        setIsDarkMode(e.matches);
      }
    };

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", handleSystemThemeChange);
      return () => mediaQuery.removeEventListener("change", handleSystemThemeChange);
    } else {
      mediaQuery.addListener(handleSystemThemeChange);
      return () => mediaQuery.removeListener(handleSystemThemeChange);
    }
  }, []);

  // Save Theme Preference
  const toggleTheme = () => {
    setIsDarkMode(prev => {
      const next = !prev;
      localStorage.setItem("AM_I_COOKED_THEME", next ? "dark" : "light");
      return next;
    });
  };

  const saveGroqKey = () => {
    localStorage.setItem("AM_I_COOKED_GROQ_KEY", customGroqKey);
    setSavedGroqKey(customGroqKey);
    setShowSettings(false);
  };

  // Check Fate Handler
  const checkFate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);
    setMemeUrl(null);

    try {
      const response = await fetch("/api/check-fate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: jobTitle.trim(),
          groqApiKey: savedGroqKey.trim() || undefined
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || `Server returned error status ${response.status}`);
      }

      const data: SurvivalResult = await response.json();
      setResult(data);

      // Trigger celebratory confetti for low risk (safe) severity level
      if (data.severity_level <= 3) {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ["#10b981", "#34d399", "#059669", "#ffffff", "#a7f3d0", "#d1fae5"]
        });
      }

      // Select starting mood based on severity
      if (data.severity_level >= 8) {
        setSelectedMood("resignation");
      } else if (data.severity_level >= 6) {
        setSelectedMood("panic");
      } else if (data.severity_level >= 4) {
        setSelectedMood("cope");
      } else {
        setSelectedMood("denial");
      }

      // Attempt to fetch dynamic meme based on returned keyword
      try {
        const query = `${data.meme_keyword} funny gif`;
        const giphyRes = await fetch(
          `https://api.giphy.com/v1/gifs/search?api_key=dc6zaTOxFJmzC&q=${encodeURIComponent(query)}&limit=1&rating=pg`
        );
        if (giphyRes.ok) {
          const giphyData = await giphyRes.json();
          if (giphyData.data && giphyData.data.length > 0) {
            setMemeUrl(giphyData.data[0].images.downsized_medium.url);
          } else {
            setMemeUrl(MOOD_MEDIA[selectedMood].url);
          }
        } else {
          setMemeUrl(MOOD_MEDIA[selectedMood].url);
        }
      } catch (gifErr) {
        console.error("Failed to query GIF", gifErr);
        setMemeUrl(MOOD_MEDIA[selectedMood].url);
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected system malfunction occurred.");
    } finally {
      setLoading(false);
    }
  };

  // Get severity accent colors
  const getSeverityStyle = (level: number) => {
    if (level <= 3) {
      return {
        color: isDarkMode ? "text-emerald-400" : "text-emerald-600",
        border: isDarkMode ? "border-emerald-950/40" : "border-emerald-100",
        bg: isDarkMode ? "bg-emerald-500/10" : "bg-emerald-50/50",
        badgeBg: isDarkMode ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-emerald-50 text-emerald-700 border-emerald-200",
        glow: isDarkMode ? "shadow-[0_0_50px_rgba(16,185,129,0.08)]" : "shadow-[0_8px_30px_rgba(16,185,129,0.06)]",
        glowColor: "rgba(16,185,129,0.15)",
        icon: <ShieldCheck className="w-5 h-5 text-emerald-500" />
      };
    }
    if (level <= 6) {
      return {
        color: isDarkMode ? "text-amber-400" : "text-amber-600",
        border: isDarkMode ? "border-amber-950/40" : "border-amber-100",
        bg: isDarkMode ? "bg-amber-500/10" : "bg-amber-50/50",
        badgeBg: isDarkMode ? "bg-amber-500/10 text-amber-400 border-amber-500/20" : "bg-amber-50 text-amber-700 border-amber-200",
        glow: isDarkMode ? "shadow-[0_0_50px_rgba(245,158,11,0.06)]" : "shadow-[0_8px_30px_rgba(245,158,11,0.04)]",
        glowColor: "rgba(245,158,11,0.1)",
        icon: <AlertTriangle className="w-5 h-5 text-amber-500" />
      };
    }
    return {
      color: isDarkMode ? "text-red-500" : "text-red-600",
      border: isDarkMode ? "border-red-950/40" : "border-red-100",
      bg: isDarkMode ? "bg-red-500/10" : "bg-red-50/50",
      badgeBg: isDarkMode ? "bg-red-500/10 text-red-500 border-red-500/20" : "bg-red-50 text-red-700 border-red-200",
      glow: isDarkMode ? "shadow-[0_0_60px_rgba(239,68,68,0.12)]" : "shadow-[0_8px_35px_rgba(239,68,68,0.08)]",
      glowColor: "rgba(239,68,68,0.2)",
      icon: <Flame className="w-5 h-5 text-red-500 animate-pulse" />
    };
  };

  const currentStyle = result ? getSeverityStyle(result.severity_level) : null;

  // Share Tweet Handler
  const getShareText = () => {
    if (!result) return "";
    const indicator = "█".repeat(result.severity_level) + "░".repeat(10 - result.severity_level);
    return `🤖 AI JOB SURVIVAL INDEX: ${jobTitle}
🔥 Status: ${result.status}
📊 Severity: ${result.severity_level}/10 [${indicator}]
⏳ Survival: ${result.survival_time}
💬 "${result.roast}"

Am I Cooked? AI Job Survival Index 💀`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedShareText(true);
    setTimeout(() => setCopiedShareText(false), 2000);
  };

  const shareOnX = () => {
    const text = encodeURIComponent(getShareText());
    window.open(`https://twitter.com/intent/tweet?text=${text}`, "_blank");
  };

  return (
    <div 
      className={`min-h-screen relative overflow-hidden flex flex-col justify-between selection:bg-zinc-800 selection:text-white px-4 py-8 transition-colors duration-1000 ${
        isDarkMode ? "bg-black text-white" : "bg-zinc-50 text-zinc-900"
      }`}
    >
      
      {/* MONOCHROMATIC ARTISTIC AMBIENT BLUR GRADIENTS */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        {isDarkMode ? (
          /* Dark mode: Ultra-visible flowing silver/white glowing clouds with complex high-speed translations */
          <>
            <motion.div 
              animate={{ 
                x: [-120, 140, -80, 100, -120],
                y: [-60, 90, -110, 60, -60],
                scale: [1, 1.35, 0.9, 1.2, 1],
                opacity: [0.22, 0.38, 0.25, 0.42, 0.22]
              }}
              transition={{ repeat: Infinity, duration: 10, ease: "linear" }}
              className="absolute top-[-100px] left-[5%] w-[600px] h-[600px] rounded-full bg-white/25 blur-[120px]"
            />
            <motion.div 
              animate={{ 
                x: [120, -140, 80, -100, 120],
                y: [80, -100, 70, -80, 80],
                scale: [1.15, 0.8, 1.25, 0.9, 1.15],
                opacity: [0.2, 0.35, 0.18, 0.32, 0.2]
              }}
              transition={{ repeat: Infinity, duration: 12, ease: "linear" }}
              className="absolute bottom-[-150px] right-[5%] w-[650px] h-[650px] rounded-full bg-zinc-300/20 blur-[140px]"
            />
            <motion.div 
              animate={{ 
                x: [-60, 80, -90, 40, -60],
                y: [90, -80, 60, -70, 90],
                scale: [0.9, 1.2, 0.85, 1.1, 0.9],
                opacity: [0.15, 0.3, 0.12, 0.28, 0.15]
              }}
              transition={{ repeat: Infinity, duration: 8, ease: "linear" }}
              className="absolute top-[25%] left-[20%] w-[500px] h-[500px] rounded-full bg-zinc-100/20 blur-[100px]"
            />
          </>
        ) : (
          /* Light mode: Stark, high-contrast dark charcoal and steel clouds flowing rapidly */
          <>
            <motion.div 
              animate={{ 
                x: [100, -120, 80, -60, 100],
                y: [-50, 80, -90, 40, -50],
                scale: [1, 1.25, 0.85, 1.15, 1],
                opacity: [0.18, 0.32, 0.15, 0.28, 0.18]
              }}
              transition={{ repeat: Infinity, duration: 11, ease: "linear" }}
              className="absolute top-[-100px] right-[10%] w-[600px] h-[600px] rounded-full bg-zinc-950/20 blur-[110px]"
            />
            <motion.div 
              animate={{ 
                x: [-110, 100, -70, 90, -110],
                y: [70, -90, 60, -80, 70],
                scale: [1.2, 0.85, 1.3, 0.95, 1.2],
                opacity: [0.16, 0.28, 0.12, 0.25, 0.16]
              }}
              transition={{ repeat: Infinity, duration: 13, ease: "linear" }}
              className="absolute bottom-[-120px] left-[10%] w-[620px] h-[620px] rounded-full bg-zinc-900/18 blur-[130px]"
            />
            <motion.div 
              animate={{ 
                x: [-50, 70, -60, 50, -50],
                y: [60, -70, 50, -60, 60],
                scale: [0.85, 1.15, 0.8, 1.1, 0.85],
                opacity: [0.12, 0.24, 0.1, 0.22, 0.12]
              }}
              transition={{ repeat: Infinity, duration: 9, ease: "linear" }}
              className="absolute top-[30%] right-[25%] w-[480px] h-[480px] rounded-full bg-zinc-800/15 blur-[95px]"
            />
          </>
        )}
      </div>

      {/* TOP BAR BRANDING & CONFIGURATION */}
      <header className="max-w-3xl mx-auto w-full flex items-center justify-between mb-8 border-b pb-4 z-10 relative border-zinc-500/10">
        <div className="flex items-center gap-2.5">
          <span className={`flex items-center justify-center w-8 h-8 rounded-lg text-sm font-mono font-black border transition-all ${
            isDarkMode 
              ? "bg-zinc-950 border-zinc-800 text-white" 
              : "bg-white border-zinc-200 shadow-sm text-zinc-950"
          }`}>
            💀
          </span>
          <div className="text-left">
            <span className={`text-[11px] font-mono font-black tracking-widest block ${
              isDarkMode ? "text-zinc-400" : "text-zinc-600"
            }`}>
              AM I COOKED?
            </span>
            <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-tight">AI Career Redundancy Monitor</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* EXTREME PREMIUM BLUR THEME CONTROL SWITCHER */}
          <button
            onClick={toggleTheme}
            className={`w-8 h-8 rounded-lg border backdrop-blur-md transition-all duration-300 cursor-pointer flex items-center justify-center select-none active:scale-90
              ${
                isDarkMode 
                  ? "bg-zinc-950/40 text-zinc-300 border-white/10 hover:border-white/20 hover:bg-zinc-900/60 shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.1)] hover:shadow-[0_4px_16px_rgba(255,255,255,0.05),inset_0_1px_0_rgba(255,255,255,0.15)]" 
                  : "bg-white/40 text-zinc-800 border-zinc-950/10 hover:border-zinc-950/20 hover:bg-white/60 shadow-[0_4px_12px_rgba(0,0,0,0.05),inset_0_1px_0_rgba(255,255,255,0.8)] hover:shadow-[0_4px_16px_rgba(0,0,0,0.08),inset_0_1px_0_rgba(255,255,255,1)]"
              }
            `}
            title="Toggle Visual Aura Theme"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400 animate-pulse" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-500 transition-transform duration-300 hover:rotate-12" />
            )}
          </button>
        </div>
      </header>

      {/* MAIN LAYOUT CONTAINER */}
      <main className="max-w-xl mx-auto w-full flex-grow flex flex-col justify-center py-4 z-10 relative">
        
        {/* TITLE & SLOGAN BANNER */}
        <div className="text-center mb-8 space-y-3">
          <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] tracking-wide font-mono select-none ${
            isDarkMode 
              ? "border-zinc-800 bg-zinc-950/80 text-zinc-400" 
              : "border-zinc-200 bg-white text-zinc-600 shadow-sm"
          }`}>
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse"></span>
            NEURAL RISK PROTOCOL ACTIVE
          </div>
          <h1 className={`text-4xl sm:text-5xl font-black tracking-tight font-mono ${
            isDarkMode ? "text-white" : "text-black"
          }`}>
            Am I Cooked?
          </h1>
          <p className="text-zinc-500 text-xs sm:text-sm max-w-md mx-auto leading-relaxed font-mono">
            Your 4-year degree is being summarized into a 3-second system prompt. Check when you'll be replaced by a 15-line shell script before your boss does. 💀
          </p>
        </div>

        {/* SEARCH INPUT CARD */}
        <div className={`w-full border rounded-xl p-6 md:p-8 transition-all duration-500 ${
          isDarkMode 
            ? "bg-zinc-950/40 backdrop-blur-md border-zinc-900 shadow-2xl" 
            : "bg-white/90 backdrop-blur-md border-zinc-200 shadow-xl"
        }`}>
          <form onSubmit={checkFate} className="space-y-5">
            <div>
              <label className="block text-[9px] font-mono text-zinc-500 uppercase tracking-widest mb-2.5">
                Current Profession / Target Industry
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Frontend Engineer, Investment Banker, Uber Driver..."
                  className={`w-full border rounded-lg py-4 pl-4 pr-12 text-sm placeholder-zinc-600 transition-all font-mono ${
                    isDarkMode 
                      ? "bg-black border-zinc-850 text-white focus:border-zinc-500" 
                      : "bg-zinc-50 border-zinc-200 text-zinc-950 focus:border-zinc-400"
                  }`}
                />
                <div className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-500">
                  <Terminal className="w-4 h-4" />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !jobTitle.trim()}
              className={`w-full text-xs font-bold py-4 px-6 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                loading 
                  ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" 
                  : isDarkMode
                    ? "bg-white hover:bg-zinc-200 text-black"
                    : "bg-zinc-950 hover:bg-zinc-800 text-white"
              }`}
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span className="font-mono uppercase text-[10px] tracking-wider">Automating analysis...</span>
                </>
              ) : (
                <>
                  <span className="font-mono uppercase text-[10px] tracking-wider">Analyze My Career 💀</span>
                  <Sparkles className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* TRANSITIONAL STATE ENGINES */}
        <AnimatePresence mode="wait">
          
          {/* FANCY COGNITIVE SKELETON LOADING STATE */}
          {loading && (
            <motion.div
              key="loading-container"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className={`w-full border rounded-xl p-8 text-center space-y-6 mt-6 ${
                isDarkMode ? "bg-zinc-950/20 border-zinc-900 shadow-xl" : "bg-white/60 border-zinc-200 shadow-lg"
              }`}
            >
              <div className="flex justify-center">
                <div className="relative flex items-center justify-center">
                  <div className={`animate-spin rounded-full h-10 w-10 border-b-2 ${
                    isDarkMode ? "border-white" : "border-zinc-950"
                  }`}></div>
                  <div className="absolute w-2.5 h-2.5 rounded-full bg-red-500"></div>
                </div>
              </div>

              <div className="space-y-2">
                <p className={`text-xs font-mono tracking-widest uppercase font-bold ${
                  isDarkMode ? "text-white" : "text-zinc-900"
                }`}>
                  Cognitive Analysis Pending
                </p>
                <div className="h-6 flex items-center justify-center">
                  <motion.p
                    key={loadingPhraseIndex}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="text-zinc-500 text-xs font-mono max-w-sm"
                  >
                    {loadingPhrases[loadingPhraseIndex]}
                  </motion.p>
                </div>
              </div>

              <div className="space-y-2.5 max-w-xs mx-auto pt-4 border-t border-zinc-500/10">
                <div className="h-2 bg-zinc-500/10 rounded-full w-full animate-pulse"></div>
                <div className="h-2 bg-zinc-500/15 rounded-full w-5/6 mx-auto animate-pulse"></div>
                <div className="h-2 bg-zinc-500/5 rounded-full w-2/3 mx-auto animate-pulse"></div>
              </div>
            </motion.div>
          )}

          {/* FAULT/ERROR CONTAINER */}
          {error && (
            <motion.div
              key="error-container"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="w-full bg-red-500/5 border border-red-500/20 rounded-xl p-5 text-red-600 text-xs flex items-start gap-3 shadow-lg mt-6"
            >
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-mono font-bold block uppercase tracking-wider">System Malfunction</span>
                <p className="font-mono text-zinc-500 leading-normal">{error}</p>
              </div>
            </motion.div>
          )}

          {/* ACTIVE ANALYTICAL METRICS RESULTS */}
          {result && currentStyle && (
            <motion.div
              key="result-container"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className={`w-full border rounded-xl p-6 md:p-8 space-y-6 mt-6 transition-all duration-1000 ${
                isDarkMode 
                  ? "bg-zinc-950/50 backdrop-blur-md border-zinc-900 " + currentStyle.glow
                  : "bg-white/95 backdrop-blur-md border-zinc-200 shadow-xl " + currentStyle.glow
              }`}
            >
              
              {/* Telemetry Status Line */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5 border-zinc-500/10">
                <div className="space-y-1">
                  <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest block">Survival Index Status</span>
                  <div className="flex items-center gap-2">
                    {currentStyle.icon}
                    <span className={`text-base font-black font-mono tracking-tight ${currentStyle.color}`}>
                      {result.status}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest block mb-1">Time Remaining</span>
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-mono font-bold ${
                    isDarkMode ? "bg-black border-zinc-850 text-zinc-300" : "bg-zinc-50 border-zinc-200 text-zinc-700"
                  }`}>
                    <Clock className="w-3.5 h-3.5 text-zinc-500" />
                    {result.survival_time}
                  </div>
                </div>
              </div>

              {/* Progress automation indicator bar */}
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs font-mono">
                  <span className="text-zinc-500 uppercase tracking-widest text-[9px]">AI Takeover Severity</span>
                  <span className={`font-black ${currentStyle.color}`}>{result.severity_level} / 10</span>
                </div>
                
                <div className={`w-full h-3 rounded-full overflow-hidden p-[2px] border ${
                  isDarkMode ? "bg-zinc-950 border-zinc-850" : "bg-zinc-100 border-zinc-200"
                }`}>
                  <motion.div 
                    initial={{ width: "0%" }}
                    animate={{ width: `${result.severity_level * 10}%` }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    className={`h-full rounded-full ${
                      result.severity_level <= 3 ? "bg-emerald-500" :
                      result.severity_level <= 6 ? "bg-amber-500" : "bg-red-500"
                    }`}
                  />
                </div>
              </div>

              {/* Cognitive Roast Typography block */}
              <div className="space-y-1">
                <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest block">AI Verdict</span>
                <p className={`text-xl sm:text-2xl font-black tracking-tight leading-relaxed font-mono ${
                  isDarkMode ? "text-white" : "text-black"
                }`}>
                  "<TypingText text={result.roast} />"
                </p>
              </div>

              {/* Advice Component */}
              <div className={`border rounded-lg p-4 ${
                isDarkMode ? "bg-zinc-900/30 border-zinc-850" : "bg-zinc-50/70 border-zinc-200/80"
              }`}>
                <div className="flex items-start gap-3">
                  <HelpCircle className="w-4 h-4 text-zinc-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest block mb-0.5">Adaptation Guideline</span>
                    <p className={`text-xs font-mono leading-relaxed ${
                      isDarkMode ? "text-zinc-300" : "text-zinc-700"
                    }`}>
                      {result.advice}
                    </p>
                  </div>
                </div>
              </div>

              {/* ORIGINAL CRISIS MEDIAS & VIDEO SELECTOR */}
              <div className="space-y-3 pt-2">
                <div className="flex justify-between items-center">
                  <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest block">Original Crisis Media Player</span>
                  <span className="text-[9px] font-mono text-zinc-400 uppercase">Interactive Coping Tabs</span>
                </div>

                {/* Mood buttons switcher */}
                <div className={`grid grid-cols-5 gap-1 p-1 rounded-lg border ${
                  isDarkMode ? "bg-black border-zinc-850" : "bg-zinc-100 border-zinc-200"
                }`}>
                  {(Object.keys(MOOD_MEDIA) as MoodKey[]).map((moodKey) => (
                    <button
                      key={moodKey}
                      onClick={() => setSelectedMood(moodKey)}
                      className={`text-[9px] font-mono font-bold py-1.5 px-0.5 rounded transition-all uppercase text-center cursor-pointer ${
                        selectedMood === moodKey
                          ? isDarkMode 
                            ? "bg-zinc-900 text-white" 
                            : "bg-white text-zinc-950 shadow-sm"
                          : "text-zinc-500 hover:text-zinc-700"
                      }`}
                    >
                      {MOOD_MEDIA[moodKey].label}
                    </button>
                  ))}
                </div>

                {/* Visual Media Showcase Frame */}
                <div className={`border rounded-lg overflow-hidden relative aspect-[16/9] flex items-center justify-center ${
                  isDarkMode ? "bg-zinc-950 border-zinc-900" : "bg-zinc-100 border-zinc-250"
                }`}>
                  
                  {/* Priority check: Use selected mood media embed link */}
                  <img 
                    src={selectedMood === "denial" && memeUrl ? memeUrl : MOOD_MEDIA[selectedMood].url} 
                    alt={selectedMood} 
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-90 hover:opacity-100 transition-opacity duration-300 select-none pointer-events-none"
                  />

                  {/* Caption badge overlay */}
                  <div className={`absolute bottom-3 left-3 px-2.5 py-1.5 rounded-md border text-[9px] font-mono uppercase tracking-wider shadow-md backdrop-blur-md ${
                    isDarkMode 
                      ? "bg-black/90 border-zinc-800 text-zinc-400" 
                      : "bg-white/95 border-zinc-200 text-zinc-600"
                  }`}>
                    {MOOD_MEDIA[selectedMood].description}
                  </div>
                </div>
              </div>

              {/* SOCIAL CHANNELS & SHARE ACTS */}
              <div className="flex flex-wrap gap-3 border-t pt-5 border-zinc-500/10">
                <button
                  onClick={() => copyToClipboard(getShareText())}
                  className={`flex-grow flex-1 border text-xs font-mono py-3.5 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isDarkMode 
                      ? "bg-zinc-950 hover:bg-zinc-900 text-zinc-400 border-zinc-850" 
                      : "bg-zinc-50 hover:bg-zinc-100 text-zinc-700 border-zinc-200"
                  }`}
                >
                  {copiedShareText ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedShareText ? "Assessment Copied!" : "Copy Assessment"}</span>
                </button>

                <button
                  onClick={shareOnX}
                  className={`flex-grow flex-1 text-xs font-bold py-3.5 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isDarkMode ? "bg-white hover:bg-zinc-200 text-black" : "bg-zinc-950 hover:bg-zinc-850 text-white"
                  }`}
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share on X (Twitter)</span>
                </button>
              </div>

              {/* DOWNLOADABLE BRANDED MEDIA CARDS FOR INSTAGRAM / LINKEDIN */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => downloadImage("square")}
                  disabled={isGeneratingImage}
                  className={`border text-[11px] font-mono py-3 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isDarkMode 
                      ? "bg-zinc-950 hover:bg-zinc-900 text-zinc-300 border-zinc-850" 
                      : "bg-zinc-50 hover:bg-zinc-100 text-zinc-800 border-zinc-200"
                  }`}
                >
                  <FileImage className="w-3.5 h-3.5 text-sky-500" />
                  <span>{isGeneratingImage ? "Generating..." : "LinkedIn Post (1:1)"}</span>
                </button>

                <button
                  onClick={() => downloadImage("story")}
                  disabled={isGeneratingImage}
                  className={`border text-[11px] font-mono py-3 rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isDarkMode 
                      ? "bg-zinc-950 hover:bg-zinc-900 text-zinc-300 border-zinc-850" 
                      : "bg-zinc-50 hover:bg-zinc-100 text-zinc-800 border-zinc-200"
                  }`}
                >
                  <Download className="w-3.5 h-3.5 text-purple-500" />
                  <span>{isGeneratingImage ? "Generating..." : "Insta Story (9:16)"}</span>
                </button>
              </div>

              {/* AI Sector logs metadata footer */}
              <div className="flex items-center justify-between text-[9px] font-mono text-zinc-600 uppercase pt-2">
                <span>VERDICT ZONE: COGNITIVE-FATE-001</span>
                <span>PROVIDER: {result.provider || "Gemini"}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </main>

      {/* HIDDEN BRANDED CONTAINER FOR INSTAGRAM / LINKEDIN SQUARE IMAGE GENERATION */}
      <div className="absolute left-[-9999px] top-[-9999px] pointer-events-none select-none">
        {result && currentStyle && (
          <>
            {/* 1. SQUARE POST (1080x1080) */}
            <div 
              ref={shareCardRef}
              className={`w-[1080px] h-[1080px] p-20 flex flex-col justify-between relative overflow-hidden font-mono ${
                isDarkMode ? "bg-black text-white" : "bg-white text-black"
              }`}
            >
              {/* Decorative radial gradients */}
              <div className="absolute inset-0 z-0 opacity-40">
                <div 
                  className="absolute top-[-200px] left-[5%] w-[800px] h-[800px] rounded-full blur-[200px]"
                  style={{ backgroundColor: isDarkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.08)" }}
                />
                <div 
                  className="absolute bottom-[-200px] right-[5%] w-[800px] h-[800px] rounded-full blur-[200px]"
                  style={{ backgroundColor: currentStyle.glowColor }}
                />
              </div>

              {/* Main container */}
              <div className="relative z-10 flex flex-col justify-between h-full w-full">
                {/* Header Section */}
                <div className="flex items-center justify-between border-b pb-10" style={{ borderColor: isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }}>
                  <div className="flex items-center gap-6">
                    <span className="text-5xl">💀</span>
                    <div>
                      <h1 className={`text-4xl font-black tracking-widest uppercase ${isDarkMode ? "text-zinc-100" : "text-zinc-900"}`}>
                        Am I Cooked?
                      </h1>
                      <span className="text-sm text-zinc-500 uppercase tracking-widest font-bold">AI Career Redundancy Assessment</span>
                    </div>
                  </div>
                  <div className={`px-5 py-2.5 rounded-full border text-sm font-black tracking-widest uppercase ${
                    isDarkMode ? "border-zinc-800 bg-zinc-950/80 text-zinc-400" : "border-zinc-200 bg-zinc-50 text-zinc-600"
                  }`}>
                    Fate Monitor v1.1
                  </div>
                </div>

                {/* Body Content */}
                <div className="my-auto space-y-12">
                  <div className="space-y-4">
                    <span className="text-sm text-zinc-500 uppercase tracking-widest block font-bold">Assessed Profession</span>
                    <h2 className={`text-6xl font-black tracking-tight leading-none ${isDarkMode ? "text-white" : "text-black"}`}>
                      {jobTitle}
                    </h2>
                  </div>

                  {/* Main Indicators Grid */}
                  <div className="grid grid-cols-2 gap-8">
                    <div className={`p-8 border rounded-2xl ${isDarkMode ? "bg-zinc-950/60 border-zinc-900" : "bg-zinc-50/80 border-zinc-200"}`}>
                      <span className="text-xs text-zinc-500 uppercase tracking-widest block mb-3 font-bold">Survival Index</span>
                      <span className={`text-4xl font-black uppercase tracking-tight ${currentStyle.color}`}>
                        {result.status}
                      </span>
                    </div>
                    <div className={`p-8 border rounded-2xl ${isDarkMode ? "bg-zinc-950/60 border-zinc-900" : "bg-zinc-50/80 border-zinc-200"}`}>
                      <span className="text-xs text-zinc-500 uppercase tracking-widest block mb-3 font-bold">Time Remaining</span>
                      <span className={`text-4xl font-black uppercase tracking-tight ${isDarkMode ? "text-zinc-200" : "text-zinc-800"}`}>
                        {result.survival_time}
                      </span>
                    </div>
                  </div>

                  {/* AI Takeover progress */}
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm font-bold">
                      <span className="text-zinc-500 uppercase tracking-widest">AI Automation Takeover Severity</span>
                      <span className={`text-xl font-black ${currentStyle.color}`}>{result.severity_level} / 10</span>
                    </div>
                    <div className={`w-full h-7 rounded-full overflow-hidden p-[4px] border ${isDarkMode ? "bg-zinc-950 border-zinc-800" : "bg-zinc-100 border-zinc-250"}`}>
                      <div 
                        style={{ width: `${result.severity_level * 10}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          result.severity_level <= 3 ? "bg-emerald-500" :
                          result.severity_level <= 6 ? "bg-amber-500" : "bg-red-500"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Verdict block */}
                  <div className={`p-10 border rounded-2xl relative ${isDarkMode ? "bg-zinc-900/30 border-zinc-850" : "bg-zinc-50 border-zinc-150"}`}>
                    <span className="text-xs text-zinc-500 uppercase tracking-widest block mb-3 font-bold">The Verdict</span>
                    <p className={`text-4xl font-black leading-relaxed tracking-tight ${isDarkMode ? "text-white" : "text-black"}`}>
                      "{result.roast}"
                    </p>
                  </div>
                </div>

                {/* Footer Section */}
                <div className="flex items-center justify-between border-t pt-10" style={{ borderColor: isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }}>
                  <span className="text-xs text-zinc-500 uppercase tracking-widest font-black">COGNITIVE FATE SEALED • SECURE MODEL</span>
                  <span className="text-sm font-black tracking-widest text-zinc-400">AMYICOOKED.CO 💀</span>
                </div>
              </div>
            </div>

            {/* 2. PORTRAIT STORY (1080x1920) */}
            <div 
              ref={storyCardRef}
              className={`w-[1080px] h-[1920px] p-24 flex flex-col justify-between relative overflow-hidden font-mono ${
                isDarkMode ? "bg-black text-white" : "bg-white text-black"
              }`}
            >
              {/* Decorative radial gradients */}
              <div className="absolute inset-0 z-0 opacity-40">
                <div 
                  className="absolute top-[-200px] left-[5%] w-[900px] h-[900px] rounded-full blur-[250px]"
                  style={{ backgroundColor: isDarkMode ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.08)" }}
                />
                <div 
                  className="absolute bottom-[-200px] right-[5%] w-[900px] h-[900px] rounded-full blur-[250px]"
                  style={{ backgroundColor: currentStyle.glowColor }}
                />
              </div>

              {/* Main container */}
              <div className="relative z-10 flex flex-col justify-between h-full w-full">
                {/* Header Section */}
                <div className="flex items-center justify-between border-b pb-12" style={{ borderColor: isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }}>
                  <div className="flex items-center gap-6">
                    <span className="text-6xl">💀</span>
                    <div>
                      <h1 className={`text-5xl font-black tracking-widest uppercase ${isDarkMode ? "text-zinc-100" : "text-zinc-900"}`}>
                        Am I Cooked?
                      </h1>
                      <span className="text-base text-zinc-500 uppercase tracking-widest font-bold">AI Career Redundancy Assessment</span>
                    </div>
                  </div>
                  <div className={`px-6 py-3 rounded-full border text-base font-black tracking-widest uppercase ${
                    isDarkMode ? "border-zinc-800 bg-zinc-950/80 text-zinc-400" : "border-zinc-200 bg-zinc-50 text-zinc-600"
                  }`}>
                    Fate Monitor v1.1
                  </div>
                </div>

                {/* Body Content */}
                <div className="my-auto space-y-16">
                  <div className="space-y-6">
                    <span className="text-base text-zinc-500 uppercase tracking-widest block font-bold">Assessed Profession</span>
                    <h2 className={`text-7xl font-black tracking-tight leading-none ${isDarkMode ? "text-white" : "text-black"}`}>
                      {jobTitle}
                    </h2>
                  </div>

                  {/* Main Indicators Grid */}
                  <div className="grid grid-cols-1 gap-10">
                    <div className={`p-10 border rounded-2xl ${isDarkMode ? "bg-zinc-950/60 border-zinc-900" : "bg-zinc-50/80 border-zinc-200"}`}>
                      <span className="text-sm text-zinc-500 uppercase tracking-widest block mb-4 font-bold">Survival Index</span>
                      <span className={`text-5xl font-black uppercase tracking-tight ${currentStyle.color}`}>
                        {result.status}
                      </span>
                    </div>
                    <div className={`p-10 border rounded-2xl ${isDarkMode ? "bg-zinc-950/60 border-zinc-900" : "bg-zinc-50/80 border-zinc-200"}`}>
                      <span className="text-sm text-zinc-500 uppercase tracking-widest block mb-4 font-bold">Time Remaining</span>
                      <span className={`text-5xl font-black uppercase tracking-tight ${isDarkMode ? "text-zinc-200" : "text-zinc-800"}`}>
                        {result.survival_time}
                      </span>
                    </div>
                  </div>

                  {/* AI Takeover progress */}
                  <div className="space-y-6">
                    <div className="flex justify-between items-center text-base font-bold">
                      <span className="text-zinc-500 uppercase tracking-widest">AI Automation Takeover Severity</span>
                      <span className={`text-2xl font-black ${currentStyle.color}`}>{result.severity_level} / 10</span>
                    </div>
                    <div className={`w-full h-8 rounded-full overflow-hidden p-[5px] border ${isDarkMode ? "bg-zinc-950 border-zinc-800" : "bg-zinc-100 border-zinc-250"}`}>
                      <div 
                        style={{ width: `${result.severity_level * 10}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          result.severity_level <= 3 ? "bg-emerald-500" :
                          result.severity_level <= 6 ? "bg-amber-500" : "bg-red-500"
                        }`}
                      />
                    </div>
                  </div>

                  {/* Verdict block */}
                  <div className={`p-12 border rounded-2xl relative ${isDarkMode ? "bg-zinc-900/30 border-zinc-850" : "bg-zinc-50 border-zinc-150"}`}>
                    <span className="text-sm text-zinc-500 uppercase tracking-widest block mb-4 font-bold">The Verdict</span>
                    <p className={`text-4xl font-black leading-relaxed tracking-tight ${isDarkMode ? "text-white" : "text-black"}`}>
                      "{result.roast}"
                    </p>
                  </div>
                </div>

                {/* Footer Section */}
                <div className="flex flex-col items-center gap-4 border-t pt-12" style={{ borderColor: isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)" }}>
                  <span className="text-sm text-zinc-500 uppercase tracking-widest font-black">COGNITIVE FATE SEALED • SECURE MODEL</span>
                  <span className="text-lg font-black tracking-widest text-zinc-400">AMYICOOKED.CO 💀</span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* SYSTEM IMMERSIVE FOOTER FOOTNOTE */}
      <footer className="max-w-xl mx-auto w-full text-center text-zinc-500 text-[10px] font-mono border-t pt-6 select-none mt-8 border-zinc-500/10">
        <span>COGNITIVE TRANSITION DETERMINATION MODEL. ALL FATES SEALED.</span>
      </footer>
    </div>
  );
}
