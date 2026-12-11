/* Small processor marks (16px), used wherever a processor is named: tabs, group rows, filters, table cells. */

const shopify = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
    <path d="M5.6 5V3.9a2.4 2.4 0 0 1 4.8 0V5" stroke="#5E8E3E" strokeWidth="1.3" fill="none" />
    <path d="M2.6 5.2c0-.3.2-.5.5-.5h9.8c.3 0 .5.2.5.5l-.8 8.9c0 .5-.4.9-.9.9H4.3c-.5 0-.9-.4-.9-.9z" fill="#95BF47" />
    <path d="M9.6 7.6s-.6-.4-1.5-.4c-.8 0-1.3.4-1.3 1 0 1.2 2.6 1 2.6 2.6 0 .9-.7 1.5-1.7 1.5-1 0-1.7-.6-1.7-.6" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" fill="none" />
  </svg>
);

const paypal = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
    <path d="M5.3 14.2H2.9c-.2 0-.3-.2-.3-.3L4.4 2.4c0-.3.3-.5.6-.5h4.3c2.3 0 3.6 1.1 3.3 3.1-.4 2.6-2.1 3.7-4.4 3.7H6.9c-.3 0-.5.2-.6.5l-1 5z" fill="#003087" />
    <path d="M12.8 5.2c.9.6 1.2 1.6 1 2.9-.4 2.4-2 3.5-4.1 3.5h-.6c-.3 0-.5.2-.6.5l-.5 2.9c0 .2-.2.3-.4.3H5.4l.2-1 .8-4.9c.1-.3.3-.5.6-.5H8c2.6 0 4.4-1.2 4.8-3.7z" fill="#009CDE" />
  </svg>
);

const amazon = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
    <rect x=".5" y=".5" width="15" height="15" rx="3.5" fill="#232F3E" />
    <path d="M8.9 5.1c0-.8-.3-1.3-1.3-1.3-.8 0-1.4.4-1.5 1L4.7 4.7C4.9 3.4 6.2 2.8 7.7 2.8c1.8 0 2.7.8 2.7 2.3v3.3c0 .5.2.8.5 1.1l-1 .9c-.3-.3-.6-.6-.8-.9-.5.6-1.1.9-2 .9-1.2 0-2-.7-2-1.9 0-1.5 1.2-2.2 3.8-2.4zm0 1.2c-1.4.1-2.3.4-2.3 1.2 0 .5.3.8.8.8.9 0 1.5-.7 1.5-1.6z" fill="#fff" />
    <path d="M3.6 11.3c2.6 1.6 6.2 1.7 8.9.2" stroke="#FF9900" strokeWidth="1.1" strokeLinecap="round" fill="none" />
    <path d="M11.2 10.6l1.4.8-.5 1.4" stroke="#FF9900" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);

const stripe = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>
    <rect x=".5" y=".5" width="15" height="15" rx="3.5" fill="#635BFF" />
    <path d="M7.4 6.2c0-.5.4-.7 1-.7.9 0 2 .3 2.9.8V3.7a7.6 7.6 0 0 0-2.9-.5C6.1 3.2 4.6 4.4 4.6 6.4c0 3.1 4.3 2.6 4.3 4 0 .6-.5.8-1.2.8-1 0-2.3-.4-3.3-1v2.6c1.1.5 2.2.7 3.3.7 2.4 0 4-1.2 4-3.2 0-3.3-4.3-2.8-4.3-4.1z" fill="#fff" />
  </svg>
);

export const PLogo: Record<string, React.ReactNode> = {
  "Shopify Payments": shopify,
  Shopify: shopify,
  PayPal: paypal,
  Amazon: amazon,
  Stripe: stripe,
};

export const Proc = ({ name }: { name: string }) => (
  <span className="proc"><span className="proc-logo">{PLogo[name]}</span>{name}</span>
);
