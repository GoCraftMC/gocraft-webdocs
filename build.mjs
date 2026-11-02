// Builds a static site from a directory of Markdown files. Usage: node build.mjs <docs-dir> <out-dir>
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync } from "node:fs";
import { join, basename } from "node:path";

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

const CSS = `
:root{--bg:#fff;--fg:#1c2733;--muted:#5b6b7a;--line:#e3e8ee;--accent:#00798f;--code:#f4f6f8;--k:#7a3e9d;--s:#2e7d4f;--c:#7c8a97}
@media(prefers-color-scheme:dark){:root{--bg:#12181f;--fg:#dde4ea;--muted:#93a1ae;--line:#26313c;--accent:#4cc7dd;--code:#1b232c;--k:#c79bec;--s:#8ad0a2;--c:#74828f}}
*{box-sizing:border-box}html{scroll-padding-top:1rem}
body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.65 system-ui,-apple-system,"Segoe UI",sans-serif;display:grid;grid-template-columns:16rem minmax(0,1fr);min-height:100vh}
nav{border-right:1px solid var(--line);padding:1.5rem 1rem;position:sticky;top:0;height:100vh;overflow-y:auto}
nav .brand{font-weight:700;font-size:1.15rem;display:block;padding:0 .6rem .9rem;color:var(--fg);text-decoration:none}
nav input{width:100%;padding:.45rem .6rem;margin-bottom:.8rem;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--fg);font:inherit;font-size:.9rem}
nav ul{list-style:none;margin:0;padding:0}
nav a.page{display:block;padding:.3rem .6rem;border-radius:6px;color:var(--muted);text-decoration:none;font-size:.95rem}
nav a.page:hover{color:var(--fg);background:var(--code)}
nav a.page[aria-current]{color:var(--accent);font-weight:600;background:var(--code)}
main{padding:2.5rem 3rem 5rem;max-width:50rem;width:100%}
h1{font-size:2rem;line-height:1.2;margin:0 0 1rem}h2{font-size:1.35rem;margin:2.4rem 0 .7rem;padding-top:.4rem}h3{font-size:1.08rem;margin:1.8rem 0 .5rem}
a{color:var(--accent)}p,ul,ol{margin:0 0 1rem}li{margin-bottom:.3rem}
code{font:.88em ui-monospace,"SF Mono",Menlo,Consolas,monospace;background:var(--code);padding:.12em .32em;border-radius:4px;overflow-wrap:anywhere}
pre{background:var(--code);padding:.9rem 1rem;border-radius:8px;overflow-x:auto;line-height:1.5;margin:0 0 1.2rem}pre code{background:none;padding:0;overflow-wrap:normal}
.k{color:var(--k)}.s{color:var(--s)}.c{color:var(--c);font-style:italic}
.table{overflow-x:auto;margin:0 0 1.2rem}table{border-collapse:collapse;width:100%;font-size:.94rem}th,td{text-align:left;padding:.45rem .7rem;border-bottom:1px solid var(--line);vertical-align:top}th{font-weight:600}
@media(max-width:760px){body{display:block}nav{position:static;height:auto;border-right:0;border-bottom:1px solid var(--line)}main{padding:1.5rem 1.2rem 3rem}}
`;

const SEARCH = `
const box=document.getElementById("search");
const links=[...document.querySelectorAll("nav li")];
box.addEventListener("input",()=>{
  const q=box.value.trim().toLowerCase();
  links.forEach(li=>{
    const text=li.dataset.text;
    li.hidden=q!==""&&!text.includes(q);
  });
});
`;

function page(title, current, pages, body) {
  const nav = pages.map((p) => {
    const here = p.name === current ? ' aria-current="page"' : "";
    return `<li data-text="${escapeHtml(p.text)}"><a class="page" href="${p.name}.html"${here}>${p.title}</a></li>`;
  }).join("");

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} - GoCraft</title><style>${CSS}</style></head>
<body><nav><a class="brand" href="index.html">GoCraft</a>
<input id="search" type="search" placeholder="Search" aria-label="Search the docs"><ul>${nav}</ul></nav>
<main>${body}</main><script>${SEARCH}</script></body></html>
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
for (const p of pages) {
  writeFileSync(join(outDir, p.name + ".html"), page(p.title, p.name, pages, render(p.markdown).html));
}
console.log(`Built ${pages.length} pages in ${outDir}`);
