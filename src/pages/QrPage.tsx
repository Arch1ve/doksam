import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../analytics'
import { Faq } from '../components/Faq'
import { Field, TextInput } from '../components/Fields'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatMoney } from '../lib/money'
import { buildSt00012Payload, canBuildPaymentQr, type PaymentQrInput } from '../lib/qr'
import { loadProfile } from '../lib/storage'
import { accountHint, bikHint, corrAccountHint, innHint, kppHint } from '../lib/validators'
import { pages } from '../seo'

interface QrFormState {
  name: string
  payeeInn: string
  kpp: string
  personalAcc: string
  bankName: string
  bic: string
  correspAcc: string
  purpose: string
  amountText: string
}

function emptyQrForm(): QrFormState {
  return {
    name: '',
    payeeInn: '',
    kpp: '',
    personalAcc: '',
    bankName: '',
    bic: '',
    correspAcc: '',
    purpose: '',
    amountText: '',
  }
}

function initialQrForm(): QrFormState {
  const profile = loadProfile()
  return {
    ...emptyQrForm(),
    name: profile.name || '',
    payeeInn: profile.inn || '',
    personalAcc: profile.account || '',
    bankName: profile.bankName || '',
    bic: profile.bik || '',
    correspAcc: profile.corrAccount || '',
  }
}

const sampleQrForm: QrFormState = {
  name: 'Иванов Иван Иванович',
  payeeInn: '500100732259',
  kpp: '',
  personalAcc: '40817810700000000001',
  bankName: 'ПАО Сбербанк',
  bic: '044525225',
  correspAcc: '30101810400000000225',
  purpose: 'Оплата услуг по договору № 12 от 29.12.2026',
  amountText: '15000',
}

