import { createId } from './id'
import type { Counterparty, DocumentCounters, InvoiceData, SellerProfile } from './types'
import { emptySeller } from './types'
import { resolvePaymentMethod } from './profile'

const KEYS = {
  profile: 'doksam.profile',
  clients: 'doksam.clients',
  lastInvoice: 'doksam.lastInvoice',
  counters: 'doksam.counters',
  invoiceDraft: 'doksam.draft.invoice',
  actDraft: 'doksam.draft.act',
  contractDraft: 'doksam.draft.contract',
  receiptDraft: 'doksam.draft.receipt',
} as const

// Ключи прежнего названия сайта: читаем их один раз и переносим в новые, чтобы не потерять реквизиты.
const LEGACY_PREFIX = ['dok', 'master.'].join('')

function legacyKey(key: string): string {
  return LEGACY_PREFIX + key.slice('doksam.'.length)
}

const defaultCounters = (): DocumentCounters => ({
  invoice: 1,
  act: 1,
  contract: 1,
  receipt: 1,
})

// В приватном режиме старого Safari и при запрете данных сайтов само обращение
// к localStorage бросает SecurityError, поэтому хранилище берём через try/catch.
function getStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage ?? null
  } catch {
    return null
  }
}

function readJson<T>(key: string, fallback: T): T {
  const localStorage = getStorage()
  if (!localStorage) return fallback
  try {
    let raw = localStorage.getItem(key)
    if (raw === null) {
      raw = localStorage.getItem(legacyKey(key))
      if (raw !== null) localStorage.setItem(key, raw)
    }
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  const localStorage = getStorage()
  if (!localStorage) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // QuotaExceededError (приватный режим старого Safari) или запрет записи: работаем без сохранения
  }
}

export function loadProfile(): SellerProfile {
  const raw = readJson<Partial<SellerProfile>>(KEYS.profile, {})
  return { ...emptySeller(), ...raw, paymentMethod: resolvePaymentMethod(raw) }
}

export function saveProfile(profile: SellerProfile): void {
  writeJson(KEYS.profile, profile)
}

export function mergeProfile(patch: Partial<SellerProfile>): void {
  const current = loadProfile()
  writeJson(KEYS.profile, { ...current, ...patch })
}

export function loadClients(): Counterparty[] {
  const clients = readJson<Counterparty[]>(KEYS.clients, [])
  return Array.isArray(clients) ? clients : []
}

export function saveClients(clients: Counterparty[]): void {
  writeJson(KEYS.clients, clients)
}

export function removeClient(id: string): Counterparty[] {
  const clients = loadClients().filter((item) => item.id !== id)
  saveClients(clients)
  return clients
}

export function upsertClient(client: Counterparty): Counterparty[] {
  const clients = loadClients()
  const id = client.id || createId()
  const nextClient = { ...client, id }
  const index = clients.findIndex(
    (item) => item.id === id || (item.name.trim() && item.name.trim() === nextClient.name.trim()),
  )
  if (index >= 0) clients[index] = nextClient
  else clients.unshift(nextClient)
  saveClients(clients)
  return clients
}

export function loadLastInvoice(): InvoiceData | null {
  return readJson<InvoiceData | null>(KEYS.lastInvoice, null)
}

export function saveLastInvoice(invoice: InvoiceData): void {
  writeJson(KEYS.lastInvoice, invoice)
}

export function loadCounters(): DocumentCounters {
  return { ...defaultCounters(), ...readJson<Partial<DocumentCounters>>(KEYS.counters, {}) }
}

export function peekCounter(kind: keyof DocumentCounters): number {
  return loadCounters()[kind]
}

export function consumeCounter(kind: keyof DocumentCounters): number {
  const counters = loadCounters()
  const current = counters[kind]
  counters[kind] = current + 1
  writeJson(KEYS.counters, counters)
  return current
}

export function loadDraft<T>(key: keyof typeof KEYS): T | null {
  return readJson<T | null>(KEYS[key], null)
}

export function saveDraft(key: keyof typeof KEYS, value: unknown): void {
  writeJson(KEYS[key], value)
}

export function clearAllData(): void {
  const localStorage = getStorage()
  if (!localStorage) return
  Object.values(KEYS).forEach((key) => {
    try {
      localStorage.removeItem(key)
      localStorage.removeItem(legacyKey(key))
    } catch {
      // хранилище недоступно — удалять нечего
    }
  })
}

export const storageKeys = KEYS
