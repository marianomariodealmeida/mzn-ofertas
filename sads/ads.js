/* MZN SADS — MZN Sistems ADS
   Uso: <script src="https://marianomariodealmeida.github.io/mzn-ofertas/sads/ads.js" data-projeto="chromeagenda" defer></script>
        <div class="mzn-ad" data-tamanho="728x90"></div> */
(function () {
  "use strict";
  var SB = "https://plpqxdwtnabnogxizzuf.supabase.co";
  var KEY = "sb_publishable_Bav0tCusP4-bd-GHqfsYAg_MbP8L17Y";
  var SB_OFERTAS = "https://kqzvzjxbfwygympksnwa.supabase.co";
  var KEY_OFERTAS = "sb_publishable_hEB2D5_cnetTh5Sh4X2onw_KTXr8psz";
  var VITRINE = "https://marianomariodealmeida.github.io/mzn-ofertas/";
  var script = document.currentScript;
  var slug = (script && script.getAttribute("data-projeto")) || "chromeagenda";
  var H = { apikey: KEY, Authorization: "Bearer " + KEY };

  function get(path) {
    return fetch(SB + "/rest/v1/" + path, { headers: H }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }
  function getOfertas(path) {
    var h = { apikey: KEY_OFERTAS, Authorization: "Bearer " + KEY_OFERTAS };
    return fetch(SB_OFERTAS + "/rest/v1/" + path, { headers: h }).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }
  function evento(projetoId, campanhaId, titulo, tipo, tamanho) {
    fetch(SB + "/rest/v1/ads_eventos", {
      method: "POST", keepalive: true,
      headers: Object.assign({ "Content-Type": "application/json", Prefer: "return=minimal" }, H),
      body: JSON.stringify({
        projeto_id: projetoId, campanha_id: campanhaId, oferta_titulo: titulo, tipo: tipo,
        pagina: location.href, tamanho: tamanho || null,
        dispositivo: window.innerWidth < 560 ? "celular" : "computador"
      })
    }).catch(function () {});
  }
  function esc(t) { var d = document.createElement("div"); d.textContent = t == null ? "" : t; return d.innerHTML; }
  function preco(v) { return Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }); }
  function termoDe(titulo) {
    return titulo.toLowerCase().replace(/[^a-zà-ú0-9 ]/gi, " ").split(/\s+/).filter(function (w) { return w.length > 2; }).slice(0, 3).join(" ");
  }

  var css = ".mzn-ad{margin:14px auto;max-width:100%;text-align:center;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif}" +
    ".mzn-ad a{display:flex;align-items:center;gap:14px;text-decoration:none;background:linear-gradient(120deg,#071a38 0%,#0b2a5b 55%,#14407f 100%);color:#fff;border-radius:16px;padding:12px 16px;position:relative;overflow:hidden;box-shadow:0 10px 26px rgba(11,42,91,.32);text-align:left;border:1px solid rgba(245,197,66,.35);transition:transform .2s,box-shadow .2s}" +
    ".mzn-ad a::before{content:'';position:absolute;inset:0;background:radial-gradient(340px 140px at 92% 0%,rgba(245,197,66,.34),transparent 62%);pointer-events:none}" +
    ".mzn-ad a::after{content:'';position:absolute;top:0;left:-70%;width:45%;height:100%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.14),transparent);transform:skewX(-18deg);animation:mzn-brilho 4.5s ease-in-out infinite;pointer-events:none}" +
    "@keyframes mzn-brilho{0%,55%{left:-70%}85%,100%{left:130%}}" +
    ".mzn-ad a:hover{transform:translateY(-2px);box-shadow:0 16px 34px rgba(11,42,91,.42)}" +
    ".mzn-ad .mzn-ad-foto{position:relative;flex:0 0 auto}" +
    ".mzn-ad img{width:72px;height:72px;object-fit:contain;border-radius:12px;background:#fff;padding:5px;display:block}" +
    ".mzn-ad .mzn-ad-desc{position:absolute;left:-6px;top:-7px;background:#00a650;color:#fff;border-radius:7px;padding:2px 7px;font-size:12px;font-weight:900;box-shadow:0 5px 12px rgba(0,166,80,.45);z-index:2}" +
    ".mzn-ad .mzn-ad-txt{flex:1;min-width:0;position:relative;z-index:1}" +
    ".mzn-ad .mzn-ad-marca{display:inline-block;background:#0b1e3a;color:#f5c542;border:1px solid rgba(245,197,66,.5);border-radius:6px;padding:1px 7px;font-size:10px;font-weight:900;letter-spacing:.8px;margin-bottom:4px}" +
    ".mzn-ad .mzn-ad-titulo{font-weight:700;font-size:15px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}" +
    ".mzn-ad .mzn-ad-linha{margin-top:3px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}" +
    ".mzn-ad .mzn-ad-preco{color:#ffd75e;font-weight:900;font-size:20px;letter-spacing:-.3px}" +
    ".mzn-ad .mzn-ad-antigo{color:#a9bedd;text-decoration:line-through;font-size:13px}" +
    ".mzn-ad .mzn-ad-loja{font-size:11px;font-weight:800;color:#dbe7f8;background:rgba(255,255,255,.14);border-radius:999px;padding:2px 8px}" +
    ".mzn-ad .mzn-ad-cta{position:relative;z-index:1;background:linear-gradient(180deg,#ffd75e,#f5c542);color:#0b1e3a;font-weight:900;border-radius:999px;padding:10px 16px;font-size:13px;white-space:nowrap;box-shadow:0 8px 18px rgba(245,197,66,.38)}" +
    ".mzn-ad .mzn-ad-selo{position:absolute;top:0;right:0;background:rgba(0,0,0,.38);color:#ffe9a8;font-size:9px;padding:2px 8px;border-bottom-left-radius:8px;z-index:3}" +
    ".mzn-ad[data-tamanho='728x90'] a{min-height:90px}.mzn-ad[data-tamanho='970x250'] a{min-height:150px}" +
    ".mzn-ad[data-tamanho='970x250'] img{width:120px;height:120px}.mzn-ad[data-tamanho='970x250'] .mzn-ad-titulo{font-size:20px}.mzn-ad[data-tamanho='970x250'] .mzn-ad-preco{font-size:27px}" +
    ".mzn-ad[data-tamanho='300x250'] a,.mzn-ad[data-tamanho='160x600'] a{flex-direction:column;text-align:center;padding:20px 16px 18px;gap:10px}" +
    ".mzn-ad[data-tamanho='300x250'] img{width:132px;height:132px}.mzn-ad[data-tamanho='160x600'] img{width:112px;height:112px}" +
    ".mzn-ad[data-tamanho='300x250'] .mzn-ad-linha,.mzn-ad[data-tamanho='160x600'] .mzn-ad-linha{justify-content:center}" +
    ".mzn-ad[data-tamanho='300x250'] .mzn-ad-cta,.mzn-ad[data-tamanho='160x600'] .mzn-ad-cta{width:100%;text-align:center}" +
    ".mzn-ad[data-tamanho='320x50'] a{gap:9px;padding:6px 10px;border-radius:12px;min-height:50px}" +
    ".mzn-ad[data-tamanho='320x50'] img{width:40px;height:40px;border-radius:8px;padding:2px}" +
    ".mzn-ad[data-tamanho='320x50'] .mzn-ad-marca{display:none}" +
    ".mzn-ad[data-tamanho='320x50'] .mzn-ad-titulo{font-size:12px;-webkit-line-clamp:1}" +
    ".mzn-ad[data-tamanho='320x50'] .mzn-ad-preco{font-size:14px}.mzn-ad[data-tamanho='320x50'] .mzn-ad-antigo,.mzn-ad[data-tamanho='320x50'] .mzn-ad-loja{display:none}" +
    ".mzn-ad[data-tamanho='320x50'] .mzn-ad-cta{padding:6px 11px;font-size:11px}" +
    "@media(prefers-reduced-motion:reduce){.mzn-ad a::after{animation:none}}";
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  function montar(el, projeto, campanha, oferta) {
    var titulo, imagem, destino, precoHtml = "", desc = 0, loja = "";
    if (campanha && campanha.tipo === "personalizado") {
      titulo = campanha.titulo || campanha.nome;
      imagem = campanha.imagem_url || "";
      destino = campanha.link_destino || VITRINE;
    } else if (oferta) {
      titulo = oferta.titulo;
      imagem = oferta.imagem_url || "";
      loja = oferta.loja || "";
      var termo = (campanha && campanha.termo_busca) || termoDe(oferta.titulo);
      destino = VITRINE + "?q=" + encodeURIComponent(termo);
      desc = oferta.preco_antigo && oferta.preco_antigo > oferta.preco_novo
        ? Math.round((1 - oferta.preco_novo / oferta.preco_antigo) * 100) : 0;
      precoHtml = '<span class="mzn-ad-linha">' +
        (desc ? '<span class="mzn-ad-antigo">' + preco(oferta.preco_antigo) + "</span>" : "") +
        '<span class="mzn-ad-preco">' + preco(oferta.preco_novo) + "</span>" +
        (loja ? '<span class="mzn-ad-loja">' + esc(loja) + "</span>" : "") +
        "</span>";
    } else { return; }
    el.innerHTML = '<a href="' + esc(destino) + '" target="_blank" rel="noopener sponsored" aria-label="' + esc(titulo) + '">' +
      '<span class="mzn-ad-selo">Publicidade · MZN Sistems ADS</span>' +
      (imagem ? '<span class="mzn-ad-foto">' + (desc ? '<span class="mzn-ad-desc">-' + desc + "%</span>" : "") +
        '<img src="' + esc(imagem) + '" alt="" loading="lazy" onerror="this.parentNode.remove()"></span>' : "") +
      '<span class="mzn-ad-txt"><span class="mzn-ad-marca">MZN TECH OFERTAS</span>' +
      '<span class="mzn-ad-titulo">' + esc(titulo) + "</span>" + precoHtml + "</span>" +
      '<span class="mzn-ad-cta">Ver oferta →</span></a>';
    var tamanho = el.getAttribute("data-tamanho") || null;
    evento(projeto.id, campanha ? campanha.id : null, titulo, "impressao", tamanho);
    el.querySelector("a").addEventListener("click", function () {
      evento(projeto.id, campanha ? campanha.id : null, titulo, "clique", tamanho);
    });
  }

  function iniciar() {
    var slots = Array.prototype.slice.call(document.querySelectorAll(".mzn-ad"));
    if (!slots.length) return;
    if (window.innerWidth < 560) slots.forEach(function (el) {
      if (el.getAttribute("data-tamanho") === "728x90" || el.getAttribute("data-tamanho") === "970x250")
        el.setAttribute("data-tamanho", "320x50");
    });
    get("ads_projetos?slug=eq." + encodeURIComponent(slug) + "&select=*").then(function (projetos) {
      var projeto = projetos[0];
      if (!projeto) return;
      get("ads_campanhas?projeto_id=eq." + projeto.id + "&select=*&order=peso.desc").then(function (campanhas) {
        var personalizadas = campanhas.filter(function (c) { return c.tipo === "personalizado"; });
        var padrao = campanhas.filter(function (c) { return c.tipo === "ofertas"; })[0] || null;
        getOfertas("ofertas?ativa=eq.true&select=titulo,preco_novo,preco_antigo,imagem_url,destaque,categoria,loja&order=destaque.desc&limit=60").then(function (ofertas) {
          slots.forEach(function (el, i) {
            var tamanho = el.getAttribute("data-tamanho") || "728x90";
            var compativeis = personalizadas.filter(function (c) { return !c.tamanhos || c.tamanhos.indexOf(tamanho) !== -1; });
            if (compativeis.length) {
              var totalPeso = compativeis.reduce(function (s, c) { return s + (c.peso || 1); }, 0);
              var sorteio = Math.random() * totalPeso, escolhida = compativeis[0];
              for (var j = 0; j < compativeis.length; j++) { sorteio -= compativeis[j].peso || 1; if (sorteio <= 0) { escolhida = compativeis[j]; break; } }
              montar(el, projeto, escolhida, null);
            } else if (ofertas.length) {
              montar(el, projeto, padrao, ofertas[Math.floor(Math.random() * ofertas.length)]);
            }
          });
        });
      });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
