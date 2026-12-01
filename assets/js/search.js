// Filters the sidebar to pages whose text contains what is typed in the search box.
const box = document.getElementById("search");
const items = [...document.querySelectorAll("nav.side li")];
box.addEventListener("input", () => {
  const q = box.value.trim().toLowerCase();
  items.forEach((li) => {
    li.hidden = q !== "" && !li.dataset.text.includes(q);
  });
});
