"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  DEMO_SITE_CONTENT,
  isSiteContent,
  type SiteContent,
} from "@/lib/site-content";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function StaffSitePage() {
  const router = useRouter();
  const [content, setContent] = useState<SiteContent>(DEMO_SITE_CONTENT);
  const [message, setMessage] = useState("Loading your site draft…");
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadDraft() {
      try {
        const response = await fetch(`${API_URL}/api/staff/site`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (response.status === 401) {
          router.replace("/staff/login");
          return;
        }
        if (!response.ok) {
          setMessage(
            response.status === 403
              ? "Only a company administrator can edit this site."
              : "Could not load the site profile.",
          );
          return;
        }

        const body: unknown = await response.json();
        if (
          typeof body !== "object" ||
          body === null ||
          !("draftContent" in body) ||
          !isSiteContent(body.draftContent) ||
          !("publishedAt" in body) ||
          (body.publishedAt !== null && typeof body.publishedAt !== "string")
        ) {
          setMessage("The API returned an invalid site profile.");
          return;
        }
        setContent(body.draftContent);
        setPublishedAt(body.publishedAt);
        setLoaded(true);
        setMessage("");
      } catch {
        if (!controller.signal.aborted) {
          setMessage("Could not reach the local API. Make sure it is running.");
        }
      }
    }

    void loadDraft();
    return () => controller.abort();
  }, [router]);

  function updateField<K extends keyof SiteContent>(
    key: K,
    value: SiteContent[K],
  ) {
    setContent((current) => ({ ...current, [key]: value }));
  }

  async function saveDraft(): Promise<boolean> {
    const response = await fetch(`${API_URL}/api/staff/site/draft`, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(content),
    });
    if (response.status === 401) {
      router.replace("/staff/login");
      return false;
    }
    if (!response.ok) {
      setMessage(
        response.status === 403
          ? "Only a company administrator can edit this site."
          : "The draft could not be saved. Check the form and try again.",
      );
      return false;
    }

    const body: unknown = await response.json();
    if (
      typeof body !== "object" ||
      body === null ||
      !("draftContent" in body) ||
      !isSiteContent(body.draftContent)
    ) {
      setMessage("The API returned an invalid saved draft.");
      return false;
    }
    setContent(body.draftContent);
    setMessage("Draft saved. It is not public until you publish it.");
    return true;
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    try {
      await saveDraft();
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    setBusy(true);
    try {
      if (!(await saveDraft())) {
        return;
      }
      const response = await fetch(`${API_URL}/api/staff/site/publish`, {
        method: "POST",
        credentials: "include",
      });
      if (response.status === 401) {
        router.replace("/staff/login");
        return;
      }
      if (!response.ok) {
        setMessage(
          response.status === 403
            ? "Only a company administrator can publish this site."
            : "The saved draft could not be published.",
        );
        return;
      }
      const body: unknown = await response.json();
      if (
        typeof body !== "object" ||
        body === null ||
        !("publishedAt" in body) ||
        typeof body.publishedAt !== "string" ||
        !("content" in body) ||
        !isSiteContent(body.content)
      ) {
        setMessage("The API returned an invalid publish result.");
        return;
      }
      setContent(body.content);
      setPublishedAt(body.publishedAt);
      setMessage("Your current draft is now published on the public site.");
    } catch {
      setMessage("Could not reach the local API. Make sure it is running.");
    } finally {
      setBusy(false);
    }
  }

  function updateService(
    index: number,
    key: "label" | "title" | "description",
    value: string,
  ) {
    setContent((current) => ({
      ...current,
      services: current.services.map((service, serviceIndex) =>
        serviceIndex === index ? { ...service, [key]: value } : service,
      ),
    }));
  }

  return (
    <main className="staff-workspace">
      <header className="staff-header">
        <Link className="brand" href="/staff">
          <span className="brand-mark">T</span>
          <span className="brand-name">
            TRANSBEST
            <small>STAFF WORKSPACE</small>
          </span>
        </Link>
        <Link className="text-button" href="/staff">
          Back to dashboard
        </Link>
      </header>
      <section className="staff-workspace-panel">
        <p className="eyebrow">WEBSITE CONTENT</p>
        <h1>Edit your public site</h1>
        <p className="auth-description">
          Save changes as a private draft, then publish when you are ready.
          Confirm company facts and contact information before publishing.
        </p>
        <p aria-live="polite" className="staff-status" role="status">
          {message ||
            (publishedAt
              ? `Last published ${new Date(publishedAt).toLocaleString()}.`
              : "No published version yet.")}
        </p>
        <form className="staff-editor" onSubmit={handleSave}>
          <fieldset disabled={busy || !loaded}>
            <legend>Brand and hero</legend>
            <div className="editor-grid">
              <label>
                Company name
                <input
                  maxLength={120}
                  onChange={(event) =>
                    updateField("companyName", event.target.value)
                  }
                  required
                  value={content.companyName}
                />
              </label>
              <label>
                Brand subtitle
                <input
                  maxLength={120}
                  onChange={(event) =>
                    updateField("brandSubtitle", event.target.value)
                  }
                  required
                  value={content.brandSubtitle}
                />
              </label>
              <label>
                Hero eyebrow
                <input
                  maxLength={120}
                  onChange={(event) =>
                    updateField("heroEyebrow", event.target.value)
                  }
                  required
                  value={content.heroEyebrow}
                />
              </label>
              <label>
                Hero line one
                <input
                  maxLength={100}
                  onChange={(event) =>
                    updateField("heroLineOne", event.target.value)
                  }
                  required
                  value={content.heroLineOne}
                />
              </label>
              <label>
                Hero line two
                <input
                  maxLength={100}
                  onChange={(event) =>
                    updateField("heroLineTwo", event.target.value)
                  }
                  required
                  value={content.heroLineTwo}
                />
              </label>
              <label>
                Hero highlight
                <input
                  maxLength={80}
                  onChange={(event) =>
                    updateField("heroHighlight", event.target.value)
                  }
                  required
                  value={content.heroHighlight}
                />
              </label>
              <label className="editor-full">
                Hero description
                <textarea
                  maxLength={600}
                  onChange={(event) =>
                    updateField("heroDescription", event.target.value)
                  }
                  required
                  rows={3}
                  value={content.heroDescription}
                />
              </label>
            </div>
          </fieldset>

          <fieldset disabled={busy || !loaded}>
            <legend>Services</legend>
            <div className="editor-services">
              {content.services.map((service, index) => (
                <div
                  className="editor-service"
                  key={`${index}-${service.label}`}
                >
                  <label>
                    Label
                    <input
                      maxLength={40}
                      onChange={(event) =>
                        updateService(index, "label", event.target.value)
                      }
                      required
                      value={service.label}
                    />
                  </label>
                  <label>
                    Title
                    <input
                      maxLength={100}
                      onChange={(event) =>
                        updateService(index, "title", event.target.value)
                      }
                      required
                      value={service.title}
                    />
                  </label>
                  <label className="editor-full">
                    Description
                    <textarea
                      maxLength={500}
                      onChange={(event) =>
                        updateService(index, "description", event.target.value)
                      }
                      required
                      rows={3}
                      value={service.description}
                    />
                  </label>
                </div>
              ))}
            </div>
          </fieldset>

          <fieldset disabled={busy || !loaded}>
            <legend>Approach, inquiry, and contact</legend>
            <div className="editor-grid">
              <label>
                Approach eyebrow
                <input
                  maxLength={120}
                  onChange={(event) =>
                    updateField("approachEyebrow", event.target.value)
                  }
                  required
                  value={content.approachEyebrow}
                />
              </label>
              <label>
                Approach title
                <input
                  maxLength={180}
                  onChange={(event) =>
                    updateField("approachTitle", event.target.value)
                  }
                  required
                  value={content.approachTitle}
                />
              </label>
              <label className="editor-full">
                Approach description
                <textarea
                  maxLength={600}
                  onChange={(event) =>
                    updateField("approachDescription", event.target.value)
                  }
                  required
                  rows={3}
                  value={content.approachDescription}
                />
              </label>
              <label>
                Inquiry eyebrow
                <input
                  maxLength={120}
                  onChange={(event) =>
                    updateField("inquiryEyebrow", event.target.value)
                  }
                  required
                  value={content.inquiryEyebrow}
                />
              </label>
              <label>
                Inquiry title
                <input
                  maxLength={180}
                  onChange={(event) =>
                    updateField("inquiryTitle", event.target.value)
                  }
                  required
                  value={content.inquiryTitle}
                />
              </label>
              <label className="editor-full">
                Inquiry description
                <textarea
                  maxLength={600}
                  onChange={(event) =>
                    updateField("inquiryDescription", event.target.value)
                  }
                  required
                  rows={3}
                  value={content.inquiryDescription}
                />
              </label>
              <label>
                Contact email
                <input
                  maxLength={254}
                  onChange={(event) =>
                    updateField("contactEmail", event.target.value)
                  }
                  type="email"
                  value={content.contactEmail}
                />
              </label>
              <label>
                Contact phone
                <input
                  maxLength={40}
                  onChange={(event) =>
                    updateField("contactPhone", event.target.value)
                  }
                  value={content.contactPhone}
                />
              </label>
              <label className="editor-full">
                Footer note
                <textarea
                  maxLength={240}
                  onChange={(event) =>
                    updateField("footerNote", event.target.value)
                  }
                  required
                  rows={2}
                  value={content.footerNote}
                />
              </label>
            </div>
          </fieldset>
          <div className="staff-editor-actions">
            <button
              className="button button-dark"
              disabled={busy || !loaded}
              type="submit"
            >
              {busy ? "Saving…" : "Save draft"}
            </button>
            <button
              className="button button-publish"
              disabled={busy || !loaded}
              onClick={handlePublish}
              type="button"
            >
              {busy ? "Working…" : "Save and publish"}
            </button>
            <Link className="text-link" href="/">
              View public site ↗
            </Link>
          </div>
        </form>
      </section>
    </main>
  );
}
