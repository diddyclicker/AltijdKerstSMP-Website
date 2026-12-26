const DATA_URL = "stats-data.json";
const TZ = "Europe/Amsterdam";
const $ = (id) => document.getElementById(id);
const fmt = (value) => new Intl.DateTimeFormat("nl-NL", { timeZone: TZ, dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
const duration = (start, end) => {
  const mins = Math.max(0, Math.round((new Date(end) - new Date(start)) / 60000));
  const days = Math.floor(mins / 1440), hours = Math.floor((mins % 1440) / 60), minutes = mins % 60;
  return [days ? days + " d" : "", hours ? hours + " u" : "", minutes + " min"].filter(Boolean).join(" ");
};
async function loadStats() {
  try {
    const response = await fetch(DATA_URL + "?v=" + Date.now(), { cache: "no-store" });
    if (!response.ok) throw new Error("Stats konden niet worden geladen");
    const data = await response.json();
    const samples = data.samples || [];
    const latest = samples[samples.length - 1];
    if (latest) {
      $("status").textContent = latest.online ? "Online" : "Offline";
      $("status").style.color = latest.online ? "#72d69a" : "#e47777";
      $("players").textContent = latest.online ? latest.players : "0";
      $("player-detail").textContent = latest.online ? "van " + latest.max + " spelers · " + (latest.version || "") : "Server niet bereikbaar";
      $("last-check").textContent = "Laatste controle: " + fmt(latest.time);
    }
    $("address").textContent = "mc.altijdkerstsmp.nl";
    const now = new Date();
    const today = samples.filter(s => new Date(s.time).toLocaleDateString("en-CA", { timeZone: TZ }) === now.toLocaleDateString("en-CA", { timeZone: TZ }));
    const todayOnline = today.filter(s => s.online).length;
    $("uptime-today").textContent = today.length ? Math.round(todayOnline / today.length * 100) + "%" : "—";
    $("uptime-detail").textContent = today.length + " metingen vandaag";
    $("today-count").textContent = today.length + " metingen";
    const hours = Array.from({length:24}, (_, h) => {
      const bucket = today.filter(s => Number(new Intl.DateTimeFormat("en", {timeZone:TZ,hour:"2-digit",hourCycle:"h23"}).format(new Date(s.time))) === h);
      return bucket.length ? bucket.reduce((sum,s)=>sum+(s.online?s.players:0),0)/bucket.length : 0;
    });
    const maxPlayers = Math.max(1, ...hours);
    $("today-chart").innerHTML = hours.map((n,h) => '<div class="hour-col" title="' + String(h).padStart(2,"0") + ':00 · gemiddeld ' + n.toFixed(1) + ' spelers"><div class="hour-bar" style="height:' + (n ? Math.max(4,n/maxPlayers*100) : 0) + '%"></div></div>').join("");
    const days = Array.from({length:30}, (_,i) => {
      const date = new Date(now); date.setDate(date.getDate() - (29-i));
      const key = date.toLocaleDateString("en-CA",{timeZone:TZ});
      const group = samples.filter(s => new Date(s.time).toLocaleDateString("en-CA",{timeZone:TZ}) === key);
      const ratio = group.length ? group.filter(s=>s.online).length/group.length : null;
      return {date,key,ratio};
    });
    $("uptime-chart").innerHTML = days.map(d => {
      const color = d.ratio === null ? "#34423b" : d.ratio >= .99 ? "#36bd7b" : d.ratio > 0 ? "#d6a64d" : "#d65d62";
      const label = d.date.toLocaleDateString("nl-NL",{timeZone:TZ,day:"2-digit",month:"2-digit"});
      return '<div class="uptime-day" style="background:' + color + '" title="' + label + ': ' + (d.ratio===null?"geen metingen":Math.round(d.ratio*100)+"% uptime") + '">' + label + '</div>';
    }).join("");
    const outages = (data.outages || []).slice().reverse();
    $("outage-count").textContent = outages.length;
    $("outage-list").innerHTML = outages.length ? outages.map((o,i) => {
      const title = escapeHtml(o.name || ("Storing " + (outages.length-i)));
      const description = escapeHtml(o.description || "Automatisch gedetecteerde serveronderbreking.");
      const state = o.end ? "Opgelost" : "Actief";
      const endText = o.end ? fmt(o.end) : "Nog niet opgelost";
      const length = o.end ? duration(o.start,o.end) : duration(o.start,now);
      return '<article class="outage-item"><i class="outage-dot"></i><div class="outage-details"><strong>' + title + ' · ' + state + '</strong><span>' + description + '</span><span>Start: ' + fmt(o.start) + ' · Einde: ' + endText + ' · Duur: ' + length + '</span></div></article>';
    }).join("") : '<p class="muted">Er zijn nog geen storingen geregistreerd.</p>';
    $("updated").textContent = "Bijgewerkt: " + fmt(data.updatedAt || latest?.time || now);
  } catch (error) {
    $("status").textContent = "Geen data";
    $("outage-list").innerHTML = '<p class="muted">Statistieken konden niet worden geladen. Probeer later opnieuw.</p>';
    console.error(error);
  }
}
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
loadStats();
