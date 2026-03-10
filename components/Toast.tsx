"use client";

import { useEffect } from "react";

interface ToastProps {
  message: string;
  onDone: () => void;
}

export default function Toast({ message, onDone }: ToastProps) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-xl text-sm font-medium text-white animate-fade-up"
      style={{
        background: "linear-gradient(135deg, #e040fb 0%, #7c3aed 100%)",
        boxShadow: "0 0 24px rgba(224,64,251,0.4)",
      }}
    >
      {message}
    </div>
  );
}
