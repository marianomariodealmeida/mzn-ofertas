// MZN TECH Ofertas — painel admin (rascunho em localStorage, exporta ofertas.json).
(function () {
  "use strict";

  var CHAVE = "mzn-ofertas-rascunho";
  var ofertas = carregarRascunho();

  var form = document.getElementById("form-oferta");
  var campos = {
    id: document.getElementById("campo-id"),
    titulo: document.getElementById("campo-titulo"),
    descricao: document.getElementById("campo-descricao"),
    preco: document.getElementById("campo-preco"),
    precoAntigo: document.getElementById("campo-preco-antigo"),
    loja: document.getElementById("campo-loja"),
    categoria: document.getElementById("campo-categoria"),
    imagem: document.getElementById("campo-imagem"),
    link: document.getElementById("campo-link"),
    destaque: document.getElementById("campo-destaque")
  };
  var botaoSalvar = document.getElementById("botao-salvar");
  var botaoCancelar = document.getElementById("botao-cancelar");
  var lista = document.getElementById("lista-admin");
  var contador = document.getElementById("admin-contador");
  var status = document.getElementById("admin-status");

  function carregarRascunho() {
    try {
      var bruto = localStorage.getItem(CHAVE);
      var dados = bruto ? JSON.parse(bruto) : [];
      return Array.isArray(dados) ? dados : [];
    } catch (e) {
      return [];
    }
  }

  function salvarRascunho() {
    localStorage.setItem(CHAVE, JSON.stringify(ofertas));
  }

  function avisar(mensagem) {
    status.textContent = mensagem;
  }

  function escapar(texto) {
    var div = document.createElement("div");
    div.textContent = texto == null ? "" : String(texto);
    return div.innerHTML;
  }

  function formatarPreco(valor) {
    return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function renderizar() {
    contador.textContent = ofertas.length;
    lista.innerHTML = ofertas.map(function (o, i) {
      return (
        '<div class="item-admin">' +
          '<img src="' + escapar(o.imagem) + '" alt="">' +
          '<div class="item-admin-info">' +
            "<strong>" + escapar(o.titulo) + "</strong>" +
            "<span>" + escapar(o.loja) + " · " + escapar(o.categoria) + " · " +
              formatarPreco(o.preco) + (o.destaque ? " · ⭐ destaque" : "") +
              (o.exemplo ? " · exemplo" : "") + "</span>" +
          "</div>" +
          '<button type="button" class="botao" data-editar="' + i + '">Editar</button>' +
          '<button type="button" class="botao botao-perigo" data-remover="' + i + '">Remover</button>' +
        "</div>"
      );
    }).join("") || "<p>Nenhuma oferta no rascunho ainda.</p>";
  }

  function limparFormulario() {
    form.reset();
    campos.id.value = "";
    botaoSalvar.textContent = "Adicionar oferta";
    botaoCancelar.hidden = true;
  }

  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    var oferta = {
      id: campos.id.value || "oferta-" + Date.now(),
      titulo: campos.titulo.value.trim(),
      descricao: campos.descricao.value.trim(),
      preco: parseFloat(campos.preco.value),
      preco_antigo: campos.precoAntigo.value ? parseFloat(campos.precoAntigo.value) : null,
      loja: campos.loja.value,
      categoria: campos.categoria.value.trim(),
      imagem: campos.imagem.value.trim(),
      link: campos.link.value.trim(),
      destaque: campos.destaque.checked
    };
    var indice = ofertas.findIndex(function (o) { return o.id === oferta.id; });
    if (indice >= 0) {
      ofertas[indice] = oferta;
      avisar("Oferta atualizada no rascunho.");
    } else {
      ofertas.unshift(oferta);
      avisar("Oferta adicionada ao rascunho.");
    }
    salvarRascunho();
    renderizar();
    limparFormulario();
  });

  botaoCancelar.addEventListener("click", limparFormulario);

  lista.addEventListener("click", function (evento) {
    var editar = evento.target.getAttribute("data-editar");
    var remover = evento.target.getAttribute("data-remover");
    if (editar !== null) {
      var o = ofertas[Number(editar)];
      campos.id.value = o.id;
      campos.titulo.value = o.titulo;
      campos.descricao.value = o.descricao || "";
      campos.preco.value = o.preco;
      campos.precoAntigo.value = o.preco_antigo || "";
      campos.loja.value = o.loja;
      campos.categoria.value = o.categoria;
      campos.imagem.value = o.imagem;
      campos.link.value = o.link;
      campos.destaque.checked = !!o.destaque;
      botaoSalvar.textContent = "Salvar alterações";
      botaoCancelar.hidden = false;
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    if (remover !== null) {
      var removida = ofertas.splice(Number(remover), 1)[0];
      salvarRascunho();
      renderizar();
      avisar('Oferta "' + removida.titulo + '" removida do rascunho.');
    }
  });

  document.getElementById("botao-exportar").addEventListener("click", function () {
    var dados = {
      atualizado_em: new Date().toISOString().slice(0, 10),
      ofertas: ofertas
    };
    var blob = new Blob([JSON.stringify(dados, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "ofertas.json";
    a.click();
    URL.revokeObjectURL(url);
    avisar("ofertas.json exportado. Substitua o arquivo no repositório para publicar.");
  });

  var arquivoImportar = document.getElementById("arquivo-importar");
  document.getElementById("botao-importar").addEventListener("click", function () {
    arquivoImportar.click();
  });
  arquivoImportar.addEventListener("change", function () {
    var arquivo = arquivoImportar.files[0];
    if (!arquivo) return;
    arquivo.text().then(function (texto) {
      var dados = JSON.parse(texto);
      ofertas = Array.isArray(dados.ofertas) ? dados.ofertas : dados;
      salvarRascunho();
      renderizar();
      avisar("Arquivo importado: " + ofertas.length + " ofertas no rascunho.");
    }).catch(function () {
      avisar("Não consegui ler esse arquivo. Confira se é um ofertas.json válido.");
    });
  });

  document.getElementById("botao-carregar-site").addEventListener("click", function () {
    fetch("ofertas.json", { cache: "no-cache" })
      .then(function (r) { return r.json(); })
      .then(function (dados) {
        ofertas = Array.isArray(dados.ofertas) ? dados.ofertas : [];
        salvarRascunho();
        renderizar();
        avisar("Ofertas atuais do site carregadas no rascunho.");
      })
      .catch(function () {
        avisar("Não consegui carregar o ofertas.json do site.");
      });
  });

  document.getElementById("botao-limpar").addEventListener("click", function () {
    if (!window.confirm("Apagar todas as ofertas do rascunho?")) return;
    ofertas = [];
    salvarRascunho();
    renderizar();
    limparFormulario();
    avisar("Rascunho limpo.");
  });

  renderizar();
})();
