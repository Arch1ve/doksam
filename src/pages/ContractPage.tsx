import { Breadcrumbs } from '../components/Breadcrumbs'
import { useEffect, useState } from 'react'
import { Faq } from '../components/Faq'
import { Field, SelectInput, TextArea, TextInput } from '../components/Fields'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { sampleContract } from '../lib/sample'
import { statusLabel } from '../lib/status'
import { consumeCounter, loadDraft, loadProfile, peekCounter, saveDraft, saveProfile } from '../lib/storage'
import type { ContractData, Counterparty, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptySeller } from '../lib/types'
import { innHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'

function blankContract(): ContractData {
  return {
    number: formatDocNumber('ДГ', peekCounter('contract')),
    date: todayIso(),
    city: '',
    contractor: { ...emptySeller(), ...loadProfile() },
    client: emptyCounterparty(),
    subject: '',
    scope: '',
    startDate: todayIso(),
    endDate: todayIso(),
    price: 0,
    paymentTerms: '',
  }
}

export function ContractPage() {
  usePageSeo(pages.dogovor)
  const [prefill] = useState(() => readPrefill())
  const [data, setData] = useState<ContractData>(() => {
    const base = loadDraft<ContractData>('contractDraft') ?? blankContract()
    const subject = prefill.subject ?? prefill.service
    return {
      ...base,
      ...(subject ? { subject } : {}),
      ...(prefill.amount !== undefined ? { price: prefill.amount } : {}),
    }
  })
  useEffect(() => {
    if (hasPrefill(prefill)) clearPrefillParams()
  }, [prefill])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    saveDraft('contractDraft', data)
    saveProfile(data.contractor)
  }, [data])

  const patchContractor = (patch: Partial<SellerProfile>) =>
    setData((current) => ({ ...current, contractor: { ...current.contractor, ...patch } }))
  const patchClient = (patch: Partial<Counterparty>) =>
    setData((current) => ({ ...current, client: { ...current.client, ...patch } }))

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Договор с самозанятым' }]} />
      <h1>Договор оказания услуг с самозанятым</h1>
      <p className="lead">
        Соберите понятный договор: стороны, предмет, сроки, стоимость и порядок оплаты. Для самозанятого в
        тексте есть пункт о чеке из приложения «Мой налог».
      </p>
      <p className="notice">Шаблон носит справочный характер и не является юридической консультацией.</p>
      <div className="workspace" style={{ marginTop: 16 }}>
        <section className="panel no-print">
          <div className="toolbar">
            <button type="button" className="btn-secondary" onClick={() => setData(sampleContract(data.number))}>
              Заполнить пример
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try {
                  const { saveContractPdf } = await import('../lib/pdf/documents')
                  await saveContractPdf(data)
                  consumeCounter('contract')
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
            <Field label="Исполнитель" span2>
              <TextInput value={data.contractor.name} onChange={(e) => patchContractor({ name: e.target.value })} />
            </Field>
            <Field label="Статус исполнителя">
              <SelectInput
                value={data.contractor.status}
                onChange={(e) => patchContractor({ status: e.target.value as SellerProfile['status'] })}
              >
                <option value="self_employed">Самозанятый</option>
                <option value="ip">ИП</option>
                <option value="individual">Физлицо</option>
              </SelectInput>
            </Field>
            <Field label="ИНН исполнителя" hint={innHint(data.contractor.inn)}>
              <TextInput value={data.contractor.inn} onChange={(e) => patchContractor({ inn: e.target.value })} />
            </Field>
            <Field label="Заказчик" span2>
              <TextInput value={data.client.name} onChange={(e) => patchClient({ name: e.target.value })} />
            </Field>
            <Field label="ИНН заказчика" hint={innHint(data.client.inn)}>
              <TextInput value={data.client.inn} onChange={(e) => patchClient({ inn: e.target.value })} />
            </Field>
            <Field label="Предмет договора" span2>
              <TextInput value={data.subject} onChange={(e) => setData({ ...data, subject: e.target.value })} />
            </Field>
            <Field label="Содержание услуг" span2>
              <TextArea value={data.scope} onChange={(e) => setData({ ...data, scope: e.target.value })} />
            </Field>
            <Field label="Начало">
              <TextInput type="date" value={data.startDate} onChange={(e) => setData({ ...data, startDate: e.target.value })} />
            </Field>
            <Field label="Окончание">
              <TextInput type="date" value={data.endDate} onChange={(e) => setData({ ...data, endDate: e.target.value })} />
            </Field>
            <Field label="Стоимость, ₽">
              <TextInput
                type="number"
                min="0"
                step="0.01"
                value={data.price}
                onChange={(e) => setData({ ...data, price: Number(e.target.value) })}
              />
            </Field>
            <Field label="Порядок расчётов" span2>
              <TextArea value={data.paymentTerms} onChange={(e) => setData({ ...data, paymentTerms: e.target.value })} />
            </Field>
          </div>
        </section>
        <aside className="preview-wrap">
          <article className="preview-sheet">
            <h2>ДОГОВОР ОКАЗАНИЯ УСЛУГ</h2>
            <p className="preview-meta">
              № {data.number} от {formatDateRu(data.date)}
              {data.city ? ` · ${data.city}` : ''}
            </p>
            <p>
              {data.contractor.name || 'Исполнитель'}, {statusLabel(data.contractor.status)}, и{' '}
              {data.client.name || 'Заказчик'} договорились об оказании услуг: {data.subject || '—'}.
            </p>
            <p>{data.scope || 'Содержание услуг будет уточнено сторонами.'}</p>
            <p>
              Срок: {formatDateRu(data.startDate)} — {formatDateRu(data.endDate)}. Стоимость:{' '}
              {formatMoney(data.price)} ₽ ({rublesInWords(data.price)}).
            </p>
            <p>{data.paymentTerms || 'Порядок расчётов согласуется сторонами.'}</p>
            {data.contractor.status === 'self_employed' ? (
              <p>Исполнитель применяет НПД и после оплаты выдаёт чек из приложения «Мой налог».</p>
            ) : null}
            <p className="preview-meta">Шаблон носит справочный характер и не является юридической консультацией.</p>
            <div className="sign-row">
              <span>Исполнитель ________</span>
              <span>Заказчик ________</span>
            </div>
          </article>
        </aside>
      </div>
      <Faq page={pages.dogovor} />
      <Related current="/dogovor/" />
    </>
  )
}
