// Sidebar search. On first use it loads each page in the sidebar and keeps its text, then shows only the
// pages whose title or text contains what was typed. Opened straight from disk (file://) the pages can't be
// loaded, so it falls back to matching titles.
const box = document.getElementById("search");
const items = [...document.querySelectorAll("nav.side li")];
let loading = null;

function loadTexts() {
  loading ??= Promise.all(items.map(async (li) => {
    li.dataset.text = li.textContent.toLowerCase();
    try {
      const html = await (await fetch(li.querySelector("a").href)).text();
      const main = new DOMParser().parseFromString(html, "text/html").querySelector("main");
      if (main) li.dataset.text += " " + main.textContent.toLowerCase();
    } catch {}
  }));
  return loading;
}

function filter() {
  const q = box.value.trim().toLowerCase();
  items.forEach((li) => {
    li.hidden = q !== "" && !(li.dataset.text ?? li.textContent.toLowerCase()).includes(q);
  });
}

box.addEventListener("input", () => {
  filter();
  loadTexts().then(filter);
});
