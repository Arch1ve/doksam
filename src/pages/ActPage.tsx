import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { DownloadWarning, useDownloadConfirm } from '../components/DownloadWarning'
import { Faq } from '../components/Faq'
import { Field, TextArea, TextInput } from '../components/Fields'
import { DownloadLabel, ClientFields, DocMeta, MyDetails, PreviewToggle, Step, ToolHeader } from '../components/Generator'
import { LineItemsEditor } from '../components/LineItemsEditor'
import { Related } from '../components/Related'
import { AnswerFacts } from '../components/AnswerBlock'
import { pageAnswers } from '../content/answers'
import { useClients } from '../hooks/useClients'
import { usePageSeo } from '../hooks/usePageSeo'
import { actDownloadWarnings } from '../lib/documentWarnings'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney, itemsTotal } from '../lib/money'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'
import { actForInvoice, hasInvoiceContent, isProfileReady, withSavedProfile } from '../lib/profile'
import { invoiceToAct, sampleInvoice } from '../lib/sample'
import { statusLabel } from '../lib/status'
import { consumeCounter, loadDraft, loadLastInvoice, loadProfile, peekCounter, saveDraft, mergeProfile } from '../lib/storage'
import type { ActData, InvoiceData, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptyItem, emptySeller } from '../lib/types'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'
import { track } from '../analytics'
import { useFormStart } from '../hooks/useFormStart'

function blankAct(): ActData {
  return {
    number: formatDocNumber('АКТ', peekCounter('act')),
    date: todayIso(),
    city: loadProfile().address || '',
    contractor: { ...emptySeller(), ...loadProfile() },
    client: emptyCounterparty(),
    items: [emptyItem()],
    notes: '',
  }
}

function readFromInvoiceFlag(): boolean {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('from') === 'schet'
}

function clearFromInvoiceFlag(): void {
  if (typeof window === 'undefined' || !window.location.search) return
  const params = new URLSearchParams(window.location.search)
  if (!params.has('from')) return
  params.delete('from')
  const query = params.toString()
  window.history.replaceState(window.history.state, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash)
}

