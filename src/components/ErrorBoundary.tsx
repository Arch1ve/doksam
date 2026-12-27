import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  fallbackHtml: string
  children: ReactNode
}

interface State {
  failed: boolean
}

/**
 * Если приложение падает при рендере, React 19 размонтирует корень и страница становится пустой.
 * Вместо этого показываем заранее отрисованный сервером HTML (он читается и без JavaScript)
 * и ссылку на обновление страницы.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('ДокСам: ошибка рендера', error, info.componentStack)
  }

  render() {
    if (this.state.failed) {
      if (this.props.fallbackHtml.trim()) {
        return <div dangerouslySetInnerHTML={{ __html: this.props.fallbackHtml }} />
      }
      return (
        <main style={{ padding: 24, fontFamily: 'sans-serif' }}>
          <h1>ДокСам</h1>
          <p>
            Не удалось показать страницу. <a href={import.meta.env.BASE_URL}>Обновить</a>
          </p>
        </main>
      )
    }
    return this.props.children
  }
}
