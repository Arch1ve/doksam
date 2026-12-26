import { Breadcrumbs } from '../components/Breadcrumbs'
import { useEffect, useMemo, useState } from 'react'
import { Faq } from '../components/Faq'
import { Field, SelectInput, TextArea, TextInput } from '../components/Fields'
import { LineItemsEditor } from '../components/LineItemsEditor'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney, itemsTotal } from '../lib/money'
import { invoiceToAct } from '../lib/sample'
import { statusLabel } from '../lib/status'
import {
  consumeCounter,
  loadDraft,
  loadLastInvoice,
  loadProfile,
  peekCounter,
  saveDraft,
  saveProfile,
} from '../lib/storage'
import type { ActData, Counterparty, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptyItem, emptySeller } from '../lib/types'
import { innHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'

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

export function ActPage() {
  usePageSeo(pages.akt)
  const [prefill] = useState(() => readPrefill())
  const [data, setData] = useState<ActData>(() => {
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
  }, [prefill])
  const [busy, setBusy] = useState(false)
  const lastInvoice = loadLastInvoice()
  const total = useMemo(() => itemsTotal(data.items), [data.items])

  useEffect(() => {
    saveDraft('actDraft', data)
    saveProfile(data.contractor)
  }, [data])

  const patchContractor = (patch: Partial<SellerProfile>) =>
    setData((current) => ({ ...current, contractor: { ...current.contractor, ...patch } }))
  const patchClient = (patch: Partial<Counterparty>) =>
    setData((current) => ({ ...current, client: { ...current.client, ...patch } }))

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Акт выполненных работ' }]} />
      <h1>Акт выполненных работ</h1>
      <p className="lead">
        Акт фиксирует, что работы или услуги выполнены и приняты. Можно заполнить его вручную или перенести
        стороны и позиции из последнего счёта, сохранённого в этом браузере.
      </p>
      <div className="workspace">
        <section className="panel no-print">
          <div className="toolbar">
            {lastInvoice ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setData(invoiceToAct(lastInvoice, data.number))}
              >
                Заполнить из последнего счёта
              </button>
            ) : null}
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  const { saveActPdf } = await import('../lib/pdf/documents')
                  await saveActPdf(data)
                  consumeCounter('act')
                } finally {
                  setBusy(false)
                }
              }}
            >
              {busy ? 'Готовим PDF…' : 'Скачать PDF'}
            </button>
            <button type="button" className="btn-ghost" onClick={() => window.print()}>
              Печать
            </button>
          </div>
          <div className="form-grid">
            <Field label="Номер">
              <TextInput value={data.number} onChange={(e) => setData({ ...data, number: e.target.value })} />
            </Field>
            <Field label="Дата">
              <TextInput type="date" value={data.date} onChange={(e) => setData({ ...data, date: e.target.value })} />
            </Field>
            <Field label="Город" span2>
              <TextInput value={data.city} onChange={(e) => setData({ ...data, city: e.target.value })} />
            </Field>
          </div>
          <h2>Исполнитель</h2>
          <div className="form-grid">
            <Field label="ФИО или наименование" span2>
              <TextInput value={data.contractor.name} onChange={(e) => patchContractor({ name: e.target.value })} />
            </Field>
            <Field label="Статус">
              <SelectInput
                value={data.contractor.status}
                onChange={(e) => patchContractor({ status: e.target.value as SellerProfile['status'] })}
              >
                <option value="self_employed">Самозанятый</option>
                <option value="ip">ИП</option>
                <option value="individual">Физлицо</option>
              </SelectInput>
            </Field>
            <Field label="ИНН" hint={innHint(data.contractor.inn)}>
              <TextInput value={data.contractor.inn} onChange={(e) => patchContractor({ inn: e.target.value })} />
            </Field>
          </div>
          <h2>Заказчик</h2>
          <div className="form-grid">
            <Field label="Наименование или ФИО" span2>
              <TextInput value={data.client.name} onChange={(e) => patchClient({ name: e.target.value })} />
            </Field>
            <Field label="ИНН" hint={innHint(data.client.inn)}>
              <TextInput value={data.client.inn} onChange={(e) => patchClient({ inn: e.target.value })} />
            </Field>
          </div>
          <h2>Работы и услуги</h2>
          <LineItemsEditor items={data.items} onChange={(items) => setData({ ...data, items })} />
          <Field label="Примечание">
            <TextArea value={data.notes} onChange={(e) => setData({ ...data, notes: e.target.value })} />
          </Field>
        </section>
        <aside className="preview-wrap">
          <article className="preview-sheet">
            <h2>АКТ ВЫПОЛНЕННЫХ РАБОТ</h2>
            <p className="preview-meta">
              № {data.number} от {formatDateRu(data.date)}
              {data.city ? ` · ${data.city}` : ''}
            </p>
            <p>
              Исполнитель: {data.contractor.name || '—'}, {statusLabel(data.contractor.status)}
              {data.contractor.inn ? `, ИНН ${data.contractor.inn}` : ''}.
            </p>
            <p>
              Заказчик: {data.client.name || '—'}
              {data.client.inn ? `, ИНН ${data.client.inn}` : ''}.
            </p>
            <table className="preview-table">
              <thead>
                <tr>
                  <th>Наименование</th>
                  <th>Кол-во</th>
                  <th>Сумма</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name || '—'}</td>
                    <td>
                      {item.quantity} {item.unit}
                    </td>
                    <td>{formatMoney(item.quantity * item.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="preview-total">Итого: {formatMoney(total)} ₽</p>
            <p>{rublesInWords(total)}</p>
            <p>Работы выполнены полностью. Заказчик претензий не имеет.</p>
            <div className="sign-row">
              <span>Исполнитель ________</span>
              <span>Заказчик ________</span>
            </div>
          </article>
        </aside>
      </div>
      <section className="faq no-print">
        <h2>Зачем самозанятому акт</h2>
        <p className="prose">
          Акт закрывает работу: заказчик подтверждает объём и сумму, а исполнитель получает понятный след для
          учёта. Если вы уже выставили счёт, не набирайте позиции второй раз — перенесите их одной кнопкой и
          поправьте только то, что изменилось по факту.
        </p>
      </section>
      <Faq page={pages.akt} />
      <Related current="/akt/" />
    </>
  )
}
