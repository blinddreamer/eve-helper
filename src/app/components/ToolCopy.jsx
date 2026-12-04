// Plain-text explainer + FAQ rendered under each tool, so the page says what the tool does.
export default function ToolCopy({ heading, intro, faqs }) {
  return (
    <section className="container tool-copy">
      <h2>{heading}</h2>
      {intro.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {faqs.length > 0 && <h2>FAQ</h2>}
      {faqs.map(({ q, a }) => (
        <div key={q}>
          <h3>{q}</h3>
          <p>{a}</p>
        </div>
      ))}
    </section>
  );
}
