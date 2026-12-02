interface ToastProps {
  msg: string;
  type: "ok" | "error";
}

export function Toast({ msg, type }: ToastProps) {
  return (
    <div
      className="fixed bottom-6 right-6 z-[9999] flex items-center gap-3 px-5 py-4 rounded-2xl shadow-2xl text-sm font-medium"
      style={{
        background: type === "error" ? "#7A1F00" : "var(--brown)",
        color: "var(--cream)",
        fontFamily: "var(--font-body)",
      }}
    >
      {type === "ok" ? (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FF9644" strokeWidth="2.5"><path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="10"/></svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFCE99" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>
      )}
      {msg}
    </div>
  );
}
