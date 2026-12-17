// 看板推播（Tae 12-17）：Mac 每分鐘那支送一個空的推播，這裡去 Supabase 拿這支裝置該看的最新一則再跳通知。
// 不快取任何頁面（看板一律拿最新的）。
const SB = "https://nbxjsdrkhjiwffdbikoq.supabase.co", KEY = "sb_publishable_8-iE_-hMejMIFWOSaSK6FA_dfu-lxCG";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => e.waitUntil((async () => {
  let title = "試了再說", body = "有新的回覆，點開看", tag = "tif", url = "./";
  try {
    const s = await self.registration.pushManager.getSubscription();
    const ac = new AbortController(); setTimeout(() => ac.abort(), 4000);   // 拿字最多等 4 秒，超過先跳通用的（Apple：收到要馬上跳）
    const r = await fetch(`${SB}/rest/v1/rpc/board_push_inbox`, {method: "POST", cache: "no-store", signal: ac.signal,
      headers: {apikey: KEY, "Content-Type": "application/json"}, body: JSON.stringify({endpoint: s && s.endpoint})});
    const L = await r.json();
    if (Array.isArray(L) && L[0]) {
      title = L[0].title; body = L[0].body; tag = "tif-" + L[0].id;
      if (/^https:\/\/tae0986677089-crypto\.github\.io\/shilezaishuo-board\//.test(L[0].url || "")) url = L[0].url;   // 點下去開那一題（Tae 12-17）
      const n = L.filter(m => Date.now() - Date.parse(m.at) < 3 * 60000).length;
      if (n > 1) body += `\n（還有 ${n - 1} 則）`;
    }
  } catch (err) {}
  await self.registration.showNotification(title, {body, tag, icon: "icon-192.png", badge: "icon-192.png", data: {url}});
})()));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const url = (e.notification.data && e.notification.data.url) || "./";
    const all = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    for (const c of all) { if ("focus" in c) { await c.focus();
      const 頁 = x => new URL(x, self.location).pathname.replace(/index\.html$/, "");
      if (頁(c.url) === 頁(url)) { c.postMessage({go: url}); if (c.navigate) await c.navigate(url).catch(() => {}); return c; }   // 同一頁：傳網址給頁面換 #（iPhone 不一定支援 navigate），能換頁也照換（還沒更新的舊頁面靠這個；研發主管 12-17）
      if (c.navigate) return c.navigate(url).catch(() => self.clients.openWindow(url)); return self.clients.openWindow(url); } }
    return self.clients.openWindow(url);
  })());
});
