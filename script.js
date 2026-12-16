const copyButton = document.getElementById("copy-ip");
const ip = document.getElementById("server-ip").textContent.trim();
const status = document.getElementById("copy-status");
copyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(ip);
    status.textContent = "IP gekopieerd!";
    copyButton.innerHTML = 'Gekopieerd ✓';
  } catch {
    status.textContent = "Kopieer dit adres: " + ip;
  }
});
document.getElementById("year").textContent = new Date().getFullYear();
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", String(open));
});
nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => {
  nav.classList.remove("open");
  toggle.setAttribute("aria-expanded", "false");
}));
