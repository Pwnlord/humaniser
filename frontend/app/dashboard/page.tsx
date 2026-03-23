'use client'
import { useState, useEffect, useRef } from 'react';
import { Lock, Zap, ShieldCheck, Download, FileText, FileDown, AlignLeft, Sparkles, Copy } from 'lucide-react';
import mammoth from 'mammoth';

export default function DashboardPage() {
  const [inputText, setInputText] = useState("");
  const [inputType, setInputType] = useState("text"); // 'text', 'docx', 'pdf'
  const [isProcessing, setIsProcessing] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [isPaywallActive, setIsPaywallActive] = useState(true);
  const [resultText, setResultText] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [apiWordsProcessed, setApiWordsProcessed] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUploadClick = (acceptType: string) => {
    if (fileInputRef.current) {
      fileInputRef.current.accept = acceptType;
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split('.').pop()?.toLowerCase();
    
    try {
      if (ext === 'txt') {
        const text = await file.text();
        setInputText(text);
        setInputType('txt');
      } else if (ext === 'pdf') {
        const pdfjsLib = await import('pdfjs-dist');
        pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = "";
        for (let i = 1; i <= pdf.numPages; i++) {
           const page = await pdf.getPage(i);
           const textContent = await page.getTextContent();
           const pageText = textContent.items.map((item: any) => 'str' in item ? item.str : '').join(" ");
           fullText += pageText + "\n\n";
        }
        setInputText(fullText.trim() || "[Could not extract text from this PDF. It may be an image-only PDF.]");
        setInputType('pdf');
      } else if (ext === 'docx') {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        setInputText(result.value || "[Could not extract text from this DOCX.]");
        setInputType('docx');
      }
    } catch (err) {
      console.error("Error reading file:", err);
      // Fallback message clearly visible in the input box so the user gets direct feedback
      setInputText("[Error extracting text. Make sure the file is completely readable and mostly consists of text.]");
    }
    
    // reset so the same file can be uploaded again if needed
    e.target.value = ''; 
  };

  // Hook to pull stored data from Landing Page
  useEffect(() => {
    const savedText = localStorage.getItem('pending_humanize_text');
    const savedType = localStorage.getItem('pending_humanize_type');
    
    if (savedText) {
       setInputText(savedText);
       if (savedType) setInputType(savedType);
       
       localStorage.removeItem('pending_humanize_text');
       localStorage.removeItem('pending_humanize_type');
       
       // Automatically trigger processing since they already clicked it on Landing
       handleHumanize(savedText); 
    }
  }, []);

  const handleHumanize = async (textToProcess: string) => {
    if (textToProcess.length < 30) return;
    setIsProcessing(true);
    setErrorMsg("");
    
    try {
      const response = await fetch('/api/humanize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: textToProcess, max_length: 1024 })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to humanize text: ${response.statusText}`);
      }
      
      const data = await response.json();
      setResultText(data.humanized_text);
      setApiWordsProcessed(data.words_processed);
      setIsPaywallActive(data.is_trial_capped);
    } catch (err: any) {
      console.error(err);
      setErrorMsg("An error occurred while communicating with the AI engine.");
    } finally {
      setIsProcessing(false);
      setShowResult(true);
    }
  };

  const wordCount = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;
  const tokenCount = Math.ceil(wordCount * 1.3);

  // Use resultText from the API or the error text
  const outputToDisplay = errorMsg || resultText;
  
  const outputWords = outputToDisplay.trim().split(/\s+/);
  const first200Words = outputWords.slice(0, 200).join(" ");
  const restOfWords = outputWords.slice(200).join(" ");
  const hasBlurredRemaining = restOfWords.length > 0;

  return (
    <div className="w-full min-h-screen bg-surface selection:bg-[#00e5ff] selection:text-[#00626e] relative overflow-hidden flex flex-col">
      {/* Background Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] opacity-20 pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(0, 229, 255, 0.15) 0%, rgba(15, 20, 27, 0) 70%)'}}></div>

      <div className={`w-full flex-1 max-w-[1400px] mx-auto px-6 py-12 flex flex-col relative z-10 ${showResult ? '' : 'items-center'}`}>
        
        {!showResult && (
          <div className="text-center mb-10 transition-all">
            <h1 className="text-4xl md:text-6xl font-semibold tracking-tight mb-4 text-white">
              The Digital <span className="text-primary-container">Alchemist</span>
            </h1>
            <p className="text-outline text-lg max-w-2xl mx-auto">
              Transform robotic syntax into fluid, human prose. Our neural engine <br className="hidden md:block"/>
              bypasses detectors while maintaining your unique intent.
            </p>
          </div>
        )}

        {showResult && (
          <div className="flex items-center gap-4 mb-8">
            <div className="inline-block px-4 py-1.5 rounded-full border border-primary-container/20 bg-primary-container/5 text-primary-container text-[10px] font-bold tracking-widest uppercase shadow-[0_0_15px_rgba(0,229,255,0.1)]">
               ● Analysis Complete
            </div>
            <h1 className="text-2xl md:text-3xl font-semibold text-white tracking-tight">Refining Your <span className="text-primary-container">Intelligence.</span></h1>
          </div>
        )}

        {/* Main Container: Flex Col for Input, changes to Row for Result */}
        <div className={`w-full flex flex-col gap-6 transition-all duration-500 ${showResult ? 'lg:flex-row h-[750px]' : 'max-w-4xl'}`}>
           
           {/* LEFT PANEL: INPUT DASHBOARD */}
           <div className={`flex flex-col flex-1 glass-card border border-outline-variant/15 rounded-3xl p-6 shadow-2xl h-full transition-all`}>
              
              <div className="mb-2 flex-1 flex flex-col relative w-full">
                <div className="flex justify-between items-center mb-3">
                  <p className="text-xs font-bold tracking-widest text-outline uppercase flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary-container shadow-[0_0_8px_rgba(0,229,255,0.8)]"></span> Input Text ({inputType})
                  </p>
                  <p className="text-[10px] font-bold text-outline/60 uppercase tracking-widest">
                    {wordCount} Words • {tokenCount} Tokens
                  </p>
                </div>
                <div className={`relative rounded-2xl bg-surface-container-lowest border border-outline-variant/10 overflow-hidden focus-within:border-primary-container/30 transition-colors flex-1 flex flex-col ${showResult ? 'h-full' : 'min-h-[400px] md:min-h-[500px]'}`}>
                  <textarea 
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Paste your raw AI-generated text here..."
                    className="flex-1 w-full bg-transparent text-on-surface p-6 pb-16 focus:outline-none resize-none font-sans text-lg placeholder:text-outline/30"
                  ></textarea>
                  
                  {!showResult && (
                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-surface-container-highest/50 backdrop-blur-md border border-outline-variant/20 px-4 py-2 rounded-full text-[10px] font-bold tracking-widest text-outline whitespace-nowrap shadow-sm">
                       <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span> SYSTEM READY FOR PROCESSING
                    </div>
                  )}
                </div>
              </div>

              {!showResult && (
                <div className="w-full flex sm:flex-row flex-col items-center justify-between gap-4 mt-2 bg-surface-container-low/50 border border-outline-variant/10 shadow-sm p-4 rounded-2xl">
                   <p className="text-sm font-medium text-outline">Or upload a document:</p>
                   <div className="flex flex-wrap items-center gap-3">
                     <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                     <button onClick={() => handleFileUploadClick('.txt')} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant/20 bg-surface-container-highest/30 hover:bg-surface-container-highest/50 hover:border-primary-container/30 transition-all cursor-pointer active:scale-[0.98]">
                       <FileText size={16} className="text-primary-container"/>
                       <span className="text-[10px] font-bold text-white uppercase tracking-widest">TXT</span>
                     </button>
                     <button onClick={() => handleFileUploadClick('.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document')} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant/20 bg-surface-container-highest/30 hover:bg-surface-container-highest/50 hover:border-primary-container/30 transition-all cursor-pointer active:scale-[0.98]">
                       <FileDown size={16} className="text-primary-container"/>
                       <span className="text-[10px] font-bold text-white uppercase tracking-widest">DOCX</span>
                     </button>
                     <button onClick={() => handleFileUploadClick('.pdf,application/pdf')} className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-outline-variant/20 bg-surface-container-highest/30 hover:bg-surface-container-highest/50 hover:border-primary-container/30 transition-all cursor-pointer active:scale-[0.98]">
                       <AlignLeft size={16} className="text-primary-container"/>
                       <span className="text-[10px] font-bold text-white uppercase tracking-widest">PDF</span>
                     </button>
                   </div>
                </div>
              )}

              {/* Action Bar inside Left Panel */}
              <div className="w-full flex flex-col xl:flex-row gap-4 mt-6">
                <div className="flex gap-4 flex-1">
                    <select className="flex-1 bg-surface-container-highest/30 border border-outline-variant/20 rounded-xl px-4 py-3 text-sm text-white appearance-none focus:outline-none focus:border-primary-container/40">
                      <option>Tone: Professional</option><option>Tone: Academic</option><option>Tone: Casual</option>
                    </select>
                    <select className="flex-1 bg-surface-container-highest/30 border border-outline-variant/20 rounded-xl px-4 py-3 text-sm text-white appearance-none focus:outline-none focus:border-primary-container/40">
                       <option>Bypass: Standard</option><option>Bypass: Maximum</option>
                    </select>
                </div>
                
                <button 
                  onClick={() => handleHumanize(inputText)}
                  disabled={inputText.length < 30 || isProcessing}
                  className="flex-1 primary-gradient disabled:opacity-50 disabled:cursor-not-allowed text-[#00363d] font-bold py-3 rounded-xl shadow-[0_0_20px_rgba(0,229,255,0.3)] hover:shadow-[0_0_30px_rgba(0,229,255,0.5)] transition-all flex justify-center items-center gap-2 hover:scale-[1.01] active:scale-[0.99]"
                >
                  {isProcessing ? "Processing..." : <><Sparkles size={18} /> Humanize ({tokenCount} Tokens)</>}
                </button>
              </div>
           </div>

           {/* RIGHT PANEL: OUTPUT DASHBOARD (SIDE-BY-SIDE) */}
           {showResult && (
             <div className="flex flex-col flex-1 glass-card border border-outline-variant/15 rounded-3xl p-6 shadow-xl h-full relative overflow-hidden animate-in slide-in-from-right-8 duration-500">
               
               {/* Output Header */}
               <div className="flex justify-between items-center mb-6 z-10 relative">
                  <p className="text-xs font-bold tracking-widest text-[#00e5ff] uppercase flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#00e5ff] animate-pulse shadow-[0_0_8px_rgba(0,229,255,0.8)]"></span> Sleek Humanized
                  </p>
                  <div className="flex gap-2">
                     <button className="flex items-center gap-2 bg-surface-container-highest/30 hover:bg-surface-container-highest/50 border border-outline-variant/20 px-3 py-1.5 rounded-lg text-[10px] font-bold text-white uppercase tracking-widest transition-colors">
                       <Copy size={14} /> Copy
                     </button>
                     {inputType === 'docx' && (
                       <button className="flex items-center gap-2 bg-surface-container-highest/30 hover:bg-surface-container-highest/50 border border-outline-variant/20 px-3 py-1.5 rounded-lg text-[10px] font-bold text-white uppercase tracking-widest transition-colors">
                         <Download size={14} /> .docx
                       </button>
                     )}
                     {inputType === 'pdf' && (
                       <button className="flex items-center gap-2 bg-surface-container-highest/30 hover:bg-surface-container-highest/50 border border-outline-variant/20 px-3 py-1.5 rounded-lg text-[10px] font-bold text-white uppercase tracking-widest transition-colors">
                         <Download size={14} /> .pdf
                       </button>
                     )}
                  </div>
               </div>

               <div className="flex-1 relative rounded-2xl bg-surface-container-lowest border border-outline-variant/10 overflow-hidden">
                  <div className="p-8 text-on-surface leading-loose font-serif text-lg space-y-6 h-full overflow-y-auto custom-scrollbar">
                      <p className="whitespace-pre-wrap">{first200Words}</p>
                      
                      {hasBlurredRemaining && (
                        <div className={`transition-all duration-1000 ${isPaywallActive ? 'blur-[8px] opacity-20 select-none' : ''}`}>
                          <p className="whitespace-pre-wrap">{restOfWords}</p>
                        </div>
                      )}
                  </div>

                  {isPaywallActive && hasBlurredRemaining && (
                    <div className="absolute inset-0 z-20 flex flex-col justify-end bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/90 to-transparent p-6 pb-12 pt-32">
                       <div className="glass-card border border-outline-variant/20 rounded-3xl p-8 w-full text-center shadow-2xl relative overflow-hidden">
                         <div className="absolute -top-12 -right-12 w-32 h-32 bg-primary-container/10 blur-[50px] rounded-full"></div>
                         <div className="w-12 h-12 bg-primary-container/10 flex items-center justify-center rounded-2xl mx-auto mb-4 border border-primary-container/20 shadow-lg"><Lock size={24} className="text-primary-container" /></div>
                         <h2 className="text-2xl font-bold mb-2 text-white tracking-tight">Unlock Full Access</h2>
                         <p className="text-outline italic mb-8 text-sm">You have previewed the first 200 words.</p>
                         
                         <button onClick={() => setIsPaywallActive(false)} className="w-full primary-gradient text-[#00363d] font-bold py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(0,229,255,0.3)] mb-6 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]">
                           <Zap size={18}/> Unlock Remaining Text
                         </button>
                         <div className="flex items-center justify-center gap-3 text-[10px] uppercase tracking-[0.2em] font-bold text-outline">
                           <span>{tokenCount} Tokens Required</span>
                         </div>
                       </div>
                    </div>
                  )}
               </div>

             </div>
           )}
        </div>

      </div>
    </div>
  );
}
