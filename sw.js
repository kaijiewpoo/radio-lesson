/* ใช้บทเรียนได้แม้สัญญาณหลุด: หน้าเว็บดึงจากเน็ตก่อน (ได้เนื้อหาล่าสุดเสมอ) ถ้าออฟไลน์ใช้สำเนาในเครื่อง
   แก้เนื้อหาแล้วไม่ต้องเปลี่ยนอะไรที่นี่ ยกเว้นเพิ่มไฟล์ใหม่ใน CORE แล้วเพิ่มเลข VERSION */
var VERSION = "rtp-v1";
var CORE = ["./", "index.html", "group.html", "teacher.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  /* Google Fonts: ใช้สำเนาในเครื่องก่อน แล้วอัปเดตเบื้องหลัง */
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.open(VERSION).then(function (c) {
      return c.match(req).then(function (hit) {
        var net = fetch(req).then(function (res) { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  if (url.origin !== location.origin) return;
  /* ไฟล์ของบทเรียน: เน็ตก่อน สำรองด้วยสำเนา */
  e.respondWith(fetch(req).then(function (res) {
    if (res.ok) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error());
    });
  }));
});
