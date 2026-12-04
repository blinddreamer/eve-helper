// Explainer + FAQ under each tool, so the page says what the tool does.
// FAQ answers use native <details>: no JS, and the text stays in the HTML for crawlers.
export default function ToolCopy({ heading, intro, faqs }) {
  return (
    <section className="container tool-copy">
      <div className="tool-copy-panel">
        <div className="tool-copy-intro">
          <h2>{heading}</h2>
          {intro.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        {faqs.length > 0 && (
          <div className="tool-copy-faq">
            {faqs.map(({ q, a }) => (
              <details key={q}>
                <summary>
                  <h3>{q}</h3>
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
