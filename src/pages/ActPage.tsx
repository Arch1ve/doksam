import { useEffect, useMemo, useState } from 'react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { DownloadWarning, useDownloadConfirm } from '../components/DownloadWarning'
import { Faq } from '../components/Faq'
import { Field, SelectInput, TextArea, TextInput } from '../components/Fields'
import { LineItemsEditor } from '../components/LineItemsEditor'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { actDownloadWarnings } from '../lib/documentWarnings'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney, itemsTotal } from '../lib/money'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'
import { invoiceToAct, sampleInvoice } from '../lib/sample'
import { statusLabel } from '../lib/status'
import {
  consumeCounter,
  loadDraft,
  loadLastInvoice,
  loadProfile,
  peekCounter,
  saveDraft,
  mergeProfile,
} from '../lib/storage'
import type { ActData, Counterparty, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptyItem, emptySeller } from '../lib/types'
import { innHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'

function blankAct(): ActData {
  return {
    number: formatDocNumber('АКТ', peekCounter('act')),
    date: todayIso(),
    city: '',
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
  const [prefill] = useState(() => readPrefill())
  const [fromInvoice] = useState(() => readFromInvoiceFlag())
  const [data, setData] = useState<ActData>(() => {
    if (fromInvoice) {
      const last = loadLastInvoice()
      if (last) {
        return invoiceToAct(last, formatDocNumber('АКТ', peekCounter('act')))
      }
    }
    const base = loadDraft<ActData>('actDraft') ?? blankAct()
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
    if (fromInvoice) clearFromInvoiceFlag()
  }, [prefill, fromInvoice])
  const [busy, setBusy] = useState(false)
  const downloadWarnings = actDownloadWarnings(data)
  const downloadConfirm = useDownloadConfirm(downloadWarnings)
  const lastInvoice = loadLastInvoice()
  const total = useMemo(() => itemsTotal(data.items), [data.items])

  useEffect(() => {
    saveDraft('actDraft', data)
  }, [data])

  const patchContractor = (patch: Partial<SellerProfile>) => {
    mergeProfile(patch)
    setData((current) => ({ ...current, contractor: { ...current.contractor, ...patch } }))
  }
  const patchClient = (patch: Partial<Counterparty>) =>
    setData((current) => ({ ...current, client: { ...current.client, ...patch } }))

  const download = async () => {
    setBusy(true)
    try {
      const { saveActPdf } = await import('../lib/pdf/documents')
      await saveActPdf(data)
      consumeCounter('act')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="has-mobile-bar">
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Акт выполненных работ' }]} />
      <div className="tool-header">
        <div>
          <h1>Акт выполненных работ</h1>
          <p className="lead">
            Фиксирует, что услуги выполнены и приняты без претензий. Заполните вручную или перенесите данные из
            последнего счёта в 1 клик.
          </p>
        </div>
        <div className="tool-header-actions no-print">
          {lastInvoice ? (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setData(invoiceToAct(lastInvoice, data.number))}
            >
              Из последнего счёта
            </button>
          ) : null}
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setData(invoiceToAct(sampleInvoice('СЧ-0014'), data.number))}
          >
            Заполнить примером
          </button>
          <span className="saved-indicator">
            <span className="saved-dot" aria-hidden="true" />
            Сохранено локально
          </span>
        </div>
      </div>

      <div className="workspace">
        <div className="form-stack no-print">
          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">1</span>
              <h2>Номер, дата и город</h2>
            </div>
            <div className="form-grid">
              <Field label="Номер акта">
                <TextInput value={data.number} onChange={(e) => setData({ ...data, number: e.target.value })} />
              </Field>
              <Field label="Дата">
                <TextInput type="date" value={data.date} onChange={(e) => setData({ ...data, date: e.target.value })} />
              </Field>
              <Field label="Город" span2>
                <TextInput
                  value={data.city}
                  onChange={(e) => setData({ ...data, city: e.target.value })}
                  placeholder="Город"
                />
              </Field>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">2</span>
              <h2>Исполнитель</h2>
            </div>
            <div className="form-grid">
              <Field label="ФИО или наименование" span2>
                <TextInput
                  value={data.contractor.name}
                  onChange={(e) => patchContractor({ name: e.target.value })}
                  placeholder="Фамилия Имя Отчество"
                />
              </Field>
              <Field label="Статус">
                <SelectInput
                  value={data.contractor.status}
                  onChange={(e) => patchContractor({ status: e.target.value as SellerProfile['status'] })}
                >
                  <option value="self_employed">Самозанятый (НПД)</option>
                  <option value="ip">ИП (без НДС)</option>
                  <option value="individual">Физлицо</option>
                </SelectInput>
              </Field>
              <Field label="ИНН" hint={innHint(data.contractor.inn)}>
                <TextInput
                  value={data.contractor.inn}
                  onChange={(e) => patchContractor({ inn: e.target.value })}
                  placeholder="10 или 12 цифр"
                />
              </Field>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">3</span>
              <h2>Заказчик</h2>
            </div>
            <div className="form-grid">
              <Field label="Наименование или ФИО" span2>
                <TextInput
                  value={data.client.name}
                  onChange={(e) => patchClient({ name: e.target.value })}
                  placeholder="Название организации или ФИО"
                />
              </Field>
              <Field label="ИНН" hint={innHint(data.client.inn)}>
                <TextInput
                  value={data.client.inn}
                  onChange={(e) => patchClient({ inn: e.target.value })}
                  placeholder="10 или 12 цифр"
                />
              </Field>
              <Field label="Адрес">
                <TextInput
                  value={data.client.address}
                  onChange={(e) => patchClient({ address: e.target.value })}
                  placeholder="Город, улица, дом"
                />
              </Field>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">4</span>
              <h2>Выполненные работы и услуги</h2>
            </div>
            <LineItemsEditor items={data.items} onChange={(items) => setData({ ...data, items })} />
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">5</span>
              <h2>Примечание</h2>
            </div>
            <Field label="Дополнительные условия">
              <TextArea
                rows={3}
                value={data.notes}
                onChange={(e) => setData({ ...data, notes: e.target.value })}
                placeholder="Комментарий или особые отметки к акту"
              />
            </Field>
          </section>
        </div>

        <aside className="preview-sticky">
          <div className="summary-card no-print">
            <div className="summary-top">
              <div>
                <div className="summary-label">Сумма по акту</div>
                <div className="summary-amount num">{formatMoney(total)} ₽</div>
              </div>
              <span className="status-pill status-pill-ok">Без НДС</span>
            </div>
            <div className="summary-words">{rublesInWords(total)}</div>
            {downloadConfirm.show ? (
              <DownloadWarning
                warnings={downloadWarnings}
                busy={busy}
                placement="summary"
                onConfirm={() => downloadConfirm.confirmAnyway(download)}
              />
            ) : null}
            <div className="summary-actions">
              <button type="button" className="btn btn-lg btn-full" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
                {busy ? 'Собираю PDF...' : 'Скачать PDF'}
              </button>
              <button type="button" className="btn-ghost" onClick={() => window.print()}>
                Печать
              </button>
            </div>
          </div>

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
                  {[data.contractor.inn && `ИНН ${data.contractor.inn}`, statusLabel(data.contractor.status)]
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
        </aside>
      </div>

      <Faq page={pages.akt} />
      <Related current="/akt/" />

      {downloadConfirm.show ? (
        <DownloadWarning
          warnings={downloadWarnings}
          busy={busy}
          placement="mobile"
          onConfirm={() => downloadConfirm.confirmAnyway(download)}
        />
      ) : null}
      <div className="mobile-action-bar no-print">
        <div>
          <div className="mobile-bar-label">Сумма по акту</div>
          <div className="mobile-bar-total num">{formatMoney(total)} ₽</div>
        </div>
        <button type="button" className="btn" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
          {busy ? 'Собираю...' : 'Скачать PDF'}
        </button>
      </div>
    </div>
  )
}