export function QrPage() {
  usePageSeo(pages.qr)
  const [form, setForm] = useState<QrFormState>(initialQrForm)
  const [qrUrl, setQrUrl] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)
  const generatedOnce = useRef(false)

  const parsedAmount = useMemo(() => {
    const cleaned = form.amountText.replace(/\s+/g, '').replace(',', '.')
    const num = Number(cleaned)
    return Number.isFinite(num) && num > 0 ? num : undefined
  }, [form.amountText])

  const qrInput: PaymentQrInput = useMemo(
    () => ({
      name: form.name,
      payeeInn: form.payeeInn,
      kpp: form.kpp,
      personalAcc: form.personalAcc,
      bankName: form.bankName,
      bic: form.bic,
      correspAcc: form.correspAcc,
      purpose: form.purpose,
      amount: parsedAmount,
    }),
    [form, parsedAmount],
  )

  const qrReady = canBuildPaymentQr(qrInput)
  const payload = useMemo(() => (qrReady ? buildSt00012Payload(qrInput) : ''), [qrReady, qrInput])

  useEffect(() => {
    let cancelled = false
    if (!qrReady || !payload) {
      setQrUrl('')
      return
    }
    import('qrcode').then((QRCode) =>
      QRCode.toDataURL(payload, {
        errorCorrectionLevel: 'M',
        margin: 2,
        width: 320,
        color: { dark: '#1c1915', light: '#ffffff' },
      }).then((url) => {
        if (!cancelled) {
          setQrUrl(url)
          if (!generatedOnce.current) {
            generatedOnce.current = true
            track('qr-generate')
          }
        }
      }),
    )
    return () => {
      cancelled = true
    }
  }, [qrReady, payload])

  const patch = (next: Partial<QrFormState>) => setForm((current) => ({ ...current, ...next }))

  const downloadPng = () => {
    if (!qrUrl) return
    track('qr-download')
    const link = document.createElement('a')
    link.href = qrUrl
    link.download = 'qr-oplata.png'
    link.rel = 'noopener'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const downloadPdf = async () => {
    if (!qrReady) return
    setPdfBusy(true)
    try {
      track('qr-download')
      const blanks = await import('../lib/pdf/blanks')
      await blanks.saveQrReceiptPdf(qrInput)
    } finally {
      setPdfBusy(false)
    }
  }

  const hasAnyValue = Object.values(form).some((v) => v.trim().length > 0)

  return (
    <div className="mvp-generator">
      <div className="tool-header mvp-tool-header">
        <div>
          <h1>QR-код для оплаты по реквизитам</h1>
          <p className="lead">ГОСТ Р 56042-2014 (ST00012) — для Сбера, Т-Банка, Альфы, ВТБ и других банков РФ.</p>
        </div>
        <div className="mvp-tool-links no-print">
          <button type="button" className="link-btn" onClick={() => setForm(sampleQrForm)}>
            Показать пример
          </button>
          {hasAnyValue ? (
            <button type="button" className="link-btn" onClick={() => setForm(emptyQrForm())}>
              Очистить
            </button>
          ) : null}
        </div>
      </div>

      <div className="workspace">
        <section className="form-card mvp-step no-print ym-hide-content" aria-label="Реквизиты для QR-кода">
          <div className="form-grid">
            <Field label="Получатель (ФИО или организация)" span2>
              <TextInput
                value={form.name}
                onChange={(e) => patch({ name: e.target.value })}
                placeholder="Иванов Иван Иванович или ООО «Ромашка»"
              />
            </Field>
            <Field label="ИНН" hint={innHint(form.payeeInn)}>
              <TextInput
                value={form.payeeInn}
                onChange={(e) => patch({ payeeInn: e.target.value })}
                placeholder="10 или 12 цифр"
                inputMode="numeric"
              />
            </Field>
            <Field label="КПП (необязательно)" hint={kppHint(form.kpp)}>
              <TextInput
                value={form.kpp}
                onChange={(e) => patch({ kpp: e.target.value })}
                placeholder="9 цифр для ООО"
                inputMode="numeric"
              />
            </Field>
            <Field label="Расчётный счёт" span2 hint={accountHint(form.personalAcc, 'Расчётный счёт', form.bic)}>
              <TextInput
                value={form.personalAcc}
                onChange={(e) => patch({ personalAcc: e.target.value })}
                placeholder="20 цифр"
                inputMode="numeric"
              />
            </Field>
            <Field label="Банк" span2>
              <TextInput
                value={form.bankName}
                onChange={(e) => patch({ bankName: e.target.value })}
                placeholder="Например, ПАО Сбербанк"
              />
            </Field>
            <Field label="БИК" hint={bikHint(form.bic)}>
              <TextInput
                value={form.bic}
                onChange={(e) => patch({ bic: e.target.value })}
                placeholder="9 цифр"
                inputMode="numeric"
              />
            </Field>
            <Field label="Корр. счёт" hint={corrAccountHint(form.correspAcc, form.bic)}>
              <TextInput
                value={form.correspAcc}
                onChange={(e) => patch({ correspAcc: e.target.value })}
                placeholder="20 цифр"
                inputMode="numeric"
              />
            </Field>
            <Field label="Назначение платежа" span2>
              <TextInput
                value={form.purpose}
                onChange={(e) => patch({ purpose: e.target.value })}
                placeholder="Оплата по счёту или договору"
              />
            </Field>
            <Field label="Сумма, ₽ (необязательно)" span2>
              <TextInput
                value={form.amountText}
                onChange={(e) => patch({ amountText: e.target.value })}
                placeholder="Оставьте пустым, чтобы плательщик ввёл сам"
                inputMode="decimal"
              />
            </Field>
          </div>
        </section>

        <aside className="preview-sticky ym-hide-content">
          <section className="preview-sheet qr-sheet" aria-label="Сгенерированный QR-код">
            {qrUrl ? (
              <div className="qr-result">
                <img src={qrUrl} alt="Платёжный QR-код по ГОСТ ST00012" className="qr-result-img" />
                <div className="qr-result-meta">
                  <strong>{form.name}</strong>
                  {parsedAmount ? <div className="num">{formatMoney(parsedAmount)} ₽</div> : null}
                  {form.purpose.trim() ? <div className="preview-muted">{form.purpose}</div> : null}
                </div>
                <div className="qr-actions no-print">
                  <button type="button" className="btn" onClick={downloadPng}>
                    Скачать PNG
                  </button>
                  <button type="button" className="btn-secondary" onClick={downloadPdf} disabled={pdfBusy}>
                    {pdfBusy ? 'Собираю PDF...' : 'Скачать PDF'}
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => window.print()}>
                    Печать
                  </button>
                </div>
              </div>
            ) : (
              <p className="qr-placeholder">
                Заполните получателя, расчётный счёт (20 цифр), банк, БИК (9 цифр) и корр. счёт (20 цифр) — QR-код
                появится сразу.
              </p>
            )}
          </section>
        </aside>
      </div>

      <section className="prose-card no-print">
        <h2>Как оплатить по QR-коду и что такое формат ГОСТ</h2>
        <p>
          Код собирается прямо в браузере по стандарту <strong>ГОСТ Р 56042-2014 (ST00012)</strong> — ваши реквизиты
          никуда не передаются. Чтобы оплатить, откройте приложение любого российского банка, нажмите «Оплата по QR» и
          наведите камеру: получатель, счёт, БИК, назначение и сумма подставятся автоматически.
        </p>
        <p>
          Если нужен не только QR, но и полноценный счёт с позициями и суммой прописью, перейдите в{' '}
          <Link to="/schet/">генератор счёта на оплату</Link>. Подробнее о полях строки ST00012 читайте в гайде{' '}
          <Link to="/qr-kod-dlya-oplaty-gost/">«QR-код для оплаты по ГОСТ ST00012»</Link>.
        </p>
        {pages.qr.howTo ? (
          <ol className="qr-steps">
            {pages.qr.howTo.steps.map((step) => (
              <li key={step.name}>
                <strong>{step.name}.</strong> {step.text}
              </li>
            ))}
          </ol>
        ) : null}
      </section>

      <Faq page={pages.qr} />
      <Related current="/qr-kod-po-rekvizitam/" />
    </div>
  )
}
