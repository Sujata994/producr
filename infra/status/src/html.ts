import * as DateTime from "effect/DateTime";

/** Markup that is already safe to send. Everything else is escaped when interpolated. */
export class Html {
  readonly value: string;
  constructor(value: string) {
    this.value = value;
  }
}

type Interpolation = Html | string | number | false | null | ReadonlyArray<Html>;

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const render = (value: Interpolation): string => {
  if (value instanceof Html) return value.value;
  if (typeof value === "string") return value.replaceAll(/[&<>"']/g, (char) => ESCAPES[char] ?? "");
  if (typeof value === "number") return String(value);
  return value ? value.map((item) => item.value).join("") : "";
};

export const html = (strings: TemplateStringsArray, ...values: ReadonlyArray<Interpolation>) =>
  new Html(
    strings.reduce((markup, string, index) => {
      const value = values[index - 1];
      return markup + (value === undefined ? "" : render(value)) + string;
    }),
  );

/** The same tag under the name the formatter knows. */
export const css = html;

type Mark = "working" | "problems" | "down" | "clear" | "unknown";

// Shape as well as color tells the states apart.
const MARKS: Record<Mark, Html> = {
  working: html`<circle cx="10" cy="10" r="9.5" fill="currentColor" /><path
      class="cut"
      d="m5.8 10.4 2.8 2.8 5.6-6"
    />`,
  problems: html`<path d="M10 .6 19.8 18.6H.2z" fill="currentColor" /><path
      class="cut"
      d="M10 7v5.2M10 15v.2"
    />`,
  down: html`<path d="M6.1.6h7.8l5.5 5.5v7.8l-5.5 5.5H6.1L.6 13.9V6.1z" fill="currentColor" /><path
      class="cut"
      d="m6.6 6.6 6.8 6.8m0-6.8-6.8 6.8"
    />`,
  clear: html`<circle class="line" cx="10" cy="10" r="8.6" /><path
      class="line"
      d="m6.2 10.3 2.6 2.6 5-5.4"
    />`,
  unknown: html`<circle class="line" cx="10" cy="10" r="8.6" stroke-dasharray="3.4 2.6" /><path
      class="line"
      d="M7.6 7.8c.2-3 5-2.8 4.8 0-.1 1.7-2.4 1.8-2.4 3.5M10 14.2v.2"
    />`,
};

export const mark = (name: Mark) =>
  html`<svg class="mark ${name}" viewBox="0 0 20 20" aria-hidden="true">${MARKS[name]}</svg>`;

const MARK_PATH =
  "M23.838 37L66.602 37L71.48 49.746L16.964 49.746ZM15.531 52.383L72.491 52.383L72.491 93.96L15.531 93.96ZM36.32 66.051C33.771 66.051 31.705 69.239 31.705 73.171C31.705 77.104 33.771 80.291 36.32 80.291C38.868 80.291 40.934 77.104 40.934 73.171C40.934 69.239 38.868 66.051 36.32 66.051ZM53.504 66.051C50.956 66.051 48.889 69.239 48.889 73.171C48.889 77.104 50.956 80.291 53.504 80.291C56.053 80.291 58.119 77.104 58.119 73.171C58.119 69.239 56.053 66.051 53.504 66.051Z";

const WORDMARK = html`<svg viewBox="15.5309 37 56.96 56.96" aria-hidden="true">
  <path fill="currentColor" d="${MARK_PATH}" />
</svg>`;

/** The mark as a tile, inline because the page may load nothing else. */
const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-19.99 1.48 128 128"><rect x="-19.99" y="1.48" width="128" height="128" rx="28" fill="#17120F"/><path fill="#fff" d="${MARK_PATH}"/></svg>`,
)}`;

const STYLE = css`
  * {
    box-sizing: border-box;
  }
  :root {
    color-scheme: dark;
  }
  body {
    margin: 0;
    background: #000;
    color: #f5f5f5;
    font:
      400 16px/1.55 -apple-system,
      BlinkMacSystemFont,
      "Segoe UI",
      Inter,
      system-ui,
      sans-serif;
  }
  main {
    max-width: 680px;
    margin: 0 auto;
    padding: 32px 20px 72px;
  }
  h1,
  h2,
  h3,
  p,
  ul,
  dl {
    margin: 0;
  }
  a {
    color: inherit;
    text-underline-offset: 3px;
  }
  :focus-visible {
    outline: 2px solid #fff;
    outline-offset: 3px;
    border-radius: 4px;
  }
  .brand {
    display: flex;
    align-items: baseline;
    gap: 6px;
    font-size: 18px;
    line-height: 1.2;
    font-weight: 500;
    letter-spacing: -0.015em;
  }
  .brand svg {
    height: 13px;
  }
  .mark {
    width: 1em;
    height: 1em;
    flex: none;
    margin-top: 0.08em;
  }
  .mark path,
  .mark circle {
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .cut,
  .line {
    fill: none;
    stroke: var(--cut, #000);
    stroke-width: 2.2;
  }
  .line {
    stroke: currentColor;
    stroke-width: 2;
  }
  .mark.working {
    color: #0aac23;
  }
  .mark.problems {
    color: #fbb315;
  }
  .mark.down {
    color: #dc3c3d;
  }
  .mark.clear,
  .mark.unknown {
    color: #a3a3a3;
  }
  .now {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    font-size: clamp(26px, 6vw, 36px);
    line-height: 1.15;
    font-weight: 700;
    letter-spacing: -0.025em;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
  .incident {
    margin-top: 44px;
  }
  .quiet {
    margin-top: 8px;
    font-size: 14px;
    color: #a3a3a3;
  }
  .log {
    margin-top: 10px;
  }
  .log div {
    display: grid;
    grid-template-columns: 84px 1fr;
    gap: 12px;
    padding: 11px 0;
    border-top: 1px solid #262626;
  }
  .log dt {
    color: #a3a3a3;
    font-variant-numeric: tabular-nums;
  }
  .log dd {
    margin: 0;
    white-space: pre-line;
    overflow-wrap: anywhere;
  }
  footer {
    margin-top: 56px;
    color: #a3a3a3;
    font-size: 14px;
    display: flex;
    flex-wrap: wrap;
    gap: 6px 20px;
  }
`;

export const page = (input: {
  readonly title: string;
  readonly head?: Html;
  readonly body: Html;
}): string =>
  html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${input.title}</title>
        <link rel="icon" href="${FAVICON}" />
        <style>
          ${STYLE}
        </style>
        ${input.head ?? null}
      </head>
      <body>
        <main>
          <div class="brand" role="img" aria-label="Producr Status">
            ${WORDMARK}<span>Producr Status</span>
          </div>
          ${input.body}
        </main>
      </body>
    </html> `.value;

const CONTENT_SECURITY_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; frame-ancestors 'none'";

export const pageHeaders = (formAction: "'none'" | "'self'") => ({
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": `${CONTENT_SECURITY_POLICY}; form-action ${formAction}`,
  "x-content-type-options": "nosniff",
  // Under "no-referrer" browsers send `Origin: null` with our own forms, which the admin refuses.
  "referrer-policy": "same-origin",
});

/** `21:06`, in UTC. */
export const clock = (at: number) =>
  DateTime.formatUtc(DateTime.makeUnsafe(at), {
    locale: "en-GB",
    hour: "2-digit",
    minute: "2-digit",
  });

/** `27 Dec 2026`, in UTC. */
export const day = (at: number) =>
  DateTime.formatUtc(DateTime.makeUnsafe(at), {
    locale: "en-GB",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** The time alone for today, the day and time otherwise. */
export const moment = (at: number, now: number) =>
  day(at) === day(now) ? clock(at) : `${day(at)}, ${clock(at)}`;
