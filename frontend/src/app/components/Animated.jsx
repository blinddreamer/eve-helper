// Short opacity-only fade on page entry, in CSS so server-rendered content paints
// without waiting for JS. Opacity is fine under reduced motion (nothing moves).
export default function AnimatedContent({ children }) {
  return <div className="fade-in">{children}</div>;
}
