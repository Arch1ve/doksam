import { useEffect, useState, type ReactNode } from 'react'
import { formatDateRu } from '../lib/dates'
import { statusShort } from '../lib/status'
import type { Counterparty, SellerProfile } from '../lib/types'
import { emptyCounterparty } from '../lib/types'
import { resolvePaymentMethod } from '../lib/profile'
import { accountHint, bikHint, corrAccountHint, innHint, phoneHint } from '../lib/validators'
import { Field, SelectInput, TextInput } from './Fields'
import { track, type DocType } from '../analytics'

export function ToolHeader({
  title,
  lead,
  onSample,
  onRestore,
  isSample,
  onReset,
  canReset,
  doc,
}: {
  doc: DocType
  title: string
  lead: string
  onSample: () => void
  onRestore: () => void
  isSample: boolean
  onReset: () => void
  canReset: boolean
}) {
  const [blankBusy, setBlankBusy] = useState(false)
  const downloadBlank = async () => {
    setBlankBusy(true)
    try {
      track(`blank-download-${doc}`)
      const blanks = await import('../lib/pdf/blanks')
      await blanks.saveBlankPdf(doc)
    } finally {
      setBlankBusy(false)
    }
  }
  return (
    <>
      <div className="tool-header mvp-tool-header">
        <div>
          <h1>{title}</h1>
          <p className="lead">{lead}</p>
        </div>
        {isSample ? null : (
          <div className="mvp-tool-links no-print">
            <button
              type="button"
              className="link-btn"
              disabled={blankBusy}
              onClick={downloadBlank}
            >
              {blankBusy ? 'Собираю бланк...' : 'Скачать пустой бланк PDF'}
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                track(`sample-fill-${doc}`)
                onSample()
              }}
            >
              Показать пример
            </button>
            {canReset ? (
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  if (window.confirm('Начать новый документ? Ваши реквизиты останутся.')) {
                    track(`reset-${doc}`)
                    onReset()
                  }
                }}
              >
                Начать заново
              </button>
            ) : null}
          </div>
        )}
      </div>
      {isSample ? (
        <div className="mvp-sample no-print" role="status">
          <div>
            <strong>Это пример данных</strong>
            <span>Ваши данные сохранены и вернутся после выхода из примера.</span>
          </div>
          <button type="button" className="btn-secondary" onClick={onRestore}>
            Вернуть мои данные
          </button>
        </div>
      ) : null}
    </>
  )
}

export function Step({
  n,
  title,
  done,
  action,
  children,
}: {
  n: number
  title: string
  done?: boolean
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="form-card mvp-step">
      <div className="form-card-head">
        <span className={done ? 'step-badge done' : 'step-badge'} aria-hidden="true">
          {done ? '✓' : n}
        </span>
        <h2>{title}</h2>
        {action ? <div className="mvp-step-action">{action}</div> : null}
      </div>
      {children}
    </section>
  )
}

export function More({ label, children, forceOpen }: { label: string; children: ReactNode; forceOpen?: boolean }) {
  const [open, setOpen] = useState(Boolean(forceOpen))
  useEffect(() => {
    if (forceOpen) setOpen(true)
  }, [forceOpen])
  return (
    <details
      className="mvp-more"
      open={open}
      onToggle={(event) => setOpen((event.currentTarget as HTMLDetailsElement).open)}
    >
      <summary>{label}</summary>
      <div className="mvp-more-body">{children}</div>
    </details>
  )
}

export function DocMeta({
  number,
  date,
  onNumber,
  onDate,
  children,
}: {
  number: string
  date: string
  onNumber: (value: string) => void
  onDate: (value: string) => void
  children?: ReactNode
}) {
  return (
    <div className="mvp-meta">
      <More label={`№ ${number || '—'} от ${formatDateRu(date) || '—'} и дополнительно`}>
        <div className="form-grid">
          <Field label="Номер">
            <TextInput value={number} onChange={(e) => onNumber(e.target.value)} />
          </Field>
          <Field label="Дата">
            <TextInput type="date" value={date} onChange={(e) => onDate(e.target.value)} />
          </Field>
          {children}
        </div>
      </More>
    </div>
  )
}

export function StatusSelect({ value, onChange }: { value: SellerProfile['status']; onChange: (v: SellerProfile['status']) => void }) {
  return (
    <Field label="Статус">
      <SelectInput value={value} onChange={(e) => onChange(e.target.value as SellerProfile['status'])}>
        <option value="self_employed">Самозанятый (НПД)</option>
        <option value="ip">ИП (без НДС)</option>
        <option value="individual">Физлицо</option>
      </SelectInput>
    </Field>
  )
}

export function InnInput({ value, onChange, span2, emptyHint }: { value: string; onChange: (v: string) => void; span2?: boolean; emptyHint?: string }) {
  return (
    <Field label="ИНН" hint={innHint(value)} note={value.trim() ? null : emptyHint} span2={span2}>
      <TextInput value={value} onChange={(e) => onChange(e.target.value)} placeholder="10 или 12 цифр" inputMode="numeric" />
    </Field>
  )
}

