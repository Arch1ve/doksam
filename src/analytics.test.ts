import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { METRIKA_ID, __resetAnalyticsQueue, track, type DocType } from './analytics'

type Call = { path?: string; title?: string; event?: boolean }

const docs: DocType[] = ['schet', 'akt', 'dogovor', 'raspiska']

function setWindow(value: unknown) {
  ;(globalThis as { window?: unknown }).window = value
}

function fakeScript() {
  const listeners: Array<() => void> = []
  return {
    listeners,
    addEventListener: (_type: string, cb: () => void) => listeners.push(cb),
  }
}

beforeEach(() => {
  __resetAnalyticsQueue()
})

afterEach(() => {
  __resetAnalyticsQueue()
  delete (globalThis as { window?: unknown }).window
})

describe('analytics track', () => {
  it('METRIKA_ID — счётчик ДокСам', () => {
    expect(METRIKA_ID).toBe(116122178)
  })

  it('не падает без window', () => {
    delete (globalThis as { window?: unknown }).window
    expect(() => track('pdf-download-schet')).not.toThrow()
  })

  it('не падает, если window есть, а GoatCounter и Метрики нет', () => {
    setWindow({})
    expect(() => track('pdf-download-schet')).not.toThrow()
    setWindow({ document: { querySelector: () => null } })
    expect(() => track('form-start-akt')).not.toThrow()
  })

  it('не падает, если GoatCounter бросает исключение', () => {
    setWindow({
      goatcounter: {
        count: () => {
          throw new Error('boom')
        },
      },
    })
    expect(() => track('pdf-download-schet')).not.toThrow()
  })

  it('отправляет событие в GoatCounter с event: true и именем в path', () => {
    const calls: Call[] = []
    setWindow({ goatcounter: { count: (vars: Call) => calls.push(vars) } })
    track('pdf-download-schet')
    track('pdf-download-schet-akt', 'Счёт и акт')
    expect(calls).toEqual([
      { path: 'pdf-download-schet', title: 'pdf-download-schet', event: true },
      { path: 'pdf-download-schet-akt', title: 'Счёт и акт', event: true },
    ])
  })

  it('ставит событие в очередь, пока скрипт GoatCounter не загрузился', () => {
    const calls: Call[] = []
    const script = fakeScript()
    const w: { goatcounter?: { count: (v: Call) => void }; document: unknown } = {
      document: { querySelector: () => script },
    }
    setWindow(w)
    track('form-start-dogovor')
    track('print-dogovor')
    expect(calls).toEqual([])
    expect(script.listeners.length).toBe(1)
    w.goatcounter = { count: (v: Call) => calls.push(v) }
    script.listeners[0]()
    expect(calls.map((c) => c.path)).toEqual(['form-start-dogovor', 'print-dogovor'])
    expect(calls.every((c) => c.event === true)).toBe(true)
  })

  it('отправляет очередь при следующем вызове, если скрипт уже загрузился', () => {
    const calls: Call[] = []
    const w: { goatcounter?: { count: (v: Call) => void }; document: unknown } = {
      document: { querySelector: () => null },
    }
    setWindow(w)
    track('reset-raspiska')
    w.goatcounter = { count: (v: Call) => calls.push(v) }
    track('pdf-download-raspiska')
    expect(calls.map((c) => c.path)).toEqual(['reset-raspiska', 'pdf-download-raspiska'])
  })

  it('отправляет цель reachGoal в Метрику', () => {
    const ym = vi.fn()
    setWindow({ ym, goatcounter: { count: () => {} } })
    track('pdf-download-schet')
    expect(ym).toHaveBeenCalledWith(116122178, 'reachGoal', 'pdf-download-schet')
  })

  it('не падает, если ym бросает исключение', () => {
    const ym = vi.fn(() => {
      throw new Error('ym failed')
    })
    setWindow({ ym, goatcounter: { count: () => {} } })
    expect(() => track('print-akt')).not.toThrow()
  })

  it('игнорирует пустое имя', () => {
    const count = vi.fn()
    setWindow({ goatcounter: { count } })
    track('')
    expect(count).not.toHaveBeenCalled()
  })
})

describe('имена событий', () => {
  it('все имена в kebab-case', () => {
    const names = [
      ...docs.flatMap((d) => [
        `form-start-${d}`,
        `pdf-download-${d}`,
        `print-${d}`,
        `sample-fill-${d}`,
        `reset-${d}`,
        `validation-error-${d}`,
        `download-anyway-${d}`,
      ]),
      'pdf-download-schet-akt',
      'goto-schet-akt',
      'fill-akt-from-schet',
      'goto-npd-schet',
      'npd-calc-use',
      'goto-schet-dogovor',
    ]
    for (const name of names) expect(name).toMatch(/^[a-z]+(-[a-z]+)*$/)
  })
})
