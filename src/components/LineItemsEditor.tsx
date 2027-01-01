import { useState } from 'react'
import type { LineItem } from '../lib/types'
import { emptyItem } from '../lib/types'
import { collapseLineItem, formatMoney, lineTotal } from '../lib/money'
import { Field, TextInput } from './Fields'

function ItemRow({
  item,
  index,
  single,
  onUpdate,
  onRemove,
}: {
  item: LineItem
  index: number
  single: boolean
  onUpdate: (patch: Partial<LineItem>) => void
  onRemove: () => void
}) {
  const [detailed, setDetailed] = useState(() => item.quantity !== 1 || item.unit !== 'усл.')
  const showDetails = detailed || item.quantity !== 1 || item.unit !== 'усл.'
  const collapse = () => {
    onUpdate(collapseLineItem(item))
    setDetailed(false)
  }

  return (
    <div className={single ? 'mvp-item' : 'mvp-item mvp-item-multi'}>
      {single ? null : (
        <div className="item-card-head">
          <span className="item-index">Услуга {index + 1}</span>
          <button
            type="button"
            className="btn-icon-remove"
            onClick={onRemove}
            aria-label={`Удалить услугу ${index + 1}`}
            title="Удалить услугу"
          >
            ×
          </button>
        </div>
      )}
      <div className="item-card-fields">
        <Field label="Что сделали">
          <TextInput
            value={item.name}
            onChange={(event) => onUpdate({ name: event.target.value })}
            placeholder="Наименование работы или услуги"
          />
        </Field>
        <div className={showDetails ? 'item-nums-row' : 'mvp-item-price'}>
          {showDetails ? (
            <>
              <Field label="Ед.">
                <TextInput value={item.unit} onChange={(event) => { setDetailed(true); onUpdate({ unit: event.target.value }) }} placeholder="усл." />
              </Field>
              <Field label="Кол-во" check={index === 0 && item.price > 0 && !(item.quantity > 0) ? 'items' : undefined}>
                <TextInput
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="1"
                  value={item.quantity === 0 ? '' : item.quantity}
                  onChange={(event) => {
                    setDetailed(true)
                    onUpdate({ quantity: Math.max(0, Number(event.target.value) || 0) })
                  }}
                />
              </Field>
            </>
          ) : null}
          <Field label={showDetails ? 'Цена, ₽' : 'Сумма, ₽'} check={index === 0 && !(item.price > 0 && !(item.quantity > 0)) ? 'items' : undefined}>
            <TextInput
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              value={item.price === 0 ? '' : item.price}
              onChange={(event) => onUpdate({ price: Math.max(0, Number(event.target.value) || 0) })}
            />
          </Field>
        </div>
        <div className="mvp-item-foot">
          {showDetails ? (
            <>
              <button type="button" className="link-btn mvp-collapse" aria-expanded="true" onClick={collapse}>
                × Без количества
              </button>
              <span className="num">Сумма: {formatMoney(lineTotal(item))} ₽</span>
            </>
          ) : (
            <button type="button" className="link-btn" aria-expanded="false" onClick={() => setDetailed(true)}>
              Указать количество
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function LineItemsEditor({
  items,
  onChange,
}: {
  items: LineItem[]
  onChange: (items: LineItem[]) => void
}) {
  return (
    <div className="items">
      {items.map((item, index) => (
        <ItemRow
          key={item.id}
          item={item}
          index={index}
          single={items.length === 1}
          onUpdate={(patch) => onChange(items.map((row) => (row.id === item.id ? { ...row, ...patch } : row)))}
          onRemove={() => onChange(items.filter((row) => row.id !== item.id))}
        />
      ))}
      <button type="button" className="link-btn mvp-add" data-check={items.length === 0 ? 'items' : undefined} onClick={() => onChange([...items, emptyItem()])}>
        + Ещё услуга
      </button>
    </div>
  )
}
