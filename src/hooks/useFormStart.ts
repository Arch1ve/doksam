import { useRef, type FormEvent } from 'react'
import { track, type DocType } from '../analytics'

/**
 * Возвращает обработчики для контейнера формы: первое действие пользователя
 * (ввод, выбор) шлёт form-start-<doc> один раз за показ страницы.
 * Программное заполнение (пример, черновик) событий input/change не вызывает.
 */
export function useFormStart(doc: DocType) {
  const sent = useRef(false)
  const mark = (_event?: FormEvent) => {
    if (sent.current) return
    sent.current = true
    track(`form-start-${doc}`)
  }
  return { onInput: mark, onChange: mark }
}
