// Cloudflare Pages Function for the homepage route ("/") only, so it runs on
// homepage requests and nothing else (CSS, images and other pages are served
// as plain static files).
//
// 1. Content negotiation: if the request's Accept header prefers text/markdown
//    over text/html (AI agents do this, browsers never do), respond with
//    /index.md instead of index.html.
// 2. Adds an RFC 8288 Link header advertising the Markdown version and llms.txt.
//
// Requires deploying via Git integration or `wrangler pages deploy`; a
// drag-and-drop dashboard upload ignores the functions/ folder.

const LINK =
  '</index.md>; rel="alternate"; type="text/markdown", ' +
  '</llms.txt>; rel="describedby"; type="text/plain"';

// Highest q-value the Accept header gives each type (-1 = not listed).
function prefersMarkdown(accept) {
  if (!accept) return false;
  let md = -1;
  let html = -1;
  for (const part of accept.split(",")) {
    const [type, ...params] = part.trim().toLowerCase().split(";");
    let q = 1;
    for (const p of params) {
      const [k, v] = p.trim().split("=");
      if (k === "q") q = Number.parseFloat(v);
    }
    if (Number.isNaN(q)) q = 0;
    if (type === "text/markdown") md = Math.max(md, q);
    else if (type === "text/html") html = Math.max(html, q);
  }
  return md > 0 && md >= html;
}

export async function onRequest({ request, next, env }) {
  if (request.method !== "GET" && request.method !== "HEAD") return next();

  let response;
  if (prefersMarkdown(request.headers.get("Accept"))) {
    const md = await env.ASSETS.fetch(new URL("/index.md", request.url));
    if (md.ok) {
      response = new Response(md.body, md);
      response.headers.set("Content-Type", "text/markdown; charset=utf-8");
      response.headers.set("Content-Location", "/index.md");
    }
  }
  if (!response) {
    const html = await next();
    response = new Response(html.body, html);
  }

  response.headers.set("Link", LINK);
  response.headers.append("Vary", "Accept");
  return response;
}
