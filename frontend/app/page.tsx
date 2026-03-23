'use client'
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, X } from 'lucide-react';

export default function LandingPage() {
  const [inputText, setInputText] = useState("");
  const [inputType, setInputType] = useState('text');
  const [showModal, setShowModal] = useState(false);
  const [isGlowing, setIsGlowing] = useState(false);
  const textAreaRef = React.useRef<HTMLTextAreaElement>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setInputText(`[Extracting text from ${file.name}...]`);

    try {
      if (file.name.endsWith('.txt')) {
        const text = await file.text();
        setInputText(text);
      } else if (file.name.endsWith('.docx')) {
        const mammoth = (await import('mammoth')).default;
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        setInputText(result.value);
      } else if (file.name.endsWith('.pdf')) {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
           const page = await pdf.getPage(i);
           const content = await page.getTextContent();
           const strings = content.items.map((item: { str?: string }) => item.str || '');
           fullText += strings.join(' ') + '\n';
        }
        setInputText(fullText);
      } else {
        setInputText("Unsupported file format. Please upload .txt, .docx, or .pdf");
      }
    } catch (err) {
      console.error(err);
      setInputText(`Error extracting text: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleHumanizeClick = () => {
    if (inputText.length < 30) return;
    setShowModal(true);
  };

  useEffect(() => {
    const handleOpenModal = () => setShowModal(true);
    const handleFocusBox = () => {
      textAreaRef.current?.focus();
      setIsGlowing(true);
      setTimeout(() => setIsGlowing(false), 1500);
    };
    
    window.addEventListener('openAuthModal', handleOpenModal);
    window.addEventListener('focusTextBox', handleFocusBox);
    return () => {
       window.removeEventListener('openAuthModal', handleOpenModal);
       window.removeEventListener('focusTextBox', handleFocusBox);
    };
  }, []);

  const handleAuthRedirect = (provider: string) => {
    localStorage.setItem('pending_humanize_text', inputText);
    localStorage.setItem('pending_humanize_type', inputType);
    
    const btn = document.getElementById(`btn-${provider}`);
    if(btn) btn.innerHTML = "Redirecting to " + provider + "...";
    
    setTimeout(() => {
        router.push('/dashboard');
    }, 800);
  };

  return (
    <div className="w-full block selection:bg-[#00e5ff] selection:text-[#00626e]">
      
      {/* Hero Section */}
      <section className="relative pt-40 pb-32 overflow-hidden w-full">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] opacity-20 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(0, 229, 255, 0.15) 0%, rgba(15, 20, 27, 0) 70%)'}}></div>
        <div className="max-w-7xl mx-auto px-8 text-center relative z-10">
          <h1 className="text-5xl md:text-7xl font-semibold tracking-tight leading-[1.1] mb-6 text-white">
            Make AI Text 100% Human – <br/>
            <span className="text-primary-container">Undetectable &amp; Natural</span>
          </h1>
          <p className="text-outline text-lg md:text-xl max-w-2xl mx-auto mb-12">
            Sleek AI intelligently rewrites your content to pass as 100% human. No more AI flags, just seamless, professional text.
          </p>

          {/* Interactive Box */}
          <div className={`max-w-4xl mx-auto glass-card border rounded-xl p-1 shadow-2xl transition-all duration-500 ${isGlowing ? 'border-primary-container shadow-[0_0_40px_rgba(0,229,255,0.2)]' : 'border-outline-variant/15'}`}>
            <div className="bg-surface-container-lowest rounded-lg p-6 flex flex-col gap-4 text-left">
              <div className="flex items-center justify-between border-b border-outline-variant/10 pb-4">
                <div className="flex gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#30353d]"></div>
                  <div className="w-3 h-3 rounded-full bg-[#30353d]"></div>
                  <div className="w-3 h-3 rounded-full bg-[#30353d]"></div>
                </div>
                <span className="text-xs font-mono text-outline uppercase tracking-widest">Editor v2.4</span>
              </div>
              
              <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept=".txt,.docx,.pdf" />
              
              <textarea 
                ref={textAreaRef}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="w-full bg-transparent border-none focus:outline-none focus:ring-0 text-on-surface text-lg resize-none h-48 placeholder:text-outline/40" 
                placeholder="Paste your AI-generated text here (minimum 30 words)..."
              ></textarea>
              
              <div className="flex flex-col md:flex-row items-center justify-between gap-4 pt-4 border-t border-outline-variant/10">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-2 text-outline hover:text-on-surface transition-colors text-sm px-4 py-2 rounded-full border border-outline-variant/20">
                    <span className="material-symbols-outlined text-sm">attach_file</span>
                    Upload doc/pdf/txt
                </button>
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <select className="bg-surface-container text-on-surface border-none text-sm rounded-full px-4 py-3 focus:outline-none focus:ring-1 focus:ring-primary-container/40">
                    <option>Professional Tone</option>
                    <option>Academic Tone</option>
                    <option>Casual Tone</option>
                  </select>
                  <button 
                    onClick={handleHumanizeClick}
                    disabled={inputText.length < 30}
                    className="w-full md:w-auto primary-gradient text-[#00363d] disabled:opacity-50 disabled:cursor-not-allowed font-bold px-10 py-3 rounded-full flex items-center justify-center gap-2 hover:shadow-[0_0_30px_rgba(0,229,255,0.4)] transition-all">
                      Humanise
                      <span className="material-symbols-outlined text-[#00363d]">auto_fix_high</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Bar */}
      <section className="py-12 border-y border-outline-variant/10 bg-surface-container-low/30 w-full">
        <div className="max-w-7xl mx-auto px-8">
          <p className="text-center text-outline text-sm font-medium uppercase tracking-[0.2em] mb-8">Trusted by final-year students &amp; researchers</p>
          <div className="flex flex-wrap justify-center gap-12 opacity-50 grayscale transition-all hover:grayscale-0">
            <span className="text-2xl font-bold flex items-center gap-2">Turnitin<span className="w-2 h-2 rounded-full bg-green-500"></span></span>
            <span className="text-2xl font-bold flex items-center gap-2">GPTZero<span className="w-2 h-2 rounded-full bg-green-500"></span></span>
            <span className="text-2xl font-bold flex items-center gap-2">Copyleaks<span className="w-2 h-2 rounded-full bg-green-500"></span></span>
            <span className="text-2xl font-bold flex items-center gap-2">Originality.ai<span className="w-2 h-2 rounded-full bg-green-500"></span></span>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-32 bg-surface w-full">
        <div className="max-w-7xl mx-auto px-8">
          <div className="text-left mb-20">
            <h2 className="text-4xl font-semibold mb-4 text-white">Engineered for Perfection</h2>
            <p className="text-outline max-w-lg">Advanced linguistic algorithms that go beyond simple synonym replacement.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="group bg-surface-container-low p-8 rounded-xl border border-outline-variant/10 hover:border-primary-container/30 transition-all">
              <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 text-primary-container">
                <span className="material-symbols-outlined">psychology</span>
              </div>
              <h3 className="text-xl font-semibold mb-4 text-white">Context-Aware Rewriting</h3>
              <p className="text-outline text-sm leading-relaxed">Our AI understands the semantic depth of your content, ensuring the core message remains untouched while the phrasing becomes human.</p>
            </div>
            <div className="group bg-surface-container-low p-8 rounded-xl border border-outline-variant/10 hover:border-primary-container/30 transition-all">
              <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 text-primary-container">
                <span className="material-symbols-outlined">verified_user</span>
              </div>
              <h3 className="text-xl font-semibold mb-4 text-white">Bypass All Detectors</h3>
              <p className="text-outline text-sm leading-relaxed">Specifically tuned to defeat aggressive detectors like Turnitin and GPTZero by introducing human-like perplexity and burstiness.</p>
            </div>
            <div className="group bg-surface-container-low p-8 rounded-xl border border-outline-variant/10 hover:border-primary-container/30 transition-all">
              <div className="w-12 h-12 rounded-lg bg-surface-container-highest flex items-center justify-center mb-6 text-primary-container">
                <span className="material-symbols-outlined">settings_voice</span>
              </div>
              <h3 className="text-xl font-semibold mb-4 text-white">Dynamic Tone Matching</h3>
              <p className="text-outline text-sm leading-relaxed">Whether it&apos;s a casual blog post or a formal academic thesis, our system adapts its vocabulary to match your desired persona perfectly.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-32 bg-surface-container-low w-full">
        <div className="max-w-7xl mx-auto px-8">
          <h2 className="text-4xl font-semibold text-center mb-20 text-white">How it Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 relative">
            <div className="hidden md:block absolute top-10 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-outline-variant/30 to-transparent"></div>
            <div className="flex flex-col items-center text-center relative">
              <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-6 border border-outline-variant/20 z-10">
                <span className="material-symbols-outlined text-primary-container">content_paste</span>
              </div>
              <h4 className="font-semibold mb-2">Paste/Upload</h4>
              <p className="text-xs text-outline">Drop your AI draft into the editor or upload a file.</p>
            </div>
            <div className="flex flex-col items-center text-center relative">
              <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-6 border border-outline-variant/20 z-10">
                <span className="material-symbols-outlined text-primary-container">tune</span>
              </div>
              <h4 className="font-semibold mb-2">Choose Tone</h4>
              <p className="text-xs text-outline">Select the perfect voice for your target audience.</p>
            </div>
            <div className="flex flex-col items-center text-center relative">
              <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-6 border border-outline-variant/20 z-10">
                <span className="material-symbols-outlined text-primary-container">bolt</span>
              </div>
              <h4 className="font-semibold mb-2">Click Humanise ✨</h4>
              <p className="text-xs text-outline">Our engine processes your text in milliseconds.</p>
            </div>
            <div className="flex flex-col items-center text-center relative">
              <div className="w-20 h-20 rounded-full bg-surface-container flex items-center justify-center mb-6 border border-outline-variant/20 z-10">
                <span className="material-symbols-outlined text-primary-container">check_circle</span>
              </div>
              <h4 className="font-semibold mb-2">Get 100% Output</h4>
              <p className="text-xs text-outline">Download your clean, undetectable human text.</p>
            </div>
          </div>
        </div>
      </section>
      {/* Premium Comparison Section */}
      <section className="py-32 bg-[#0A0A0A] relative overflow-hidden w-full">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(0,229,255,0.03)_0%,_transparent_70%)] pointer-events-none"></div>
        <div className="max-w-[1100px] mx-auto px-8 relative">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 tracking-tight">See the Undetectable Difference <span className="text-[#00E5FF]">·</span> Real Examples</h2>
            <p className="text-gray-400 text-sm md:text-base">Scientific, Academic, and Professional transformations verified by top detectors.</p>
          </div>
          {/* Carousel Container */}
          <div className="relative group">
            {/* Navigation Arrows */}
            <button className="absolute -left-4 md:-left-16 top-1/2 -translate-y-1/2 z-20 w-12 h-12 flex items-center justify-center text-gray-500 hover:text-[#00E5FF] transition-colors bg-white/5 hover:bg-white/10 rounded-full border border-white/10 backdrop-blur-md">
              <span className="material-symbols-outlined">west</span>
            </button>
            <button className="absolute -right-4 md:-right-16 top-1/2 -translate-y-1/2 z-20 w-12 h-12 flex items-center justify-center text-gray-500 hover:text-[#00E5FF] transition-colors bg-white/5 hover:bg-white/10 rounded-full border border-white/10 backdrop-blur-md">
              <span className="material-symbols-outlined">east</span>
            </button>
            {/* Cards Track */}
            <div className="overflow-hidden">
              <div className="flex carousel-track">
                {/* Example 1: Academic Abstract */}
                <div className="w-full shrink-0 px-2">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Left: Original AI */}
                    <div className="bg-[#111] rounded-2xl border border-red-500/20 p-6 md:p-8 flex flex-col h-full hover:shadow-[0_0_30px_rgba(239,68,68,0.1)] transition-all duration-300">
                      <div className="flex justify-between items-center mb-6">
                        <span className="text-[10px] font-bold tracking-[0.2em] text-red-500/80 uppercase">Original AI Output</span>
                        <span className="px-3 py-1 bg-red-500/10 text-red-500 text-[10px] font-bold rounded-full border border-red-500/20">89% AI</span>
                      </div>
                      <div className="flex-grow">
                        <p className="text-gray-400 text-sm leading-relaxed italic">&quot;The study examines the relationship between urban green spaces and psychological well-being. Data was collected from 500 participants across three major metropolitan areas. Results indicate a significant correlation between proximity to parks and reduced stress levels.&quot;</p>
                      </div>
                      <div className="mt-8 pt-6 border-t border-white/5 flex gap-4 opacity-50">
                        <div className="flex items-center gap-1.5 grayscale">
                          <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                          <span className="text-[10px] font-semibold text-gray-400">Turnitin Flagged</span>
                        </div>
                        <div className="flex items-center gap-1.5 grayscale">
                          <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
                          <span className="text-[10px] font-semibold text-gray-400">GPTZero Detected</span>
                        </div>
                      </div>
                    </div>
                    {/* Right: SleekAI Humanised */}
                    <div className="bg-[#111] rounded-2xl border border-[#00E5FF]/30 p-6 md:p-8 flex flex-col h-full hover:shadow-[0_0_30px_rgba(0,229,255,0.15)] hover:-translate-y-1 transition-all duration-300 relative group/card">
                      <div className="flex justify-between items-center mb-6">
                        <span className="text-[10px] font-bold tracking-[0.2em] text-[#00E5FF] uppercase">SleekAI Humanised</span>
                        <span className="px-3 py-1 bg-[#00E5FF]/10 text-[#00E5FF] text-[10px] font-bold rounded-full border border-[#00E5FF]/30 animate-glow">Human · 0% AI</span>
                      </div>
                      <div className="flex-grow">
                        <p className="text-gray-200 text-sm leading-relaxed">&quot;By exploring the intersection of urban planning and mental health, this research uncovers how everyday access to green environments shapes our emotional resilience. Through a study of 500 city-dwellers, we found that simple proximity to a park does more than offer scenery—it actively buffers against the chronic stress of modern city life.&quot;</p>
                      </div>
                      <div className="mt-8 pt-6 border-t border-white/10 flex gap-4">
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                          <span className="text-[10px] font-semibold text-green-400">Turnitin Clear</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"></div>
                          <span className="text-[10px] font-semibold text-green-400">GPTZero Verified</span>
                        </div>
                      </div>
                      {/* Pulse Indicator */}
                      <div className="absolute -bottom-10 right-0 hidden md:flex items-center gap-2 text-[#00E5FF] text-[10px] font-bold uppercase tracking-widest animate-pulse">
                                    Swipe or click Next to see more real examples <span className="material-symbols-outlined text-sm">arrow_forward</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Progress Indicators */}
          <div className="flex justify-center gap-2 mt-12">
            <div className="w-2 h-2 rounded-full bg-[#00E5FF] shadow-[0_0_8px_rgba(0,229,255,0.8)]"></div>
            <div className="w-2 h-2 rounded-full bg-white/10"></div>
            <div className="w-2 h-2 rounded-full bg-white/10"></div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-32 bg-surface-container-low/20 w-full">
        <div className="max-w-7xl mx-auto px-8">
          <h2 className="text-3xl font-semibold mb-16 text-white text-center">Loved by Professionals</h2>
          <div className="flex gap-6 overflow-x-auto pb-8 snap-x no-scrollbar">
            <div className="min-w-[400px] snap-center bg-surface-container p-8 rounded-xl border border-outline-variant/10">
              <div className="flex gap-1 mb-4 text-[#00e5ff]">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              </div>
              <p className="text-on-surface italic mb-8">&quot;As a final year student, SleekAI saved my thesis. I used GPT for structure, but SleekAI made it read exactly like my own voice. Passed Turnitin with 2% similarity.&quot;</p>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-surface-bright flex items-center justify-center font-bold text-primary-container">AO</div>
                <div>
                  <p className="text-sm font-semibold">Adewale O.</p>
                  <p className="text-[10px] text-outline uppercase tracking-wider">MSc Student</p>
                </div>
              </div>
            </div>
            <div className="min-w-[400px] snap-center bg-surface-container p-8 rounded-xl border border-outline-variant/10">
              <div className="flex gap-1 mb-4 text-[#00e5ff]">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              </div>
              <p className="text-on-surface italic mb-8">&quot;The precision is unmatched. I&apos;ve tried other humanizers, but they usually break the scientific terminology. SleekAI keeps the depth while smoothing the tone.&quot;</p>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-surface-bright flex items-center justify-center font-bold text-primary-container">FB</div>
                <div>
                  <p className="text-sm font-semibold">Dr. Fatima Bello</p>
                  <p className="text-[10px] text-outline uppercase tracking-wider">Research Fellow</p>
                </div>
              </div>
            </div>
            <div className="min-w-[400px] snap-center bg-surface-container p-8 rounded-xl border border-outline-variant/10">
              <div className="flex gap-1 mb-4 text-[#00e5ff]">
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
              </div>
              <p className="text-on-surface italic mb-8">&quot;Our marketing agency uses this for all draft refinements. It&apos;s the difference between a bot-sounding blog and a high-conversion editorial piece.&quot;</p>
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-surface-bright flex items-center justify-center font-bold text-primary-container">JR</div>
                <div>
                  <p className="text-sm font-semibold">James Richardson</p>
                  <p className="text-[10px] text-outline uppercase tracking-wider">Creative Director</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-32 bg-surface w-full">
        <div className="max-w-3xl mx-auto px-8">
          <h2 className="text-4xl font-semibold mb-16 text-center text-white">Frequently Asked Questions</h2>
          <div className="space-y-4">
            <div className="border-b border-outline-variant/10 pb-4 group">
              <button className="w-full flex justify-between items-center py-4 text-left font-medium text-lg hover:text-primary-container transition-colors">
                Will Turnitin or GPTZero detect this text?
                <span className="material-symbols-outlined text-outline group-hover:text-primary-container transition-colors">expand_more</span>
              </button>
              <p className="text-outline text-sm pb-4 leading-relaxed">No. Sleek AI uses advanced semantic restructuring and variance algorithms to ensure a 100% human score on all major detectors.</p>
            </div>
            <div className="border-b border-outline-variant/10 pb-4 group">
              <button className="w-full flex justify-between items-center py-4 text-left font-medium text-lg hover:text-primary-container transition-colors">
                Do you store my documents or use them for training?
                <span className="material-symbols-outlined text-outline group-hover:text-primary-container transition-colors">expand_more</span>
              </button>
              <p className="text-outline text-sm pb-4 leading-relaxed">Absolutely not. Your privacy is critical. All text sits in our Secure Vault during processing and is permanently purged after 24 hours.</p>
            </div>
            <div className="border-b border-outline-variant/10 pb-4 group">
              <button className="w-full flex justify-between items-center py-4 text-left font-medium text-lg hover:text-primary-container transition-colors">
                How does the token pricing work?
                <span className="material-symbols-outlined text-outline group-hover:text-primary-container transition-colors">expand_more</span>
              </button>
              <p className="text-outline text-sm pb-4 leading-relaxed">We operate exclusively on a Pay-As-You-Go model. You purchase tokens (1 token = 1 word) that never expire. Zero recurring subscriptions.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-32 bg-surface w-full">
        <div className="max-w-5xl mx-auto px-8">
          <div className="relative glass-card bg-gradient-to-br from-primary-container/10 to-transparent rounded-3xl p-16 text-center border border-primary-container/20 overflow-hidden">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary-container/10 blur-[100px] rounded-full"></div>
            <h2 className="text-4xl md:text-5xl font-bold mb-8 text-white">Ready to make your AI content undetectable?</h2>
            <div className="flex flex-col md:flex-row items-center justify-center gap-6">
              <button 
                onClick={() => window.dispatchEvent(new Event('focusTextBox'))}
                className="w-full md:w-auto primary-gradient text-[#00363d] font-bold px-10 py-4 rounded-full text-lg shadow-[0_0_30px_rgba(0,229,255,0.4)] hover:scale-105 transition-all">
                Start for Free
              </button>
              <Link href="/pricing" className="w-full md:w-auto bg-surface-container-highest/50 text-white font-semibold px-10 py-4 rounded-full text-lg border border-outline-variant/30 hover:bg-surface-container-highest transition-all block text-center">
                View Pricing
              </Link>
            </div>
            <p className="mt-8 text-outline text-sm">No credit card required. Free trials never expire.</p>
          </div>
        </div>
      </section>

      {/* Auth Modal Overlay */}
      {showModal && (
         <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-4">
             <div className="absolute inset-0 bg-[#0f141b]/80 backdrop-blur-md transition-opacity" onClick={() => setShowModal(false)}></div>
             <div className="w-full max-w-md bg-surface-container border border-outline-variant/20 p-8 rounded-3xl shadow-2xl relative z-10 animate-in fade-in zoom-in-95 duration-200">
                 <button className="absolute top-4 right-4 text-outline hover:text-white transition-colors" onClick={() => setShowModal(false)}><X size={20}/></button>
                 <div className="w-12 h-12 rounded-xl bg-surface-container-highest flex items-center justify-center mb-6 mx-auto"><ShieldCheck className="text-primary-container" size={24}/></div>
                 <h2 className="text-2xl font-bold text-white text-center mb-2">Create your free account to see the magic.</h2>
                 <p className="text-outline text-center text-sm mb-8">Save your humanized text and unlock your 200 free words.</p>
                 
                 <div className="space-y-4">
                     <button id="btn-Google" onClick={() => handleAuthRedirect('Google')} className="w-full bg-white hover:bg-zinc-200 text-black font-bold py-3 rounded-xl flex items-center justify-center gap-3 transition-transform hover:scale-[1.02]">
                         <svg className="w-5 h-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24"><path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                         Continue with Google
                     </button>
                     <div className="flex items-center gap-4 py-2">
                        <div className="h-[1px] bg-outline-variant/30 flex-1"></div>
                        <span className="text-outline text-xs font-bold uppercase">OR</span>
                        <div className="h-[1px] bg-outline-variant/30 flex-1"></div>
                     </div>
                     <input type="email" placeholder="Email address" className="w-full bg-surface-container-lowest border border-outline-variant/30 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-primary-container mb-2"/>
                     <button id="btn-Email" onClick={() => handleAuthRedirect('Email')} className="w-full bg-surface-container-highest hover:bg-surface-bright text-white font-bold py-3 rounded-xl transition-all border border-outline-variant/30">
                         Continue with Email
                     </button>
                 </div>
                 <p className="text-xs text-outline text-center mt-6">By signing up, you agree to our Terms of Service.</p>
             </div>
         </div>
      )}
    </div>
  );
}