export function ActPage() {
  usePageSeo(pages.akt)
  const location = useLocation()
  const [prefill] = useState(() => readPrefill())
  const [source] = useState<InvoiceData | null>(() => {
    if (!readFromInvoiceFlag()) return null
    const passed = (location.state as { invoice?: InvoiceData } | null)?.invoice
    return passed ?? loadLastInvoice()
  })
  const [data, setData] = useState<ActData>(() => {
    if (source) return actForInvoice(source, loadDraft<ActData>('actDraft'), formatDocNumber('АКТ', peekCounter('act')))
    const draft = loadDraft<ActData>('actDraft')
    const base = draft ? { ...draft, contractor: withSavedProfile(draft.contractor, loadProfile()) } : blankAct()
    if (!hasPrefill(prefill)) return base
    const first = base.items[0] ?? emptyItem()
    const updated = {
      ...first,
      name: prefill.service ?? first.name,
      ...(prefill.amount !== undefined ? { quantity: 1, price: prefill.amount } : {}),
    }
    const items = prefill.amount !== undefined ? [updated] : [updated, ...base.items.slice(1)]
    return { ...base, items }
  })
  useEffect(() => {
    if (hasPrefill(prefill)) clearPrefillParams()
    clearFromInvoiceFlag()
  }, [prefill])
  const [imported, setImported] = useState<string | null>(source ? source.number : null)
  const [formKey, setFormKey] = useState(0)
  const [beforeSample, setBeforeSample] = useState<{ data: ActData; imported: string | null } | null>(() => {
    if (!source || !(location.state as { sample?: boolean } | null)?.sample) return null
    const draft = loadDraft<ActData>('actDraft')
    return { data: draft ? { ...draft, contractor: withSavedProfile(draft.contractor, loadProfile()) } : blankAct(), imported: null }
  })
  const isSample = beforeSample !== null
  const { clients, remember, remove } = useClients()
  const [busy, setBusy] = useState(false)
  const downloadWarnings = actDownloadWarnings(data)
  const downloadConfirm = useDownloadConfirm(downloadWarnings, () => track('validation-error-akt'))
  const formStart = useFormStart('akt')
  const lastInvoice = loadLastInvoice()
  const total = useMemo(() => itemsTotal(data.items), [data.items])

  useEffect(() => {
    if (isSample) return
    saveDraft('actDraft', data)
  }, [data, isSample])

  const patchContractor = (patch: Partial<SellerProfile>) => {
    if (!isSample) mergeProfile(patch)
    setData((current) => ({ ...current, contractor: { ...current.contractor, ...patch } }))
  }

  const download = async () => {
    setBusy(true)
    try {
      const { saveActPdf } = await import('../lib/pdf/documents')
      track('pdf-download-akt')
      await saveActPdf(data)
      consumeCounter('act')
      if (!isSample) {
        const saved = remember(data.client)
        setData((current) => ({ ...current, client: saved }))
      }
    } finally {
      setBusy(false)
    }
  }

  const replaceForm = (next: ActData, sample: boolean, from: string | null = null) => {
    setBeforeSample(sample ? (beforeSample ?? { data, imported }) : null)
    setData(next)
    setImported(from)
    setFormKey((key) => key + 1)
  }

  return (
    <div className="has-mobile-bar mvp-generator">
      <ToolHeader
        doc="akt"
        title="Акт выполненных работ"
        lead="Подтверждает, что работа сделана и принята."
        onSample={() => replaceForm(invoiceToAct(sampleInvoice('СЧ-0014'), data.number), true)}
        isSample={isSample}
        onRestore={() => beforeSample && replaceForm(beforeSample.data, false, beforeSample.imported)}
        onReset={() => replaceForm(blankAct(), false)}
        canReset={Boolean(data.client.name.trim() || data.items.some((item) => item.name.trim() || item.price > 0))}
      />

      {isSample ? null : imported !== null ? (
        <div className="mvp-notice no-print" role="status">
          <strong>Акт заполнен по счёту № {imported}</strong>
          <span>Проверьте данные и нажмите «Скачать PDF».</span>
        </div>
      ) : hasInvoiceContent(lastInvoice) ? (
        <div className="mvp-notice no-print">
          <span>Есть счёт № {lastInvoice.number}{lastInvoice.buyer.name ? ` для ${lastInvoice.buyer.name}` : ''}.</span>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              track('fill-akt-from-schet')
              replaceForm(actForInvoice(lastInvoice, data, data.number), false, lastInvoice.number)
            }}
          >
            Заполнить из счёта
          </button>
        </div>
      ) : null}

      <div className="workspace">
        <div className="form-stack no-print ym-hide-content" key={formKey} {...formStart}>
          <Step n={1} title="Заказчик" done={Boolean(data.client.name.trim())}>
            <ClientFields
              client={data.client}
              onChange={(client) => setData((current) => ({ ...current, client }))}
              clients={clients}
              onRemove={(id) => {
                remove(id)
                setData((current) => ({ ...current, client: { ...current.client, id: '' } }))
              }}
            />
          </Step>

          <Step n={2} title="Услуга и сумма" done={total > 0 && data.items.some((item) => item.name.trim())}>
            <LineItemsEditor items={data.items} onChange={(items) => setData({ ...data, items })} />
          </Step>

          <MyDetails
            n={3}
            seller={data.contractor}
            onChange={patchContractor}
            initiallyCollapsed={isProfileReady(data.contractor)}
          />

          <DocMeta
            number={data.number}
            date={data.date}
            onNumber={(number) => setData({ ...data, number })}
            onDate={(date) => setData({ ...data, date })}
          >
            <Field label="Город" span2>
              <TextInput value={data.city} onChange={(e) => setData({ ...data, city: e.target.value })} placeholder="Город" />
            </Field>
            <Field label="Примечание" span2>
              <TextArea rows={2} value={data.notes} onChange={(e) => setData({ ...data, notes: e.target.value })} placeholder="Комментарий или особые отметки к акту" />
            </Field>
          </DocMeta>
        </div>

        <aside className="preview-sticky ym-hide-content">
          <div className="summary-card no-print">
            <div className="summary-top">
              <div>
                <div className="summary-label">Сумма по акту</div>
                <div className="summary-amount num">{formatMoney(total)} ₽</div>
              </div>
            </div>
            {downloadConfirm.show ? (
              <DownloadWarning warnings={downloadWarnings} busy={busy} placement="summary" onConfirm={() => {
                track('download-anyway-akt')
                downloadConfirm.confirmAnyway(download)
              }} />
            ) : null}
            <button type="button" className="btn btn-full mvp-download" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
              <DownloadLabel busy={busy} />
            </button>
          </div>

          <PreviewToggle doc="akt">
          <section className="preview-sheet" aria-label="Предпросмотр акта">
            <div className="preview-sheet-head">
              <div>
                <h3>АКТ ВЫПОЛНЕННЫХ РАБОТ</h3>
                <p className="preview-meta">
                  № {data.number} от {formatDateRu(data.date)}
                  {data.city ? `, ${data.city}` : ''}
                </p>
              </div>
              <span className="preview-tax-tag">Без НДС</span>
            </div>
            <div className="preview-parties">
              <div className="preview-block">
                <strong>Исполнитель</strong>
                <div>{data.contractor.name || '—'}</div>
                <div className="preview-muted">
                  {[data.contractor.inn && `ИНН ${data.contractor.inn}`, statusLabel(data.contractor.status), (data.contractor.address || '').trim()]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              <div className="preview-block">
                <strong>Заказчик</strong>
                <div>{data.client.name || '—'}</div>
                {data.client.inn || data.client.address ? (
                  <div className="preview-muted">
                    {[data.client.inn && `ИНН ${data.client.inn}`, data.client.address].filter(Boolean).join(' · ')}
                  </div>
                ) : null}
              </div>
            </div>
            <table className="preview-table">
              <thead>
                <tr>
                  <th>Наименование</th>
                  <th className="num">Кол-во</th>
                  <th className="num">Цена</th>
                  <th className="num">Сумма</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name || '—'}</td>
                    <td className="num">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="num">{formatMoney(item.price)}</td>
                    <td className="num">{formatMoney(item.quantity * item.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="preview-total-row">
              <strong>Итого:</strong>
              <strong className="num">{formatMoney(total)} ₽</strong>
            </div>
            <p className="preview-words">{rublesInWords(total)}</p>
            <p className="preview-note">
              Работы (услуги) выполнены полностью и в срок. Заказчик претензий по объёму, качеству и срокам не имеет.
            </p>
            {data.notes ? <p className="preview-note">{data.notes}</p> : null}
            <div className="preview-signatures">
              <div>Исполнитель: ________________ / {data.contractor.name || '—'}</div>
              <div>Заказчик: ________________ / {data.client.name || '—'}</div>
            </div>
          </section>
          </PreviewToggle>
        </aside>
      </div>

      <AnswerFacts
        block={{ ...pageAnswers['/akt/'], stepsTitle: pages.akt.howTo?.name, steps: pages.akt.howTo?.steps }}
      />
      <Faq page={pages.akt} />
      <Related current="/akt/" />

      {downloadConfirm.show ? (
        <DownloadWarning warnings={downloadWarnings} busy={busy} placement="mobile" onConfirm={() => {
                track('download-anyway-akt')
                downloadConfirm.confirmAnyway(download)
              }} />
      ) : null}
      <div className="mobile-action-bar no-print">
        <div>
          <div className="mobile-bar-label">Сумма по акту:</div>
          <div className="mobile-bar-total num">{formatMoney(total)} ₽</div>
        </div>
        <button type="button" className="btn" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
          <DownloadLabel busy={busy} short />
        </button>
      </div>
    </div>
  )
}
