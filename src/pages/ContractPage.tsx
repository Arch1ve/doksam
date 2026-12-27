import { useEffect, useState } from 'react'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { DownloadWarning, useDownloadConfirm } from '../components/DownloadWarning'
import { Faq } from '../components/Faq'
import { Field, SelectInput, TextArea, TextInput } from '../components/Fields'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { contractDownloadWarnings } from '../lib/documentWarnings'
import { formatDateRu, formatDocNumber, todayIso } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { clearPrefillParams, hasPrefill, readPrefill } from '../lib/prefill'
import { sampleContract } from '../lib/sample'
import { statusLabel, statusShort } from '../lib/status'
import { consumeCounter, loadDraft, loadProfile, peekCounter, saveDraft, mergeProfile } from '../lib/storage'
import type { ContractData, Counterparty, SellerProfile } from '../lib/types'
import { emptyCounterparty, emptySeller } from '../lib/types'
import { dateRangeHint, innHint } from '../lib/validators'
import { rublesInWords } from '../lib/words'
import { pages } from '../seo'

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
    const base = loadDraft<ContractData>('contractDraft') ?? blankContract()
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
  const [busy, setBusy] = useState(false)
  const downloadWarnings = contractDownloadWarnings(data)
  const downloadConfirm = useDownloadConfirm(downloadWarnings)

  useEffect(() => {
    saveDraft('contractDraft', data)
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
      const { saveContractPdf } = await import('../lib/pdf/documents')
      await saveContractPdf(data)
      consumeCounter('contract')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="has-mobile-bar">
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Договор с самозанятым' }]} />
      <div className="tool-header">
        <div>
          <h1>Договор с самозанятым (ГПХ)</h1>
          <p className="lead">
            Шаблон договора оказания услуг по 422-ФЗ: стороны, предмет, сроки, порядок оплаты и обязательный пункт о
            статусе НПД и чеке из «Мой налог».
          </p>
        </div>
        <div className="tool-header-actions no-print">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setData(sampleContract(data.number))}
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
              <Field label="Номер договора">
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
              <Field label="Адрес" span2>
                <TextInput
                  value={data.contractor.address}
                  onChange={(e) => patchContractor({ address: e.target.value })}
                  placeholder="Город, улица, дом"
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
              <h2>Предмет, сроки и оплата</h2>
            </div>
            <div className="form-grid">
              <Field label="Предмет договора (что делаем)" span2>
                <TextInput
                  value={data.subject}
                  onChange={(e) => setData({ ...data, subject: e.target.value })}
                  placeholder="Наименование выполняемых работ или услуг"
                />
              </Field>
              <Field label="Описание результата" span2>
                <TextArea
                  rows={3}
                  value={data.scope}
                  onChange={(e) => setData({ ...data, scope: e.target.value })}
                  placeholder="Краткое описание объёма работ, этапов и результата"
                />
              </Field>
              <Field label="Дата начала">
                <TextInput
                  type="date"
                  value={data.startDate}
                  onChange={(e) => setData({ ...data, startDate: e.target.value })}
                />
              </Field>
              <Field label="Дата окончания" hint={dateRangeHint(data.startDate, data.endDate)}>
                <TextInput
                  type="date"
                  value={data.endDate}
                  onChange={(e) => setData({ ...data, endDate: e.target.value })}
                />
              </Field>
              <Field label="Стоимость, ₽" span2>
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
              <Field label="Порядок оплаты" span2>
                <TextArea
                  rows={2}
                  value={data.paymentTerms}
                  onChange={(e) => setData({ ...data, paymentTerms: e.target.value })}
                />
              </Field>
            </div>
          </section>
        </div>

        <aside className="preview-sticky">
          <div className="summary-card no-print">
            <div className="summary-top">
              <div>
                <div className="summary-label">Стоимость по договору</div>
                <div className="summary-amount num">{formatMoney(data.price)} ₽</div>
              </div>
              <span className="status-pill status-pill-ok">{data.contractor.status === 'self_employed' ? '422-ФЗ · НПД' : statusShort(data.contractor.status)}</span>
            </div>
            <div className="summary-words">{rublesInWords(data.price)}</div>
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
                <strong>{data.client.name || 'Заказчик'}</strong> (далее — Заказчик) и{' '}
                <strong>{data.contractor.name || 'Исполнитель'}</strong> ({statusLabel(data.contractor.status)}, ИНН{' '}
                {data.contractor.inn || '—'}, далее — Исполнитель) заключили настоящий договор о нижеследующем.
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
        </aside>
      </div>

      <Faq page={pages.dogovor} />
      <Related current="/dogovor/" />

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
          <div className="mobile-bar-label">Стоимость</div>
          <div className="mobile-bar-total num">{formatMoney(data.price)} ₽</div>
        </div>
        <button type="button" className="btn" onClick={() => downloadConfirm.guard(download)} disabled={busy}>
          {busy ? 'Собираю...' : 'Скачать PDF'}
        </button>
      </div>
    </div>
  )
}
