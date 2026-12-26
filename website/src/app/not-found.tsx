export default function NotFound() {
  return (
    <section className="hero">
      <h1 className="display">Nothing here</h1>
      <p className="lede">This page doesn&apos;t exist.</p>
      <div className="actions">
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a full load also resets the demo */}
        <a href="/" className="glass-btn">
          Go to the front page
        </a>
      </div>
    </section>
  );
}
