import { useEffect, useState } from 'react'
import { DownloadWarning, useDownloadConfirm } from '../components/DownloadWarning'
import { Faq } from '../components/Faq'
import { Field, TextArea, TextInput } from '../components/Fields'
import { DownloadLabel, ClientFields, DocMeta, More, MyDetails, PreviewToggle, Step, ToolHeader } from '../components/Generator'
import { Related } from '../components/Related'
import { AnswerFacts } from '../components/AnswerBlock'
import { pageAnswers } from '../content/answers'
import { useClients } from '../hooks/useClients'
import { usePageSeo } from '../hooks/usePageSeo'
import { contractDownloadWarnings } from '../lib/documentWarnings'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'
import { isProfileReady, withSavedProfile } from '../lib/profile'
import { sampleContract } from '../lib/sample'
import { statusLabel } from '../lib/status'
import { consumeCounter, loadDraft, loadProfile, peekCounter, saveDraft, mergeProfile } from '../lib/storage'
import type { ContractData, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptySeller } from '../lib/types'
import { dateRangeHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'
import { track } from '../analytics'
import { useFormStart } from '../hooks/useFormStart'

function blankContract(): ContractData {
  return {
    number: formatDocNumber('ДОГ', peekCounter('contract')),
    date: todayIso(),
    city: loadProfile().address || '',
    contractor: { ...emptySeller(), ...loadProfile() },
    client: emptyCounterparty(),
    subject: '',
    scope: '',
    startDate: todayIso(),
    endDate: todayIso(),
    price: 0,
    paymentTerms: '100% оплата в течение 5 рабочих дней после подписания акта и передачи чека из «Мой налог».',
  }
}

export function ContractPage() {
  usePageSeo(pages.dogovor)
  const [prefill] = useState(() => readPrefill())
  const [data, setData] = useState<ContractData>(() => {
    const draft = loadDraft<ContractData>('contractDraft')
    const base = draft ? { ...draft, contractor: withSavedProfile(draft.contractor, loadProfile()) } : blankContract()
    if (!hasPrefill(prefill)) return base
    return {
      ...base,
      ...(prefill.subject ? { subject: prefill.subject } : {}),
      ...(prefill.amount !== undefined ? { price: prefill.amount } : {}),
    }
  })
  useEffect(() => {
    if (hasPrefill(prefill)) clearPrefillParams()
  }, [prefill])
  const [formKey, setFormKey] = useState(0)
  const [beforeSample, setBeforeSample] = useState<ContractData | null>(null)
  const isSample = beforeSample !== null
  const { clients, remember, remove } = useClients()
  const [busy, setBusy] = useState(false)
  const downloadWarnings = contractDownloadWarnings(data)
  const downloadConfirm = useDownloadConfirm(downloadWarnings, () => track('validation-error-dogovor'))
  const formStart = useFormStart('dogovor')

  useEffect(() => {
    if (isSample) return
    saveDraft('contractDraft', data)
  }, [data, isSample])

  const patchContractor = (patch: Partial<SellerProfile>) => {
    if (!isSample) mergeProfile(patch)
    setData((current) => ({ ...current, contractor: { ...current.contractor, ...patch } }))
  }

  const download = async () => {
    setBusy(true)
    try {
      const { saveContractPdf } = await import('../lib/pdf/documents')
      track('pdf-download-dogovor')
      await saveContractPdf(data)
      consumeCounter('contract')
      if (!isSample) {
        const saved = remember(data.client)
        setData((current) => ({ ...current, client: saved }))
      }
    } finally {
      setBusy(false)
    }
  }

  const replaceForm = (next: ContractData, sample: boolean) => {
    setBeforeSample(sample ? (beforeSample ?? data) : null)
    setData(next)
    setFormKey((key) => key + 1)
  }

  return (
    <div className="has-mobile-bar mvp-generator">
      <ToolHeader
        doc="dogovor"
        title="Договор с самозанятым"
        lead="Договор оказания услуг с пунктом о чеке из «Мой налог»."
        onSample={() => replaceForm(sampleContract(data.number), true)}
        isSample={isSample}
        onRestore={() => beforeSample && replaceForm(beforeSample, false)}
        onReset={() => replaceForm(blankContract(), false)}
        canReset={Boolean(data.client.name.trim() || data.subject.trim() || data.price > 0)}
      />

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

          <Step n={2} title="Работа и оплата" done={Boolean(data.subject.trim()) && data.price > 0}>
            <div className="form-grid">
              <Field label="Что делаем" span2 check="subject">
                <TextInput value={data.subject} onChange={(e) => setData({ ...data, subject: e.target.value })} placeholder="Наименование выполняемых работ или услуг" />
              </Field>
              <Field label="Стоимость, ₽" span2 check="price">
                <TextInput
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0"
                  value={data.price === 0 ? '' : data.price}
                  onChange={(e) => setData({ ...data, price: Math.max(0, Number(e.target.value) || 0) })}
                />
              </Field>
              <Field label="Дата начала">
                <TextInput type="date" value={data.startDate} onChange={(e) => setData({ ...data, startDate: e.target.value })} />
              </Field>
              <Field label="Дата окончания" hint={dateRangeHint(data.startDate, data.endDate)}>
                <TextInput type="date" value={data.endDate} onChange={(e) => setData({ ...data, endDate: e.target.value })} />
              </Field>
            </div>
            <More label="Описание результата и порядок оплаты">
              <div className="form-grid">
                <Field label="Описание результата" span2>
                  <TextArea rows={3} value={data.scope} onChange={(e) => setData({ ...data, scope: e.target.value })} placeholder="Краткое описание объёма работ, этапов и результата" />
                </Field>
                <Field label="Порядок оплаты" span2>
                  <TextArea rows={2} value={data.paymentTerms} onChange={(e) => setData({ ...data, paymentTerms: e.target.value })} />
                </Field>
              </div>
            </More>
          </Step>

          <MyDetails n={3} seller={data.contractor} onChange={patchContractor} initiallyCollapsed={isProfileReady(data.contractor)} />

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
                <div className="summary-label">Сумма по договору</div>
                <div className="summary-amount num">{formatMoney(data.price)} ₽</div>
              </div>
            </div>
            {downloadConfirm.show ? (
              <DownloadWarning warnings={downloadWarnings} busy={busy} placement="summary" onConfirm={() => {
                track('download-anyway-dogovor')
                downloadConfirm.confirmAnyway(download)
              }} />
            ) : null}
            <button type="button" className="btn btn-full mvp-download" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
              <DownloadLabel busy={busy} />
            </button>
          </div>

          <PreviewToggle doc="dogovor">
          <section className="preview-sheet" aria-label="Предпросмотр договора">
            <div className="preview-sheet-head">
              <div>
                <h3>ДОГОВОР ОКАЗАНИЯ УСЛУГ</h3>
                <p className="preview-meta">
                  № {data.number} от {formatDateRu(data.date)}{data.city ? ` · ${data.city}` : ''}
                </p>
              </div>
              <span className="preview-tax-tag">ГПХ</span>
            </div>
            <div className="preview-body">
              <p>
                <strong>{data.client.name || 'Заказчик'}</strong>{' '}
                {(data.client.inn || data.client.address) && (
                  <>
                    ({[data.client.inn && `ИНН ${data.client.inn}`, data.client.address].filter(Boolean).join(', ')}){' '}
                  </>
                )}
                (далее — Заказчик) и{' '}
                <strong>{data.contractor.name || 'Исполнитель'}</strong> ({statusLabel(data.contractor.status)}, ИНН{' '}
                {data.contractor.inn || '—'}{(data.contractor.address || '').trim() ? ', адрес: ' + data.contractor.address.trim() : ''}, далее — Исполнитель) заключили настоящий договор о нижеследующем.
              </p>
              <p>
                <strong>1. Предмет договора.</strong> Исполнитель обязуется оказать услуги:{' '}
                {data.subject || '—'}. {data.scope}
              </p>
              <p>
                <strong>2. Сроки.</strong> С {formatDateRu(data.startDate)} по {formatDateRu(data.endDate)}.
              </p>
              <p>
                <strong>3. Стоимость и оплата.</strong> <span className="num">{formatMoney(data.price)} ₽</span> (
                {rublesInWords(data.price)}), без НДС. {data.paymentTerms}
              </p>
              <p>
                <strong>4. Статус самозанятого (422-ФЗ).</strong> Исполнитель подтверждает применение НПД и обязуется
                сформировать чек в приложении «Мой налог» и передать его Заказчику после получения оплаты.
              </p>
            </div>
            <div className="preview-signatures">
              <div>Исполнитель: ________________ / {data.contractor.name || '—'}</div>
              <div>Заказчик: ________________ / {data.client.name || '—'}</div>
            </div>
          </section>
          </PreviewToggle>
        </aside>
      </div>

      <AnswerFacts
        block={{ ...pageAnswers['/dogovor/'], stepsTitle: pages.dogovor.howTo?.name, steps: pages.dogovor.howTo?.steps }}
      />
      <Faq page={pages.dogovor} />
      <Related current="/dogovor/" />

      {downloadConfirm.show ? (
        <DownloadWarning warnings={downloadWarnings} busy={busy} placement="mobile" onConfirm={() => {
                track('download-anyway-dogovor')
                downloadConfirm.confirmAnyway(download)
              }} />
      ) : null}
      <div className="mobile-action-bar no-print">
        <div>
          <div className="mobile-bar-label">Сумма по договору:</div>
          <div className="mobile-bar-total num">{formatMoney(data.price)} ₽</div>
        </div>
        <button type="button" className="btn" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
          <DownloadLabel busy={busy} short />
        </button>
      </div>
    </div>
  )
}
