import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Faq } from '../components/Faq'
import { Field, TextArea, TextInput } from '../components/Fields'
import { DownloadWarning, useDownloadConfirm } from '../components/DownloadWarning'
import { DownloadLabel, ClientFields, DocMeta, MyDetails, PreviewToggle, Step, ToolHeader } from '../components/Generator'
import { LineItemsEditor } from '../components/LineItemsEditor'
import { Related } from '../components/Related'
import { AnswerFacts } from '../components/AnswerBlock'
import { pageAnswers } from '../content/answers'
import { useClients } from '../hooks/useClients'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney, itemsTotal } from '../lib/money'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'
import { actForInvoice, hasInvoiceContent, isProfileReady, nonBreakingPhone, paymentSummaryLine, resolvePaymentMethod, withSavedProfile } from '../lib/profile'
import { buildSt00012Payload, canBuildPaymentQr } from '../lib/qr'
import { sampleInvoice } from '../lib/sample'
import { statusLabel } from '../lib/status'
import { consumeCounter, loadDraft, loadProfile, peekCounter, saveDraft, saveLastInvoice, saveProfile } from '../lib/storage'
import type { ActData, InvoiceData, PaymentMethod, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptyItem, emptySeller } from '../lib/types'
import { invoiceDownloadWarnings } from '../lib/documentWarnings'
import { accountHint, bikHint, corrAccountHint, emailHint, phoneHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'
import { track } from '../analytics'
import { useFormStart } from '../hooks/useFormStart'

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

type Mode = 'invoice' | 'bundle'

export function InvoicePage() {
  usePageSeo(pages.schet)
  const [prefill] = useState(() => readPrefill())
  const [data, setData] = useState<InvoiceData>(() => {
    const draft = loadDraft<InvoiceData>('invoiceDraft')
    const base = draft ? { ...draft, seller: withSavedProfile(draft.seller, loadProfile()) } : blankInvoice()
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
  const [formKey, setFormKey] = useState(0)
  const [beforeSample, setBeforeSample] = useState<InvoiceData | null>(null)
  const isSample = beforeSample !== null
  const { clients, remember, remove } = useClients()
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<Mode>('invoice')
  const [done, setDone] = useState<Mode | null>(null)
  const [qrUrl, setQrUrl] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const openPreview = () => {
    setPreviewOpen(true)
    track('preview-open-schet')
  }
  useEffect(() => {
    if (!previewOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreviewOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [previewOpen])
  const downloadWarnings = invoiceDownloadWarnings(data)
  const downloadConfirm = useDownloadConfirm(downloadWarnings, () => {
    track('validation-error-schet')
    setPreviewOpen(false)
  })
  const formStart = useFormStart('schet')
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
  const paymentMethod = resolvePaymentMethod(data.seller)
  const qrReady = paymentMethod === 'bank' && canBuildPaymentQr(qrInput)

  useEffect(() => {
    if (isSample) return
    saveDraft('invoiceDraft', data)
    saveLastInvoice(data)
  }, [data, isSample])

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

  const patchSeller = (patch: Partial<SellerProfile>) => {
    const nextSeller = { ...data.seller, ...patch }
    if (!isSample) saveProfile(nextSeller)
    setData((current) => ({ ...current, seller: { ...current.seller, ...patch } }))
  }
  const selectPaymentMethod = (next: PaymentMethod) => {
    if (next === paymentMethod) return
    track(`payment-method-${next}`)
    patchSeller({ paymentMethod: next })
  }

  const download = async (kind: Mode) => {
    setBusy(true)
    try {
      const pdf = await import('../lib/pdf/documents')
      if (kind === 'bundle') {
        const next = formatDocNumber('АКТ', peekCounter('act'))
        const act = actForInvoice(data, loadDraft<ActData>('actDraft'), next)
        track('pdf-download-schet-akt')
        await pdf.saveInvoiceWithActPdf(data, act)
        if (!isSample) saveDraft('actDraft', act)
        if (act.number === next) consumeCounter('act')
      } else {
        track('pdf-download-schet')
        await pdf.saveInvoicePdf(data)
      }
      consumeCounter('invoice')
      if (!isSample) {
        const saved = remember(data.buyer)
        setData((current) => ({ ...current, buyer: saved }))
      }
      setDone(kind)
    } finally {
      setBusy(false)
    }
  }

  const request = (kind: Mode) => {
    setMode(kind)
    downloadConfirm.guard(() => download(kind))
  }
  const confirmAnyway = () => {
    track('download-anyway-schet')
    downloadConfirm.confirmAnyway(() => download(mode))
  }

  const replaceForm = (next: InvoiceData, sample: boolean) => {
    setBeforeSample(sample ? (beforeSample ?? data) : null)
    setData(next)
    setDone(null)
    setFormKey((key) => key + 1)
  }

  const actLink = (className: string, label: string, marker = false) => (
    <Link
      className={className}
      to="/akt/?from=schet"
      state={{ invoice: data, sample: isSample }}
      data-bundle-act={marker ? 'true' : undefined}
      onClick={() => {
        track('goto-schet-akt')
        if (!isSample) saveLastInvoice(data)
      }}
    >
      {label}
    </Link>
  )

  const seller = data.seller

  const invoiceSheet = (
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
                {(data.seller.address || '').trim() ? (
                  <div className="preview-muted" style={{ overflowWrap: 'anywhere' }}>{data.seller.address.trim()}</div>
                ) : null}
                {(paymentMethod !== 'phone' && data.seller.phone.trim()) || data.seller.email.trim() ? (
                  <div className="preview-muted" style={{ overflowWrap: 'anywhere' }}>
                    {paymentMethod !== 'phone' && data.seller.phone.trim() ? (
                      <span className="preview-phone">{nonBreakingPhone(data.seller.phone)}</span>
                    ) : null}
                    {paymentMethod !== 'phone' && data.seller.phone.trim() && data.seller.email.trim() ? ' · ' : null}
                    {data.seller.email.trim()}
                  </div>
                ) : null}
                {paymentMethod === 'bank' ? (
                  data.seller.bankName || data.seller.bik || data.seller.account || data.seller.corrAccount ? (
                    <div className="preview-muted">
                      {[
                        data.seller.bankName,
                        data.seller.bik && `БИК ${data.seller.bik}`,
                        data.seller.account && `счёт ${data.seller.account}`,
                        data.seller.corrAccount && `к/с ${data.seller.corrAccount}`,
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  ) : null
                ) : (
                  <div className="preview-muted">
                    {resolvePaymentMethod(data.seller) === 'phone' && data.seller.phone.trim() ? (
                      <>
                        {'Оплата переводом по номеру телефона (СБП): '}
                        <span className="preview-phone">{nonBreakingPhone(data.seller.phone)}</span>
                        {data.seller.bankName.trim() ? ', ' + data.seller.bankName.trim() : ''}
                      </>
                    ) : (
                      paymentSummaryLine(data.seller)
                    )}
                  </div>
                )}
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
            {paymentMethod === 'bank' ? (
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
            ) : null}
          </section>
  )

  return (
    <div className="has-mobile-bar mvp-generator">
      <ToolHeader
        doc="schet"
        title="Счёт на оплату"
        lead="Заполните три шага и скачайте PDF."
        onSample={() => replaceForm(sampleInvoice(data.number), true)}
        isSample={isSample}
        onRestore={() => beforeSample && replaceForm(beforeSample, false)}
        onReset={() => replaceForm(blankInvoice(), false)}
        canReset={hasInvoiceContent(data)}
      />

      <div className="workspace">
        <div className="form-stack no-print ym-hide-content" key={formKey} {...formStart}>
          <Step n={1} title="Кому выставляете счёт" done={Boolean(data.buyer.name.trim())}>
            <ClientFields
              client={data.buyer}
              onChange={(buyer) => setData((current) => ({ ...current, buyer }))}
              clients={clients}
              onRemove={(id) => {
                remove(id)
                setData((current) => ({ ...current, buyer: { ...current.buyer, id: '' } }))
              }}
            />
          </Step>

          <Step n={2} title="Услуга и сумма" done={total > 0 && data.items.some((item) => item.name.trim())}>
            <LineItemsEditor items={data.items} onChange={(items) => setData({ ...data, items })} />
          </Step>

          <MyDetails
            n={3}
            seller={seller}
            onChange={patchSeller}
            initiallyCollapsed={isProfileReady(seller, true)}
            withBank
            bank={
              <div className="mvp-bank">
                <h3>Как получить оплату</h3>
                <div className="segmented segmented-3" role="radiogroup" aria-label="Как получить оплату">
                  {(
                    [
                      ['phone', 'По номеру телефона'],
                      ['bank', 'По реквизитам'],
                      ['cash', 'Наличными'],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={paymentMethod === value}
                      className={paymentMethod === value ? 'seg-btn active' : 'seg-btn'}
                      onClick={() => selectPaymentMethod(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {paymentMethod === 'phone' ? (
                  <div className="form-grid">
                    <Field label="Телефон" hint={phoneHint(seller.phone)} check="phone">
                      <TextInput value={seller.phone} onChange={(e) => patchSeller({ phone: e.target.value })} placeholder="+7 (900) 000-00-00" inputMode="tel" />
                    </Field>
                    <Field label="Банк">
                      <TextInput value={seller.bankName} onChange={(e) => patchSeller({ bankName: e.target.value })} placeholder="Т-Банк, Сбербанк..." />
                    </Field>
                  </div>
                ) : paymentMethod === 'bank' ? (
                  <div className="form-grid">
                    <Field label="Банк" span2>
                      <TextInput value={seller.bankName} onChange={(e) => patchSeller({ bankName: e.target.value })} placeholder="Наименование банка" />
                    </Field>
                    <Field label="БИК" hint={bikHint(seller.bik)}>
                      <TextInput value={seller.bik} onChange={(e) => patchSeller({ bik: e.target.value })} placeholder="9 цифр" inputMode="numeric" />
                    </Field>
                    <Field label="Счёт" hint={accountHint(seller.account, 'Счёт', seller.bik)}>
                      <TextInput value={seller.account} onChange={(e) => patchSeller({ account: e.target.value })} placeholder="20 цифр" inputMode="numeric" />
                    </Field>
                    <Field label="Корр. счёт банка" span2 hint={corrAccountHint(seller.corrAccount, seller.bik)}>
                      <TextInput value={seller.corrAccount} onChange={(e) => patchSeller({ corrAccount: e.target.value })} placeholder="20 цифр" inputMode="numeric" />
                    </Field>
                  </div>
                ) : null}
              </div>
            }
            extraHasError={Boolean((paymentMethod !== 'phone' && phoneHint(seller.phone)) || emailHint(seller.email))}
            extra={
              <>
                {paymentMethod !== 'phone' ? (
                  <Field label="Телефон" hint={phoneHint(seller.phone)}>
                    <TextInput value={seller.phone} onChange={(e) => patchSeller({ phone: e.target.value })} placeholder="+7 (000) 000-00-00" inputMode="tel" />
                  </Field>
                ) : null}
                <Field label="Эл. почта" hint={emailHint(seller.email)} span2={paymentMethod === 'phone'}>
                  <TextInput value={seller.email} onChange={(e) => patchSeller({ email: e.target.value })} placeholder="name@example.com" inputMode="email" />
                </Field>
              </>
            }
          />

          <DocMeta
            number={data.number}
            date={data.date}
            onNumber={(number) => setData({ ...data, number })}
            onDate={(date) => setData({ ...data, date })}
          >
            <Field label="Примечание к счёту" span2>
              <TextArea rows={2} value={data.notes} onChange={(e) => setData({ ...data, notes: e.target.value })} placeholder="Условия оплаты или комментарий к счёту" />
            </Field>
          </DocMeta>
        </div>

        <aside className="preview-sticky ym-hide-content">
          <div className="summary-card no-print">
            <div className="summary-top">
              <button type="button" className="btn-secondary" onClick={openPreview}>
                Предпросмотр
              </button>
              {paymentMethod === 'bank' ? (
                <span className={qrReady ? 'status-pill status-pill-ok' : 'status-pill status-pill-muted'}>
                  {qrReady ? 'QR для оплаты готов' : 'QR появится после реквизитов'}
                </span>
              ) : null}
            </div>
            {downloadConfirm.show ? (
              <DownloadWarning warnings={downloadWarnings} busy={busy} placement="summary" onConfirm={confirmAnyway} />
            ) : null}
            <button type="button" className="btn btn-full mvp-download" onClick={() => request('invoice')} disabled={busy}>
              <DownloadLabel busy={busy} />
            </button>

            <div className={done ? 'mvp-bundle done' : 'mvp-bundle'} data-bundle="true" aria-live="polite">
              <strong>{done === 'invoice' ? 'Счёт скачан. Нужен акт?' : done === 'bundle' ? 'Счёт и акт скачаны' : 'Нужен ещё и акт?'}</strong>
              <p>Акт заполнится теми же данными: заказчик, услуги и сумма.</p>
              <div className="mvp-bundle-actions">
                {actLink('btn-secondary', 'Создать акт', true)}
                <button type="button" className="btn-ghost" onClick={() => request('bundle')} disabled={busy}>
                  Скачать счёт и акт
                </button>
              </div>
            </div>
          </div>

          <PreviewToggle doc="schet">
            {invoiceSheet}
          </PreviewToggle>
        </aside>
      </div>

      <AnswerFacts
        block={{ ...pageAnswers['/schet/'], stepsTitle: pages.schet.howTo?.name, steps: pages.schet.howTo?.steps }}
      />

      <details className="mvp-about mvp-seo no-print">
        <summary>Как выставить счёт самозанятому заказчику</summary>
        <div className="mvp-about-body">
          <p>
            Счёт нужен, чтобы заказчик сразу увидел сумму, назначение платежа и банковские реквизиты. Укажите
            статус плательщика НПД, если вы самозанятый: так проще объяснить бухгалтерии, почему в документе нет
            НДС. После оплаты не забудьте сформировать чек в «Мой налог» и отправить его заказчику.
          </p>
          <p>
            QR-код собирается по ГОСТ Р 56042-2014 (ST00012). Банковское приложение читает имя получателя, счёт,
            БИК и сумму в копейках. Если какого-то обязательного поля нет, код не строится — лучше проверить
            реквизиты, чем отдать заказчику неполный платёж. Если нужен только QR-код без счёта, откройте{' '}
            <Link to="/qr-kod-po-rekvizitam/">генератор QR-кода по реквизитам</Link>.
          </p>
        </div>
      </details>

      <Faq page={pages.schet} />
      <Related current="/schet/" />

      {downloadConfirm.show ? (
        <DownloadWarning warnings={downloadWarnings} busy={busy} placement="mobile" onConfirm={confirmAnyway} />
      ) : null}
      {done === 'invoice' && !downloadConfirm.show ? (
        <div className="mvp-toast no-print" role="status">
          <span>Счёт скачан</span>
          {actLink('btn-secondary', 'Создать акт')}
          <button type="button" className="mvp-toast-close" aria-label="Закрыть" onClick={() => setDone(null)}>
            ×
          </button>
        </div>
      ) : null}
      {previewOpen ? (
        <div
          className="preview-modal-backdrop no-print ym-hide-content"
          role="dialog"
          aria-modal="true"
          aria-label="Предпросмотр счёта"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewOpen(false)
          }}
        >
          <div className="preview-modal">
            <div className="preview-modal-head">
              <strong>Предпросмотр счёта</strong>
              <button
                type="button"
                className="preview-modal-close"
                aria-label="Закрыть предпросмотр"
                onClick={() => setPreviewOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="preview-modal-body">
              {invoiceSheet}
            </div>
            {downloadConfirm.show ? (
              <div className="preview-modal-warning">
                <DownloadWarning warnings={downloadWarnings} busy={busy} placement="summary" onConfirm={confirmAnyway} />
              </div>
            ) : null}
            <div className="preview-modal-foot">
              <button type="button" className="btn-ghost" onClick={() => setPreviewOpen(false)}>
                Закрыть
              </button>
              <button type="button" className="btn" onClick={() => request('invoice')} disabled={busy}>
                <DownloadLabel busy={busy} />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="mobile-action-bar no-print">
        <button type="button" className="btn-secondary" onClick={openPreview}>
          Предпросмотр
        </button>
        <button type="button" className="btn" onClick={() => request('invoice')} disabled={busy}>
          <DownloadLabel busy={busy} short />
        </button>
      </div>
    </div>
  )
}
