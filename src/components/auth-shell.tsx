import Link from "next/link";

export function AuthShell({ eyebrow = "YOUR NEXT RIDE STARTS HERE", title, intro, children }: {
  eyebrow?: string; title: string; intro: string; children: React.ReactNode;
}) {
  return <main id="main-content" className="auth-page">
    <div className="auth-intro"><p className="eyebrow"><span className="accent-line" />{eyebrow}</p><h1>{title}</h1><p>{intro}</p><Link className="auth-text-link" href="/catalog">← Explore parts as a guest</Link></div>
    <div className="auth-panel">{children}</div>
  </main>;
}
