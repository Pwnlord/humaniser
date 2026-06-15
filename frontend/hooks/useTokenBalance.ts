import { useEffect, useState } from "react"
import { useTokenStore } from "@/store/tokenStore"
import { useSession } from "@/lib/auth-client"

export function useTokenBalance() {
  const { setBalance } = useTokenStore()
  const { data: session, isPending } = useSession()
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (isPending) return
    if (!session?.user) {
      setIsLoading(false)
      return
    }

    const fetchBalance = async () => {
      setIsLoading(true)
      try {
        const res = await fetch("/api/user/balance")
        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.error ?? "Failed to fetch balance")
        }

        setBalance(data.balance ?? 0)
      } catch (e) {
        console.error("Failed to fetch balance", e)
        setBalance(0)
      } finally {
        setIsLoading(false)
      }
    }

    fetchBalance()
  }, [isPending, session, setBalance])

  return { isLoading }
}
