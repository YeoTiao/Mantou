// Pure helpers, kept out of app.js so tests can load them (tests/lib.test.mjs).
(function(root){
"use strict";
const MON = {jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const AIRLINES = {FR:"Ryanair",U2:"easyJet",VY:"Vueling",IB:"Iberia",UX:"Air Europa",W6:"Wizz Air",TP:"TAP",AF:"Air France",KL:"KLM",LH:"Lufthansa",BA:"British Airways",SQ:"Singapore Airlines",TK:"Turkish Airlines",LX:"Swiss",EW:"Eurowings",V7:"Volotea",HV:"Transavia",AZ:"ITA Airways"};
const p2 = n => String(n).padStart(2,"0");
// Every date in the text, in order: 2027-02-12, 12/02/2027 (day first), 12 Feb 2027, Feb 12, 2027
function dates(text){
  const out = [], re = /\b(\d{4})-(\d{2})-(\d{2})\b|\b(\d{1,2})[\/.](\d{1,2})[\/.](\d{4})\b|\b(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3})[a-z]*\.?,?\s+(\d{4})\b|\b([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})\b/g;
  let m; while ((m = re.exec(text))){
    let y, mo, d;
    if (m[1]){ y = m[1]; mo = +m[2]; d = +m[3]; }
    else if (m[4]){ y = m[6]; mo = +m[5]; d = +m[4]; }
    else if (m[7]){ y = m[9]; mo = MON[m[8].toLowerCase()]; d = +m[7]; }
    else { y = m[12]; mo = MON[m[10].toLowerCase()]; d = +m[11]; }
    if (mo>=1 && mo<=12 && d>=1 && d<=31) out.push({i:m.index, v:`${y}-${p2(mo)}-${p2(d)}`});
  }
  return out;
}
// The first date after a label like "check-in"
function dateAfter(text, label){ const m = label.exec(text); if (!m) return ""; const d = dates(text.slice(m.index))[0]; return d ? d.v : ""; }
// A pasted confirmation email → a flight or a stay to prefill. Returns null if nothing useful was found.
function parseBooking(text){
  const t = String(text||""), ds = dates(t);
  // a ref is written in capitals in the email, so "Booking confirmed" isn't one
  const refM = [...t.matchAll(/(?:reservation|booking|confirmation|PNR)\s*(?:ref(?:erence)?|code|number|no\.?|#)?\s*[:#]?\s*([A-Za-z0-9]{5,10})\b/gi)].find(m=>/^[A-Z0-9]+$/.test(m[1]));
  const ref = refM ? refM[1] : "";
  if (/check[\s-]?in/i.test(t)){
    const checkin = dateAfter(t, /check[\s-]?in/i) || (ds[0]||{}).v || "", checkout = dateAfter(t, /check[\s-]?out/i) || (ds[1]||{}).v || "";
    const kind = /airbnb/i.test(t) ? "Airbnb" : /hostel/i.test(t) ? "Hostel" : "Hotel";
    const name = (t.split(/\n/).map(s=>s.trim()).find(s=>s && s.length<=60 && !/confirm|thank|booking\.com|airbnb|reservation|check/i.test(s)) || "");
    const addr = /address\s*[:\-]?\s*(.+)/i.exec(t);
    return checkin ? {sec:"stays", rec:{name, kind, checkin, checkout:checkout>checkin?checkout:"", address:addr?addr[1].trim():"", ref}} : null;
  }
  const num = /\b([A-Z][A-Z0-9])\s?(\d{2,4})\b/g; let fm, flight = null;
  while ((fm = num.exec(t))) if (AIRLINES[fm[1]]){ flight = fm; break; }
  const codes = [...t.matchAll(/\(([A-Z]{3})\)/g)].map(x=>x[1]);
  const pair = /\b([A-Z]{3})\s*(?:-|–|→|>|to)\s*([A-Z]{3})\b/.exec(t);
  const from = codes[0] || (pair && pair[1]) || "", to = codes.find(c=>c!==from) || (pair && pair[2]) || "";
  if (!flight && !(from && to)) return null;
  const times = [...t.matchAll(/\b([01]?\d|2[0-3])[:.h]([0-5]\d)\b/g)].map(x=>p2(x[1])+":"+x[2]);
  const day = (ds[0]||{}).v || "";
  const rec = {from, to, ref, airline: flight ? AIRLINES[flight[1]] : "", num: flight ? flight[1]+flight[2] : ""};
  if (day) rec.dep = day+"T"+(times[0]||"09:00");
  if (day && times[1]) rec.arr = ((ds[1] && ds[1].v) || day)+"T"+times[1];
  return {sec:"flights", rec};
}
// iCalendar text for Apple / Google Calendar. Times are floating (phone's own time zone).
function icsCalendar(name, events, stamp){
  const esc = s => String(s||"").replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\r?\n/g,"\\n");
  const dt = s => s.replace(/[-:]/g,"") + (s.length>10 ? "00" : "");
  const fold = l => l.length<=74 ? l : l.match(/.{1,74}/g).join("\r\n ");
  const L = ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//OneExchange//EN","CALSCALE:GREGORIAN","X-WR-CALNAME:"+esc(name)];
  events.forEach(e=>{
    const allDay = e.start.length===10;
    L.push("BEGIN:VEVENT", "UID:"+esc(e.uid)+"@oneexchange", "DTSTAMP:"+(stamp||"20260101T000000Z"),
      (allDay?"DTSTART;VALUE=DATE:":"DTSTART:")+dt(e.start), (allDay?"DTEND;VALUE=DATE:":"DTEND:")+dt(e.end||e.start), "SUMMARY:"+esc(e.title));
    if (e.location) L.push("LOCATION:"+esc(e.location));
    if (e.rrule) L.push("RRULE:"+e.rrule);
    L.push("END:VEVENT");
  });
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n")+"\r\n";
}
root.OXLIB = {parseBooking, icsCalendar, dates};
})(typeof window!=="undefined" ? window : globalThis);
