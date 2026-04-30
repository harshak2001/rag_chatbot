"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

import {
  ArrowRight,
  FileText,
  Globe,
  Zap,
  Brain,
  ShieldCheck,
  FolderOpen,
  Upload,
  MessageSquare,
  CheckCircle,
  BookOpen,
  ScrollText,
  Code2,
  BarChart3,
  GraduationCap,
  Clock,
  TrendingUp,
  MousePointerClick,
  Database,
  Heart,
} from "lucide-react";
import "./landing.css";

function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add("rv"); observer.disconnect(); } },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useScrollReveal();
  return <div ref={ref} className={`reveal-base ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

/* ── Inline AI Bot SVG ── */
function BotIllustration() {
  return (
    <svg viewBox="0 0 200 220" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Glow ring */}
      <circle cx="100" cy="115" r="80" fill="url(#glow)" opacity="0.25" />
      {/* Body */}
      <rect x="45" y="90" width="110" height="90" rx="22" fill="url(#bodyGrad)" />
      {/* Head */}
      <rect x="55" y="42" width="90" height="70" rx="20" fill="url(#headGrad)" />
      {/* Antenna */}
      <line x1="100" y1="42" x2="100" y2="22" stroke="#a78bfa" strokeWidth="3" strokeLinecap="round"/>
      <circle cx="100" cy="18" r="6" fill="#8b5cf6">
        <animate attributeName="r" values="5;8;5" dur="2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="1;0.4;1" dur="2s" repeatCount="indefinite"/>
      </circle>
      {/* Eyes */}
      <rect x="72" y="62" width="18" height="12" rx="6" fill="#fff"/>
      <rect x="110" y="62" width="18" height="12" rx="6" fill="#fff"/>
      <circle cx="81" cy="68" r="5" fill="#7c3aed">
        <animate attributeName="cx" values="81;83;81;79;81" dur="3s" repeatCount="indefinite"/>
      </circle>
      <circle cx="119" cy="68" r="5" fill="#7c3aed">
        <animate attributeName="cx" values="119;121;119;117;119" dur="3s" repeatCount="indefinite"/>
      </circle>
      {/* Mouth smile */}
      <path d="M82 88 Q100 100 118 88" stroke="#a78bfa" strokeWidth="3" strokeLinecap="round" fill="none"/>
      {/* Chest panel */}
      <rect x="62" y="105" width="76" height="48" rx="12" fill="white" fillOpacity="0.08"/>
      {/* Chest lines */}
      <rect x="72" y="116" width="56" height="5" rx="2.5" fill="url(#lineGrad)"/>
      <rect x="72" y="127" width="40" height="5" rx="2.5" fill="url(#lineGrad)" opacity="0.7"/>
      <rect x="72" y="138" width="50" height="5" rx="2.5" fill="url(#lineGrad)" opacity="0.5"/>
      {/* Arms */}
      <rect x="18" y="98" width="28" height="14" rx="7" fill="url(#armGrad)"/>
      <rect x="154" y="98" width="28" height="14" rx="7" fill="url(#armGrad)"/>
      {/* Hands */}
      <circle cx="16" cy="105" r="8" fill="url(#headGrad)"/>
      <circle cx="184" cy="105" r="8" fill="url(#headGrad)"/>
      {/* Legs */}
      <rect x="68" y="176" width="22" height="30" rx="10" fill="url(#headGrad)"/>
      <rect x="110" y="176" width="22" height="30" rx="10" fill="url(#headGrad)"/>
      {/* Floating particles */}
      <circle cx="160" cy="55" r="4" fill="#f59e0b" opacity="0.8">
        <animate attributeName="cy" values="55;45;55" dur="2.5s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.8;0.2;0.8" dur="2.5s" repeatCount="indefinite"/>
      </circle>
      <circle cx="38" cy="75" r="3" fill="#34d399" opacity="0.7">
        <animate attributeName="cy" values="75;65;75" dur="3.2s" repeatCount="indefinite"/>
        <animate attributeName="opacity" values="0.7;0.1;0.7" dur="3.2s" repeatCount="indefinite"/>
      </circle>
      <circle cx="170" cy="140" r="5" fill="#60a5fa" opacity="0.6">
        <animate attributeName="cy" values="140;128;140" dur="2.8s" repeatCount="indefinite"/>
      </circle>
      <defs>
        <radialGradient id="glow" cx="50%" cy="50%">
          <stop offset="0%" stopColor="#8b5cf6"/>
          <stop offset="100%" stopColor="transparent"/>
        </radialGradient>
        <linearGradient id="bodyGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4f46e5"/>
          <stop offset="100%" stopColor="#7c3aed"/>
        </linearGradient>
        <linearGradient id="headGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6d28d9"/>
          <stop offset="100%" stopColor="#4f46e5"/>
        </linearGradient>
        <linearGradient id="armGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4f46e5"/>
          <stop offset="100%" stopColor="#7c3aed"/>
        </linearGradient>
        <linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a78bfa"/>
          <stop offset="100%" stopColor="#60a5fa"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

const features = [
  { icon: FileText,    title: "Chat with PDFs",           description: "Upload any PDF and instantly ask questions. Get accurate, context-aware answers.",          gradient: "from-violet-500 to-purple-600" },
  { icon: Globe,       title: "Website Intelligence",     description: "Paste a URL and turn any webpage into an interactive knowledge base.",                       gradient: "from-blue-500 to-cyan-500"    },
  { icon: Zap,         title: "Fast & Contextual Answers",description: "Powered by RAG (Retrieval-Augmented Generation) for precise, relevant responses.",           gradient: "from-amber-500 to-orange-500" },
  { icon: Brain,       title: "Smart Embeddings",         description: "Understands semantic meaning, not just keywords.",                                           gradient: "from-pink-500 to-rose-500"    },
  { icon: ShieldCheck, title: "Source-Based Responses",   description: "Answers are grounded in your data—no hallucinations.",                                       gradient: "from-emerald-500 to-teal-500" },
  { icon: FolderOpen,  title: "Multi-Document Support",   description: "Work with multiple files and sources seamlessly.",                                           gradient: "from-indigo-500 to-blue-600"  },
];

const steps = [
  { number: "01", icon: Upload,       title: "Upload a PDF or paste a website URL",              color: "from-violet-500 to-purple-600" },
  { number: "02", icon: Database,     title: "DevDocsAI processes and creates embeddings",        color: "from-blue-500 to-cyan-500"     },
  { number: "03", icon: MessageSquare,title: "Ask questions in natural language",                 color: "from-pink-500 to-rose-500"     },
  { number: "04", icon: CheckCircle,  title: "Get instant, accurate answers with context",        color: "from-emerald-500 to-teal-500"  },
];

const useCases = [
  { icon: BookOpen,    label: "Documentation Q&A",            accent: "#a78bfa" },
  { icon: ScrollText,  label: "Research Paper Summarization",  accent: "#60a5fa" },
  { icon: Code2,       label: "Developer Docs Assistant",      accent: "#34d399" },
  { icon: BarChart3,   label: "Business Knowledge Base",       accent: "#fb923c" },
  { icon: GraduationCap,label:"Study & Learning",             accent: "#f472b6" },
];

const benefits = [
  { icon: Clock,             label: "Saves hours of manual searching",  color: "text-violet-400" },
  { icon: TrendingUp,        label: "Improves productivity",            color: "text-blue-400"   },
  { icon: MousePointerClick, label: "Easy to use",                      color: "text-emerald-400"},
  { icon: Database,          label: "Works with real data",             color: "text-orange-400" },
  { icon: Code2,             label: "Built for developers & teams",     color: "text-pink-400"   },
];

export default function Home() {
  return (
    <div className="landing-root flex min-h-[calc(100vh-4rem)] flex-1 flex-col overflow-x-hidden">
        <main className="flex w-full flex-1 flex-col">

          {/* ━━━ HERO ━━━ */}
          <section className="relative overflow-hidden px-4 pt-24 pb-28">
            {/* Background orbs */}
            <div className="orb w-[600px] h-[600px] bg-violet-700 top-[-160px] left-[-140px]" style={{ animationDuration: "9s" }} />
            <div className="orb w-[500px] h-[500px] bg-blue-600 bottom-[-100px] right-[-100px]" style={{ animationDuration: "11s", animationDelay: "1.5s" }} />
            <div className="orb w-[400px] h-[400px] bg-pink-600 top-[40%] left-[45%]" style={{ animationDuration: "7s", animationDelay: "0.8s" }} />

            <div className="relative mx-auto max-w-6xl">
              <div className="flex flex-col lg:flex-row items-center gap-12">
                {/* Text */}
                <div className="flex-1 text-center lg:text-left space-y-7 reveal-base rv">
                  <div>
                    <span className="section-label">✨ AI-Powered Document Assistant</span>
                  </div>
                  <h1 className="display-font text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.15] tracking-tight">
                    Ask Anything From<br />Your Documents
                    <span className="block grad-text">— Instantly</span>
                  </h1>
                  <p className="text-white/60 text-base sm:text-lg max-w-xl mx-auto lg:mx-0 leading-relaxed">
                    DevDocsAI lets you upload PDFs or add any website URL and chat with your content using AI.
                    No more searching, scrolling, or guessing—just ask and get precise answers in seconds.
                  </p>
                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
                    <Button asChild size="lg"
                      className="gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold shadow-lg shadow-violet-600/40 border-0 rounded-xl px-7">
                      <Link href="/chat">
                        Get Started <ArrowRight className="size-4" />
                      </Link>
                    </Button>
                    <Button asChild size="lg" variant="outline"
                      className="gap-2 bg-white text-gray-900 hover:bg-gray-100 border-white/80 rounded-xl px-7 font-semibold shadow-md"
                    >
                      <Link href="/upload">
                        Try Demo <FileText className="size-4" />
                      </Link>
                    </Button>
                  </div>
                </div>

                {/* Bot illustration */}
                <div className="flex-shrink-0 w-56 h-64 sm:w-72 sm:h-80 bot-float reveal-base rv" style={{ transitionDelay: "150ms" }}>
                  <BotIllustration />
                </div>
              </div>
            </div>
          </section>

          {/* ━━━ PROBLEM ━━━ */}
          <section className="relative px-4 py-24 text-center">
            <div className="orb w-64 h-64 bg-rose-700 top-0 right-[10%] pointer-events-none" />
            <Reveal className="mx-auto max-w-2xl space-y-5">
              <span className="section-label">The Problem</span>
              <h2 className="display-font text-3xl sm:text-4xl font-bold text-white mt-3">
                Tired of digging through<br />documentation?
              </h2>
              <p className="text-white/55 text-base sm:text-lg leading-relaxed">
                Developers and professionals spend hours searching through PDFs, docs, and websites to find
                one answer. Context switching kills productivity.
              </p>
            </Reveal>
          </section>

          {/* ━━━ SOLUTION ━━━ */}
          <section className="relative px-4 py-24 text-center">
            <div className="orb w-80 h-80 bg-indigo-600 bottom-0 left-[5%] pointer-events-none" />
            <Reveal className="mx-auto max-w-2xl space-y-5">
              <span className="section-label">The Solution</span>
              <h2 className="display-font text-3xl sm:text-4xl font-bold text-white mt-3">
                Meet <span className="grad-text">DevDocsAI</span>
              </h2>
              <p className="text-white/55 text-base sm:text-lg leading-relaxed">
                A smart AI-powered assistant that understands your documents and websites. Just upload or
                paste a link—and start asking questions like you&apos;re chatting with a human expert.
              </p>
            </Reveal>
          </section>

          {/* ━━━ FEATURES ━━━ */}
          <section className="relative px-4 py-24">
            <div className="orb w-96 h-96 bg-violet-700 top-12 right-[-60px] pointer-events-none" />
            <div className="mx-auto max-w-5xl space-y-14">
              <Reveal className="text-center space-y-3">
                <span className="section-label">Features</span>
                <h2 className="display-font text-3xl sm:text-4xl font-bold text-white mt-3">Everything You Need</h2>
                <p className="text-white/50">Work smarter with all your content in one place.</p>
              </Reveal>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {features.map(({ icon: Icon, title, description, gradient }, i) => (
                  <Reveal key={title} delay={i * 80}>
                    <div className="glass rounded-[18px] p-6 h-full space-y-4">
                      <div className={`flex size-11 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} text-white shadow-lg`}>
                        <Icon className="size-5" />
                      </div>
                      <div>
                        <h3 className="display-font font-semibold text-white text-sm mb-1.5">{title}</h3>
                        <p className="text-white/50 text-sm leading-relaxed">{description}</p>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* ━━━ HOW IT WORKS ━━━ */}
          <section className="relative px-4 py-24">
            <div className="orb w-80 h-80 bg-cyan-600 top-0 left-[-40px] pointer-events-none" />
            <div className="mx-auto max-w-4xl space-y-14">
              <Reveal className="text-center space-y-3">
                <span className="section-label">How It Works</span>
                <h2 className="display-font text-3xl sm:text-4xl font-bold text-white mt-3">Four Simple Steps</h2>
                <p className="text-white/50">From upload to answer in seconds.</p>
              </Reveal>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 step-row">
                {steps.map(({ number, icon: Icon, title, color }, i) => (
                  <Reveal key={number} delay={i * 100}>
                    <div className="glass rounded-[18px] p-6 text-center space-y-4 h-full flex flex-col items-center">
                      <span className="display-font text-5xl font-black"
                        style={{ background: "linear-gradient(135deg,#c084fc,#818cf8)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                        {number}
                      </span>
                      <span className={`flex size-11 items-center justify-center rounded-full bg-gradient-to-br ${color} text-white shadow-lg`}>
                        <Icon className="size-5" />
                      </span>
                      <p className="text-sm text-white/65 font-medium leading-snug">{title}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* ━━━ USE CASES ━━━ */}
          <section className="relative px-4 py-24 text-center">
            <div className="orb w-72 h-72 bg-pink-600 bottom-0 right-[10%] pointer-events-none" />
            <div className="mx-auto max-w-3xl space-y-12">
              <Reveal className="space-y-3">
                <span className="section-label">Use Cases</span>
                <h2 className="display-font text-3xl sm:text-4xl font-bold text-white mt-3">Built For Every Field</h2>
                <p className="text-white/50">From engineering to academia to business.</p>
              </Reveal>
              <Reveal delay={100}>
                <div className="flex flex-wrap justify-center gap-4">
                  {useCases.map(({ icon: Icon, label, accent }) => (
                    <div key={label}
                      className="pill-tag flex items-center gap-2.5 rounded-full px-5 py-3 text-sm font-semibold text-white glass"
                      style={{ borderColor: `${accent}30` }}>
                      <Icon className="size-4" style={{ color: accent }} />
                      {label}
                    </div>
                  ))}
                </div>
              </Reveal>
            </div>
          </section>

          {/* ━━━ WHY DEVDOCSAI ━━━ */}
          <section className="relative px-4 py-24">
            <div className="orb w-80 h-80 bg-emerald-600 top-12 left-[5%] pointer-events-none" />
            <div className="mx-auto max-w-3xl space-y-12 text-center">
              <Reveal className="space-y-3">
                <span className="section-label">Why Choose Us</span>
                <h2 className="display-font text-3xl sm:text-4xl font-bold text-white mt-3">Why DevDocsAI?</h2>
                <p className="text-white/50">Real benefits that make a difference every day.</p>
              </Reveal>
              <ul className="mx-auto grid max-w-xl gap-4 text-left sm:grid-cols-2">
                {benefits.map(({ icon: Icon, label, color }, i) => (
                  <Reveal key={label} delay={i * 80}>
                    <li className="glass rounded-xl flex items-center gap-3 px-5 py-4">
                      <Icon className={`size-5 shrink-0 ${color}`} />
                      <span className="text-sm font-semibold text-white/80">{label}</span>
                    </li>
                  </Reveal>
                ))}
              </ul>
            </div>
          </section>

          {/* ━━━ CTA ━━━ */}
          <section className="relative px-4 py-28 text-center overflow-hidden">
            <div className="orb w-[450px] h-[450px] bg-violet-700 top-[-80px] left-1/2 -translate-x-1/2 pointer-events-none" />
            <div className="orb w-64 h-64 bg-pink-600 bottom-0 right-[8%] pointer-events-none" />
            <Reveal className="relative mx-auto max-w-2xl space-y-7">
              <span className="section-label">Get Started</span>
              <h2 className="display-font text-3xl sm:text-5xl font-bold text-white mt-3 leading-tight">
                Start chatting with your<br />documents <span className="grad-text">today.</span>
              </h2>
              <p className="text-white/55 text-base sm:text-lg">
                Upload your first PDF or URL and experience a smarter way to explore information.
              </p>
              <Button asChild size="lg"
                className="gap-2 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold shadow-2xl shadow-violet-600/50 border-0 rounded-xl px-9 py-6 text-base">
                <Link href="/upload">
                  Get Started Now <ArrowRight className="size-5" />
                </Link>
              </Button>
            </Reveal>
          </section>
        </main>

        {/* ━━━ FOOTER ━━━ */}
        <footer className="relative px-4 py-5" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="container mx-auto flex min-h-12 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="display-font text-sm font-bold text-white">DevDocsAI</p>
              <p className="text-xs text-white/35 mt-0.5">AI-powered document &amp; website Q&amp;A assistant.</p>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="https://github.com/your-username/rag-chatbot"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white/80 transition-colors"
              >
                <svg className="size-3.5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 21.795 24 17.295 24 12c0-6.63-5.37-12-12-12z"/>
                </svg>
                View on GitHub
              </a>
              <p className="flex items-center gap-1 text-xs text-white/35">
                Built with <Heart className="size-3 fill-red-500 text-red-500" /> using AI, RAG &amp; modern web technologies.
              </p>
            </div>
          </div>
        </footer>
    </div>
  );
}

