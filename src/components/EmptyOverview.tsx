export function EmptyOverview() {
  const cards = [
    {
      title: "CIN structure (21 chars)",
      body: "Listing marker (L/U), 5-digit NIC, state code, incorporation year, company type & ROC number.",
    },
    {
      title: "LLPIN structure (AAA-1234)",
      body: "Prefix, 4-digit serial & formatted ID (listing, state, year & type marked Not applicable).",
    },
    {
      title: "Honest error diagnostics",
      body: "Segment-level errors, legacy & secondary state tags, and review status for unknown codes.",
    },
  ];

  return (
    <section aria-labelledby="what-this-checks-heading" className="mt-8">
      <h2
        id="what-this-checks-heading"
        className="mb-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-ink-muted"
      >
        What this checks
      </h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        {cards.map((card) => (
          <div
            key={card.title}
            className="rounded-xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
          >
            <h3 className="text-[13px] font-semibold text-ink-primary">
              {card.title}
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
              {card.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
