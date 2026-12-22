// MZN TECH Ofertas — carrega ofertas.json e renderiza os cards.
(function () {
  "use strict";

  var ofertas = [];

  var elBusca = document.getElementById("campo-busca");
  var elLoja = document.getElementById("filtro-loja");
  var elCategoria = document.getElementById("filtro-categoria");
  var elOrdem = document.getElementById("ordenacao");
  var elGrade = document.getElementById("grade-ofertas");
  var elDestaques = document.getElementById("grade-destaques");
  var elSecaoDestaques = document.getElementById("secao-destaques");
  var elContador = document.getElementById("contador");
  var elSemResultados = document.getElementById("sem-resultados");
  var elErro = document.getElementById("erro-carregamento");

  // MZN SADS: clique em anúncio chega com ?q=<termo> e já abre pesquisando.
  var termoInicial = new URLSearchParams(location.search).get("q");
  if (termoInicial && elBusca) elBusca.value = termoInicial;

  function formatarPreco(valor) {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function precoAntigoDe(oferta) {
    return oferta.precoAntigo || oferta.preco_antigo || null;
  }

  function desconto(oferta) {
    var antigo = precoAntigoDe(oferta);
    if (!antigo || antigo <= oferta.preco) return 0;
    return Math.round((1 - oferta.preco / antigo) * 100);
  }

  function placeholderLoja(loja) {
    if (loja === "Shopee") return "assets/img/placeholder-shopee.svg";
    if (loja === "AliExpress") return "assets/img/placeholder-aliexpress.svg";
    return "assets/img/placeholder-ml.svg";
  }

  function escapar(texto) {
    var div = document.createElement("div");
    div.textContent = texto == null ? "" : String(texto);
    return div.innerHTML;
  }

  function cardHTML(oferta) {
    var desc = desconto(oferta);
    var seloDesconto = desc > 0 ? '<span class="selo-desconto">-' + desc + "%</span>" : "";
    var seloExemplo = oferta.exemplo ? '<span class="selo-exemplo">Exemplo</span>' : "";
    var precoAntigo = desc > 0
      ? '<span class="preco-antigo">' + formatarPreco(precoAntigoDe(oferta)) + "</span>"
      : "";
    var comissao = oferta.destaque ? '<span class="etiqueta etiqueta-comissao">Destaque MZN</span>' : "";
    var descricao = oferta.descricao
      ? '<p class="card-descricao">' + escapar(oferta.descricao) + "</p>"
      : "";
    return (
      '<article class="card" data-loja="' + escapar(oferta.loja) + '">' +
        '<div class="card-foto">' + seloDesconto + seloExemplo +
          '<img src="' + escapar(oferta.imagem) + '" alt="' + escapar(oferta.titulo) + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + placeholderLoja(oferta.loja) + '\'">' +
        "</div>" +
        '<div class="card-corpo">' +
          '<div class="card-meta">' +
            '<span class="etiqueta etiqueta-loja">' + escapar(oferta.loja) + "</span>" +
             '<span class="etiqueta">' + escapar(oferta.categoria) + "</span>" + comissao +
          "</div>" +
          '<h3 class="card-titulo">' + escapar(oferta.titulo) + "</h3>" +
          descricao +
          "<div>" + precoAntigo +
            '<div class="preco">' + formatarPreco(oferta.preco) + "</div>" +
          "</div>" +
          '<div class="card-acoes">' +
            '<a class="botao-oferta" data-oferta-id="' + escapar(oferta.id || "") + '" href="' + escapar(oferta.link) + '" target="_blank" rel="nofollow sponsored noopener">Ver oferta</a>' +
            (oferta.id ? '<button class="botao-desejo" data-oferta-id="' + escapar(oferta.id) + '" aria-label="Lista de desejos">♡</button>' : '') +
          '</div>' +
        "</div>" +
      "</article>"
    );
  }

  function preencherFiltro(select, valores) {
    valores.sort().forEach(function (valor) {
      var opcao = document.createElement("option");
      opcao.value = valor;
      opcao.textContent = valor;
      select.appendChild(opcao);
    });
  }

  function unicos(campo) {
    var vistos = {};
    ofertas.forEach(function (o) { if (o[campo]) vistos[o[campo]] = true; });
    return Object.keys(vistos);
  }

  function aplicarFiltros() {
    var termo = elBusca.value.trim().toLowerCase();
    var loja = elLoja.value;
    if (loja) { document.body.setAttribute("data-loja", loja); } else { document.body.removeAttribute("data-loja"); }
    var categoria = elCategoria.value;

    var filtradas = ofertas.filter(function (o) {
      if (loja && o.loja !== loja) return false;
      if (categoria && o.categoria !== categoria) return false;
      if (termo) {
        var texto = (o.titulo + " " + (o.descricao || "") + " " + o.loja + " " + o.categoria).toLowerCase();
        if (texto.indexOf(termo) === -1) return false;
      }
      return true;
    });

    switch (elOrdem.value) {
      case "desconto":
        filtradas.sort(function (a, b) { return desconto(b) - desconto(a); });
        break;
      case "preco-menor":
        filtradas.sort(function (a, b) { return a.preco - b.preco; });
        break;
      case "preco-maior":
        filtradas.sort(function (a, b) { return b.preco - a.preco; });
        break;
      default:
        filtradas.sort(function (a, b) { return (b.destaque ? 1 : 0) - (a.destaque ? 1 : 0); });
    }

    elGrade.innerHTML = filtradas.map(cardHTML).join("");
    Array.prototype.forEach.call(elGrade.children, function (c, i) { c.style.animationDelay = Math.min(i * 45, 540) + "ms"; });
    if (window.MZN_MARCAR_CORACOES) window.MZN_MARCAR_CORACOES();
    elSemResultados.hidden = filtradas.length > 0;
    mostrarBuscaLojas(termo);
    elContador.textContent = filtradas.length + (filtradas.length === 1 ? " oferta" : " ofertas");

    // Destaques só aparecem sem busca/filtro ativo, para não duplicar a grade.
    var semFiltro = !termo && !loja && !categoria;
    var destaques = ofertas.filter(function (o) { return o.destaque; });
    elSecaoDestaques.hidden = !(semFiltro && destaques.length > 0);
    if (!elSecaoDestaques.hidden) {
      elDestaques.innerHTML = destaques.map(cardHTML).join("");
    }
  }


  // Busca nas lojas parceiras: mesmo sem o produto na vitrine, a pessoa
  // continua a busca na loja pelo link de afiliado do Mario.
  var LINKS_BUSCA = {"fone bluetooth": {"Shopee": "https://s.shopee.com.br/30qWPIICqv", "Mercado Livre": "https://meli.la/1QCGvHL", "AliExpress": "https://s.click.aliexpress.com/e/_c2zd2gT3"}, "smartwatch": {"Shopee": "https://s.shopee.com.br/2qX6CzIqBu", "Mercado Livre": "https://meli.la/1d92mXG", "AliExpress": "https://s.click.aliexpress.com/e/_c3IdOdMh"}, "teclado gamer": {"Shopee": "https://s.shopee.com.br/2gDg0gJTWt", "Mercado Livre": "https://meli.la/1BxMHzz", "AliExpress": "https://s.click.aliexpress.com/e/_c4rFXKcH"}, "mouse gamer": {"Shopee": "https://s.shopee.com.br/3qPdOpF2A8", "Mercado Livre": "https://meli.la/1kgRsP1", "AliExpress": "https://s.click.aliexpress.com/e/_c4e85BVb"}, "ssd": {"Shopee": "https://s.shopee.com.br/3g6DCWFfV7", "Mercado Livre": "https://meli.la/16g5rBX", "AliExpress": "https://s.click.aliexpress.com/e/_c35HjTmV"}, "celular": {"Shopee": "https://s.shopee.com.br/2BHPPn3JcY", "Mercado Livre": "https://meli.la/2jUyVkY", "AliExpress": "https://s.click.aliexpress.com/e/_c4mjuhWd"}, "tv": {"Shopee": "https://s.shopee.com.br/20xzDU3wxX", "Mercado Livre": "https://meli.la/1UN8gCX", "AliExpress": "https://s.click.aliexpress.com/e/_c3ILIv6N"}, "notebook": {"Shopee": "https://s.shopee.com.br/1qeZ1B4aIW", "Mercado Livre": "https://meli.la/1niYGjj", "AliExpress": "https://s.click.aliexpress.com/e/_c3PS8w9R"}, "air fryer": {"Shopee": "https://s.shopee.com.br/1gL8os5DdV", "Mercado Livre": "https://meli.la/1EfcCn2", "AliExpress": "https://s.click.aliexpress.com/e/_c4DBK61B"}, "geladeira": {"Shopee": "https://s.shopee.com.br/1W1icZ5qyU", "Mercado Livre": "https://meli.la/1aCdsNn", "AliExpress": "https://s.click.aliexpress.com/e/_c3GoV4Mz"}, "tenis": {"Shopee": "https://s.shopee.com.br/6AnYBAVKxs", "Mercado Livre": "https://meli.la/1S6Q5ca", "AliExpress": "https://s.click.aliexpress.com/e/_c4SZa7Nx"}, "perfume": {"Shopee": "https://s.shopee.com.br/60U7yrVyIr", "Mercado Livre": "https://meli.la/2P6Pzvt", "AliExpress": "https://s.click.aliexpress.com/e/_c30xSpYt"}, "relogio": {"Shopee": "https://s.shopee.com.br/6VQOZmU4Hy", "Mercado Livre": "https://meli.la/1CaSieq", "AliExpress": "https://s.click.aliexpress.com/e/_c4DNDT2N"}, "cadeira gamer": {"Shopee": "https://s.shopee.com.br/6L6yNTUhcx", "Mercado Livre": "https://meli.la/2MuN71Z", "AliExpress": "https://s.click.aliexpress.com/e/_c3X26nuh"}, "monitor": {"Shopee": "https://s.shopee.com.br/5VXrNwXsJo", "Mercado Livre": "https://meli.la/1vPCFqS", "AliExpress": "https://s.click.aliexpress.com/e/_c3sHs87b"}, "controle ps5": {"Shopee": "https://s.shopee.com.br/A00GkF3DcG", "Mercado Livre": "https://meli.la/2pSn1TN", "AliExpress": "https://s.click.aliexpress.com/e/_c3Fs51BR"}, "xbox": {"Shopee": "https://s.shopee.com.br/AAJgwY2aHJ", "Mercado Livre": "https://meli.la/17SB4Vd", "AliExpress": "https://s.click.aliexpress.com/e/_c3J3WNqd"}, "iphone": {"Shopee": "https://s.shopee.com.br/AKd78r1wwM", "Mercado Livre": "https://meli.la/1aouer9", "AliExpress": "https://s.click.aliexpress.com/e/_c33Zwk7j"}, "capinha celular": {"Shopee": "https://s.shopee.com.br/AUwXLA1JbP", "Mercado Livre": "https://meli.la/1SrbCbp", "AliExpress": "https://s.click.aliexpress.com/e/_c4dIXM2t"}, "carregador": {"Shopee": "https://s.shopee.com.br/9KkZx15kyC", "Mercado Livre": "https://meli.la/2hjfus1", "AliExpress": "https://s.click.aliexpress.com/e/_c4mS9MWh"}};
  var LOJAS_BUSCA = [
    { nome: "Shopee", cor: "#ee4d2d" },
    { nome: "Mercado Livre", cor: "#ffe600" },
    { nome: "AliExpress", cor: "#e62e04" }
  ];
  function linkBusca(loja, termo) {
    var chave = termo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    if (LINKS_BUSCA[chave] && LINKS_BUSCA[chave][loja]) return LINKS_BUSCA[chave][loja];
    var achado = Object.keys(LINKS_BUSCA).filter(function (k) { return chave.indexOf(k) !== -1 || k.indexOf(chave) !== -1; })[0];
    if (achado && LINKS_BUSCA[achado][loja]) return LINKS_BUSCA[achado][loja];
    return null;
  }
  function destinoBusca(loja, termo) {
    var oficial = linkBusca(loja, termo);
    if (oficial) return oficial;
    if (window.MZN_SB) window.MZN_SB.from("buscas_lojas").insert({ termo: termo, loja: loja }).then(function () {});
    if (loja === "Shopee") return "https://shopee.com.br/search?keyword=" + encodeURIComponent(termo);
    if (loja === "Mercado Livre") return "https://lista.mercadolivre.com.br/" + encodeURIComponent(termo.replace(/\s+/g, "-"));
    return "https://pt.aliexpress.com/wholesale?SearchText=" + encodeURIComponent(termo);
  }
  var elBuscaLojas = document.getElementById("busca-lojas");
  var elBuscaLojasTexto = document.getElementById("busca-lojas-texto");
  var elBuscaLojasGrade = document.getElementById("busca-lojas-grade");
  var elModal = document.getElementById("modal-oferta");
  var elModalTexto = document.getElementById("modal-oferta-texto");

  function mostrarBuscaLojas(termo) {
    if (!termo || termo.length < 2) { elBuscaLojas.hidden = true; return; }
    elBuscaLojas.hidden = false;
    elBuscaLojasTexto.textContent = 'Não achou "' + termo + '" na vitrine? Veja as ofertas direto nas lojas parceiras:';
    elBuscaLojasGrade.innerHTML = LOJAS_BUSCA.map(function (loja) {
      return '<button class="busca-loja-card" data-loja-busca="' + loja.nome + '" style="--cor-loja:' + loja.cor + '">' +
        '<span class="busca-loja-nome">' + loja.nome + '</span>' +
        '<span class="busca-loja-acao">Ver ofertas de "' + escapar(termo) + '"</span></button>';
    }).join("");
    elBuscaLojasGrade.querySelectorAll("[data-loja-busca]").forEach(function (botao) {
      botao.addEventListener("click", function () {
        var loja = LOJAS_BUSCA.filter(function (l) { return l.nome === botao.getAttribute("data-loja-busca"); })[0];
        elModalTexto.textContent = "Separando as ofertas de \"" + termo + "\" na " + loja.nome + "…";
        elModal.hidden = false;
        // Abrir a aba já no clique: abrir só depois do setTimeout é
        // bloqueado como pop-up pela maioria dos navegadores.
        var janela = window.open("", "_blank");
        if (janela) janela.opener = null;
        setTimeout(function () {
          if (janela) { janela.location.href = destinoBusca(loja.nome, termo); }
          else { window.location.href = destinoBusca(loja.nome, termo); }
          elModal.hidden = true;
        }, 1400);
      });
    });
  }

  [elBusca, elLoja, elCategoria, elOrdem].forEach(function (el) {
    el.addEventListener("input", aplicarFiltros);
    el.addEventListener("change", aplicarFiltros);
  });

  function usarOfertas(lista) {
      ofertas = lista;
      preencherFiltro(elLoja, unicos("loja"));
      preencherFiltro(elCategoria, unicos("categoria"));
      var elChips = document.getElementById("chips-categorias");
      if (elChips && !elChips.children.length) {
        ["Todas"].concat(unicos("categoria").sort()).forEach(function (cat, i) {
          var b = document.createElement("button");
          b.className = "chip" + (i === 0 ? " ativo" : ""); b.textContent = cat;
          b.addEventListener("click", function () {
            elCategoria.value = cat === "Todas" ? "" : cat;
            Array.prototype.forEach.call(elChips.children, function (c) { c.classList.remove("ativo"); });
            b.classList.add("ativo"); aplicarFiltros();
          });
          elChips.appendChild(b);
        });
      }
      aplicarFiltros();
  }
  function carregarDoJson() {
  fetch("ofertas.json", { cache: "no-cache" })
    .then(function (resposta) {
      if (!resposta.ok) throw new Error("HTTP " + resposta.status);
      return resposta.json();
    })
    .then(function (dados) {
      usarOfertas(Array.isArray(dados.ofertas) ? dados.ofertas : []);
    })
    .catch(function () {
      elErro.hidden = false;
      elSecaoDestaques.hidden = true;
    });
  }
  if (window.MZN_SB) {
    // Colunas explícitas, sem "comissao": o percentual que a loja paga
    // ao Mario é interno e não vai para o navegador do visitante.
    window.MZN_SB.from("ofertas")
      .select("id,titulo,loja,categoria,preco_novo,preco_antigo,imagem_url,link_original,destaque")
      .eq("ativa", true)
      .order("destaque", { ascending: false })
      .then(function (r) {
        if (r.error || !r.data || !r.data.length) { carregarDoJson(); return; }
        usarOfertas(r.data.map(function (o) {
          return { id: o.id, titulo: o.titulo, loja: o.loja, categoria: o.categoria,
            preco: Number(o.preco_novo), precoAntigo: o.preco_antigo ? Number(o.preco_antigo) : null,
            imagem: o.imagem_url, link: o.link_original, destaque: o.destaque };
        }));
        // Realtime: vitrine atualiza sozinha quando uma oferta muda
        window.MZN_SB.channel("ofertas-mudancas")
          .on("postgres_changes", { event: "*", schema: "public", table: "ofertas" }, function () { location.reload(); })
          .subscribe();
      });
  } else { carregarDoJson(); }
})();
