import { formatUpdatedRu, UPDATED_AT, type AnswerBlock as AnswerBlockData } from '../content/answers'

/** Строка «Обновлено: дд.мм.гггг» с машиночитаемой датой. */
export function UpdatedNote({ date = UPDATED_AT }: { date?: string }) {
  return (
    <p className="answer-updated">
      Обновлено: <time dateTime={date}>{formatUpdatedRu(date)}</time>
    </p>
  )
}

/** Прямой ответ в начале страницы (answer-first) для нейросетей и читателей. */
export function AnswerLead({ block, date }: { block?: AnswerBlockData; date?: string }) {
  if (!block) return null
  return (
    <div className="answer-lead" data-answer="true">
      <p>
        <strong>Коротко: </strong>
        {block.answer}
      </p>
      <UpdatedNote date={date} />
    </div>
  )
}

/** Ключевые факты списком или таблицей, видимые шаги HowTo и официальные источники. */
export function AnswerFacts({
  block,
  date,
  showUpdated = true,
}: {
  block?: AnswerBlockData
  date?: string
  showUpdated?: boolean
}) {
  if (!block) return null
  const hasBody = block.facts?.length || block.table || block.steps?.length || block.sources?.length
  if (!hasBody && !showUpdated) return null
  return (
    <section className="answer-facts no-print" aria-label={block.factsTitle ?? 'Коротко о главном'}>
      {block.factsTitle && (block.facts?.length || block.table) ? <h2>{block.factsTitle}</h2> : null}
      {block.table ? (
        <div className="table-wrap">
          <table className="guide-table answer-table">
            {block.table.caption ? <caption>{block.table.caption}</caption> : null}
            <thead>
              <tr>
                {block.table.headers.map((header) => (
                  <th key={header} scope="col">{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.table.rows.map((row) => (
                <tr key={row[0]}>
                  {row.map((cell, idx) => (
                    <td key={row[0] + '-' + idx} data-label={block.table!.headers[idx]}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {block.facts?.length ? (
        <ul>
          {block.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
      ) : null}
      {block.steps?.length ? (
        <>
          <h2>{block.stepsTitle ?? 'Пошагово'}</h2>
          <ol className="answer-steps">
            {block.steps.map((step) => (
              <li key={step.name}>
                <strong>{step.name}.</strong> {step.text}
              </li>
            ))}
          </ol>
        </>
      ) : null}
      {block.sources?.length ? (
        <p className="answer-sources">
          Источники:{' '}
          {block.sources.map((source, idx) => (
            <span key={source.href}>
              {idx > 0 ? '; ' : ''}
              <a href={source.href} target="_blank" rel="noopener noreferrer">{source.label}</a>
            </span>
          ))}
          .
        </p>
      ) : null}
      {showUpdated ? <UpdatedNote date={date} /> : null}
    </section>
  )
}
