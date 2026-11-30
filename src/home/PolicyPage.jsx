import { NAV, SitePage, wa } from './site';
import { WhatsAppIcon } from './WhatsAppIcon';

const TITLES = { privacy: 'Privacy policy', terms: 'Terms', refund: 'Refund policy' };

/** Holds the footer's policy links until the academy supplies the real text. */
export default function PolicyPage({ kind }) {
  const title = TITLES[kind];
  return (
    <SitePage title={title} className="rb-page" plain={{ links: NAV }}>
      <section className="rb-policy">
        <div className="rb-wrap rb-narrow">
          <h1>{title}</h1>
          <p className="rb-lead">We are still writing this page. If you have a question about it, message us and we will answer you directly.</p>
          <div className="rb-actions">
            <a className="rb-btn rb-btn-clay" href={wa(`Hi! I have a question about your ${title.toLowerCase()}.`)} target="_blank" rel="noreferrer"><WhatsAppIcon size={19} /> Ask us on WhatsApp</a>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
