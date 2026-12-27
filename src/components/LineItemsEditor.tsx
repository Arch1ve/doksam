import type { LineItem } from '../lib/types'
import { emptyItem } from '../lib/types'
import { formatMoney, lineTotal } from '../lib/money'
import { Field, TextInput } from './Fields'

export function LineItemsEditor({
  items,
  onChange,
}: {
  items: LineItem[]
  onChange: (items: LineItem[]) => void
}) {
  const update = (id: string, patch: Partial<LineItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }

  return (
    <div className="items">
      {items.map((item, index) => (
        <div className="item-card" key={item.id}>
          <div className="item-card-head">
            <span className="item-index">Позиция {index + 1}</span>
            <div className="item-head-right">
              <strong className="num item-subtotal">{formatMoney(lineTotal(item))} ₽</strong>
              <button
                type="button"
                className="btn-icon-remove"
                onClick={() => onChange(items.filter((row) => row.id !== item.id))}
                disabled={items.length === 1}
                aria-label={`Удалить позицию ${index + 1}`}
                title="Удалить позицию"
              >
                ×
              </button>
            </div>
          </div>
          <div className="item-card-fields">
            <Field label="Наименование работы или услуги" span2>
              <TextInput
                value={item.name}
                onChange={(event) => update(item.id, { name: event.target.value })}
                placeholder="Наименование работы или услуги"
              />
            </Field>
            <div className="item-nums-row">
              <Field label="Ед.">
                <TextInput value={item.unit} onChange={(event) => update(item.id, { unit: event.target.value })} placeholder="усл." />
              </Field>
              <Field label="Кол-во">
                <TextInput
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="1"
                  value={item.quantity === 0 ? '' : item.quantity}
                  onChange={(event) => update(item.id, { quantity: Math.max(0, Number(event.target.value) || 0) })}
                />
              </Field>
              <Field label="Цена, ₽">
                <TextInput
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  placeholder="0"
                  value={item.price === 0 ? '' : item.price}
                  onChange={(event) => update(item.id, { price: Math.max(0, Number(event.target.value) || 0) })}
                />
              </Field>
            </div>
          </div>
        </div>
      ))}
      <button type="button" className="btn-secondary btn-add-item" onClick={() => onChange([...items, emptyItem()])}>
        + Добавить позицию
      </button>
    </div>
  )
}
