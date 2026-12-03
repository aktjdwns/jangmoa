import type { ReactNode } from 'react';

type Props = { en: string; title: string; sub?: string; children: ReactNode };

export function Section({ en, title, sub, children }: Props) {
  return (
    <section className="wrap section">
      <div className="section-head">
        <div className="section-en">{en}</div>
        <h2 className="section-title">{title}</h2>
        {sub && <div className="section-sub">{sub}</div>}
      </div>
      {children}
    </section>
  );
}
