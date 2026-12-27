import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Faq } from '../components/Faq'
import { Field, SelectInput, TextArea, TextInput } from '../components/Fields'
import { DownloadWarning, useDownloadConfirm } from '../components/DownloadWarning'
import { LineItemsEditor } from '../components/LineItemsEditor'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney, itemsTotal } from '../lib/money'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'
import { buildSt00012Payload, canBuildPaymentQr } from '../lib/qr'
import { sampleInvoice } from '../lib/sample'
import { statusLabel } from '../lib/status'
import {
  consumeCounter,
  loadClients,
  loadDraft,
  loadProfile,
  peekCounter,
  removeClient,
  saveDraft,
  saveLastInvoice,
  saveProfile,
  upsertClient,
} from '../lib/storage'
import type { Counterparty, InvoiceData, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptyItem, emptySeller } from '../lib/types'
import { invoiceDownloadWarnings } from '../lib/documentWarnings'
import { accountHint, bikHint, corrAccountHint, emailHint, innHint, phoneHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'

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
    const items = prefill.amount !== undefined ? [updated] : [updated, ...base.items.slice(1)]
    return { ...base, items }
  })
  useEffect(() => {
    if (hasPrefill(prefill)) clearPrefillParams()
  }, [prefill])
  const [clients, setClients] = useState<Counterparty[]>(() => loadClients())
  const [busy, setBusy] = useState(false)
  const [qrUrl, setQrUrl] = useState('')
  const [savedNotice, setSavedNotice] = useState(false)
  const downloadWarnings = invoiceDownloadWarnings(data)
  const downloadConfirm = useDownloadConfirm(downloadWarnings)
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
  const qrReady = canBuildPaymentQr(qrInput)

  useEffect(() => {
    saveDraft('invoiceDraft', data)
    saveLastInvoice(data)
  }, [data])

  useEffect(() => {
    let cancelled = false
    if (!qrReady) {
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
  }, [data, total, qrReady])

  const patchSeller = (patch: Partial<SellerProfile>) =>
    setData((current) => {
      const nextSeller = { ...current.seller, ...patch }
      saveProfile(nextSeller)
      return { ...current, seller: nextSeller }
    })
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
    <div className="has-mobile-bar">
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Счёт на оплату' }]} />
      <div className="tool-header">
        <div>
          <h1>Счёт на оплату</h1>
          <p className="lead">
            Реквизиты самозанятого или ИП, позиции, сумма прописью и платёжный QR-код по ГОСТ ST00012. PDF
            собирается мгновенно в браузере.
          </p>
        </div>
        <div className="tool-header-actions no-print">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              const sample = sampleInvoice(data.number)
              saveProfile(sample.seller)
              setData(sample)
            }}
          >
            Заполнить примером
          </button>
          <span className="saved-indicator" title="Черновик и ваши реквизиты сохраняются только в этом браузере">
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
              <h2>Номер и дата счёта</h2>
            </div>
            <div className="form-grid">
              <Field label="Номер счёта">
                <TextInput
                  value={data.number}
                  onChange={(e) => setData({ ...data, number: e.target.value })}
                />
              </Field>
              <Field label="Дата">
                <TextInput
                  type="date"
                  value={data.date}
                  onChange={(e) => setData({ ...data, date: e.target.value })}
                />
              </Field>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">2</span>
              <h2>Ваши реквизиты</h2>
            </div>
            <div className="form-grid">
              <Field label="ФИО или наименование" span2>
                <TextInput
                  value={data.seller.name}
                  onChange={(e) => patchSeller({ name: e.target.value })}
                  placeholder="Фамилия Имя Отчество"
                />
              </Field>
              <Field label="Статус">
                <SelectInput
                  value={data.seller.status}
                  onChange={(e) => patchSeller({ status: e.target.value as SellerProfile['status'] })}
                >
                  <option value="self_employed">Самозанятый (НПД)</option>
                  <option value="ip">ИП (без НДС)</option>
                  <option value="individual">Физлицо</option>
                </SelectInput>
              </Field>
              <Field label="ИНН" hint={innHint(data.seller.inn)}>
                <TextInput
                  value={data.seller.inn}
                  onChange={(e) => patchSeller({ inn: e.target.value })}
                  placeholder="10 или 12 цифр"
                />
              </Field>
              <Field label="Банк" span2>
                <TextInput
                  value={data.seller.bankName}
                  onChange={(e) => patchSeller({ bankName: e.target.value })}
                  placeholder="Наименование банка"
                />
              </Field>
              <Field label="БИК" hint={bikHint(data.seller.bik)}>
                <TextInput
                  value={data.seller.bik}
                  onChange={(e) => patchSeller({ bik: e.target.value })}
                  placeholder="9 цифр"
                />
              </Field>
              <Field label="Расчётный счёт" hint={accountHint(data.seller.account, 'Расчётный счёт', data.seller.bik)}>
                <TextInput
                  value={data.seller.account}
                  onChange={(e) => patchSeller({ account: e.target.value })}
                  placeholder="20 цифр"
                />
              </Field>
              <Field label="Корр. счёт" span2 hint={corrAccountHint(data.seller.corrAccount, data.seller.bik)}>
                <TextInput
                  value={data.seller.corrAccount}
                  onChange={(e) => patchSeller({ corrAccount: e.target.value })}
                  placeholder="20 цифр"
                />
              </Field>
              <Field label="Адрес или город" span2>
                <TextInput
                  value={data.seller.address}
                  onChange={(e) => patchSeller({ address: e.target.value })}
                  placeholder="Город"
                />
              </Field>
              <Field label="Телефон" hint={phoneHint(data.seller.phone)}>
                <TextInput
                  value={data.seller.phone}
                  onChange={(e) => patchSeller({ phone: e.target.value })}
                  placeholder="+7 (000) 000-00-00"
                />
              </Field>
              <Field label="Эл. почта" hint={emailHint(data.seller.email)}>
                <TextInput
                  value={data.seller.email}
                  onChange={(e) => patchSeller({ email: e.target.value })}
                  placeholder="name@example.com"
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
              {clients.length ? (
                <Field label="Выбрать сохранённого контрагента" span2>
                  <SelectInput
                    value={data.buyer.id}
                    onChange={(e) => {
                      if (!e.target.value) {
                        setData({ ...data, buyer: emptyCounterparty() })
                        return
                      }
                      const found = clients.find((item) => item.id === e.target.value)
                      if (found) setData({ ...data, buyer: found })
                    }}
                  >
                    <option value="">Новый заказчик</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </SelectInput>
                </Field>
              ) : null}
              <Field label="Наименование или ФИО" span2>
                <TextInput
                  value={data.buyer.name}
                  onChange={(e) => patchBuyer({ name: e.target.value })}
                  placeholder="Название организации или ФИО"
                />
              </Field>
              <Field label="ИНН" hint={innHint(data.buyer.inn)}>
                <TextInput
                  value={data.buyer.inn}
                  onChange={(e) => patchBuyer({ inn: e.target.value })}
                  placeholder="10 или 12 цифр"
                />
              </Field>
              <Field label="Адрес">
                <TextInput
                  value={data.buyer.address}
                  onChange={(e) => patchBuyer({ address: e.target.value })}
                  placeholder="Город, улица, дом"
                />
              </Field>
              <div className="field span-2 field-inline-action">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => {
                    if (!data.buyer.name.trim()) return
                    const nextClients = upsertClient(data.buyer)
                    const saved = nextClients.find((item) => item.name.trim() === data.buyer.name.trim())
                    setClients(nextClients)
                    if (saved) setData((current) => ({ ...current, buyer: saved }))
                    setSavedNotice(true)
                    setTimeout(() => setSavedNotice(false), 2000)
                  }}
                >
                  Сохранить контрагента в список
                </button>
                {data.buyer.id && clients.some((c) => c.id === data.buyer.id) ? (
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => {
                      const nextClients = removeClient(data.buyer.id)
                      setClients(nextClients)
                      setData((current) => ({ ...current, buyer: { ...current.buyer, id: '' } }))
                    }}
                  >
                    Удалить из списка
                  </button>
                ) : null}
                {savedNotice ? <span className="status-pill status-pill-ok">Сохранено</span> : null}
              </div>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">4</span>
              <h2>Услуги и сумма</h2>
            </div>
            <LineItemsEditor items={data.items} onChange={(items) => setData({ ...data, items })} />
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">5</span>
              <h2>Дополнительно</h2>
            </div>
            <Field label="Примечание к счёту">
              <TextArea
                rows={3}
                value={data.notes}
                onChange={(e) => setData({ ...data, notes: e.target.value })}
                placeholder="Условия оплаты или комментарий к счёту"
              />
            </Field>
          </section>
        </div>

        <aside className="preview-sticky">
          <div className="summary-card no-print">
            <div className="summary-top">
              <div>
                <div className="summary-label">Итого по счёту</div>
                <div className="summary-amount num">{formatMoney(total)} ₽</div>
              </div>
              <span className={qrReady ? 'status-pill status-pill-ok' : 'status-pill status-pill-muted'}>
                {qrReady ? 'QR ГОСТ готов' : 'Нет реквизитов для QR'}
              </span>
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
            <Link className="summary-next-link" to="/akt/?from=schet">
              Создать акт по этому счёту →
            </Link>
          </div>

          <section className="preview-sheet" aria-label="Предпросмотр счёта">
            <div className="preview-sheet-head">
              <div>
                <h3>СЧЁТ НА ОПЛАТУ</h3>
                <p className="preview-meta">
                  № {data.number} от {formatDateRu(data.date)}
                </p>
              </div>
              <span className="preview-tax-tag">Без НДС</span>
            </div>
            <div className="preview-parties">
              <div className="preview-block">
                <strong>Исполнитель</strong>
                <div>{data.seller.name || '—'}</div>
                <div className="preview-muted">
                  {[
                    data.seller.inn && `ИНН ${data.seller.inn}`,
                    statusLabel(data.seller.status),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                {data.seller.bankName || data.seller.account ? (
                  <div className="preview-muted">
                    {[
                      data.seller.bankName,
                      data.seller.bik && `БИК ${data.seller.bik}`,
                      data.seller.account && `р/с ${data.seller.account}`,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </div>
                ) : null}
              </div>
              <div className="preview-block">
                <strong>Плательщик</strong>
                <div>{data.buyer.name || '—'}</div>
                {data.buyer.inn || data.buyer.address ? (
                  <div className="preview-muted">
                    {[data.buyer.inn && `ИНН ${data.buyer.inn}`, data.buyer.address]
                      .filter(Boolean)
                      .join(' · ')}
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
            {data.notes ? <p className="preview-note">{data.notes}</p> : null}
            <div className="qr-box">
              {qrUrl ? (
                <>
                  <img src={qrUrl} alt="QR-код для оплаты по ГОСТ ST00012" />
                  <p>Оплата по ГОСТ ST00012: отсканируйте в банковском приложении</p>
                </>
              ) : (
                <p>QR-код ГОСТ ST00012 появится автоматически после заполнения ФИО, банка, БИК и счёта.</p>
              )}
            </div>
          </section>
        </aside>
      </div>

      <section className="panel prose-card no-print">
        <div className="prose-inner">
          <h2>Как выставить счёт самозанятому заказчику</h2>
          <p>
            Счёт нужен, чтобы заказчик сразу увидел сумму, назначение платежа и банковские реквизиты. Укажите
            статус плательщика НПД, если вы самозанятый: так проще объяснить бухгалтерии, почему в документе нет
            НДС. После оплаты не забудьте сформировать чек в «Мой налог» и отправить его заказчику.
          </p>
          <p>
            QR-код собирается по ГОСТ Р 56042-2014 (ST00012). Банковское приложение читает имя получателя, счёт,
            БИК и сумму в копейках. Если какого-то обязательного поля нет, код не строится — лучше проверить
            реквизиты, чем отдать заказчику неполный платёж.
          </p>
        </div>
      </section>

      <Faq page={pages.schet} />
      <Related current="/schet/" />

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
          <div className="mobile-bar-label">Итого</div>
          <div className="mobile-bar-total num">{formatMoney(total)} ₽</div>
        </div>
        <button type="button" className="btn" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
          {busy ? 'Собираю...' : 'Скачать PDF'}
        </button>
      </div>
    </div>
  )
}