/** «Мои реквизиты»: если уже сохранены, показываем краткую сводку. */
export function MyDetails({
  n,
  seller,
  onChange,
  initiallyCollapsed,
  withBank,
  withStatus = true,
  bank,
  extra,
  extraHasError,
}: {
  n: number
  seller: SellerProfile
  onChange: (patch: Partial<SellerProfile>) => void
  initiallyCollapsed: boolean
  withBank?: boolean
  withStatus?: boolean
  bank?: ReactNode
  extra?: ReactNode
  extraHasError?: boolean
}) {
  const [ready] = useState(() => {
    if (!initiallyCollapsed || innHint(seller.inn) || extraHasError) return false
    if (!withBank) return true
    const method = resolvePaymentMethod(seller)
    if (method === 'phone') return !phoneHint(seller.phone)
    if (method === 'cash') return true
    return !bikHint(seller.bik) && !accountHint(seller.account, 'Счёт', seller.bik) && !corrAccountHint(seller.corrAccount, seller.bik)
  })
  const [collapsed, setCollapsed] = useState(ready)
  const showSummary = collapsed && Boolean(seller.name.trim())

  return (
    <Step
      n={n}
      title="Мои реквизиты"
      done={Boolean(seller.name.trim())}
      action={
        showSummary ? (
          <button type="button" className="link-btn" onClick={() => setCollapsed(false)}>
            Изменить
          </button>
        ) : seller.name.trim() ? (
          <button type="button" className="link-btn" onClick={() => setCollapsed(true)}>
            Готово
          </button>
        ) : null
      }
    >
      {showSummary ? (
        <div
          className="mvp-saved"
          data-hidden-check={withBank && resolvePaymentMethod(seller) === 'phone' && !seller.phone.trim() ? 'phone' : undefined}
        >
          <strong>{seller.name}</strong>
          <span>{[seller.inn && `ИНН ${seller.inn}`, withStatus && statusShort(seller.status)].filter(Boolean).join(' · ')}</span>
          {withBank ? (() => {
            const method = resolvePaymentMethod(seller)
            if (method === 'phone' && seller.phone) {
              return <span>По телефону: {seller.phone}{seller.bankName ? `, ${seller.bankName}` : ''}</span>
            }
            if (method === 'cash') return <span>Оплата наличными</span>
            if (method === 'bank' && seller.bankName) {
              return (
                <span>
                  {seller.bankName}
                  {seller.account ? `, счёт ···${seller.account.slice(-4)}` : ''}
                </span>
              )
            }
            return null
          })() : null}
          <small>{ready ? 'Подставили сохранённые реквизиты' : 'Сохранено на этом устройстве'}</small>
        </div>
      ) : (
        <>
          <div className="form-grid">
            <Field label="ФИО" span2 check="seller">
              <TextInput
                value={seller.name}
                onChange={(e) => onChange({ name: e.target.value })}
                placeholder="Фамилия Имя Отчество"
                autoComplete="name"
              />
            </Field>
            <InnInput value={seller.inn} onChange={(inn) => onChange({ inn })} span2 />
          </div>
          {bank}
          <More label={extra ? 'Ещё: статус, адрес, контакты' : withStatus ? 'Ещё: статус и адрес' : 'Указать адрес'} forceOpen={extraHasError}>
            <div className="form-grid">
              {withStatus ? <StatusSelect value={seller.status} onChange={(status) => onChange({ status })} /> : null}
              <Field label="Адрес или город" span2={!withStatus}>
                <TextInput value={seller.address} onChange={(e) => onChange({ address: e.target.value })} placeholder="Город" />
              </Field>
              {extra}
            </div>
          </More>
          <p className="mvp-hint">Запомним на этом устройстве и подставим в следующий раз.</p>
        </>
      )}
    </Step>
  )
}

export function ClientFields({
  client,
  onChange,
  clients,
  onRemove,
}: {
  client: Counterparty
  onChange: (client: Counterparty) => void
  clients: Counterparty[]
  onRemove: (id: string) => void
}) {
  const patch = (p: Partial<Counterparty>) => onChange({ ...client, ...p })
  const selected = clients.find((item) => item.id === client.id)
  return (
    <>
      <div className="form-grid">
        {clients.length ? (
          <Field label="Сохранённые заказчики" span2>
            <SelectInput
              value={selected ? selected.id : ''}
              onChange={(e) => {
                const found = clients.find((item) => item.id === e.target.value)
                onChange(found ? { ...found } : emptyCounterparty())
              }}
            >
              <option value="">Новый заказчик</option>
              {clients.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </SelectInput>
          </Field>
        ) : null}
        <Field label="Название или ФИО" span2 check="client">
          <TextInput
            value={client.name}
            onChange={(e) => patch({ name: e.target.value })}
            placeholder="ФИО или название компании"
          />
        </Field>
      </div>
      <More label="ИНН и адрес заказчика" forceOpen={Boolean(client.inn.trim())}>
        <div className="form-grid">
          <InnInput value={client.inn} onChange={(inn) => patch({ inn })} span2 emptyHint="Для физлица можно не указывать" />
          <Field label="Адрес" span2>
            <TextInput value={client.address} onChange={(e) => patch({ address: e.target.value })} placeholder="Город, улица, дом" />
          </Field>
          {selected ? (
            <div className="span-2">
              <button type="button" className="link-btn" onClick={() => onRemove(selected.id)}>
                Удалить заказчика из сохранённых
              </button>
            </div>
          ) : null}
        </div>
      </More>
    </>
  )
}

export function PreviewToggle({ children, doc }: { children: ReactNode; doc: DocType }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={open ? 'mvp-preview open' : 'mvp-preview'}>
      <div className="mvp-preview-bar no-print">
        <button type="button" className="btn-ghost btn-full mvp-preview-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Скрыть предпросмотр' : 'Посмотреть документ'}
        </button>
        <button type="button" className="link-btn mvp-print" onClick={() => {
          track(`print-${doc}`)
          window.print()
        }}>
          Распечатать
        </button>
      </div>
      {children}
    </div>
  )
}

export function DownloadLabel({ busy, short }: { busy: boolean; short?: boolean }) {
  if (busy) return <>{short ? 'Собираю...' : 'Собираю PDF...'}</>
  return (
    <>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M5 21h14" />
      </svg>
      Скачать PDF
    </>
  )
}
