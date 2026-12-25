// MZN TECH Ofertas — painel admin com acesso restrito.
// O painel (rascunho em localStorage, exporta ofertas.json) só é montado
// depois de login E papel admin confirmado no Supabase via RPC eh_admin().
// A proteção real dos dados é o RLS no banco; esta tela é a segunda camada.
(function () {
  "use strict";

  var area = document.getElementById("admin-area");

  function escapar(texto) {
    var div = document.createElement("div");
    div.textContent = texto == null ? "" : String(texto);
    return div.innerHTML;
  }

  if (!window.MZN_SUPABASE || !window.supabase) {
    area.innerHTML = "<p>Não consegui carregar a verificação de acesso. Recarregue a página.</p>";
    return;
  }
  // Captura o retorno do link de redefinição ANTES de o Supabase consumir o hash.
  var hashInicial = new URLSearchParams((location.hash || "").replace(/^#/, ""));
  var ehRecuperacao = hashInicial.get("type") === "recovery";
  var erroHash = hashInicial.get("error_description") || hashInicial.get("error");
  var sb = window.supabase.createClient(window.MZN_SUPABASE.url, window.MZN_SUPABASE.chavePublica);

  function pedirLink(email, status) {
    status.textContent = "Enviando o link de redefinição…";
    sb.auth.resetPasswordForEmail(email, {
      redirectTo: new URL("admin.html", location.href).href
    }).then(function (r) {
      status.textContent = r.error
        ? "Não consegui enviar agora. Confira o e-mail e tente de novo."
        : "Link enviado! Abra seu e-mail e toque no link para definir a nova senha.";
    });
  }

  function mostrarDefinirSenha() {
    area.innerHTML =
      '<form class="admin-form" id="form-nova-senha">' +
      "<h2>🔑 Definir nova senha</h2>" +
      "<p>Você chegou pelo link de redefinição. Crie a nova senha da conta administradora:</p>" +
      '<label>Nova senha<input id="nova-senha" type="password" autocomplete="new-password" minlength="6" required></label>' +
      '<label>Confirmar nova senha<input id="nova-senha-2" type="password" autocomplete="new-password" minlength="6" required></label>' +
      '<label><span><input type="checkbox" id="mostrar-nova-senha"> Mostrar senha</span></label>' +
      '<div class="admin-acoes"><button type="submit" class="botao botao-principal">Salvar nova senha</button></div>' +
      '<p id="nova-senha-status" role="status"></p></form>';
    var s1 = document.getElementById("nova-senha"), s2 = document.getElementById("nova-senha-2");
    document.getElementById("mostrar-nova-senha").addEventListener("change", function (ev) {
      s1.type = s2.type = ev.target.checked ? "text" : "password";
    });
    document.getElementById("form-nova-senha").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var status = document.getElementById("nova-senha-status");
      if (s1.value.length < 6) { status.textContent = "A senha precisa ter pelo menos 6 caracteres."; return; }
      if (s1.value !== s2.value) { status.textContent = "As senhas não são iguais. Confira e tente de novo."; return; }
      status.textContent = "Salvando…";
      sb.auth.updateUser({ password: s1.value }).then(function (r) {
        if (r.error) {
          status.textContent = "Não consegui salvar. O link pode ter expirado — volte ao login e peça um novo link em \u201cEsqueci minha senha\u201d.";
          return;
        }
        ehRecuperacao = false;
        history.replaceState(null, "", location.pathname);
        area.innerHTML =
          '<div class="admin-form"><h2>✅ Senha redefinida!</h2>' +
          "<p>Sua nova senha já está valendo.</p>" +
          '<div class="admin-acoes"><button type="button" class="botao botao-principal" id="admin-abrir-painel">Abrir o painel admin</button></div></div>';
        document.getElementById("admin-abrir-painel").addEventListener("click", verificarAcesso);
      });
    });
  }

  function mostrarLogin(mensagem) {
    area.innerHTML =
      '<form class="admin-form" id="form-admin-login">' +
      "<h2>🔒 Acesso restrito</h2>" +
      "<p>Entre com a conta administradora para abrir o painel.</p>" +
      (mensagem ? '<p role="alert">' + escapar(mensagem) + "</p>" : "") +
      '<label>E-mail<input id="admin-email" type="email" autocomplete="username" required></label>' +
      '<label>Senha<input id="admin-senha" type="password" autocomplete="current-password" required></label>' +
      '<label><span><input type="checkbox" id="admin-mostrar-senha"> Mostrar senha</span></label>' +
      '<div class="admin-acoes"><button type="submit" class="botao" id="admin-entrar">Entrar</button></div>' +
      '<p><a href="#" id="admin-esqueci">Esqueci minha senha</a></p>' +
      '<p id="admin-login-status" role="status"></p>' +
      "</form>";
    document.getElementById("admin-esqueci").addEventListener("click", function (ev) {
      ev.preventDefault();
      var email = document.getElementById("admin-email").value.trim();
      var status = document.getElementById("admin-login-status");
      if (!email) {
        status.textContent = "Digite seu e-mail acima e toque em \u201cEsqueci minha senha\u201d de novo.";
        document.getElementById("admin-email").focus();
        return;
      }
      pedirLink(email, status);
    });
    var senha = document.getElementById("admin-senha");
    document.getElementById("admin-mostrar-senha").addEventListener("change", function (ev) {
      senha.type = ev.target.checked ? "text" : "password";
    });
    document.getElementById("form-admin-login").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var status = document.getElementById("admin-login-status");
      status.textContent = "Entrando…";
      sb.auth.signInWithPassword({
        email: document.getElementById("admin-email").value.trim(),
        password: senha.value
      }).then(function (r) {
        if (r.error) {
          status.textContent = "E-mail ou senha incorretos. Confira e tente de novo.";
          return;
        }
        verificarAcesso();
      });
    });
  }

  function mostrarNegado(email) {
    area.innerHTML =
      '<div class="admin-form"><h2>⛔ Acesso negado</h2>' +
      "<p>A conta <strong>" + escapar(email) + "</strong> não tem permissão de administrador.</p>" +
      '<div class="admin-acoes"><button type="button" class="botao" id="admin-sair">Sair e trocar de conta</button> ' +
      '<a class="botao" href="./">Voltar às ofertas</a></div></div>';
    document.getElementById("admin-sair").addEventListener("click", function () {
      sb.auth.signOut().then(function () { mostrarLogin(); });
    });
  }

  function verificarAcesso() {
    if (ehRecuperacao) { mostrarDefinirSenha(); return; }
    if (erroHash) {
      erroHash = null;
      mostrarLogin("Esse link de redefinição expirou ou já foi usado. Peça um novo em \u201cEsqueci minha senha\u201d.");
      return;
    }
    area.innerHTML = "<p>Verificando acesso…</p>";
    sb.auth.getSession().then(function (r) {
      var usuario = r.data.session ? r.data.session.user : null;
      if (!usuario) { mostrarLogin(); return; }
      // Papel confirmado no servidor, não só no navegador.
      sb.rpc("eh_admin").then(function (res) {
        if (res.error || res.data !== true) { mostrarNegado(usuario.email); return; }
        montarPainel(usuario);
      });
    });
  }

  function montarPainel(usuario) {
    area.innerHTML =
      "<p>Logado como <strong>" + escapar(usuario.email) + "</strong> (admin). " +
      'O rascunho fica salvo neste navegador (localStorage). Quando terminar, clique em ' +
      "<strong>Exportar ofertas.json</strong> e substitua o arquivo no repositório — é ele que o site lê. " +
      '<button type="button" class="botao" id="admin-sair">Sair</button></p>' +
      '<form class="admin-form" id="form-oferta">' +
      '<input type="hidden" id="campo-id">' +
      '<label>Título do produto<input id="campo-titulo" required placeholder="Ex.: Fone Bluetooth com cancelamento de ruído"></label>' +
      '<label>Descrição curta (opcional)<textarea id="campo-descricao" rows="2" placeholder="Um ou dois diferenciais do produto"></textarea></label>' +
      '<label>Preço atual (R$)<input id="campo-preco" type="number" step="0.01" min="0" required placeholder="149.90"></label>' +
      '<label>Preço antigo (R$, opcional — gera o selo de desconto)<input id="campo-preco-antigo" type="number" step="0.01" min="0" placeholder="299.90"></label>' +
      '<label>Loja<select id="campo-loja"><option>Shopee</option><option>Mercado Livre</option><option>AliExpress</option></select></label>' +
      '<label>Categoria<input id="campo-categoria" required placeholder="Ex.: Áudio, Informática, Games"></label>' +
      '<label>URL da foto do produto<input id="campo-imagem" required placeholder="https://…"></label>' +
      '<label>Seu link de afiliado<input id="campo-link" required placeholder="https://… (link gerado no painel de afiliados)"></label>' +
      '<label><span><input type="checkbox" id="campo-destaque"> Mostrar nos Destaques</span></label>' +
      '<div class="admin-acoes"><button type="submit" class="botao botao-principal" id="botao-salvar">Adicionar oferta</button> ' +
      '<button type="button" class="botao" id="botao-cancelar" hidden>Cancelar edição</button></div>' +
      "</form>" +
      '<div class="admin-acoes">' +
      '<button type="button" class="botao botao-principal" id="botao-exportar">⬇ Exportar ofertas.json</button> ' +
      '<button type="button" class="botao" id="botao-importar">Importar ofertas.json</button>' +
      '<input type="file" id="arquivo-importar" accept=".json,application/json" hidden> ' +
      '<button type="button" class="botao" id="botao-carregar-site">Carregar ofertas atuais do site</button> ' +
      '<button type="button" class="botao botao-perigo" id="botao-limpar">Limpar rascunho</button>' +
      "</div>" +
      '<p id="admin-status" role="status"></p>' +
      '<h2>Ofertas no rascunho (<span id="admin-contador">0</span>)</h2>' +
      '<div class="lista-admin" id="lista-admin"></div>';

    document.getElementById("admin-sair").addEventListener("click", function () {
      sb.auth.signOut().then(function () { mostrarLogin(); });
    });
    iniciarRascunho();
  }

  function iniciarRascunho() {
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
      } catch (e) { return []; }
    }
    function salvarRascunho() { localStorage.setItem(CHAVE, JSON.stringify(ofertas)); }
    function avisar(mensagem) { status.textContent = mensagem; }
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
      salvarRascunho(); renderizar(); limparFormulario();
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
        salvarRascunho(); renderizar();
        avisar('Oferta "' + removida.titulo + '" removida do rascunho.');
      }
    });

    document.getElementById("botao-exportar").addEventListener("click", function () {
      var dados = { atualizado_em: new Date().toISOString().slice(0, 10), ofertas: ofertas };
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
        salvarRascunho(); renderizar();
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
          salvarRascunho(); renderizar();
          avisar("Ofertas atuais do site carregadas no rascunho.");
        })
        .catch(function () { avisar("Não consegui carregar o ofertas.json do site."); });
    });

    document.getElementById("botao-limpar").addEventListener("click", function () {
      if (!window.confirm("Apagar todas as ofertas do rascunho?")) return;
      ofertas = [];
      salvarRascunho(); renderizar(); limparFormulario();
      avisar("Rascunho limpo.");
    });

    renderizar();
  }

  sb.auth.onAuthStateChange(function (evento) {
    if (evento === "PASSWORD_RECOVERY" && !document.getElementById("form-nova-senha")) {
      ehRecuperacao = true;
      mostrarDefinirSenha();
    }
  });

  verificarAcesso();
})();
