/**
 * Service Worker — ทำให้แอปติดตั้งลงหน้าจอ Android ได้ และเปิดได้ตอนไม่มีเน็ต
 *
 * กลยุทธ์:
 *   - ไฟล์แอป (HTML/CSS/ไอคอน) : network-first แล้วค่อย fallback มาที่ cache
 *     เพื่อให้เวลาอัปเดตแอปใหม่ ผู้ใช้ได้ของใหม่ทันทีโดยไม่ต้องล้าง cache
 *   - การเรียก API : ไม่แตะเลย ปล่อยผ่านไปตรง ๆ (ข้อมูลต้องสดเสมอ)
 *     ตัวแอปเก็บสำเนาข้อมูลไว้ใน localStorage อยู่แล้ว
 *
 * เวลาแก้ไฟล์แอป ให้เปลี่ยนเลข CACHE ข้างล่างด้วย เครื่องผู้ใช้จะได้โหลดของใหม่
 */

const CACHE = 'worklog-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())   // ไอคอนหายก็ยังติดตั้งได้
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;

  // อย่ายุ่งกับอะไรที่ไม่ใช่ GET หรือที่ไม่ใช่ไฟล์ของแอปเรา
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
