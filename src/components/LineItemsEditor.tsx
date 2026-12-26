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
        <div className="item-row" key={item.id}>
          <Field label={`Позиция ${index + 1}`}>
            <TextInput
              value={item.name}
              onChange={(event) => update(item.id, { name: event.target.value })}
              placeholder="Наименование работы или услуги"
            />
          </Field>
          <Field label="Ед.">
            <TextInput value={item.unit} onChange={(event) => update(item.id, { unit: event.target.value })} />
          </Field>
          <Field label="Кол-во">
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={item.quantity}
              onChange={(event) => update(item.id, { quantity: Number(event.target.value) })}
            />
          </Field>
          <Field label="Цена, ₽">
            <TextInput
              type="number"
              min="0"
              step="0.01"
              value={item.price}
              onChange={(event) => update(item.id, { price: Number(event.target.value) })}
            />
          </Field>
          <div className="field">
            <span>Сумма</span>
            <strong>{formatMoney(lineTotal(item))} ₽</strong>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => onChange(items.filter((row) => row.id !== item.id))}
              disabled={items.length === 1}
            >
              Удалить
            </button>
          </div>
        </div>
      ))}
      <button type="button" className="btn-secondary" onClick={() => onChange([...items, emptyItem()])}>
        Добавить позицию
      </button>
    </div>
  )
}
