// Runs without the emulator: node --test tests/lib.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const ctx = {}; vm.runInNewContext(readFileSync(new URL("../lib.js", import.meta.url), "utf8"), ctx);
const {parseBooking, icsCalendar} = ctx.OXLIB;

test("Ryanair flight", () => {
  const r = parseBooking(`Booking confirmed\nReservation number: K7QX2B\nFri, 12 Feb 2027\nMadrid (MAD) to Paris Beauvais (BVA)\nFR 1234  Departs 06:25  Arrives 08:20`);
  assert.equal(r.sec, "flights");
  assert.deepEqual({...r.rec}, {from:"MAD", to:"BVA", ref:"K7QX2B", airline:"Ryanair", num:"FR1234", dep:"2027-02-12T06:25", arr:"2027-02-12T08:20"});
});
test("Booking.com stay", () => {
  const r = parseBooking(`Your booking is confirmed\nHotel Jolly Amsterdam\nCheck-in: Sat 13 Feb 2027\nCheck-out: Mon 15 Feb 2027\nAddress: Damrak 1, Amsterdam\nConfirmation number: 4021337`);
  assert.equal(r.sec, "stays");
  assert.equal(r.rec.name, "Hotel Jolly Amsterdam");
  assert.equal(r.rec.checkin, "2027-02-13"); assert.equal(r.rec.checkout, "2027-02-15");
  assert.equal(r.rec.address, "Damrak 1, Amsterdam"); assert.equal(r.rec.ref, "4021337");
});
test("nothing useful", () => assert.equal(parseBooking("hello there"), null));
test("ics escapes and folds", () => {
  const s = icsCalendar("Me", [{uid:"a", title:"Finance; week 1, room 2", start:"2027-01-11T10:00", end:"2027-01-11T11:30", rrule:"FREQ=WEEKLY;UNTIL=20270528T235959"}, {uid:"b", title:"Trip", start:"2027-02-12", end:"2027-02-16"}]);
  assert.match(s, /SUMMARY:Finance\\; week 1\\, room 2\r\n/);
  assert.match(s, /DTSTART:20270111T100000\r\n/);
  assert.match(s, /DTSTART;VALUE=DATE:20270212\r\n/);
  assert.ok(s.split("\r\n").every(l=>l.length<=75));
});
