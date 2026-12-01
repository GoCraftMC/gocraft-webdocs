// Builds a static site from a directory of Markdown files. Usage: node build.mjs <docs-dir> <out-dir>
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, cpSync } from "node:fs";
import { join, basename, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [docsDir = "../gocraft-docs/docs", outDir = "site"] = process.argv.slice(2);

// Sidebar order. A page missing from here still builds, at the end.
const ORDER = ["index", "getting-started", "project-layout", "gomod-json", "go-jar", "sdk", "jvm", "hooks", "threads", "architecture", "status"];

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "").replace(/[^a-z0-9 _-]/g, "").trim().replace(/ +/g, "-");

function inline(text) {
  const codes = [];
  let out = text.replace(/`([^`]+)`/g, (_, code) => {
    codes.push(`<code>${escapeHtml(code)}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = escapeHtml(out)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const target = /^[a-z]+:/.test(href) ? href : href.replace(/\.md(#|$)/, ".html$1");
      return `<a href="${target}">${label}</a>`;
    })
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
}

function highlight(code, lang) {
  const safe = escapeHtml(code);
  if (lang !== "go") return safe;
  return safe.replace(/(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*")|\b(func|package|import|var|const|type|struct|return|if|else|for|range|go|defer|map|any|interface|nil|true|false)\b/g,
    (m, comment, str, keyword) => {
      if (comment) return `<span class="c">${comment}</span>`;
      if (str) return `<span class="s">${str}</span>`;
      return `<span class="k">${keyword}</span>`;
    });
}

function render(markdown) {
  const lines = markdown.split(/\r?\n/);
  const html = [];
  const headings = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    const fence = line.match(/^```(\w*)/);
    if (fence) {
      const body = [];
      for (i++; i < lines.length && !lines[i].startsWith("```"); i++) body.push(lines[i]);
      i++;
      html.push(`<pre><code>${highlight(body.join("\n"), fence[1])}</code></pre>`);
      continue;
    }

    const heading = line.match(/^(#{1,4}) (.*)/);
    if (heading) {
      const level = heading[1].length;
      const text = inline(heading[2]);
      const id = slug(heading[2]);
      if (level === 2) headings.push({ id, text });
      html.push(`<h${level} id="${id}">${text}</h${level}>`);
      i++;
      continue;
    }

    if (line.startsWith("|") && lines[i + 1]?.match(/^\|[\s:|-]+\|$/)) {
      const cells = (row) => row.replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
      const head = cells(line).map((c) => `<th>${c}</th>`).join("");
      const rows = [];
      for (i += 2; i < lines.length && lines[i].startsWith("|"); i++) {
        rows.push(`<tr>${cells(lines[i]).map((c) => `<td>${c}</td>`).join("")}</tr>`);
      }
      html.push(`<div class="table"><table><thead><tr>${head}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`);
      continue;
    }

    const list = line.match(/^(-|\d+\.) /);
    if (list) {
      const tag = list[1] === "-" ? "ul" : "ol";
      const items = [];
      while (i < lines.length && lines[i].match(/^(-|\d+\.) /)) {
        let item = lines[i].replace(/^(-|\d+\.) /, "");
        for (i++; i < lines.length && lines[i].match(/^ +\S/); i++) item += " " + lines[i].trim();
        items.push(`<li>${inline(item)}</li>`);
      }
      html.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    if (line.trim() === "") {
      i++;
      continue;
    }

    // The first line always belongs to the paragraph, whatever it starts with, so that a line that only
    // looked like a table or list still moves the loop forward.
    const paragraph = [lines[i++]];
    while (i < lines.length && lines[i].trim() !== "" && !lines[i].match(/^(#{1,4} |```|\||- |\d+\. )/)) paragraph.push(lines[i++]);
    html.push(`<p>${inline(paragraph.join(" "))}</p>`);
  }

  return { html: html.join("\n"), headings };
}

const SITE = {
  name: "GoCraft",
  links: [
    { label: "Docs", href: "index.html" },
    { label: "GitHub", href: "https://github.com/GoCraftMC/gocraft" },
  ],
};

// An original pixel-noise tile in the logo's dark blues, used as the page backdrop.
function noiseTile() {
  const colors = ["#0d1d2e", "#10233a", "#132a44", "#0a1826", "#16304c"];
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  let rects = "";
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const r = rand();
      const c = colors[r < 0.4 ? 0 : r < 0.7 ? 1 : r < 0.85 ? 2 : r < 0.95 ? 3 : 4];
      rects += `<rect x='${x}' y='${y}' width='1' height='1' fill='${c}'/>`;
    }
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' shape-rendering='crispEdges'>${rects}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const CSS = `
@font-face{font-family:Monocraft;src:url(assets/monocraft.woff2) format("woff2");font-weight:400;font-display:swap}
@font-face{font-family:Monocraft;src:url(assets/monocraft-bold.woff2) format("woff2");font-weight:700;font-display:swap}
:root{--text:#e6e6e6;--muted:#a9b6c3;--aqua:#55ffff;--yellow:#ffff55;--link:#7fe3ff;--k:#ff77ff;--s:#55ff55;--c:#9a9a9a}
*{box-sizing:border-box}
html{scroll-padding-top:6rem;background:#0d1d2e ${noiseTile()};background-size:64px 64px}
body{margin:0;color:var(--text);font:16px/1.75 Monocraft,ui-monospace,Menlo,Consolas,monospace;font-variant-ligatures:none;min-height:100vh;display:flex;flex-direction:column}
.shadow,h1,h2,h3,h4,.btn,header .brand{text-shadow:2px 2px 0 #3f3f3f}

header{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:1rem;padding:.55rem 1.25rem;background:#262626;border-bottom:4px solid #000;box-shadow:inset 0 2px 0 #4f4f4f,inset 0 -2px 0 #141414}
header .brand{display:flex;align-items:center;gap:.75rem;color:#fff;text-decoration:none;font-weight:700;font-size:1.5rem;margin-right:auto}
header .brand img{width:48px;height:48px;filter:drop-shadow(2px 2px 0 rgba(0,0,0,.6))}
header .links{display:flex;gap:.6rem}

.btn{display:block;padding:.4rem .9rem;color:#fff;text-decoration:none;background:#6d6d6d;border:2px solid #000;box-shadow:inset 2px 2px 0 #a6a6a6,inset -2px -4px 0 #474747;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.btn:hover,.btn:focus-visible{border-color:#fff;color:#ffffa0;outline:none}
.btn[aria-current]{background:#1d7ea3;box-shadow:inset 2px 2px 0 #55c8ec,inset -2px -4px 0 #0e4a63;color:#fff}

.layout{flex:1;display:grid;grid-template-columns:17rem minmax(0,1fr);gap:1.5rem;padding:1.5rem;max-width:80rem;width:100%;margin:0 auto}
nav.side{position:sticky;top:6.5rem;align-self:start;max-height:calc(100vh - 8rem);overflow-y:auto;padding:.9rem;background:rgba(0,0,0,.55);border:2px solid #000;box-shadow:inset 2px 2px 0 #3d5772,inset -2px -2px 0 #050b12}
nav.side ul{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
nav.side .btn{font-size:.9rem}
nav.side input{width:100%;padding:.45rem .6rem;margin-bottom:.8rem;background:#000;color:#e0e0e0;border:2px solid #a0a0a0;font:inherit;font-size:.9rem;border-radius:0}
nav.side input:focus{border-color:#fff;outline:none}
nav.side input::placeholder{color:#6f6f6f}

main{min-width:0;padding:2rem 2.5rem 3rem;background:rgba(6,13,22,.86);border:2px solid #000;box-shadow:inset 2px 2px 0 #3d5772,inset -2px -2px 0 #050b12}
h1{font-size:1.9rem;line-height:1.3;margin:0 0 1.2rem;color:#fff}
h2{font-size:1.3rem;margin:2.4rem 0 .8rem;color:var(--aqua);text-shadow:2px 2px 0 #153f3f;padding-bottom:.35rem;border-bottom:2px solid #1f3a52}
h3{font-size:1.05rem;margin:1.8rem 0 .6rem;color:var(--yellow);text-shadow:2px 2px 0 #3f3f15}
h4{font-size:1rem;margin:1.4rem 0 .5rem}
a{color:var(--link)}a:hover{color:#fff}
p,ul,ol{margin:0 0 1.1rem}li{margin-bottom:.35rem}
strong{color:#fff}
code{font:inherit;font-size:.92em;background:#000;color:#f0f0f0;padding:.05em .35em;border:1px solid #333;overflow-wrap:anywhere}
pre{tab-size:4;background:#000;padding:1rem 1.1rem;overflow-x:auto;line-height:1.55;margin:0 0 1.3rem;border:2px solid #373737;box-shadow:inset 2px 2px 0 #1a1a1a}
pre code{border:0;padding:0;overflow-wrap:normal;font-size:.9em}
.k{color:var(--k)}.s{color:var(--s)}.c{color:var(--c)}
.table{overflow-x:auto;margin:0 0 1.3rem}
table{border-collapse:collapse;width:100%;font-size:.9rem}
th,td{text-align:left;padding:.5rem .75rem;border:2px solid #000;vertical-align:top}
th{background:#2b2b2b;color:#fff;text-shadow:2px 2px 0 #3f3f3f}
td{background:rgba(255,255,255,.03)}

footer{padding:1.2rem 1.5rem 2rem;text-align:center;color:var(--muted);font-size:.78rem;line-height:1.6}
footer a{color:var(--muted)}

@media(max-width:820px){
  header{padding:.5rem .8rem}header .brand{font-size:1.2rem}header .brand img{width:40px;height:40px}
  .layout{display:block;padding:.8rem}
  nav.side{position:static;max-height:none;margin-bottom:.8rem}
  nav.side{padding:.6rem}nav.side input{margin-bottom:.6rem}
  nav.side ul{display:flex;overflow-x:auto;padding-bottom:.3rem}nav.side .btn{overflow:visible}
  main{padding:1.4rem 1.1rem 2rem}
  h1{font-size:1.5rem}
}
`;

const SEARCH = `
const box=document.getElementById("search");
const links=[...document.querySelectorAll("nav.side li")];
box.addEventListener("input",()=>{
  const q=box.value.trim().toLowerCase();
  links.forEach(li=>{li.hidden=q!==""&&!li.dataset.text.includes(q);});
});
`;

function page(title, current, pages, body) {
  const nav = pages.map((p) => {
    const here = p.name === current ? ' aria-current="page"' : "";
    return `<li data-text="${escapeHtml(p.text)}"><a class="btn" href="${p.name}.html"${here}>${p.title}</a></li>`;
  }).join("");
  const links = SITE.links.map((l) => `<a class="btn" href="${l.href}">${l.label}</a>`).join("");

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} - ${SITE.name}</title>
<link rel="icon" type="image/png" href="assets/favicon.png">
<link rel="preload" href="assets/monocraft.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style></head>
<body>
<header><a class="brand" href="index.html"><img src="assets/logo.png" alt="">${SITE.name}</a><div class="links">${links}</div></header>
<div class="layout">
<nav class="side" aria-label="Documentation"><input id="search" type="search" placeholder="Search..." aria-label="Search the docs"><ul>${nav}</ul></nav>
<main>${body}</main>
</div>
<footer>NOT AN OFFICIAL MINECRAFT PRODUCT. NOT APPROVED BY OR ASSOCIATED WITH MOJANG OR MICROSOFT.<br>
Font: <a href="https://github.com/IdreesInc/Monocraft">Monocraft</a> (SIL Open Font License).</footer>
<script>${SEARCH}</script></body></html>
`;
}

const files = readdirSync(docsDir).filter((f) => f.endsWith(".md"));
const pages = files.map((file) => {
  const name = basename(file, ".md");
  const markdown = readFileSync(join(docsDir, file), "utf8");
  const title = markdown.match(/^# (.*)/m)?.[1] ?? name;
  return { name, title, markdown, text: markdown.toLowerCase().replace(/[^a-z0-9_. -]+/g, " ") };
}).sort((a, b) => {
  const rank = (p) => (ORDER.includes(p.name) ? ORDER.indexOf(p.name) : ORDER.length);
  return rank(a) - rank(b);
});

const known = new Set(pages.map((p) => p.name));
const anchors = new Map(pages.map((p) => [p.name, new Set([...p.markdown.matchAll(/^#{1,4} (.*)/gm)].map((m) => slug(m[1])))]));
const broken = [];
for (const p of pages) {
  for (const [, target, anchor] of p.markdown.matchAll(/\]\(([\w-]+)\.md(?:#([\w-]+))?\)/g)) {
    if (!known.has(target)) broken.push(`${p.name}: ${target}.md`);
    else if (anchor && !anchors.get(target).has(anchor)) broken.push(`${p.name}: ${target}.md#${anchor}`);
  }
}
if (broken.length) {
  console.error("Broken links:\n  " + broken.join("\n  "));
  process.exit(1);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
cpSync(join(dirname(fileURLToPath(import.meta.url)), "assets"), join(outDir, "assets"), { recursive: true });
for (const p of pages) {
  writeFileSync(join(outDir, p.name + ".html"), page(p.title, p.name, pages, render(p.markdown).html));
}
console.log(`Built ${pages.length} pages in ${outDir}`);
