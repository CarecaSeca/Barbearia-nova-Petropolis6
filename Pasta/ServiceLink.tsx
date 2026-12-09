"use client";
import type { ReactNode } from "react";

/** Link de serviço: pré-seleciona o serviço no formulário de agendamento e rola até ele. */
export default function ServiceLink({ id, children, label }: { id: number; children: ReactNode; label: string }) {
  return (
    <a
      href="#agendar"
      aria-label={label}
      onClick={() => window.dispatchEvent(new CustomEvent("booking:select", { detail: id }))}
      className="group block py-5 transition-colors"
    >
      {children}
    </a>
  );
}
