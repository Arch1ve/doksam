import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { Faq } from '../components/Faq'
import { Field, TextInput } from '../components/Fields'
import { Related } from '../components/Related'
import { AnswerFacts } from '../components/AnswerBlock'
import { pageAnswers } from '../content/answers'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatMoney } from '../lib/money'
import {
  NPD_BONUS_TOTAL,
  calcNpd,
  clampBonus,
  invoiceLink,
  type NpdClient,
  type NpdMode,
} from '../lib/npd'
import { pages } from '../seo'
import { track } from '../analytics'

const presets = [10000, 30000, 50000, 100000]

function formatRate(rate: number): string {
  return (rate * 100).toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + '%'
}

export function NpdCalculatorPage() {
  usePageSeo(pages.npd)
  const [mode, setMode] = useState<NpdMode>('forward')
  const [client, setClient] = useState<NpdClient>('individual')
  const [amountInput, setAmountInput] = useState('30000')
  const [useBonus, setUseBonus] = useState(true)
  const [bonusInput, setBonusInput] = useState(String(NPD_BONUS_TOTAL))

  const used = useRef(false)
  /** npd-calc-use: первое действие пользователя в калькуляторе, один раз за показ страницы. */
  const markUse = () => {
    if (used.current) return
    used.current = true
    track('npd-calc-use')
  }

  const amount = Math.max(0, Number(amountInput.replace(',', '.')) || 0)
  const bonusRemaining = useBonus ? clampBonus(Number(bonusInput.replace(',', '.')) || 0) : 0

  const result = useMemo(
    () => calcNpd(mode, { amount, client, useBonus, bonusRemaining }),
    [amount, client, useBonus, bonusRemaining, mode],
  )

  const baseRatePct = client === 'individual' ? '4%' : '6%'
  const bonusUsedPct = Math.min(100, Math.round(((NPD_BONUS_TOTAL - result.bonusLeft) / NPD_BONUS_TOTAL) * 100))
  const bonusThisDealPct = Math.min(100, Math.round((result.bonusUsed / NPD_BONUS_TOTAL) * 100))

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Калькулятор НПД' }]} />
      <div className="tool-header">
        <div>
          <h1>Калькулятор налога самозанятого (НПД)</h1>
          <p className="lead">
            Посчитайте налог 4% или 6% с учётом вычета 10 000 ₽ и сумму на руки — или узнайте, сколько выставить в
            счёте, чтобы получить нужную сумму после налога.
          </p>
        </div>
      </div>

      <div className="workspace calc-workspace">
        <section className="form-card no-print">
          <div className="calc-group">
            <span className="calc-group-label">Режим расчёта</span>
            <div className="segmented" role="tablist" aria-label="Режим расчёта">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'forward'}
                className={mode === 'forward' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => {
                markUse()
                setMode('forward')
              }}
              >
                Налог с суммы
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'reverse'}
                className={mode === 'reverse' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => {
                markUse()
                setMode('reverse')
              }}
              >
                Сумма на руки
              </button>
            </div>
          </div>

          <div className="calc-group">
            <span className="calc-group-label">Кто платит</span>
            <div className="segmented" role="tablist" aria-label="Тип заказчика">
              <button
                type="button"
                role="tab"
                aria-selected={client === 'individual'}
                className={client === 'individual' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => {
                markUse()
                setClient('individual')
              }}
              >
                Физлицо · 4%
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={client === 'business'}
                className={client === 'business' ? 'seg-btn active' : 'seg-btn'}
                onClick={() => {
                markUse()
                setClient('business')
              }}
              >
                ООО/ИП · 6%
              </button>
            </div>
          </div>

          <div className="calc-group">
            <Field label={mode === 'forward' ? 'Сумма счёта или поступления, ₽' : 'Нужная сумма на руки, ₽'}>
              <TextInput
                type="number"
                min="0"
                step="100"
                inputMode="decimal"
                className="input-lg num"
                value={amountInput}
                onChange={(e) => {
                  markUse()
                  setAmountInput(e.target.value)
                }}
              />
            </Field>
            <div className="preset-row" aria-label="Быстрый выбор суммы">
              {presets.map((val) => (
                <button
                  key={val}
                  type="button"
                  className={amount === val ? 'preset-chip active num' : 'preset-chip num'}
                  onClick={() => {
                  markUse()
                  setAmountInput(String(val))
                }}
                >
                  {val.toLocaleString('ru-RU')} ₽
                </button>
              ))}
            </div>
          </div>

          <div className="calc-bonus-box">
            <label className="checkbox-row">
              <input type="checkbox" checked={useBonus} onChange={(e) => {
                  markUse()
                  setUseBonus(e.target.checked)
                }} />
              <span>Учитывать налоговый вычет 10 000 ₽</span>
            </label>
            {useBonus ? (
              <div className="calc-bonus-inner">
                <Field label="Остаток вычета в «Мой налог», ₽">
                  <TextInput
                    type="number"
                    min="0"
                    max={NPD_BONUS_TOTAL}
                    step="100"
                    inputMode="decimal"
                    className="num"
                    value={bonusInput}
                    onChange={(e) => {
                    markUse()
                    setBonusInput(e.target.value)
                  }}
                  />
                </Field>
                <div className="bonus-meter">
                  <div className="bonus-meter-head">
                    <span>Использование вычета 10 000 ₽</span>
                    <strong className="num">Останется {formatMoney(result.bonusLeft)} ₽</strong>
                  </div>
                  <div className="bonus-bar" aria-hidden="true">
                    <div
                      className="bonus-bar-used"
                      style={{ width: `${Math.max(0, bonusUsedPct - bonusThisDealPct)}%` }}
                    />
                    <div className="bonus-bar-deal" style={{ width: `${bonusThisDealPct}%` }} />
                  </div>
                  <div className="bonus-meter-legend">
                    <span>
                      Спишется с этой оплаты: <strong className="num">{formatMoney(result.bonusUsed)} ₽</strong>
                    </span>
                    <span>Снижает ставку на {client === 'individual' ? '1%' : '2%'}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="muted-note">
                Вычет уменьшает налог на 1% дохода от физлиц (ставка 3% вместо 4%) и на 2% от компаний и ИП (4%
                вместо 6%), пока не закончатся 10 000 ₽.
              </p>
            )}
          </div>
        </section>

        <aside className="calc-result-card">
          <div className="calc-hero-metric">
            <div className="calc-hero-top">
              <span className="summary-label">
                {mode === 'forward' ? 'Налог к уплате' : 'Сумма к выставлению в счёте'}
              </span>
              <span className="status-pill status-pill-ok num">
                {formatRate(result.effectiveRate)}
                {result.bonusUsed > 0 ? ` вместо ${baseRatePct}` : ''}
              </span>
            </div>
            <div className="calc-big-num num">
              {formatMoney(mode === 'forward' ? result.tax : result.gross)} ₽
            </div>
            <div className="calc-sub-metric">
              {mode === 'forward' ? (
                <>
                  На руки останется <strong className="num">{formatMoney(result.net)} ₽</strong>
                </>
              ) : (
                <>
                  Налог составит <strong className="num">{formatMoney(result.tax)} ₽</strong>, на руки —{' '}
                  <strong className="num">{formatMoney(result.net)} ₽</strong>
                </>
              )}
            </div>
          </div>

          <dl className="calc-breakdown">
            <div>
              <dt>Сумма счёта</dt>
              <dd className="num">{formatMoney(result.gross)} ₽</dd>
            </div>
            <div>
              <dt>Налог НПД ({formatRate(result.effectiveRate)})</dt>
              <dd className="num">− {formatMoney(result.tax)} ₽</dd>
            </div>
            {result.bonusUsed > 0 ? (
              <div className="calc-row-accent">
                <dt>Экономия за счёт вычета</dt>
                <dd className="num">{formatMoney(result.bonusUsed)} ₽</dd>
              </div>
            ) : null}
            <div className="calc-row-total">
              <dt>На руки после налога</dt>
              <dd className="num">{formatMoney(result.net)} ₽</dd>
            </div>
          </dl>

          <Link className="btn btn-lg btn-full" to={invoiceLink(result.gross)} onClick={() => track('goto-npd-schet')}>
            Выставить счёт на эту сумму
          </Link>
          <p className="muted-note">
            Расчёт справочный. Точную сумму налога и остаток вычета показывает приложение «Мой налог». После оплаты не
            забудьте сформировать чек.
          </p>
        </aside>
      </div>

      <article className="panel prose-card no-print">
        <div className="prose-inner">
          <h2>Как считается налог самозанятого</h2>
          <p>
            Самозанятые платят налог на профессиональный доход (НПД). Ставка зависит от того, кто платит: 4% с доходов
            от физических лиц и 6% с доходов от организаций и индивидуальных предпринимателей. Налог считается с
            каждого поступления автоматически в «Мой налог», платить его нужно раз в месяц до 28-го числа.
          </p>
          <p>
            При регистрации самозанятому дают налоговый вычет 10 000 ₽. Он не возвращается деньгами, а уменьшает сам
            налог: ставки 4% снижаются до 3%, и 6% — до 4%. С каждого поступления от физлица из вычета списывается 1%
            суммы, с поступления от компании или ИП — 2%. Когда вычет закончится, ставки вернутся к 4% и 6%.
          </p>
          <h2>Пример расчёта</h2>
          <p>
            Заказчик-физлицо оплатил 30 000 ₽. Без вычета налог 1 200 ₽, на руки 28 800 ₽. С вычетом налог 900 ₽, на
            руки 29 100 ₽, а остаток вычета уменьшится на 300 ₽. Если платит ООО, налог с тех же 30 000 ₽ — 1 800 ₽
            без вычета или 1 200 ₽ с вычетом.
          </p>
          <h2>Обратный расчёт: сумма «на руки»</h2>
          <p>
            Часто с заказчиком договариваются о сумме, которую исполнитель хочет получить после налога. Тогда в счёте
            нужно указать больше: при ставке 4% сумма на руки делится на 0,96, при 6% — на 0,94. Если действует вычет,
            делитель 0,97 или 0,96. Переключите режим на «Сумма на руки», и калькулятор подберёт сумму с
            точностью до копейки.
          </p>
          <h2>Ограничения режима</h2>
          <p>
            НПД можно применять, пока доход с начала календарного года не превысил 2,4 млн ₽. У самозанятого не должно
            быть наёмных работников, а оказывать услуги бывшему работодателю нельзя в течение двух лет после
            увольнения.
          </p>
        </div>
      </article>

      <AnswerFacts
        block={{ ...pageAnswers['/kalkulyator-npd/'], stepsTitle: pages.npd.howTo?.name, steps: pages.npd.howTo?.steps }}
      />
      <Faq page={pages.npd} />
      <Related current="/kalkulyator-npd/" />
    </>
  )
}
