import { Breadcrumbs } from '../components/Breadcrumbs'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Faq } from '../components/Faq'
import { Field, TextInput } from '../components/Fields'
import { Related } from '../components/Related'
import { usePageSeo } from '../hooks/usePageSeo'
import { formatMoney, parseMoneyInput } from '../lib/money'
import { calcNpd, invoiceLink, NPD_BONUS_TOTAL, type NpdClient, type NpdMode } from '../lib/npd'
import { pages } from '../seo'

const percent = (rate: number) => `${Math.round(rate * 1000) / 10}%`.replace('.', ',')

export function NpdCalculatorPage() {
  usePageSeo(pages.npd)
  const [mode, setMode] = useState<NpdMode>('forward')
  const [client, setClient] = useState<NpdClient>('individual')
  const [useBonus, setUseBonus] = useState(false)
  const [bonusText, setBonusText] = useState(String(NPD_BONUS_TOTAL))
  const [amountText, setAmountText] = useState('10000')

  const amount = parseMoneyInput(amountText)
  const bonusRemaining = Math.min(NPD_BONUS_TOTAL, Math.max(0, parseMoneyInput(bonusText)))
  const result = useMemo(
    () => calcNpd(mode, { amount, client, useBonus, bonusRemaining }),
    [mode, amount, client, useBonus, bonusRemaining],
  )

  return (
    <>
      <Breadcrumbs items={[{ label: 'Главная', to: '/' }, { label: 'Калькулятор НПД' }]} />
      <h1>Калькулятор налога самозанятого (НПД)</h1>
      <p className="lead">
        Посчитайте налог 4% или 6% с учётом налогового вычета 10 000 ₽ и сумму на руки. Или наоборот: узнайте,
        сколько выставить в счёте, чтобы после налога получить нужную сумму. Из результата можно сразу сделать
        счёт.
      </p>

      <div className="calc-layout">
        <section className="panel" aria-label="Параметры расчёта">
          <div className="segmented" role="group" aria-label="Режим расчёта">
            <button
              type="button"
              className={mode === 'forward' ? 'active' : undefined}
              aria-pressed={mode === 'forward'}
              onClick={() => setMode('forward')}
            >
              Посчитать налог с суммы
            </button>
            <button
              type="button"
              className={mode === 'reverse' ? 'active' : undefined}
              aria-pressed={mode === 'reverse'}
              onClick={() => setMode('reverse')}
            >
              Сколько выставить в счёте, чтобы получить на руки
            </button>
          </div>

          <div className="form-grid" style={{ marginTop: 16 }}>
            <Field label={mode === 'forward' ? 'Сумма счёта или поступления, ₽' : 'Сколько нужно получить на руки, ₽'} span2>
              <TextInput
                inputMode="decimal"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                placeholder="Например, 25 000"
              />
            </Field>
          </div>

          <h2>Кто платит</h2>
          <div className="segmented" role="group" aria-label="Тип заказчика">
            <button
              type="button"
              className={client === 'individual' ? 'active' : undefined}
              aria-pressed={client === 'individual'}
              onClick={() => setClient('individual')}
            >
              Физическое лицо · {useBonus ? '3%' : '4%'}
            </button>
            <button
              type="button"
              className={client === 'business' ? 'active' : undefined}
              aria-pressed={client === 'business'}
              onClick={() => setClient('business')}
            >
              Юридическое лицо или ИП · {useBonus ? '4%' : '6%'}
            </button>
          </div>

          <h2>Налоговый вычет</h2>
          <label className="check">
            <input type="checkbox" checked={useBonus} onChange={(e) => setUseBonus(e.target.checked)} />
            <span>Есть налоговый вычет 10 000 ₽</span>
          </label>
          {useBonus ? (
            <div className="form-grid" style={{ marginTop: 12 }}>
              <Field
                label="Остаток вычета, ₽"
                hint={parseMoneyInput(bonusText) > NPD_BONUS_TOTAL ? 'Вычет не может быть больше 10 000 ₽ — учтём 10 000 ₽.' : undefined}
              >
                <TextInput inputMode="decimal" value={bonusText} onChange={(e) => setBonusText(e.target.value)} />
              </Field>
            </div>
          ) : null}
          <p className="muted-note">
            Вычет уменьшает налог на 1% дохода от физлиц и на 2% дохода от компаний и ИП, пока не закончатся
            10 000 ₽. Остаток видно в приложении «Мой налог».
          </p>
        </section>

        <section className="panel calc-result" aria-live="polite" aria-label="Результат расчёта">
          <h2>{mode === 'forward' ? 'Результат' : 'Сумма счёта'}</h2>
          <div className="result-main">
            <span>{mode === 'forward' ? 'Налог к уплате' : 'Выставить в счёте'}</span>
            <strong>{formatMoney(mode === 'forward' ? result.tax : result.gross)} ₽</strong>
          </div>
          <dl className="result-list">
            <div>
              <dt>Сумма счёта</dt>
              <dd>{formatMoney(result.gross)} ₽</dd>
            </div>
            <div>
              <dt>Налог НПД</dt>
              <dd>{formatMoney(result.tax)} ₽</dd>
            </div>
            <div>
              <dt>На руки после налога</dt>
              <dd>{formatMoney(result.net)} ₽</dd>
            </div>
            {useBonus ? (
              <>
                <div>
                  <dt>Израсходовано вычета</dt>
                  <dd>{formatMoney(result.bonusUsed)} ₽</dd>
                </div>
                <div>
                  <dt>Останется вычета</dt>
                  <dd>{formatMoney(result.bonusLeft)} ₽</dd>
                </div>
              </>
            ) : null}
            <div>
              <dt>Эффективная ставка</dt>
              <dd>
                {percent(result.effectiveRate)}
                {useBonus && result.bonusUsed > 0 && result.effectiveRate > result.reducedRate + 1e-9
                  ? ' (вычет покрывает снижение частично)'
                  : ''}
              </dd>
            </div>
          </dl>
          <div className="toolbar">
            <Link className="btn" to={invoiceLink(result.gross)} aria-disabled={result.gross <= 0}>
              Выставить счёт на эту сумму
            </Link>
          </div>
          <p className="muted-note">
            Расчёт справочный. Точную сумму налога и остаток вычета показывает приложение «Мой налог». После
            оплаты не забудьте сформировать чек.
          </p>
        </section>
      </div>

      <section className="faq prose">
        <h2>Как считается налог самозанятого</h2>
        <p>
          Самозанятые платят налог на профессиональный доход (НПД). Ставка зависит от того, кто заплатил: 4% с
          доходов от физических лиц и 6% с доходов от организаций и индивидуальных предпринимателей. Налог
          считается с каждого поступления автоматически в «Мой налог», платить его нужно раз в месяц.
        </p>
        <p>
          При регистрации самозанятому дают налоговый вычет 10 000 ₽. Он не возвращает деньги, а уменьшает сам
          налог: ставка 4% снижается до 3%, а 6% — до 4%. С каждого поступления от физлица из вычета
          списывается 1% суммы, с поступления от компании или ИП — 2%. Когда вычет закончится, ставки вернутся
          к 4% и 6%. Если остаток вычета меньше, чем нужно для полного снижения, налог уменьшается только на
          остаток — калькулятор учитывает и этот случай.
        </p>
        <h2>Пример расчёта</h2>
        <p>
          Заказчик-физлицо оплатил 30 000 ₽. Без вычета налог 1 200 ₽, на руки 28 800 ₽. С вычетом налог 900 ₽,
          на руки 29 100 ₽, а остаток вычета уменьшится на 300 ₽. Если платит ООО, налог с тех же 30 000 ₽ —
          1 800 ₽ без вычета или 1 200 ₽ с вычетом.
        </p>
        <h2>Обратный расчёт: сумма «на руки»</h2>
        <p>
          Часто с заказчиком договариваются о сумме, которую исполнитель хочет получить после налога. Тогда в
          счёте нужно указать больше: при ставке 4% сумма на руки делится на 0,96, при 6% — на 0,94. Если
          действует вычет, делитель 0,97 или 0,96. Переключите режим на «Сколько выставить в счёте, чтобы
          получить на руки», и калькулятор подберёт сумму с точностью до копейки.
        </p>
        <h2>Ограничения режима</h2>
        <p>
          НПД можно применять, пока доход с начала календарного года не превысил 2,4 млн ₽. У самозанятого не
          должно быть наёмных работников, а оказывать услуги бывшему работодателю нельзя в течение двух лет
          после увольнения.
        </p>
      </section>

      <Faq page={pages.npd} />
      <Related current="/kalkulyator-npd/" />
    </>
  )
}
