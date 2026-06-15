import { create } from 'zustand'

interface TokenStore {
  balance: number | null
  setBalance: (n: number) => void
  deduct: (n: number) => void
}

export const useTokenStore = create<TokenStore>((set) => ({
  balance: null,
  setBalance: (n) => set({ balance: n }),
  deduct: (n) => set((s) => ({ balance: s.balance !== null ? Math.max(0, s.balance - n) : null })),
}))
