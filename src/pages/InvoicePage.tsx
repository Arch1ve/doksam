import { Breadcrumbs } from '../components/Breadcrumbs'
import { useEffect, useMemo, useState } from 'react'
import { Faq } from '../components/Faq'
import { Field, SelectInput, TextArea, TextInput } from '../components/Fields'
import { LineItemsEditor } from '../components/LineItemsEditor'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney, itemsTotal } from '../lib/money'
import { buildSt00012Payload, canBuildPaymentQr } from '../lib/qr'
import { sampleInvoice } from '../lib/sample'
import { statusLabel } from '../lib/status'
import {
  consumeCounter,
  loadClients,
  loadDraft,
  loadProfile,
  peekCounter,
  saveDraft,
  saveLastInvoice,
  saveProfile,
  upsertClient,
} from '../lib/storage'
import type { Counterparty, InvoiceData, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptyItem, emptySeller } from '../lib/types'
import { accountHint, bikHint, innHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'

function blankInvoice(): InvoiceData {
  return {
    number: formatDocNumber('СЧ', peekCounter('invoice')),
    date: todayIso(),
    seller: { ...emptySeller(), ...loadProfile() },
    buyer: emptyCounterparty(),
    items: [emptyItem()],
    notes: '',
  }
}

export function InvoicePage() {
  usePageSeo(pages.schet)
  const [prefill] = useState(() => readPrefill())
  const [data, setData] = useState<InvoiceData>(() => {
    const base = loadDraft<InvoiceData>('invoiceDraft') ?? blankInvoice()
    if (!hasPrefill(prefill)) return base
    const first = base.items[0] ?? emptyItem()
    const updated = {
      ...first,
      name: prefill.service ?? first.name,
      ...(prefill.amount !== undefined ? { quantity: 1, price: prefill.amount } : {}),
    }
    // Сумма из калькулятора НПД должна стать итогом счёта, поэтому оставляем одну позицию.
    const items = prefill.amount !== undefined ? [updated] : [updated, ...base.items.slice(1)]
    return { ...base, items }
  })
  useEffect(() => {
    if (hasPrefill(prefill)) clearPrefillParams()
  }, [prefill])
  const [clients, setClients] = useState<Counterparty[]>(() => loadClients())
  const [busy, setBusy] = useState(false)
  const [qrUrl, setQrUrl] = useState('')
  const total = useMemo(() => itemsTotal(data.items), [data.items])
  const qrInput = {
    name: data.seller.name,
    personalAcc: data.seller.account,
    bankName: data.seller.bankName,
    bic: data.seller.bik,
    correspAcc: data.seller.corrAccount,
    payeeInn: data.seller.inn,
    amount: total,
    purpose: `Оплата по счёту № ${data.number} от ${formatDateRu(data.date)}`,
  }

  useEffect(() => {
    saveDraft('invoiceDraft', data)
    saveProfile(data.seller)
    saveLastInvoice(data)
  }, [data])

  useEffect(() => {
    let cancelled = false
    if (!canBuildPaymentQr(qrInput)) {
      setQrUrl('')
      return
    }
    import('qrcode').then((QRCode) =>
      QRCode.toDataURL(buildSt00012Payload(qrInput), { margin: 1, width: 240 }).then((url) => {
        if (!cancelled) setQrUrl(url)
      }),
    )
    return () => {
      cancelled = true
    }
  }, [data, total])

  const patchSeller = (patch: Partial<SellerProfile>) =>
    setData((current) => ({ ...current, seller: { ...current.seller, ...patch } }))
  const patchBuyer = (patch: Partial<Counterparty>) =>
    setData((current) => ({ ...current, buyer: { ...current.buyer, ...patch } }))

  const download = async () => {
    setBusy(true)
    try {
      const { saveInvoicePdf } = await import('../lib/pdf/documents')
      await saveInvoicePdf(data)
      consumeCounter('invoice')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Счёт на оплату' }]} />
      <h1>Счёт на оплату</h1>
      {hasPrefill(prefill) ? (
        <p className="notice prefill-note no-print">
          {prefill.amount !== undefined
            ? `Сумма ${formatMoney(prefill.amount)} ₽ подставлена в первую позицию. Проверьте наименование услуги и реквизиты.`
            : 'Наименование услуги подставлено в первую позицию. Укажите сумму и проверьте реквизиты.'}
        </p>
      ) : null}
      <p className="lead">
        Соберите счёт для заказчика: реквизиты самозанятого или ИП, позиции, сумма прописью и QR-код для
        банковского приложения. PDF скачивается сразу, без кабинета и без отправки данных.
      </p>
      <div className="workspace">
        <section className="panel no-print">
          <div className="toolbar">
            <button type="button" className="btn-secondary" onClick={() => setData(sampleInvoice(data.number))}>
              Заполнить пример
            </button>
            <button type="button" className="btn" onClick={download} disabled={busy}>
              {busy ? 'Готовим PDF…' : 'Скачать PDF'}
            </button>
            <button type="button" className="btn-ghost" onClick={() => window.print()}>
              Печать
            </button>
          </div>

          <h2>Счёт</h2>
          <div className="form-grid">
            <Field label="Номер">
              <TextInput value={data.number} onChange={(e) => setData({ ...data, number: e.target.value })} />
            </Field>
            <Field label="Дата">
              <TextInput type="date" value={data.date} onChange={(e) => setData({ ...data, date: e.target.value })} />
            </Field>
          </div>

          <h2>Мои реквизиты</h2>
          <div className="form-grid">
            <Field label="ФИО или наименование" span2>
              <TextInput value={data.seller.name} onChange={(e) => patchSeller({ name: e.target.value })} />
            </Field>
            <Field label="Статус">
              <SelectInput
                value={data.seller.status}
                onChange={(e) => patchSeller({ status: e.target.value as SellerProfile['status'] })}
              >
                <option value="self_employed">Самозанятый</option>
                <option value="ip">ИП</option>
                <option value="individual">Физлицо</option>
              </SelectInput>
            </Field>
            <Field label="ИНН" hint={innHint(data.seller.inn)}>
              <TextInput value={data.seller.inn} onChange={(e) => patchSeller({ inn: e.target.value })} />
            </Field>
            <Field label="Банк" span2>
              <TextInput value={data.seller.bankName} onChange={(e) => patchSeller({ bankName: e.target.value })} />
            </Field>
            <Field label="БИК" hint={bikHint(data.seller.bik)}>
              <TextInput value={data.seller.bik} onChange={(e) => patchSeller({ bik: e.target.value })} />
            </Field>
            <Field label="Расчётный счёт" hint={accountHint(data.seller.account, 'Расчётный счёт')}>
              <TextInput value={data.seller.account} onChange={(e) => patchSeller({ account: e.target.value })} />
            </Field>
            <Field label="Корр. счёт" hint={accountHint(data.seller.corrAccount, 'Корреспондентский счёт')} span2>
              <TextInput value={data.seller.corrAccount} onChange={(e) => patchSeller({ corrAccount: e.target.value })} />
            </Field>
            <Field label="Адрес" span2>
              <TextInput value={data.seller.address} onChange={(e) => patchSeller({ address: e.target.value })} />
            </Field>
            <Field label="Телефон">
              <TextInput value={data.seller.phone} onChange={(e) => patchSeller({ phone: e.target.value })} />
            </Field>
            <Field label="Эл. почта">
              <TextInput value={data.seller.email} onChange={(e) => patchSeller({ email: e.target.value })} />
            </Field>
          </div>

          <h2>Покупатель</h2>
          {clients.length > 0 ? (
            <Field label="Сохранённые контрагенты">
              <SelectInput
                defaultValue=""
                onChange={(e) => {
                  const client = clients.find((item) => item.id === e.target.value)
                  if (client) patchBuyer(client)
                }}
              >
                <option value="">Выберите контрагента</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
          ) : null}
          <div className="form-grid">
            <Field label="Наименование или ФИО" span2>
              <TextInput value={data.buyer.name} onChange={(e) => patchBuyer({ name: e.target.value })} />
            </Field>
            <Field label="ИНН" hint={innHint(data.buyer.inn)}>
              <TextInput value={data.buyer.inn} onChange={(e) => patchBuyer({ inn: e.target.value })} />
            </Field>
            <Field label="Адрес">
              <TextInput value={data.buyer.address} onChange={(e) => patchBuyer({ address: e.target.value })} />
            </Field>
          </div>
          <div className="toolbar">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setClients(upsertClient(data.buyer))}
              disabled={!data.buyer.name.trim()}
            >
              Сохранить контрагента
            </button>
          </div>

          <h2>Позиции</h2>
          <LineItemsEditor items={data.items} onChange={(items) => setData({ ...data, items })} />
          <Field label="Примечание" span2>
            <TextArea value={data.notes} onChange={(e) => setData({ ...data, notes: e.target.value })} />
          </Field>
          <p>
            <strong>Итого: {formatMoney(total)} ₽</strong>
            <br />
            {rublesInWords(total)}
          </p>
        </section>

        <aside className="preview-wrap">
          <article className="preview-sheet" id="document-preview">
            <h2>СЧЁТ НА ОПЛАТУ</h2>
            <p className="preview-meta">
              № {data.number} от {formatDateRu(data.date)}
            </p>
            <div className="preview-block">
              <strong>Исполнитель</strong>
              {data.seller.name || '—'}
              <br />
              {statusLabel(data.seller.status)}
              {data.seller.inn ? `, ИНН ${data.seller.inn}` : ''}
              <br />
              {data.seller.bankName}
              {data.seller.bik ? `, БИК ${data.seller.bik}` : ''}
              <br />
              {data.seller.account ? `р/с ${data.seller.account}` : ''}
              {data.seller.corrAccount ? `, к/с ${data.seller.corrAccount}` : ''}
            </div>
            <div className="preview-block">
              <strong>Плательщик</strong>
              {data.buyer.name || '—'}
              {data.buyer.inn ? `, ИНН ${data.buyer.inn}` : ''}
            </div>
            <table className="preview-table">
              <thead>
                <tr>
                  <th>Наименование</th>
                  <th>Кол-во</th>
                  <th>Цена</th>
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
                    <td>{formatMoney(item.price)}</td>
                    <td>{formatMoney(item.quantity * item.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="preview-total">Итого: {formatMoney(total)} ₽</p>
            <p>{rublesInWords(total)}</p>
            {qrUrl ? (
              <div className="qr-box">
                <img src={qrUrl} alt="QR-код для оплаты по ГОСТ ST00012" />
                <span>QR для оплаты по ГОСТ ST00012</span>
              </div>
            ) : (
              <p className="preview-meta">QR появится, когда будут заполнены банковские реквизиты.</p>
            )}
          </article>
        </aside>
      </div>
      <section className="faq no-print">
        <h2>Как выставить счёт самозанятому заказчику</h2>
        <p className="prose">
          Счёт нужен, чтобы заказчик сразу увидел сумму, назначение платежа и банковские реквизиты. Укажите
          статус плательщика НПД, если вы самозанятый: так проще объяснить, почему в документе нет НДС. После
          оплаты не забудьте сформировать чек в «Мой налог» и отправить его вместе со счётом или актом.
        </p>
        <p className="prose">
          QR-код собирается по ГОСТ ST00012. Банковское приложение читает имя получателя, счёт, БИК и сумму в
          копейках. Если какого-то обязательного поля нет, код не строится — лучше проверить реквизиты, чем
          отдать заказчику неполный платёж.
        </p>
      </section>
      <Faq page={pages.schet} />
      <Related current="/schet/" />
    </>
  )
}
