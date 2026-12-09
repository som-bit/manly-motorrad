"use client";

import { useEffect, useState } from "react";

// Visual shortcut for touch screens only. It is hidden from assistive technology and the tab order:
// keyboard and screen-reader users reach the real "Add to cart" button in the buy panel, so its name is never duplicated.
export function MobileBuyBar({ price }: { price: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const actions = document.querySelector(".product-actions");
    if (!actions || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top > 0);
    });
    observer.observe(actions);
    return () => observer.disconnect();
  }, []);

  function buy() {
    const actions = document.querySelector<HTMLElement>(".product-actions");
    const primary = actions?.querySelector<HTMLButtonElement>(".product-cart-primary:not(:disabled)");
    primary?.click();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    actions?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  }

  return <div className="mobile-buy-bar" aria-hidden="true" data-visible={visible}>
    <span className="mobile-buy-price">{price}</span>
    <button type="button" className="primary-link" tabIndex={-1} onClick={buy}>Add to cart</button>
  </div>;
}
