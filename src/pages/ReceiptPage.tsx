import { Breadcrumbs } from '../components/Breadcrumbs'
import { useEffect, useState } from 'react'
import { Faq } from '../components/Faq'
import { Field, SelectInput, TextArea, TextInput } from '../components/Fields'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { sampleReceipt } from '../lib/sample'
import { statusLabel } from '../lib/status'
import { consumeCounter, loadDraft, loadProfile, peekCounter, saveDraft, saveProfile } from '../lib/storage'
import type { ReceiptData, SellerProfile } from '../lib/types'
import { emptySeller } from '../lib/types'
import { innHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'

function blankReceipt(): ReceiptData {
  return {
    number: formatDocNumber('РС', peekCounter('receipt')),
    date: todayIso(),
    city: '',
    receiver: { ...emptySeller(), ...loadProfile() },
    payerName: '',
    payerPassport: '',
    amount: 0,
    purpose: '',
  }
}

export function ReceiptPage() {
  usePageSeo(pages.raspiska)
  const [prefill] = useState(() => readPrefill())
  const [data, setData] = useState<ReceiptData>(() => {
    const base = loadDraft<ReceiptData>('receiptDraft') ?? blankReceipt()
    return {
      ...base,
      ...(prefill.service ? { purpose: prefill.service } : {}),
      ...(prefill.amount !== undefined ? { amount: prefill.amount } : {}),
    }
  })
  useEffect(() => {
    if (hasPrefill(prefill)) clearPrefillParams()
  }, [prefill])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    saveDraft('receiptDraft', data)
    saveProfile(data.receiver)
  }, [data])

  const patchReceiver = (patch: Partial<SellerProfile>) =>
    setData((current) => ({ ...current, receiver: { ...current.receiver, ...patch } }))

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Расписка' }]} />
      <h1>Расписка о получении денежных средств</h1>
      <p className="lead">
        Расписка подтверждает, что деньги уже переданы. Укажите стороны, сумму прописью, назначение платежа,
        дату и город — PDF будет готов сразу.
      </p>
      <div className="workspace">
        <section className="panel no-print">
          <div className="toolbar">
            <button type="button" className="btn-secondary" onClick={() => setData(sampleReceipt(data.number))}>
              Заполнить пример
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  const { saveReceiptPdf } = await import('../lib/pdf/documents')
                  await saveReceiptPdf(data)
                  consumeCounter('receipt')
                } finally {
                  setBusy(false)
                }
              }}
            >
              {busy ? 'Готовим PDF…' : 'Скачать PDF'}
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
            <Field label="Получатель" span2>
              <TextInput value={data.receiver.name} onChange={(e) => patchReceiver({ name: e.target.value })} />
            </Field>
            <Field label="Статус получателя">
              <SelectInput
                value={data.receiver.status}
                onChange={(e) => patchReceiver({ status: e.target.value as SellerProfile['status'] })}
              >
                <option value="self_employed">Самозанятый</option>
                <option value="ip">ИП</option>
                <option value="individual">Физлицо</option>
              </SelectInput>
            </Field>
            <Field label="ИНН получателя" hint={innHint(data.receiver.inn)}>
              <TextInput value={data.receiver.inn} onChange={(e) => patchReceiver({ inn: e.target.value })} />
            </Field>
            <Field label="Плательщик" span2>
              <TextInput value={data.payerName} onChange={(e) => setData({ ...data, payerName: e.target.value })} />
            </Field>
            <Field label="Паспорт плательщика, если нужен" span2>
              <TextInput
                value={data.payerPassport}
                onChange={(e) => setData({ ...data, payerPassport: e.target.value })}
                placeholder="Серия и номер, необязательно"
              />
            </Field>
            <Field label="Сумма, ₽">
              <TextInput
                type="number"
                min="0"
                step="0.01"
                value={data.amount}
                onChange={(e) => setData({ ...data, amount: Number(e.target.value) })}
              />
            </Field>
            <Field label="Назначение платежа" span2>
              <TextArea value={data.purpose} onChange={(e) => setData({ ...data, purpose: e.target.value })} />
            </Field>
          </div>
        </section>
        <aside className="preview-wrap">
          <article className="preview-sheet">
            <h2>РАСПИСКА</h2>
            <p className="preview-meta">
              № {data.number} от {formatDateRu(data.date)}
              {data.city ? ` · ${data.city}` : ''}
            </p>
            <p>
              Я, {data.receiver.name || '—'}, {statusLabel(data.receiver.status)}, получил(а) от{' '}
              {data.payerName || '—'}
              {data.payerPassport ? `, паспорт ${data.payerPassport}` : ''} сумму {formatMoney(data.amount)} ₽ (
              {rublesInWords(data.amount)}).
            </p>
            <p>Назначение: {data.purpose || '—'}.</p>
            <div className="sign-row">
              <span>Получатель ________</span>
              <span>Плательщик ________</span>
            </div>
          </article>
        </aside>
      </div>
      <Faq page={pages.raspiska} />
      <Related current="/raspiska/" />
    </>
  )
}
