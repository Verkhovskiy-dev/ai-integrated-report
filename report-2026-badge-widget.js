(function () {
  "use strict";
  // Баннер «Годовой отчёт 2026» на главной: в потоке страницы, сразу под шапкой,
  // перед блоком «Сводка дня». Ведёт на /report-2026/.
  // Заменяет прежний плавающий бейдж в левом нижнем углу.
  // Прежний флаг localStorage "aiw-report2026-badge-closed" намеренно не читается:
  // баннер встроен в страницу и не перекрывает содержимое.
  var path = location.pathname.replace(/\/index\.html$/, "/");
  if (path !== "/" && path !== "") return;

  var css =
    ".r26w{border-bottom:1px solid rgba(120,140,170,.18);background:linear-gradient(180deg,rgba(0,212,255,.04),transparent)}" +
    ".r26w .r26c{padding-top:14px;padding-bottom:14px}" +
    ".r26n{position:relative;display:flex;align-items:center;gap:20px;padding:18px 22px;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;" +
      "background:linear-gradient(100deg,rgba(20,195,212,.16) 0%,rgba(22,36,74,.55) 38%,rgba(13,20,40,.75) 70%,rgba(240,173,60,.10) 100%),#0f1422;" +
      "border:1px solid rgba(34,211,238,.45);box-shadow:0 0 0 1px rgba(34,211,238,.06),0 10px 30px rgba(0,0,0,.35),0 0 28px rgba(34,211,238,.10);" +
      "font-family:'IBM Plex Sans',system-ui,sans-serif;transition:border-color .2s,box-shadow .2s,transform .2s}" +
    ".r26n:before{content:'';position:absolute;left:0;top:0;bottom:0;width:4px;background:linear-gradient(180deg,#14c3d4,#f0ad3c)}" +
    ".r26n:hover{border-color:rgba(34,211,238,.85);box-shadow:0 0 0 1px rgba(34,211,238,.18),0 14px 36px rgba(0,0,0,.4),0 0 36px rgba(34,211,238,.22);transform:translateY(-1px)}" +
    ".r26n:focus-visible{outline:2px solid #00d4ff;outline-offset:3px}" +
    ".r26n img{width:64px;height:64px;flex:none;display:block;border-radius:14px}" +
    ".r26n .tx{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}" +
    ".r26n .k{display:flex;align-items:center;gap:8px;flex-wrap:wrap}" +
    ".r26n .nb{font:700 10px/1 'Space Grotesk',system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#0a1020;background:#f0ad3c;border-radius:4px;padding:4px 7px}" +
    ".r26n .lb{font:500 11px/1 'IBM Plex Mono',monospace;letter-spacing:.12em;text-transform:uppercase;color:#7fdff0}" +
    ".r26n .h{font:700 24px/1.15 'Space Grotesk',system-ui,sans-serif;color:#fff;letter-spacing:-.01em}" +
    ".r26n .s{font-size:14px;line-height:1.4;color:#b7c3dc}" +
    ".r26n .bt{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 20px;border-radius:10px;background:#00d4ff;color:#06121a;" +
      "font:600 14px/1 'Space Grotesk',system-ui,sans-serif;white-space:nowrap;box-shadow:0 0 18px rgba(0,212,255,.35);transition:background .2s}" +
    ".r26n:hover .bt{background:#4fe0ff}" +
    ".r26n .bt i{font-style:normal;transition:transform .2s}" +
    ".r26n:hover .bt i{transform:translateX(3px)}" +
    "@media(max-width:767px){.r26w .r26c{padding-top:10px;padding-bottom:10px}" +
      ".r26n{display:grid;grid-template-columns:48px 1fr;align-items:center;gap:10px 12px;padding:14px 14px 14px 16px;border-radius:12px}" +
      ".r26n img{width:48px;height:48px;border-radius:11px;grid-row:1}" +
      ".r26n .tx{grid-row:1}" +
      ".r26n .h{font-size:19px}.r26n .s{font-size:12.5px;grid-column:1 / -1}" +
      ".r26n .lb{font-size:10px}" +
      ".r26n .bt{grid-column:1 / -1;padding:12px 16px;font-size:14px}}" +
    "@media print{.r26w{display:none}}";

  function build() {
    var w = document.createElement("div");
    w.id = "r26-banner";
    w.className = "r26w";
    w.innerHTML = '<div class="container r26c">' +
      '<a class="r26n" href="/report-2026/" aria-label="Годовой отчёт 2026: читать отчёт">' +
      '<img src="/report-2026/report-2026-badge.svg" alt="" width="64" height="64"/>' +
      '<span class="tx"><span class="k"><span class="nb">Новый</span><span class="lb">AIwatcher · отчёт за год</span></span>' +
      '<span class="h">Годовой отчёт 2026</span>' +
      '<span class="s">Год ИИ по девяти уровням системы разделения труда, с прогнозом на 2027 год</span></span>' +
      '<span class="bt">Читать отчёт <i aria-hidden="true">→</i></span>' +
      '</a></div>';
    // На мобильном описание встаёт отдельной строкой под иконкой и заголовком
    var mq = window.matchMedia("(max-width:767px)");
    function arrange() {
      var a = w.querySelector(".r26n"), s = w.querySelector(".s"), bt = w.querySelector(".bt");
      if (mq.matches) { a.insertBefore(s, bt); } else { w.querySelector(".tx").appendChild(s); }
    }
    arrange();
    if (mq.addEventListener) mq.addEventListener("change", arrange); else if (mq.addListener) mq.addListener(arrange);
    return w;
  }

  function place() {
    var root = document.getElementById("root");
    var header = root && root.querySelector("header");
    if (!header || !header.parentNode) return;
    var old = document.getElementById("r26-badge");
    if (old) old.remove();
    var w = document.getElementById("r26-banner") || build();
    if (w.parentNode !== header.parentNode || w.previousElementSibling !== header) {
      header.parentNode.insertBefore(w, header.nextSibling);
    }
  }

  function start() {
    if (!document.getElementById("r26-banner-styles")) {
      var st = document.createElement("style");
      st.id = "r26-banner-styles";
      st.textContent = css;
      document.head.appendChild(st);
    }
    place();
    // React может перерисовать страницу: следим, чтобы баннер оставался на месте
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      requestAnimationFrame(function () { pending = false; place(); });
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
