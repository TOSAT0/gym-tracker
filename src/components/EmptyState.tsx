type Props = { title: string; text: string }

export function EmptyState({ title, text }: Props) {
  return (
    <section className="empty">
      <h2>{title}</h2>
      <p>{text}</p>
    </section>
  )
}
