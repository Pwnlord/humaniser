'use client'
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export default function Header() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMenu = () => setIsMobileMenuOpen(false);

  // Dashboard-specific Header
  if (pathname === '/dashboard') {
    return (
      <header className="flex items-center justify-between w-full px-6 md:px-8 py-4 bg-white border-b border-zinc-200 relative z-50">
        <div className="flex items-center gap-8">
          <Link href="/" className="font-bold text-xl tracking-tighter text-black hover:opacity-80 transition-opacity">
            Sleek<span className="text-black">AI</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            <Link href="/dashboard" className="text-black border-b-2 border-black pb-1">Dashboard</Link>
            <Link href="#" className="text-zinc-500 hover:text-black transition-colors">History</Link>
            <Link href="#" className="text-zinc-500 hover:text-black transition-colors">API Docs</Link>
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden md:flex items-center gap-2 bg-zinc-50 border border-zinc-200 px-4 py-2 rounded-full text-xs font-bold tracking-widest text-zinc-500">
            BALANCE: <span className="text-black">0 TOKENS</span>
          </div>
          <Link href="/pricing" className="hidden md:block text-sm font-bold text-black hover:text-zinc-700 transition-colors">Top-Up</Link>
          <div className="w-8 h-8 rounded-lg bg-[#fcd2a8] cursor-pointer hover:opacity-80 transition-opacity"></div>
          
          {/* Mobile Menu Toggle */}
          <button onClick={toggleMenu} className="md:hidden text-black hover:text-zinc-700 transition-colors ml-2">
             {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Dropdown Overlay (Dashboard) */}
        {isMobileMenuOpen && (
          <div className="absolute top-full left-0 w-full bg-white border-b border-zinc-200 shadow-2xl flex flex-col p-6 gap-6 md:hidden animate-in slide-in-from-top-2 duration-200">
             <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-zinc-500">
                  BALANCE: <span className="text-black">0 TOKENS</span>
                </div>
                <Link href="/pricing" onClick={closeMenu} className="text-sm font-bold text-black hover:text-zinc-700 transition-colors">Top-Up</Link>
             </div>
             <Link href="/dashboard" onClick={closeMenu} className="text-black text-lg font-bold">Dashboard</Link>
             <Link href="#" onClick={closeMenu} className="text-zinc-600 text-lg font-medium">History</Link>
             <Link href="#" onClick={closeMenu} className="text-zinc-600 text-lg font-medium">API Docs</Link>
          </div>
        )}
      </header>
    );
  }

  // Original Landing Page / Global Header
  return (
    <header className="fixed top-0 w-full z-50 bg-[#0f141b]/80 backdrop-blur-xl shadow-[0_20px_40px_rgba(0,0,0,0.4)] border-b border-[#30353d]/15">
      <div className="flex justify-between items-center px-4 md:px-8 h-16 max-w-7xl mx-auto">
        <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <span className="text-xl font-semibold tracking-tighter text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">
              Sleek<span className="text-[#00e5ff]">AI</span>
          </span>
        </Link>
        
        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-8">
          <Link href="/pricing" className="text-[#dee2ed] hover:text-[#00e5ff] transition-all duration-300 font-sans text-[0.875rem] tracking-tight">Pricing</Link>
          <Link href="#faq" className="text-[#dee2ed] hover:text-[#00e5ff] transition-all duration-300 font-sans text-[0.875rem] tracking-tight">FAQ</Link>
          <Link href="#" className="text-[#dee2ed] hover:text-[#00e5ff] transition-all duration-300 font-sans text-[0.875rem] tracking-tight">API Docs</Link>
        </div>
        
        {/* Desktop Actions */}
        <div className="hidden md:flex items-center gap-6">
          <button 
             onClick={() => window.dispatchEvent(new Event('openAuthModal'))}
             className="text-[#dee2ed] hover:text-[#00e5ff] text-[0.875rem] font-medium transition-colors">
               Log in
          </button>
          <button 
             onClick={() => window.dispatchEvent(new Event('focusTextBox'))}
             className="primary-gradient text-on-primary font-semibold py-2 px-5 rounded-full text-[0.875rem] shadow-[0_0_20px_rgba(0,229,255,0.3)] hover:scale-105 active:scale-95 transition-all">
            Start Humanising
          </button>
        </div>

        {/* Mobile Menu Toggle & Start CTA */}
        <div className="flex md:hidden items-center gap-4">
          <button 
             onClick={() => { closeMenu(); window.dispatchEvent(new Event('focusTextBox')); }}
             className="primary-gradient text-on-primary font-semibold py-1.5 px-4 rounded-full text-xs shadow-[0_0_15px_rgba(0,229,255,0.3)] transition-all">
            Try Now
          </button>
          <button onClick={toggleMenu} className="text-[#dee2ed] hover:text-[#00e5ff] transition-colors">
               {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

         {/* Mobile Dropdown Overlay (Landing Page) */}
         {isMobileMenuOpen && (
            <div className="absolute top-full left-0 w-full bg-[#0f141b] border-b border-[#30353d]/30 shadow-2xl flex flex-col p-6 gap-6 md:hidden animate-in slide-in-from-top-2 duration-200">
               <Link href="/pricing" onClick={closeMenu} className="text-white text-lg font-bold">Pricing</Link>
               <Link href="#faq" onClick={closeMenu} className="text-[#dee2ed] text-lg font-medium">FAQ</Link>
               <Link href="#" onClick={closeMenu} className="text-[#dee2ed] text-lg font-medium">API Docs</Link>
               
               <div className="h-[1px] w-full bg-[#30353d]/50 my-2"></div>
               
               <button 
                 onClick={() => { closeMenu(); window.dispatchEvent(new Event('openAuthModal')); }}
                 className="text-left text-white text-lg font-bold flex items-center justify-between">
                   Sign In
               </button>
            </div>
          )}
      </div>
    </header>
  );
}
