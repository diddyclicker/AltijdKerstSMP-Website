const SERVER = "mc.altijdkerstsmp.nl";
const API = "https://api.mcsrvstat.us/3/" + SERVER;
const history = [];
const $ = id => document.getElementById(id);
function drawChart() {
  const chart = $("chart");
  chart.replaceChildren();
  const max = Math.max(1, ...history);
  $("chart-max").textContent = max + (max === 1 ? " speler" : " spelers");
  history.forEach(value => {
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.style.height = Math.max(3, value / max * 100) + "%";
    bar.title = value + (value === 1 ? " speler" : " spelers");
    chart.appendChild(bar);
  });
}
async function refresh() {
  try {
    const response = await fetch(API, {cache:"no-store"});
    if (!response.ok) throw new Error("Status niet beschikbaar");
    const data = await response.json();
    if (data.online) {
      const online = Number(data.players?.online ?? 0);
      $("status").textContent = "Online";
      $("status").style.color = "#72d69a";
      $("players").textContent = online;
      $("player-detail").textContent = online === 1 ? "1 speler speelt mee" : online + " spelers spelen mee";
      $("max-players").textContent = data.players?.max ?? "—";
      $("version").textContent = data.version || "Onbekend";
      history.push(online);
      if (history.length > 36) history.shift();
      drawChart();
    } else {
      $("status").textContent = "Offline";
      $("status").style.color = "#ef8585";
      $("players").textContent = "0";
      $("player-detail").textContent = "Geen verbinding met de server";
      $("max-players").textContent = "—";
      $("version").textContent = "—";
      history.push(0);
      if (history.length > 36) history.shift();
      drawChart();
    }
    $("checked").textContent = "Laatst bijgewerkt: " + new Date().toLocaleTimeString("nl-NL",{hour:"2-digit",minute:"2-digit"});
  } catch {
    $("status").textContent = "Onbekend";
    $("status").style.color = "#e5bd70";
    $("player-detail").textContent = "Statusdienst tijdelijk niet bereikbaar";
    $("checked").textContent = "Kon status niet ophalen";
  }
}
refresh();
setInterval(refresh, 60000);