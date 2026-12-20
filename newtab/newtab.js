const DEFAULTS = `Google, google.com
YouTube, youtube.com
Gmail, mail.google.com
WhatsApp, web.whatsapp.com
Facebook, facebook.com
Instagram, instagram.com
X, x.com
LinkedIn, linkedin.com
Amazon, amazon.in
Flipkart, flipkart.com
Wikipedia, wikipedia.org
Drive, drive.google.com`;
const $ = (id) => document.getElementById(id);
const saved = () => localStorage.getItem("links") ?? DEFAULTS;
let shortcuts = [];

function tick() {
  const now = new Date();
  const hour = now.getHours();
  $("hours").textContent = String(hour).padStart(2, "0");
  $("minutes").textContent = String(now.getMinutes()).padStart(2, "0");
  $("date").textContent = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const part = hour < 5 ? "Working late" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const name = localStorage.getItem("name");
  $("greeting").textContent = name ? `${part}, ${name}` : part;
}

function parse(text) {
  const list = [];
  for (const line of text.split("\n")) {
    const comma = line.indexOf(",");
    if (comma < 0) continue;
    const name = line.slice(0, comma).trim();
    let address = line.slice(comma + 1).trim();
    if (!name || !address) continue;
    if (!/^https?:\/\//i.test(address)) address = "https://" + address;
    let host;
    try { host = new URL(address).hostname.replace(/^www\./, ""); } catch { continue; }
    list.push({ name, address, host });
  }
  return list;
}

function span(className, text) {
  const element = document.createElement("span");
  element.className = className;
  element.textContent = text;
  return element;
}

// A sharp icon from the icons folder if there is one, else the browser's saved favicon.
function iconFor({ address, host }) {
  const icon = document.createElement("img");
  icon.alt = "";
  icon.addEventListener("error", () => {
    icon.src = `/_favicon/?pageUrl=${encodeURIComponent(address)}&size=64`;
  }, { once: true });
  icon.src = `icons/${host}.png`;
  return icon;
}

function render() {
  shortcuts = parse(saved());
  $("links").replaceChildren(...shortcuts.map((item, index) => {
    const link = document.createElement("a");
    link.href = item.address;
    link.title = item.name;
    link.style.setProperty("--angle", `${(index * 360) / shortcuts.length - 90}deg`);
    link.append(span("number", `[${index + 1}]`), iconFor(item), span("name", item.name), span("host", item.host));
    return link;
  }));
  // Share the classic tiles evenly between rows of at most eight.
  const rows = Math.ceil(shortcuts.length / 8) || 1;
  $("links").style.setProperty("--cols", Math.ceil(shortcuts.length / rows) || 1);
}

function setLayout(layout) {
  const buttons = [...document.querySelectorAll("#layouts button")];
  if (!buttons.some((button) => button.dataset.set === layout)) layout = "classic";
  document.body.dataset.layout = layout;
  for (const button of buttons) button.setAttribute("aria-pressed", button.dataset.set === layout);
  document.querySelector("#search input").placeholder =
    layout === "terminal" ? "type a number or search" : "Search the web";
}

for (const button of document.querySelectorAll("#layouts button")) {
  button.addEventListener("click", () => {
    localStorage.setItem("layout", button.dataset.set);
    setLayout(button.dataset.set);
  });
}

// In the terminal layout, a shortcut's number opens it.
$("search").addEventListener("submit", (event) => {
  const value = event.target.elements.q.value.trim();
  if (document.body.dataset.layout !== "terminal" || !/^\d+$/.test(value)) return;
  const item = shortcuts[Number(value) - 1];
  if (!item) return;
  event.preventDefault();
  location.href = item.address;
});

$("edit").addEventListener("click", () => {
  $("name").value = localStorage.getItem("name") ?? "";
  $("list").value = saved();
  $("editor").returnValue = "";
  $("editor").showModal();
});
$("editor").addEventListener("close", () => {
  if ($("editor").returnValue !== "save") return;
  localStorage.setItem("name", $("name").value.trim());
  localStorage.setItem("links", $("list").value);
  tick();
  render();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !$("editor").open && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) {
    event.preventDefault();
    document.querySelector("#search input").focus();
  }
});

render();
setLayout(new URLSearchParams(location.search).get("layout") ?? localStorage.getItem("layout") ?? "classic");
tick();
setInterval(tick, 1000);
