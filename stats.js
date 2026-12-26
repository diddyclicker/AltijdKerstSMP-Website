const DATA_URL = "https://raw.githubusercontent.com/diddyclicker/AltijdKerstSMP-Website/main/stats-data.json";
const NAMES_URL = DATA_URL.replace("stats-data.json","storingen.json");
const $ = id => document.getElementById(id);
const zone = "Europe/Amsterdam";
const fmt = value => new Intl.DateTimeFormat("nl-NL",{timeZone:zone,dateStyle:"short",timeStyle:"short"}).format(new Date(value));
const dayKey = date => new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
const hourKey = date => Number(new Intl.DateTimeFormat("en-GB",{timeZone:zone,hour:"2-digit",hourCycle:"h23"}).format(date));
function renderToday(samples) {
  const today = dayKey(new Date());
  const rows = samples.filter(s => dayKey(new Date(s.time)) === today);
  $("today-count").textContent = rows.length + (rows.length === 1 ? " meting" : " metingen");
  const groups = Array.from({length:24},()=>[]);
  rows.forEach(s => groups[hourKey(new Date(s.time))].push(s.players || 0));
  const averages = groups.map(g => g.length ? g.reduce((a,b)=>a+b,0)/g.length : null);
  const max = Math.max(1,...averages.filter(v=>v!==null));
  const chart = $("today-chart"); chart.replaceChildren();
  averages.forEach((v,i)=>{
    const col=document.createElement("div"); col.className="hour-col";
    const bar=document.createElement("div"); bar.className="hour-bar";
    bar.style.height=(v===null?0:Math.max(3,v/max*100))+"%";
    bar.title=String(i).padStart(2,"0")+":00 · "+(v===null?"geen meting":v.toFixed(1)+" spelers gemiddeld");
    col.appendChild(bar); chart.appendChild(col);
  });
}
function renderUptime(samples) {
  const now=new Date(), days=[];
  for(let n=29;n>=0;n--){const d=new Date(now);d.setDate(d.getDate()-n);days.push(dayKey(d));}
  const chart=$("uptime-chart");chart.replaceChildren();
  let todayUptime=null;
  days.forEach(day=>{
    const rows=samples.filter(s=>dayKey(new Date(s.time))===day);
    const online=rows.filter(s=>s.online).length;
    const percent=rows.length?online/rows.length*100:null;
    if(day===dayKey(now))todayUptime=percent;
    const cell=document.createElement("div");cell.className="uptime-day";
    cell.style.background=percent===null?"#34423b":percent===100?"#36bd7b":percent>=95?"#86b96c":"#d65d62";
    cell.title=day+" · "+(percent===null?"geen metingen":percent.toFixed(1)+"% uptime ("+online+"/"+rows.length+")");
    const label=document.createElement("small");label.textContent=day.slice(8,10)+"/"+day.slice(5,7);
    cell.appendChild(label);chart.appendChild(cell);
  });
  $("uptime-today").textContent=todayUptime===null?"—":todayUptime.toFixed(1)+"%";
  $("uptime-detail").textContent=todayUptime===null?"Nog geen metingen vandaag":"Op basis van "+samples.filter(s=>dayKey(new Date(s.time))===dayKey(now)).length+" controles";
}
// Maakt van "25-12-2026 21:57" een sorteerbaar getal (202612252157)
function timeKey(text) {
  const m=String(text||"").match(/(\d{1,2})-(\d{1,2})-(\d{4})\D+(\d{1,2}):(\d{2})/);
  return m?m[3]+[m[2],m[1],m[4],m[5]].map(v=>v.padStart(2,"0")).join(""):null;
}
// Voegt jouw namen uit storingen.json samen met de automatisch gemeten storingen
function mergeOutages(auto, own) {
  const events=auto.map(e=>({key:timeKey(fmt(e.start)),from:fmt(e.start),to:e.end?fmt(e.end):"",name:""}));
  const limit=timeKey(fmt(Date.now()-30*864e5));
  own.forEach(o=>{
    const key=timeKey(o.start);
    if(!key)return;
    const match=events.find(e=>e.key===key);
    if(match){match.name=o.naam||"";return;}
    if(key>=limit)events.push({key,from:o.start,to:o.einde||"",name:o.naam||""});
  });
  return events.sort((a,b)=>a.key.localeCompare(b.key));
}
async function loadNames() {
  try{
    const response=await fetch(NAMES_URL+"?v="+Date.now(),{cache:"no-store"});
    const list=response.ok?await response.json():[];
    return Array.isArray(list)?list:[];
  }catch(error){console.warn("storingen.json bevat een fout",error);return [];}
}
function renderOutages(events) {
  const list=$("outage-list");list.replaceChildren();
  $("outage-count").textContent=events.length;
  if(!events.length){const p=document.createElement("p");p.className="muted";p.textContent="Nog geen storingen geregistreerd in deze meetperiode.";list.appendChild(p);return;}
  events.slice().reverse().slice(0,12).forEach(event=>{
    const item=document.createElement("div");item.className="outage-item";
    const dot=document.createElement("i");dot.className="outage-dot";
    const details=document.createElement("div");details.className="outage-details";
    const title=document.createElement("strong");title.textContent=event.name||(event.to?"Server was tijdelijk offline":"Server is momenteel offline");
    const time=document.createElement("span");time.textContent=event.from+(event.to?" – "+event.to:" – Nog bezig");
    details.append(title,time);item.append(dot,details);list.appendChild(item);
  });
}
async function refresh(){
  try{
    const response=await fetch(DATA_URL+"?v="+Date.now(),{cache:"no-store"});
    if(!response.ok)throw new Error("Monitoringdata niet bereikbaar");
    const data=await response.json(), samples=data.samples||[], last=samples[samples.length-1];
    if(!last){$("status").textContent="Meten start binnenkort";$("status").style.color="#e5bd70";$("players").textContent="—";$("player-detail").textContent="Wacht op de eerste automatische controle";$("outage-count").textContent="0";$("last-check").textContent="Nog geen controles";$("uptime-today").textContent="—";$("uptime-detail").textContent="Nog geen metingen";$("updated").textContent="Monitoring wacht op eerste run";return;}
    $("status").textContent=last.online?"Online":"Offline";$("status").style.color=last.online?"#72d69a":"#ef8585";
    $("players").textContent=last.online?last.players:"0";
    $("player-detail").textContent=last.online?(last.players===1?"1 speler speelt mee":last.players+" spelers spelen mee"):"Server niet bereikbaar";
    $("last-check").textContent="Laatste controle: "+fmt(last.time);
    $("updated").textContent="Data bijgewerkt: "+fmt(data.updatedAt||last.time);
    renderToday(samples);renderUptime(samples);renderOutages(mergeOutages(data.outages||[],await loadNames()));
  }catch(error){$("status").textContent="Data niet bereikbaar";$("status").style.color="#e5bd70";$("player-detail").textContent="Probeer het later opnieuw";$("updated").textContent=error.message;}
}
refresh();setInterval(refresh,60000);