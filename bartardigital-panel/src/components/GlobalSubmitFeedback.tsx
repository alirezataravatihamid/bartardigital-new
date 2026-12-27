"use client";

import { useEffect } from "react";

export function GlobalSubmitFeedback() {
  useEffect(() => {
    const onSubmit = (event: Event) => {
      const form = event.target instanceof HTMLFormElement ? event.target : null;
      if (!form) return;
      const submitter = (event as SubmitEvent).submitter instanceof HTMLElement
        ? (event as SubmitEvent).submitter as HTMLElement
        : form.querySelector<HTMLElement>('button[type="submit"],input[type="submit"]');
      form.dataset.submitting = "true";
      submitter?.setAttribute("aria-busy", "true");
      window.setTimeout(() => {
        delete form.dataset.submitting;
        submitter?.removeAttribute("aria-busy");
      }, 1200);
    };
    document.addEventListener("submit", onSubmit, true);
    return () => document.removeEventListener("submit", onSubmit, true);
  }, []);
  return null;
}
