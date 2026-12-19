import InquiryForm from "@/components/inquiry-form";

const services = [
  {
    number: "01",
    title: "Full container loads",
    description:
      "A clear, coordinated process for FCL shipments, from booking through destination updates.",
    label: "FCL",
  },
  {
    number: "02",
    title: "Less-than-container loads",
    description:
      "Flexible LCL options for cargo that does not need a container of its own.",
    label: "LCL",
  },
  {
    number: "03",
    title: "Import and export",
    description:
      "Ocean freight support for shipments moving in either direction, with the right details up front.",
    label: "Ocean",
  },
];

export default function Home() {
  return (
    <>
      <div className="preview-notice">
        <span className="preview-dot" />
        Preview website · Demo content pending Transbest approval
      </div>

      <header className="site-header">
        <a aria-label="Transbest home" className="brand" href="#home">
          <span className="brand-mark">T</span>
          <span className="brand-name">
            TRANSBEST
            <small>INDIA · FREIGHT FORWARDING</small>
          </span>
        </a>
        <nav aria-label="Main navigation" className="main-nav">
          <a href="#services">Services</a>
          <a href="#approach">Our approach</a>
          <a className="nav-cta" href="#inquiry">
            Request a quote <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </header>

      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span /> OCEAN FREIGHT · IMPORT &amp; EXPORT
            </p>
            <h1>
              Every shipment
              <br />
              has a <em>way forward.</em>
            </h1>
            <p className="hero-description">
              Ocean freight coordination for businesses moving cargo across
              borders. Tell us what you are shipping and where it needs to go.
            </p>
            <div className="hero-actions">
              <a className="button button-dark" href="#inquiry">
                Start an inquiry <span aria-hidden="true">↗</span>
              </a>
              <a className="text-link" href="#services">
                Explore services <span aria-hidden="true">↓</span>
              </a>
            </div>
            <p className="hero-footnote">
              A local website preview for Transbest India.
            </p>
          </div>
          <div aria-label="Illustration of ocean freight containers" className="hero-art" role="img">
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
          <div className="approach-index">A BETTER START TO EVERY MOVE</div>
          <div className="approach-content">
            <h2>Good coordination starts with a clear picture.</h2>
            <p>
              Origin, destination, cargo type, timing. Give us the essentials
              and our team can follow up with the right questions.
            </p>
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
            <p className="eyebrow">LET’S GET YOUR SHIPMENT MOVING</p>
            <h2>Tell us what you have in mind.</h2>
            <p>
              Send a few details and we’ll have a starting point for the
              conversation. This demo form saves locally and does not send an
              email.
            </p>
            <div className="inquiry-note">
              <span>↗</span>
              Typical details: route, cargo type, volume, and target date.
            </div>
          </div>
          <InquiryForm />
        </section>
      </main>

      <footer className="site-footer">
        <a aria-label="Transbest home" className="brand brand-footer" href="#home">
          <span className="brand-mark">T</span>
          <span className="brand-name">
            TRANSBEST
            <small>INDIA · FREIGHT FORWARDING</small>
          </span>
        </a>
        <p>Demo preview — contact details and company information to be confirmed.</p>
        <a href="#home">Back to top ↑</a>
      </footer>
    </>
  );
}
