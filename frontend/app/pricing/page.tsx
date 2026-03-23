'use client'
import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function PricingPage() {
  const router = useRouter();

  const handleSubscribe = (tierName: string) => {
    // In actual implementation, redirect to Stripe
    alert(`Initiating checkout for ${tierName} token pack...`);
    // Example: router.push('/api/stripe/checkout?tier=' + tierName);
  };

  return (
    <div className="w-full flex flex-col items-center selection:bg-[#00e5ff] selection:text-[#00626e]">
      
      {/* Hero Section */}
      <section className="relative pt-40 pb-20 overflow-hidden w-full">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] opacity-20 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(0, 229, 255, 0.15) 0%, rgba(15, 20, 27, 0) 70%)'}}></div>
        <div className="max-w-4xl mx-auto px-8 text-center relative z-10">
          <h1 className="text-5xl md:text-7xl font-semibold tracking-tight leading-[1.1] mb-6 text-white text-glow">
            No Subscriptions <span className="text-primary-container">Ever</span>
          </h1>
          <p className="text-outline text-lg md:text-xl max-w-2xl mx-auto mb-16">
            Why pay every month for what you don&apos;t use? Buy tokens when you need them. They never expire, and neither does your peace of mind.
          </p>

          {/* Pay-as-you-go callout */}
          <div className="inline-flex glass-card border border-outline-variant/20 rounded-2xl p-2 mb-12 shadow-xl mx-auto max-w-2xl text-left w-full">
             <div className="w-full flex items-center justify-between px-6 py-4 bg-surface-container-low rounded-xl">
                <div className="flex gap-4 items-center">
                   <div className="w-12 h-12 flex items-center justify-center rounded-lg bg-surface-container-highest text-primary-container">
                      <span className="material-symbols-outlined text-[28px]">payments</span>
                   </div>
                   <div>
                     <h4 className="text-white font-bold text-lg">Pay-Per-Result</h4>
                     <p className="text-sm text-outline">Stop paying for &quot;unlimited&quot; plans you only use twice a month.</p>
                   </div>
                </div>
                <div className="hidden md:flex flex-col items-end">
                  <span className="text-[10px] text-outline uppercase tracking-widest font-bold">Token Rule</span>
                  <span className="text-on-surface font-mono">1 Token = 1 Word</span>
                </div>
             </div>
          </div>

        </div>
      </section>

      {/* Pricing Cards Grid */}
      <section className="w-full max-w-7xl mx-auto px-8 pb-40 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          
          {/* Starter Spark */}
          <div className="group bg-surface-container-lowest border border-outline-variant/15 rounded-3xl p-8 hover:border-primary-container/30 transition-all flex flex-col">
            <div className="mb-8">
              <span className="text-outline font-bold uppercase tracking-widest text-xs mb-2 block">Starter Spark</span>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-5xl font-semibold text-white">$5</span>
                <span className="text-outline">/ one-time</span>
              </div>
              <p className="text-sm text-outline">Perfect for casual writers and quick edits.</p>
            </div>

            <div className="bg-surface-container border border-outline-variant/10 rounded-xl p-4 mb-8 flex items-center justify-between">
               <span className="text-on-surface font-semibold text-xl">10,000</span>
               <span className="text-outline text-xs uppercase font-bold tracking-widest">Words</span>
            </div>

            <ul className="space-y-4 mb-10 flex-1">
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                Passes Turnitin &amp; GPTZero
              </li>
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                Tokens never expire
              </li>
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                Standard Processing Priority
              </li>
            </ul>

            <button 
              onClick={() => handleSubscribe('Starter Spark')}
              className="w-full py-4 rounded-xl border border-outline-variant/30 text-white font-bold hover:bg-surface-container-highest transition-colors">
              Get 10k Words
            </button>
          </div>

          {/* Creator Flux (Popular) */}
          <div className="glass-card border border-primary-container/40 rounded-3xl p-8 shadow-[0_0_50px_rgba(0,229,255,0.1)] relative scale-100 md:scale-105 z-10 flex flex-col">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-primary-container text-[#00363d] px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg">
              Most Popular
            </div>
            
            <div className="mb-8 mt-2">
              <span className="text-primary-container font-bold uppercase tracking-widest text-xs mb-2 block">Creator Flux</span>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-5xl font-semibold text-white">$15</span>
                <span className="text-outline">/ one-time</span>
              </div>
              <p className="text-sm text-outline">The sweet spot for students and regular creators.</p>
            </div>

            <div className="bg-surface-container-highest border border-primary-container/20 rounded-xl p-4 mb-8 flex items-center justify-between">
               <span className="text-white font-bold text-2xl">40,000</span>
               <span className="text-primary-container text-[10px] uppercase font-bold tracking-widest">Words + 5k Bonus</span>
            </div>

            <ul className="space-y-4 mb-10 flex-1">
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>
                Passes ALL AI Detectors
              </li>
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                Tokens never expire
              </li>
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                High Priority Processing
              </li>
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                Tone Customization
              </li>
            </ul>

            <button 
              onClick={() => handleSubscribe('Creator Flux')}
              className="w-full py-4 rounded-xl primary-gradient text-[#00363d] font-bold shadow-[0_0_20px_rgba(0,229,255,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all">
              Get 45k Words
            </button>
          </div>

          {/* Omni Presence */}
          <div className="group bg-surface-container-lowest border border-outline-variant/15 rounded-3xl p-8 hover:border-primary-container/30 transition-all flex flex-col">
            <div className="mb-8">
              <span className="text-outline font-bold uppercase tracking-widest text-xs mb-2 block">Omni Presence</span>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-5xl font-semibold text-white">$30</span>
                <span className="text-outline">/ one-time</span>
              </div>
              <p className="text-sm text-outline">For agencies, heavy academic usage, and pros.</p>
            </div>

            <div className="bg-surface-container border border-outline-variant/10 rounded-xl p-4 mb-8 flex items-center justify-between">
               <span className="text-on-surface font-semibold text-xl">100,000</span>
               <span className="text-outline text-xs uppercase font-bold tracking-widest">Words</span>
            </div>

            <ul className="space-y-4 mb-10 flex-1">
               <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                Passes ALL AI Detectors
              </li>
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                Tokens never expire
              </li>
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                API Access (Soon)
              </li>
              <li className="flex items-start gap-4 text-sm text-outline">
                <span className="material-symbols-outlined text-primary-container text-[20px]">check_circle</span>
                Ultra-Fast Processing
              </li>
            </ul>

            <button 
              onClick={() => handleSubscribe('Omni Presence')}
              className="w-full py-4 rounded-xl border border-outline-variant/30 text-white font-bold hover:bg-surface-container-highest transition-colors">
              Get 100k Words
            </button>
          </div>

        </div>
      </section>

      {/* Enterprise / Volume Section */}
      <section className="w-full bg-surface py-20 border-t border-outline-variant/10">
        <div className="max-w-4xl mx-auto px-8 text-center">
            <h3 className="text-2xl font-bold text-white mb-4">Need millions of words?</h3>
            <p className="text-outline mb-8">If your agency requires massive volume or dedicated API access, let&apos;s talk.</p>
            <button className="px-8 py-3 rounded-full border border-primary-container text-primary-container font-semibold hover:bg-primary-container/10 transition-colors">
                Contact Sales
            </button>
        </div>
      </section>
      
    </div>
  );
}
