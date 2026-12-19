"use client";

import { useState, type FormEvent } from "react";
import type { SiteServiceCard } from "@/lib/site-content";

type SubmissionState =
  | { kind: "idle"; message: string }
  | { kind: "submitting"; message: string }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

const initialState: SubmissionState = { kind: "idle", message: "" };

export default function InquiryForm({
  services,
}: {
  services: SiteServiceCard[];
}) {
  const [state, setState] = useState(initialState);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState({ kind: "submitting", message: "Sending your inquiry…" });

    const formData = new FormData(form);
    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      company: String(formData.get("company") ?? ""),
      service: String(formData.get("service") ?? ""),
      message: String(formData.get("message") ?? ""),
    };

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
      const response = await fetch(
        `${apiUrl}/api/public/tenants/transbest/inquiries`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (!response.ok) {
        throw new Error("The inquiry could not be saved.");
      }

      form.reset();
      setState({
        kind: "success",
        message: "Thank you. Your inquiry was saved for this local demo.",
      });
    } catch {
      setState({
        kind: "error",
        message:
          "We could not submit this demo inquiry. Check that the local API is running, then try again.",
      });
    }
  }

  return (
    <form className="inquiry-form" onSubmit={handleSubmit}>
      <div className="form-row">
        <label>
          Your name *
          <input
            autoComplete="name"
            maxLength={120}
            name="name"
            placeholder="Full name"
            required
          />
        </label>
        <label>
          Work email *
          <input
            autoComplete="email"
            maxLength={254}
            name="email"
            placeholder="you@company.com"
            required
            type="email"
          />
        </label>
      </div>
      <div className="form-row">
        <label>
          Company
          <input
            autoComplete="organization"
            maxLength={160}
            name="company"
            placeholder="Company name"
          />
        </label>
        <label>
          Service
          <select defaultValue="" name="service">
            <option value="">Select a service</option>
            {services.map((service) => (
              <option key={service.label} value={service.label}>
                {service.title} ({service.label})
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Shipment details *
        <textarea
          maxLength={4000}
          name="message"
          placeholder="Origin, destination, cargo type, volume, and target timing"
          required
          rows={4}
        />
      </label>
      <button
        className="button button-dark form-submit"
        disabled={state.kind === "submitting"}
        type="submit"
      >
        {state.kind === "submitting" ? "Sending…" : "Send inquiry"}
        <span aria-hidden="true">↗</span>
      </button>
      <p
        aria-live="polite"
        className="form-feedback"
        data-error={state.kind === "error"}
        role={state.kind === "error" ? "alert" : "status"}
      >
        {state.message}
      </p>
    </form>
  );
}
