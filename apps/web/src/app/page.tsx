"use client";

import { useEffect, useState } from "react";
import InquiryForm from "@/components/inquiry-form";
import { DEMO_SITE_CONTENT, isSiteContent } from "@/lib/site-content";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function Home() {
  const [content, setContent] = useState(DEMO_SITE_CONTENT);
  const [usingDemoContent, setUsingDemoContent] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    async function loadPublishedContent() {
      try {
        const response = await fetch(
          `${API_URL}/api/public/tenants/transbest/site`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          return;
        }
        const body: unknown = await response.json();
        if (isSiteContent(body)) {
          setContent(body);
          setUsingDemoContent(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          setUsingDemoContent(true);
        }
      }
    }

    void loadPublishedContent();
    return () => controller.abort();
  }, []);

  const services = content.services.map((service, index) => ({
    ...service,
    number: String(index + 1).padStart(2, "0"),
  }));

  return (
    <>
      <div className="preview-notice">
        <span className="preview-dot" />
        {usingDemoContent
          ? "Preview website · Demo content pending Transbest approval"
          : "Preview website · Published tenant content"}
      </div>

      <header className="site-header">
        <a
          aria-label={`${content.companyName} home`}
          className="brand"
          href="#home"
        >
          <span className="brand-mark">T</span>
          <span className="brand-name">
            {content.companyName.toUpperCase()}
            <small>{content.brandSubtitle}</small>
          </span>
        </a>
        <nav aria-label="Main navigation" className="main-nav">
          <a href="#services">Services</a>
          <a href="#approach">Our approach</a>
          <a className="staff-nav-link" href="/staff/login">
            Staff login
          </a>
          <a className="nav-cta" href="#inquiry">
            Request a quote <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span /> {content.heroEyebrow}
            </p>
            <h1>
              {content.heroLineOne}
              <br />
              {content.heroLineTwo} <em>{content.heroHighlight}</em>
            </h1>
            <p className="hero-description">{content.heroDescription}</p>
            <div className="hero-actions">
              <a className="button button-dark" href="#inquiry">
                Start an inquiry <span aria-hidden="true">↗</span>
              </a>
              <a className="text-link" href="#services">
                Explore services <span aria-hidden="true">↓</span>
              </a>
            </div>
            <p className="hero-footnote">A local website preview.</p>
          </div>
          <div
            aria-label="Illustration of ocean freight containers"
            className="hero-art"
            role="img"
          >
            <div className="art-sun" />
            <div className="art-water" />
            <div className="art-ship">
              <div className="ship-stack">
                <span className="container container-sand" />
                <span className="container container-blue" />
                <span className="container container-rust" />
                <span className="container container-green" />
              </div>
              <div className="ship-deck">
                <span className="ship-cabin" />
              </div>
              <div className="ship-hull" />
            </div>
            <div className="art-caption">
              <span>01 / 03</span>
              <span>OCEAN FREIGHT, MADE CLEAR</span>
            </div>
            <span className="art-label">DEMO VISUAL</span>
          </div>
        </section>

        <section aria-label="Service overview" className="service-strip">
          <span>BUILT AROUND YOUR CARGO</span>
          <span>FCL &amp; LCL</span>
          <span>IMPORT &amp; EXPORT</span>
          <span>ONE CLEAR NEXT STEP</span>
        </section>

        <section className="services section-shell" id="services">
          <div className="section-heading">
            <div>
              <p className="eyebrow">WHAT WE CAN HELP WITH</p>
              <h2>Ocean freight, with the details in view.</h2>
            </div>
            <p>
              Share your route and cargo requirements. We’ll use them to shape
              the right next conversation.
            </p>
          </div>
          <div className="service-grid">
            {services.map((service) => (
              <article className="service-card" key={service.number}>
                <div className="service-card-top">
                  <span>{service.number}</span>
                  <span className="service-tag">{service.label}</span>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <a aria-label={`Ask about ${service.title}`} href="#inquiry">
                  ↗
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="approach" id="approach">
          <div className="approach-index">{content.approachEyebrow}</div>
          <div className="approach-content">
            <h2>{content.approachTitle}</h2>
            <p>{content.approachDescription}</p>
            <a className="button button-light" href="#inquiry">
              Share shipment details <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div aria-hidden="true" className="route-mark">
            <span />
            <span />
            <span />
          </div>
        </section>

        <section className="inquiry-section section-shell" id="inquiry">
          <div className="inquiry-intro">
            <p className="eyebrow">{content.inquiryEyebrow}</p>
            <h2>{content.inquiryTitle}</h2>
            <p>{content.inquiryDescription}</p>
            <div className="inquiry-note">
              <span>↗</span>
              Typical details: route, cargo type, volume, and target date.
            </div>
          </div>
          <InquiryForm services={content.services} />
        </section>
      </main>

      <footer className="site-footer">
        <a
          aria-label={`${content.companyName} home`}
          className="brand brand-footer"
          href="#home"
        >
          <span className="brand-mark">T</span>
          <span className="brand-name">
            {content.companyName.toUpperCase()}
            <small>{content.brandSubtitle}</small>
          </span>
        </a>
        <p>{content.footerNote}</p>
        {(content.contactEmail || content.contactPhone) && (
          <div className="site-contact">
            {content.contactEmail && (
              <a href={`mailto:${content.contactEmail}`}>
                {content.contactEmail}
              </a>
            )}
            {content.contactPhone && (
              <a href={`tel:${content.contactPhone}`}>{content.contactPhone}</a>
            )}
          </div>
        )}
        <a href="#home">Back to top ↑</a>
      </footer>
    </>
  );
}
