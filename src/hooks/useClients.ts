import { useState } from 'react'
import { loadClients, removeClient, upsertClient } from '../lib/storage'
import type { Counterparty } from '../lib/types'

export function useClients() {
  const [clients, setClients] = useState<Counterparty[]>(() => loadClients())
  const remember = (client: Counterparty): Counterparty => {
    const name = client.name.trim()
    if (!name) return client
    const next = upsertClient(client)
    setClients(next)
    return next.find((item) => item.name.trim() === name) ?? client
  }
  const remove = (id: string) => setClients(removeClient(id))
  return { clients, remember, remove }
}
