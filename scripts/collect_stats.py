import json
import os
import urllib.request
from datetime import datetime, timedelta, timezone

SERVER = "mc.altijdkerstsmp.nl"
DATA_FILE = "stats-data.json"
API = f"https://api.mcsrvstat.us/3/{SERVER}"

now = datetime.now(timezone.utc)
request = urllib.request.Request(API, headers={"User-Agent": "AltijdKerst-SMP-Monitor/1.0"})
with urllib.request.urlopen(request, timeout=20) as response:
    payload = json.loads(response.read().decode("utf-8"))

# An API/network failure must not be recorded as a server outage.
if not isinstance(payload, dict) or "online" not in payload:
    raise RuntimeError("The status provider returned an unexpected response")

if os.path.exists(DATA_FILE):
    with open(DATA_FILE, "r", encoding="utf-8") as file:
        data = json.load(file)
else:
    data = {"samples": [], "outages": [], "startedAt": now.isoformat()}

online = bool(payload["online"])
players = payload.get("players") or {}
sample = {
    "time": now.isoformat(),
    "online": online,
    "players": int(players.get("online", 0) or 0) if online else 0,
    "max": int(players.get("max", 0) or 0) if online and players.get("max") is not None else None,
    "version": payload.get("version") if online else None,
}
samples = data.get("samples", [])
previous = samples[-1] if samples else None
outages = data.get("outages", [])

if previous and previous.get("online") and not online:
    outages.append({"start": now.isoformat(), "end": None})
elif previous and not previous.get("online") and online:
    for event in reversed(outages):
        if event.get("end") is None:
            event["end"] = now.isoformat()
            break

samples.append(sample)
cutoff = now - timedelta(days=30)
samples = [
    item for item in samples
    if datetime.fromisoformat(item["time"].replace("Z", "+00:00")) >= cutoff
]
outages = [
    event for event in outages
    if datetime.fromisoformat(event["start"].replace("Z", "+00:00")) >= cutoff
]
data["samples"] = samples
data["outages"] = outages
data["startedAt"] = data.get("startedAt") or now.isoformat()
data["updatedAt"] = now.isoformat()

with open(DATA_FILE, "w", encoding="utf-8") as file:
    json.dump(data, file, ensure_ascii=False, separators=(",", ":"))
    file.write("\n")
