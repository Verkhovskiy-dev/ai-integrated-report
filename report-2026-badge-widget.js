(function () {
  "use strict";
  // Бейдж «Новый годовой отчёт» на дашборде: вход на /report-2026/
  var path = location.pathname.replace(/\/index\.html$/, "/");
  if (path !== "/" && path !== "") return;
  var KEY = "aiw-report2026-badge-closed";
  try { if (localStorage.getItem(KEY) === "1") return; } catch (e) {}
  var css = ".r26b{position:fixed;left:18px;bottom:18px;z-index:9990;display:flex;align-items:center;gap:12px;max-width:calc(100vw - 190px);padding:8px 38px 8px 8px;border-radius:16px;" +
    "background:linear-gradient(135deg,#16244a,#0d1428);border:1.5px solid rgba(34,211,238,.55);box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 24px rgba(34,211,238,.18);color:#e8eefb;text-decoration:none;font-family:'IBM Plex Sans',system-ui,sans-serif;transition:transform .15s,box-shadow .15s}" +
    ".r26b:hover{transform:translateY(-2px);box-shadow:0 14px 34px rgba(0,0,0,.55),0 0 30px rgba(34,211,238,.35)}" +
    ".r26b img{width:46px;height:46px;flex:none;display:block}" +
    ".r26b .t{display:flex;flex-direction:column;line-height:1.2;min-width:0}" +
    ".r26b .n{display:inline-block;align-self:flex-start;font:700 9.5px/1 'Space Grotesk',system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#0a1020;background:#f0ad3c;border-radius:4px;padding:3px 6px;margin-bottom:4px}" +
    ".r26b .h{font:600 14px/1.2 'Space Grotesk',system-ui,sans-serif;color:#fff}" +
    ".r26b .s{font-size:11.5px;color:#9fb0d0;margin-top:2px}" +
    ".r26x{position:absolute;right:6px;top:4px;width:24px;height:24px;border:0;background:none;color:#7f8ba6;font:400 18px/24px system-ui;cursor:pointer;padding:0}.r26x:hover{color:#fff}" +
    "@media(max-width:560px){.r26b{left:10px;bottom:12px;gap:9px;padding:6px 32px 6px 6px;max-width:calc(100vw - 160px)}.r26b img{width:36px;height:36px}.r26b .h{font-size:12.5px}.r26b .s{display:none}}" +
    "@media print{.r26b{display:none}}";
  function mount() {
    if (document.getElementById("r26-badge")) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var w = document.createElement("div"); w.id = "r26-badge";
    w.innerHTML = '<a class="r26b" href="/report-2026/" aria-label="Новый годовой отчёт AIwatcher 2026">' +
      '<img src="/report-2026/report-2026-badge.svg" alt="" width="46" height="46"/>' +
      '<span class="t"><span class="n">Новый</span><span class="h">Годовой отчёт 2026</span><span class="s">ИИ по 9 уровням СРТ · прогноз 2027</span></span>' +
      '<button class="r26x" type="button" aria-label="Скрыть">&times;</button></a>';
    var a = w.firstChild;
    a.querySelector(".r26x").addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem(KEY, "1"); } catch (x) {} w.remove(); });
    document.body.appendChild(w);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
