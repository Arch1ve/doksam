import { useEffect, useState } from 'react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { DownloadWarning, useDownloadConfirm } from '../components/DownloadWarning'
import { Faq } from '../components/Faq'
import { Field, TextArea, TextInput } from '../components/Fields'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { receiptDownloadWarnings } from '../lib/documentWarnings'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'
import { sampleReceipt } from '../lib/sample'
import { consumeCounter, loadDraft, loadProfile, peekCounter, saveDraft, mergeProfile } from '../lib/storage'
import type { ReceiptData, SellerProfile } from '../lib/types'
import { emptySeller } from '../lib/types'
import { innHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'

function blankReceipt(): ReceiptData {
  return {
    number: formatDocNumber('РАС', peekCounter('receipt')),
    date: todayIso(),
    city: loadProfile().address || '',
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
    if (!hasPrefill(prefill)) return base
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
  const downloadWarnings = receiptDownloadWarnings(data)
  const downloadConfirm = useDownloadConfirm(downloadWarnings)

  useEffect(() => {
    saveDraft('receiptDraft', data)
  }, [data])

  const patchReceiver = (patch: Partial<SellerProfile>) => {
    mergeProfile(patch)
    setData((current) => ({ ...current, receiver: { ...current.receiver, ...patch } }))
  }

  const download = async () => {
    setBusy(true)
    try {
      const { saveReceiptPdf } = await import('../lib/pdf/documents')
      await saveReceiptPdf(data)
      consumeCounter('receipt')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="has-mobile-bar">
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Расписка' }]} />
      <div className="tool-header">
        <div>
          <h1>Расписка о получении денег</h1>
          <p className="lead">
            Подтверждает получение оплаты или предоплаты за услуги: стороны, сумма прописью, назначение, дата и город.
          </p>
        </div>
        <div className="tool-header-actions no-print">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setData(sampleReceipt(data.number))}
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
              <Field label="Номер расписки">
                <TextInput value={data.number} onChange={(e) => setData({ ...data, number: e.target.value })} />
              </Field>
              <Field label="Дата">
                <TextInput type="date" value={data.date} onChange={(e) => setData({ ...data, date: e.target.value })} />
              </Field>
              <Field label="Город" span2>
                <TextInput value={data.city} onChange={(e) => setData({ ...data, city: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">2</span>
              <h2>Кто получил деньги</h2>
            </div>
            <div className="form-grid">
              <Field label="ФИО получателя" span2>
                <TextInput
                  value={data.receiver.name}
                  onChange={(e) => patchReceiver({ name: e.target.value })}
                  placeholder="Фамилия Имя Отчество"
                />
              </Field>
              <Field label="ИНН" hint={innHint(data.receiver.inn)}>
                <TextInput
                  value={data.receiver.inn}
                  onChange={(e) => patchReceiver({ inn: e.target.value })}
                  placeholder="10 или 12 цифр"
                />
              </Field>
              <Field label="Адрес">
                <TextInput
                  value={data.receiver.address}
                  onChange={(e) => patchReceiver({ address: e.target.value })}
                  placeholder="Город"
                />
              </Field>
            </div>
          </section>

          <section className="form-card">
            <div className="form-card-head">
              <span className="step-badge">3</span>
              <h2>От кого и за что</h2>
            </div>
            <div className="form-grid">
              <Field label="ФИО плательщика" span2>
                <TextInput
                  value={data.payerName}
                  onChange={(e) => setData({ ...data, payerName: e.target.value })}
                  placeholder="ФИО или название организации"
                />
              </Field>
              <Field label="Паспорт или комментарий (необязательно)" span2>
                <TextInput
                  value={data.payerPassport}
                  onChange={(e) => setData({ ...data, payerPassport: e.target.value })}
                  placeholder="Паспортные данные или комментарий (необязательно)"
                />
              </Field>
              <Field label="Сумма, ₽" span2>
                <TextInput
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0"
                  value={data.amount === 0 ? '' : data.amount}
                  onChange={(e) => setData({ ...data, amount: Math.max(0, Number(e.target.value) || 0) })}
                />
              </Field>
              <Field label="Назначение платежа" span2>
                <TextArea
                  rows={3}
                  value={data.purpose}
                  onChange={(e) => setData({ ...data, purpose: e.target.value })}
                  placeholder="Основание платежа или наименование услуги"
                />
              </Field>
            </div>
          </section>
        </div>

        <aside className="preview-sticky">
          <div className="summary-card no-print">
            <div className="summary-top">
              <div>
                <div className="summary-label">Сумма расписки</div>
                <div className="summary-amount num">{formatMoney(data.amount)} ₽</div>
              </div>
              <span className="status-pill status-pill-ok">PDF готов</span>
            </div>
            <div className="summary-words">{rublesInWords(data.amount)}</div>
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

          <section className="preview-sheet" aria-label="Предпросмотр расписки">
            <div className="preview-sheet-head">
              <div>
                <h3>РАСПИСКА</h3>
                <p className="preview-meta">
                  № {data.number} · {[data.city, formatDateRu(data.date)].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
            <div className="preview-body">
              <p>
                Я, <strong>{data.receiver.name || '—'}</strong>
                {data.receiver.inn ? `, ИНН ${data.receiver.inn}` : ''}, получил(а) от{' '}
                <strong>{data.payerName || '—'}</strong>
                {data.payerPassport ? ` (${data.payerPassport})` : ''} денежные средства в сумме{' '}
                <strong className="num">{formatMoney(data.amount)} ₽</strong> ({rublesInWords(data.amount)}).
              </p>
              <p>
                <strong>Назначение:</strong> {data.purpose || '—'}.
              </p>
              <p className="preview-note">Деньги получены полностью, претензий не имею.</p>
            </div>
            <div className="preview-signatures">
              <div>Получатель: ________________ / {data.receiver.name || '—'}</div>
            </div>
          </section>
        </aside>
      </div>

      <Faq page={pages.raspiska} />
      <Related current="/raspiska/" />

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
          <div className="mobile-bar-label">Сумма</div>
          <div className="mobile-bar-total num">{formatMoney(data.amount)} ₽</div>
        </div>
        <button type="button" className="btn" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
          {busy ? 'Собираю...' : 'Скачать PDF'}
        </button>
      </div>
    </div>
  )
}
