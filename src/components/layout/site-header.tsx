import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="brand" aria-label="Buildemics directory home">
          <span className="brand-mark" aria-hidden="true"><span /><span /><span /><span /></span>
          <span>buildemics<span className="brand-period">.</span></span>
        </Link>
        <nav aria-label="Main navigation" className="nav">
          <Link href="/" className="nav-active" aria-current="page">Directory</Link>
          <Link href="/#about">About</Link>
          <Link href="/dashboard">Your profile</Link>
        </nav>
      </div>
    </header>
  );
}
