import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

export function Field({
  label,
  hint,
  note,
  span2,
  children,
}: {
  label: string
  hint?: string | null
  note?: string | null
  span2?: boolean
  children: ReactNode
}) {
  return (
    <label className={`field${span2 ? ' span-2' : ''}`}>
      <span>{label}</span>
      {children}
      {hint ? <em className="hint">{hint}</em> : note ? <em className="field-note">{note}</em> : null}
    </label>
  )
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} />
}

export function SelectInput(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} />
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} />
}
