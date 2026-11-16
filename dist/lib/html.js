// Generated from src/lib/html.ts by npm run build:vercel — edit the file in src/, not this one.
// Tiny, safe HTML templating. Every interpolated value is escaped unless it is
// already SafeHtml (produced by the `html` tag itself or by `raw`).

export class SafeHtml {
           value        ;
  constructor(value        ) {
    this.value = value;
  }
  toString()         {
    return this.value;
  }
}

                                                                                               

export function escapeHtml(input        )         {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function render(value               )         {
  if (value === null || value === undefined || value === false || value === true) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return escapeHtml(String(value));
}

export function html(strings                      , ...values                 )           {
  let out = '';
  strings.forEach((chunk, i) => {
    out += chunk;
    if (i < values.length) out += render(values[i]);
  });
  return new SafeHtml(out);
}

/** Mark trusted markup (e.g. our own SVG icons) as safe. Never pass user input. */
export function raw(markup        )           {
  return new SafeHtml(markup);
}

/** Serialise data for a <script type="application/json"> block safely. */
export function jsonForScript(data         )           {
  return new SafeHtml(JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026'));
}
