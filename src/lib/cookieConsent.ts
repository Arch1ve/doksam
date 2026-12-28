/**
 * Уведомление о cookies: хранение выбора посетителя.
 *
 * Выбор хранится в localStorage под ключом `doksam-cookie-ok`.
 * Если localStorage недоступен (приватный режим Safari, запрет хранилища),
 * функции не бросают исключений: баннер просто скрывается до конца сессии.
 */

export const COOKIE_OK_KEY = 'doksam-cookie-ok'

type ReadableStorage = Pick<Storage, 'getItem'>
type WritableStorage = Pick<Storage, 'setItem'>

function defaultStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/** Показывать ли баннер: нет, если посетитель уже нажал «Понятно». */
export function shouldShowCookieBanner(storage: ReadableStorage | null = defaultStorage()): boolean {
  try {
    if (!storage) return true
    return storage.getItem(COOKIE_OK_KEY) !== '1'
  } catch {
    return true
  }
}

/** Запомнить выбор. Возвращает true, если удалось сохранить в localStorage. */
export function rememberCookieOk(storage: WritableStorage | null = defaultStorage()): boolean {
  try {
    if (!storage) return false
    storage.setItem(COOKIE_OK_KEY, '1')
    return true
  } catch {
    return false
  }
}
