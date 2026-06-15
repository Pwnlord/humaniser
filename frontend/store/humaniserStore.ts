import { create } from 'zustand'

type HumaniserStatus = 'idle' | 'detecting' | 'humanising' | 'done' | 'error'

interface HumaniserStore {
  inputText: string
  wordCount: number
  tokenCount: number
  fileName: string | null

  inputScore: number | null
  inputSentences: Array<{ text: string; score: number; classification: string }> | null

  status: HumaniserStatus

  outputText: string
  outputScore: number | null
  isBlurred: boolean

  setInputText: (text: string) => void
  setWordCount: (n: number) => void
  setTokenCount: (n: number) => void
  setFileName: (name: string | null) => void
  setInputDetection: (score: number, sentences: any[]) => void
  setStatus: (s: HumaniserStatus) => void
  setOutput: (text: string, score: number) => void
  reset: () => void
}

export const useHumaniserStore = create<HumaniserStore>((set) => ({
  inputText: '',
  wordCount: 0,
  tokenCount: 0,
  fileName: null,

  inputScore: null,
  inputSentences: null,

  status: 'idle',

  outputText: '',
  outputScore: null,
  isBlurred: false,

  setInputText: (text) => set({ inputText: text }),
  setWordCount: (n) => set({ wordCount: n }),
  setTokenCount: (n) => set({ tokenCount: n }),
  setFileName: (name) => set({ fileName: name }),
  setInputDetection: (score, sentences) => set({ inputScore: score, inputSentences: sentences }),
  setStatus: (status) => set({ status }),
  setOutput: (text, score) => set({ outputText: text, outputScore: score }),
  reset: () => set({
    inputText: '', wordCount: 0, tokenCount: 0, fileName: null,
    inputScore: null, inputSentences: null, status: 'idle',
    outputText: '', outputScore: null, isBlurred: false
  }),
}))
