import { useEffect, useState } from 'react'
import { DownloadWarning, useDownloadConfirm } from '../components/DownloadWarning'
import { Faq } from '../components/Faq'
import { Field, TextArea, TextInput } from '../components/Fields'
import { DownloadLabel, DocMeta, More, MyDetails, PreviewToggle, Step, ToolHeader } from '../components/Generator'
import { Related } from '../components/Related'
import { AnswerFacts } from '../components/AnswerBlock'
import { pageAnswers } from '../content/answers'
import { usePageSeo } from '../hooks/usePageSeo'
import { receiptDownloadWarnings } from '../lib/documentWarnings'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'
import { isProfileReady, withSavedProfile } from '../lib/profile'
import { sampleReceipt } from '../lib/sample'
import { consumeCounter, loadDraft, loadProfile, peekCounter, saveDraft, mergeProfile } from '../lib/storage'
import type { ReceiptData, SellerProfile } from '../lib/types'
import { emptySeller } from '../lib/types'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'
import { track } from '../analytics'
import { useFormStart } from '../hooks/useFormStart'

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
    const draft = loadDraft<ReceiptData>('receiptDraft')
    const base = draft ? { ...draft, receiver: withSavedProfile(draft.receiver, loadProfile()) } : blankReceipt()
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
  const [formKey, setFormKey] = useState(0)
  const [beforeSample, setBeforeSample] = useState<ReceiptData | null>(null)
  const isSample = beforeSample !== null
  const [busy, setBusy] = useState(false)
  const downloadWarnings = receiptDownloadWarnings(data)
  const downloadConfirm = useDownloadConfirm(downloadWarnings, () => track('validation-error-raspiska'))
  const formStart = useFormStart('raspiska')

  useEffect(() => {
    if (isSample) return
    saveDraft('receiptDraft', data)
  }, [data, isSample])

  const patchReceiver = (patch: Partial<SellerProfile>) => {
    if (!isSample) mergeProfile(patch)
    setData((current) => ({ ...current, receiver: { ...current.receiver, ...patch } }))
  }

  const download = async () => {
    setBusy(true)
    try {
      const { saveReceiptPdf } = await import('../lib/pdf/documents')
      track('pdf-download-raspiska')
      await saveReceiptPdf(data)
      consumeCounter('receipt')
    } finally {
      setBusy(false)
    }
  }

  const replaceForm = (next: ReceiptData, sample: boolean) => {
    setBeforeSample(sample ? (beforeSample ?? data) : null)
    setData(next)
    setFormKey((key) => key + 1)
  }

  return (
    <div className="has-mobile-bar mvp-generator">
      <ToolHeader
        doc="raspiska"
        title="Расписка о получении денег"
        lead="Подтверждает, что вы получили оплату или предоплату."
        onSample={() => replaceForm(sampleReceipt(data.number), true)}
        isSample={isSample}
        onRestore={() => beforeSample && replaceForm(beforeSample, false)}
        onReset={() => replaceForm(blankReceipt(), false)}
        canReset={Boolean(data.payerName.trim() || data.purpose.trim() || data.amount > 0)}
      />

      <div className="workspace">
        <div className="form-stack no-print ym-hide-content" key={formKey} {...formStart}>
          <Step n={1} title="От кого получили деньги" done={Boolean(data.payerName.trim())}>
            <div className="form-grid">
              <Field label="ФИО плательщика" span2 check="payer">
                <TextInput value={data.payerName} onChange={(e) => setData({ ...data, payerName: e.target.value })} placeholder="ФИО или название организации" />
              </Field>
            </div>
            <More label="Паспорт плательщика">
              <Field label="Паспортные данные (необязательно)">
                <TextInput value={data.payerPassport} onChange={(e) => setData({ ...data, payerPassport: e.target.value })} placeholder="Серия и номер, кем выдан" />
              </Field>
            </More>
          </Step>

          <Step n={2} title="Сумма и назначение" done={data.amount > 0}>
            <div className="form-grid">
              <Field label="Сумма, ₽" span2 check="amount">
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
              <Field label="За что оплата" span2>
                <TextArea rows={2} value={data.purpose} onChange={(e) => setData({ ...data, purpose: e.target.value })} placeholder="Основание платежа или наименование услуги" />
              </Field>
            </div>
          </Step>

          <MyDetails n={3} seller={data.receiver} onChange={patchReceiver} initiallyCollapsed={isProfileReady(data.receiver)} withStatus={false} />

          <DocMeta
            number={data.number}
            date={data.date}
            onNumber={(number) => setData({ ...data, number })}
            onDate={(date) => setData({ ...data, date })}
          >
            <Field label="Город" span2>
              <TextInput value={data.city} onChange={(e) => setData({ ...data, city: e.target.value })} placeholder="Город" />
            </Field>
          </DocMeta>
        </div>

        <aside className="preview-sticky ym-hide-content">
          <div className="summary-card no-print">
            <div className="summary-top">
              <div>
                <div className="summary-label">Сумма в расписке</div>
                <div className="summary-amount num">{formatMoney(data.amount)} ₽</div>
              </div>
            </div>
            {downloadConfirm.show ? (
              <DownloadWarning warnings={downloadWarnings} busy={busy} placement="summary" onConfirm={() => {
                track('download-anyway-raspiska')
                downloadConfirm.confirmAnyway(download)
              }} />
            ) : null}
            <button type="button" className="btn btn-full mvp-download" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
              <DownloadLabel busy={busy} />
            </button>
          </div>

          <PreviewToggle doc="raspiska">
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
                {data.receiver.inn ? `, ИНН ${data.receiver.inn}` : ''}{(data.receiver.address || '').trim() ? ', адрес: ' + data.receiver.address.trim() : ''}, получил(а) от{' '}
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
          </PreviewToggle>
        </aside>
      </div>

      <AnswerFacts
        block={{ ...pageAnswers['/raspiska/'], stepsTitle: pages.raspiska.howTo?.name, steps: pages.raspiska.howTo?.steps }}
      />
      <Faq page={pages.raspiska} />
      <Related current="/raspiska/" />

      {downloadConfirm.show ? (
        <DownloadWarning warnings={downloadWarnings} busy={busy} placement="mobile" onConfirm={() => {
                track('download-anyway-raspiska')
                downloadConfirm.confirmAnyway(download)
              }} />
      ) : null}
      <div className="mobile-action-bar no-print">
        <div>
          <div className="mobile-bar-label">Сумма в расписке:</div>
          <div className="mobile-bar-total num">{formatMoney(data.amount)} ₽</div>
        </div>
        <button type="button" className="btn" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
          <DownloadLabel busy={busy} short />
        </button>
      </div>
    </div>
  )
}
