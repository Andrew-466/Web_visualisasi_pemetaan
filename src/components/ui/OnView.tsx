import { useEffect, useRef, useState, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** Tinggi penampung sebelum isi dimuat, agar halaman tidak melompat saat isi muncul. */
  minHeight?: number;
  /** Id penampung, supaya tautan #anchor tetap bisa diarahkan ke sini sebelum isi dimuat. */
  id?: string;
  /** Mulai memuat saat penampung berjarak segini dari layar. */
  margin?: string;
}

/** Merender children hanya setelah penampungnya mendekati layar (menunda unduhan kode/komponen berat). */
export function OnView({ children, minHeight = 400, id, margin = "600px 0px" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (show) return;
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") { setShow(true); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { setShow(true); io.disconnect(); }
    }, { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [show, margin]);

  return show ? <>{children}</> : <div ref={ref} id={id} style={{ minHeight }} />;
}
