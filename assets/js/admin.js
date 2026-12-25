// MZN TECH Ofertas — painel admin com acesso restrito.
// O painel completo (ofertas, cupons, configurações, estatísticas) só é montado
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

  // ===== Painel completo: tudo lê e escreve no Supabase de verdade =====
  var dados = { ofertas: [], cupons: [], config: {}, buscas: [], resumo: {} };
  var abaAtual = "geral";
  var filtroOfertas = { termo: "", loja: "", categoria: "", status: "todas", limite: 60 };
  var editandoOferta = null, editandoCupom = null;

  function preco(v) {
    return Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }
  function avisar(msg) {
    var el = document.getElementById("admin-status");
    if (el) el.textContent = msg;
  }
  function erroAmigavel(r, acao) {
    avisar("Não consegui " + acao + ". " + (r && r.error ? "(" + r.error.message + ")" : "Tente de novo."));
  }

  function montarPainel(usuario) {
    area.innerHTML =
      '<div class="admin-topo"><div><h1>⚙️ Painel MZN TECH Ofertas</h1>' +
      "<p>Logado como <strong>" + escapar(usuario.email) + "</strong> (admin). Tudo que você salvar aqui reflete no site na hora.</p></div>" +
      '<div class="admin-acoes"><a class="botao botao-claro" href="./" target="_blank" rel="noopener">Ver o site</a> ' +
      '<button type="button" class="botao" id="admin-sair">Sair</button></div></div>' +
      '<nav class="admin-abas" id="admin-abas">' +
      [["geral", "📊 Visão geral"], ["ofertas", "🛍️ Ofertas"], ["destaques", "★ Destaques"],
       ["cupons", "🎟️ Cupons"], ["config", "🔧 Configurações"], ["buscas", "🔍 Buscas"]]
        .map(function (a) {
          return '<button type="button" class="admin-aba' + (a[0] === abaAtual ? " ativa" : "") +
            '" data-aba="' + a[0] + '">' + a[1] + "</button>";
        }).join("") +
      "</nav>" +
      '<p class="admin-status" id="admin-status" role="status"></p>' +
      '<div id="admin-conteudo"><p>Carregando dados do banco…</p></div>';
    document.getElementById("admin-sair").addEventListener("click", function () {
      sb.auth.signOut().then(function () { mostrarLogin(); });
    });
    document.getElementById("admin-abas").addEventListener("click", function (ev) {
      var aba = ev.target.getAttribute("data-aba");
      if (!aba) return;
      abaAtual = aba;
      Array.prototype.forEach.call(this.children, function (b) {
        b.classList.toggle("ativa", b.getAttribute("data-aba") === aba);
      });
      renderizarAba();
    });
    carregarTudo();
  }

  function carregarTudo(depois) {
    Promise.all([
      sb.rpc("admin_ofertas"),
      sb.from("cupons").select("*").order("ordem"),
      sb.from("configuracoes").select("chave,valor"),
      sb.from("buscas_lojas").select("id,termo,loja,criado_em").order("criado_em", { ascending: false }).limit(500),
      sb.rpc("admin_resumo")
    ]).then(function (rs) {
      if (rs[0].error) { avisar("Erro ao carregar ofertas: " + rs[0].error.message); return; }
      dados.ofertas = rs[0].data || [];
      dados.cupons = rs[1].data || [];
      dados.config = {};
      (rs[2].data || []).forEach(function (c) { dados.config[c.chave] = c.valor; });
      dados.buscas = rs[3].data || [];
      dados.resumo = rs[4].data || {};
      renderizarAba();
      if (depois) depois();
    });
  }

  function renderizarAba() {
    var el = document.getElementById("admin-conteudo");
    if (!el) return;
    if (abaAtual === "geral") el.innerHTML = abaGeral();
    else if (abaAtual === "ofertas") { el.innerHTML = abaOfertas(); ligarOfertas(); }
    else if (abaAtual === "destaques") { el.innerHTML = abaDestaques(); ligarDestaques(); }
    else if (abaAtual === "cupons") { el.innerHTML = abaCupons(); ligarCupons(); }
    else if (abaAtual === "config") { el.innerHTML = abaConfig(); ligarConfig(); }
    else if (abaAtual === "buscas") { el.innerHTML = abaBuscas(); ligarBuscas(); }
  }

  function contarPor(lista, campo) {
    var mapa = {};
    lista.forEach(function (o) { var k = o[campo] || "—"; mapa[k] = (mapa[k] || 0) + 1; });
    return Object.keys(mapa).map(function (k) { return [k, mapa[k]]; })
      .sort(function (a, b) { return b[1] - a[1]; });
  }
  function barras(pares, dourada) {
    var max = pares.length ? pares[0][1] : 1;
    return pares.map(function (p) {
      return '<div class="admin-barra-linha"><span>' + escapar(p[0]) + '</span>' +
        '<span class="admin-barra' + (dourada ? " dourada" : "") + '"><i style="width:' +
        Math.round(p[1] / max * 100) + '%"></i></span><strong>' + p[1] + "</strong></div>";
    }).join("") || '<p class="admin-nota">Sem dados ainda.</p>';
  }
  function porComissao() {
    return dados.ofertas.filter(function (o) { return o.ativa; })
      .slice().sort(function (a, b) { return (b.comissao || 0) - (a.comissao || 0); });
  }

  function abaGeral() {
    var ativas = dados.ofertas.filter(function (o) { return o.ativa; });
    var inativas = dados.ofertas.length - ativas.length;
    var destaques = ativas.filter(function (o) { return o.destaque; });
    var cuponsAtivos = dados.cupons.filter(function (c) { return c.ativo; }).length;
    var top = porComissao().slice(0, 5);
    var termos = contarPor(dados.buscas, "termo").slice(0, 8);
    return '<section class="admin-painel"><h2>📊 Visão geral</h2>' +
      '<div class="admin-cards">' +
      [["Ofertas ativas", ativas.length], ["Inativas", inativas],
       ["★ Destaques", destaques.length], ["Cupons ativos", cuponsAtivos],
       ["Buscas sem link", dados.buscas.length],
       ["Usuários cadastrados", dados.resumo.usuarios != null ? dados.resumo.usuarios : "—"],
       ["Itens em listas de desejos", dados.resumo.desejos != null ? dados.resumo.desejos : "—"],
       ["Acessos a ofertas (7 dias)", dados.resumo.acessos_7d != null ? dados.resumo.acessos_7d : "—"]]
        .map(function (c) { return '<div class="admin-card"><strong>' + c[1] + "</strong><span>" + c[0] + "</span></div>"; }).join("") +
      "</div>" +
      '<div class="admin-grade2"><div><h3>Ofertas ativas por categoria</h3>' + barras(contarPor(ativas, "categoria")) + "</div>" +
      "<div><h3>Ofertas ativas por loja</h3>" + barras(contarPor(ativas, "loja"), true) + "</div></div>" +
      "<h3>Top 5 por comissão <span class=\"selo-admin ouro\">só aparece aqui dentro</span></h3>" +
      tabelaComissao(top) +
      "<h3>Termos mais buscados sem link oficial</h3>" +
      (termos.length ? barras(termos) : '<p class="admin-nota">Nenhuma busca registrada ainda. Quando alguém buscar um termo sem link oficial das lojas, ele aparece aqui e na aba Buscas para a rotina semanal gerar os links.</p>') +
      "</section>";
  }

  function tabelaComissao(lista) {
    if (!lista.length) return '<p class="admin-nota">Nenhuma oferta ativa.</p>';
    return '<div class="admin-rolagem"><table class="admin-tabela"><thead><tr><th></th><th>Oferta</th><th>Loja</th><th>Preço</th><th>Comissão</th><th>Selo</th></tr></thead><tbody>' +
      lista.map(function (o) {
        return "<tr><td><img src=\"" + escapar(o.imagem_url || "") + '" alt="" loading="lazy"></td>' +
          "<td>" + escapar(o.titulo) + "</td><td>" + escapar(o.loja) + "</td><td>" + preco(o.preco_novo) + "</td>" +
          "<td><strong>" + (o.comissao != null ? Number(o.comissao).toLocaleString("pt-BR") + "%" : "—") + "</strong></td>" +
          "<td>" + (o.destaque ? '<span class="selo-admin ouro">★ Destaque MZN</span>' : '<span class="selo-admin cinza">sem selo</span>') + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  // ---------- Ofertas ----------
  function categorias() { return contarPor(dados.ofertas, "categoria").map(function (p) { return p[0]; }); }
  function abaOfertas() {
    var lojas = ["Shopee", "Mercado Livre", "AliExpress"];
    return '<section class="admin-painel"><h2>🛍️ Ofertas (' + dados.ofertas.length + " no banco)</h2>" +
      '<p class="admin-nota">Editar, ativar/desativar e adicionar aqui muda a vitrine na hora. Excluir é definitivo — prefira desativar; a regra da casa é só remover com link morto ou esgotado.</p>' +
      '<div class="admin-ferramentas">' +
      '<input type="search" id="of-busca" placeholder="Buscar por título…" value="' + escapar(filtroOfertas.termo) + '">' +
      '<select id="of-loja"><option value="">Todas as lojas</option>' +
      lojas.map(function (l) { return '<option' + (filtroOfertas.loja === l ? " selected" : "") + ">" + l + "</option>"; }).join("") + "</select>" +
      '<select id="of-categoria"><option value="">Todas as categorias</option>' +
      categorias().map(function (c) { return '<option' + (filtroOfertas.categoria === c ? " selected" : "") + ">" + escapar(c) + "</option>"; }).join("") + "</select>" +
      '<select id="of-status">' +
      [["todas", "Ativas e inativas"], ["ativas", "Só ativas"], ["inativas", "Só inativas"], ["destaques", "Só destaques"]]
        .map(function (s) { return '<option value="' + s[0] + '"' + (filtroOfertas.status === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") +
      "</select>" +
      '<button type="button" class="botao" id="of-nova">＋ Nova oferta</button></div>' +
      '<div id="of-form-area"></div><div id="of-lista"></div></section>';
  }
  function ofertasFiltradas() {
    var termo = filtroOfertas.termo.toLowerCase();
    return dados.ofertas.filter(function (o) {
      if (filtroOfertas.loja && o.loja !== filtroOfertas.loja) return false;
      if (filtroOfertas.categoria && o.categoria !== filtroOfertas.categoria) return false;
      if (filtroOfertas.status === "ativas" && !o.ativa) return false;
      if (filtroOfertas.status === "inativas" && o.ativa) return false;
      if (filtroOfertas.status === "destaques" && !o.destaque) return false;
      if (termo && (o.titulo || "").toLowerCase().indexOf(termo) === -1) return false;
      return true;
    });
  }
  function renderizarListaOfertas() {
    var lista = ofertasFiltradas();
    var el = document.getElementById("of-lista");
    var visiveis = lista.slice(0, filtroOfertas.limite);
    el.innerHTML = '<p class="admin-nota">' + lista.length + " oferta(s) no filtro, mostrando " + visiveis.length + ".</p>" +
      '<div class="admin-rolagem"><table class="admin-tabela"><thead><tr><th></th><th>Oferta</th><th>Preço</th><th>Comissão</th><th>Estado</th><th>Ações</th></tr></thead><tbody>' +
      visiveis.map(function (o) {
        return "<tr><td><img src=\"" + escapar(o.imagem_url || "") + '" alt="" loading="lazy"></td>' +
          "<td><strong>" + escapar(o.titulo) + "</strong><br><span class=\"selo-admin\">" + escapar(o.loja) +
          '</span> <span class="selo-admin">' + escapar(o.categoria || "—") + "</span>" +
          (o.destaque ? ' <span class="selo-admin ouro">★</span>' : "") + "</td>" +
          "<td>" + preco(o.preco_novo) + (o.preco_antigo ? "<br><s>" + preco(o.preco_antigo) + "</s>" : "") + "</td>" +
          "<td>" + (o.comissao != null ? Number(o.comissao).toLocaleString("pt-BR") + "%" : "—") + "</td>" +
          "<td>" + (o.ativa ? '<span class="selo-admin verde">ativa</span>' : '<span class="selo-admin cinza">inativa</span>') + "</td>" +
          '<td style="white-space:nowrap">' +
          '<button type="button" class="botao botao-pequeno botao-claro" data-editar="' + o.id + '">Editar</button> ' +
          '<button type="button" class="botao botao-pequeno botao-claro" data-alternar="' + o.id + '">' + (o.ativa ? "Desativar" : "Ativar") + "</button> " +
          '<button type="button" class="botao botao-pequeno botao-perigo" data-excluir="' + o.id + '">Excluir</button></td></tr>';
      }).join("") + "</tbody></table></div>" +
      (lista.length > visiveis.length
        ? '<div class="admin-acoes"><button type="button" class="botao botao-claro" id="of-mais">Mostrar mais 60</button></div>' : "");
    var mais = document.getElementById("of-mais");
    if (mais) mais.addEventListener("click", function () { filtroOfertas.limite += 60; renderizarListaOfertas(); });
  }
  function formularioOferta(o) {
    o = o || {};
    return '<form class="admin-form" id="form-oferta"><h3>' + (o.id ? "Editar oferta" : "Nova oferta") + "</h3>" +
      '<label>Título<input id="of-titulo" required value="' + escapar(o.titulo || "") + '"></label>' +
      '<label>Descrição curta (opcional)<textarea id="of-descricao" rows="2">' + escapar(o.descricao || "") + "</textarea></label>" +
      '<div class="linha2"><label>Preço atual (R$)<input id="of-preco" type="number" step="0.01" min="0.01" required value="' + (o.preco_novo != null ? o.preco_novo : "") + '"></label>' +
      '<label>Preço antigo (R$, opcional)<input id="of-preco-antigo" type="number" step="0.01" min="0" value="' + (o.preco_antigo != null ? o.preco_antigo : "") + '"></label></div>' +
      '<div class="linha2"><label>Loja<select id="of-loja-form">' +
      ["Shopee", "Mercado Livre", "AliExpress"].map(function (l) {
        return "<option" + (o.loja === l ? " selected" : "") + ">" + l + "</option>";
      }).join("") + "</select></label>" +
      '<label>Categoria<input id="of-categoria-form" list="of-categorias" required value="' + escapar(o.categoria || "") + '">' +
      '<datalist id="of-categorias">' + categorias().map(function (c) { return '<option value="' + escapar(c) + '">'; }).join("") + "</datalist></label></div>" +
      '<div class="linha2"><label>Comissão % (interna, nunca aparece no site)<input id="of-comissao" type="number" step="0.01" min="0" value="' + (o.comissao != null ? o.comissao : "") + '"></label>' +
      '<label><span><input type="checkbox" id="of-ativa"' + (o.id ? (o.ativa ? " checked" : "") : " checked") + "> Ativa na vitrine</span><br>" +
      '<span><input type="checkbox" id="of-destaque"' + (o.destaque ? " checked" : "") + "> ★ Destaque MZN (selo só nos 5 maiores de comissão)</span></label></div>" +
      '<label>URL da foto<input id="of-imagem" required placeholder="https://…" value="' + escapar(o.imagem_url || "") + '"></label>' +
      '<img class="admin-foto-preview" id="of-preview" alt="Prévia da foto" src="' + escapar(o.imagem_url || "") + '">' +
      '<label>Link de afiliado (gerado no painel da loja)<input id="of-link" required placeholder="https://…" value="' + escapar(o.link_original || "") + '"></label>' +
      '<div class="admin-acoes"><button type="submit" class="botao botao-principal">Salvar oferta</button> ' +
      '<button type="button" class="botao botao-claro" id="of-cancelar">Cancelar</button></div></form>';
  }
  function urlValida(u) { try { var x = new URL(u); return x.protocol === "https:" || x.protocol === "http:"; } catch (e) { return false; } }
  function ligarFormularioOferta() {
    var img = document.getElementById("of-imagem");
    var preview = document.getElementById("of-preview");
    img.addEventListener("input", function () { preview.src = img.value.trim(); });
    preview.addEventListener("error", function () { avisar("⚠️ A foto não carregou — confira a URL da imagem antes de salvar."); });
    document.getElementById("of-cancelar").addEventListener("click", function () {
      editandoOferta = null;
      document.getElementById("of-form-area").innerHTML = "";
    });
    document.getElementById("form-oferta").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var registro = {
        titulo: document.getElementById("of-titulo").value.trim(),
        descricao: document.getElementById("of-descricao").value.trim() || null,
        preco_novo: parseFloat(document.getElementById("of-preco").value),
        preco_antigo: document.getElementById("of-preco-antigo").value ? parseFloat(document.getElementById("of-preco-antigo").value) : null,
        loja: document.getElementById("of-loja-form").value,
        categoria: document.getElementById("of-categoria-form").value.trim(),
        comissao: document.getElementById("of-comissao").value ? parseFloat(document.getElementById("of-comissao").value) : null,
        ativa: document.getElementById("of-ativa").checked,
        destaque: document.getElementById("of-destaque").checked,
        imagem_url: img.value.trim(),
        link_original: document.getElementById("of-link").value.trim(),
        atualizado_em: new Date().toISOString()
      };
      if (!urlValida(registro.imagem_url)) { avisar("URL da foto inválida."); return; }
      if (!urlValida(registro.link_original)) { avisar("Link de afiliado inválido."); return; }
      if (registro.preco_antigo && registro.preco_antigo <= registro.preco_novo) {
        avisar("Preço antigo precisa ser maior que o atual (ou deixe vazio)."); return;
      }
      avisar("Salvando…");
      var q = editandoOferta
        ? sb.from("ofertas").update(registro).eq("id", editandoOferta)
        : sb.from("ofertas").insert(registro);
      q.then(function (r) {
        if (r.error) { erroAmigavel(r, "salvar a oferta"); return; }
        editandoOferta = null;
        carregarTudo(function () { avisar("✅ Oferta salva — já está valendo no site."); });
      });
    });
  }
  function ligarOfertas() {
    renderizarListaOfertas();
    function aoFiltrar() {
      filtroOfertas.termo = document.getElementById("of-busca").value;
      filtroOfertas.loja = document.getElementById("of-loja").value;
      filtroOfertas.categoria = document.getElementById("of-categoria").value;
      filtroOfertas.status = document.getElementById("of-status").value;
      filtroOfertas.limite = 60;
      renderizarListaOfertas();
    }
    ["of-busca", "of-loja", "of-categoria", "of-status"].forEach(function (id) {
      document.getElementById(id).addEventListener("input", aoFiltrar);
      document.getElementById(id).addEventListener("change", aoFiltrar);
    });
    document.getElementById("of-nova").addEventListener("click", function () {
      editandoOferta = null;
      document.getElementById("of-form-area").innerHTML = formularioOferta(null);
      ligarFormularioOferta();
      document.getElementById("of-titulo").focus();
    });
    document.getElementById("of-lista").addEventListener("click", function (ev) {
      var editar = ev.target.getAttribute("data-editar");
      var alternar = ev.target.getAttribute("data-alternar");
      var excluir = ev.target.getAttribute("data-excluir");
      function achar(id) { return dados.ofertas.filter(function (o) { return o.id === id; })[0]; }
      if (editar) {
        editandoOferta = editar;
        document.getElementById("of-form-area").innerHTML = formularioOferta(achar(editar));
        ligarFormularioOferta();
        document.getElementById("of-form-area").scrollIntoView({ behavior: "smooth" });
      }
      if (alternar) {
        var o = achar(alternar);
        sb.from("ofertas").update({ ativa: !o.ativa, atualizado_em: new Date().toISOString() }).eq("id", o.id)
          .then(function (r) {
            if (r.error) { erroAmigavel(r, "alterar a oferta"); return; }
            carregarTudo(function () { avisar(o.ativa ? "Oferta desativada — saiu da vitrine." : "✅ Oferta ativada na vitrine."); });
          });
      }
      if (excluir) {
        var alvo = achar(excluir);
        if (!window.confirm('Excluir de vez "' + alvo.titulo + '"?\n\nIsso apaga do banco e da vitrine. Se for só pausa, cancele e use Desativar.')) return;
        sb.from("ofertas").delete().eq("id", alvo.id).then(function (r) {
          if (r.error) { erroAmigavel(r, "excluir a oferta"); return; }
          carregarTudo(function () { avisar("Oferta excluída."); });
        });
      }
    });
  }

  // ---------- Destaques ----------
  function abaDestaques() {
    var top = porComissao().slice(0, 15);
    return '<section class="admin-painel"><h2>★ Destaques MZN</h2>' +
      '<p class="admin-nota">O selo vai só para as <strong>5 ofertas ativas de maior comissão</strong> — a comissão é o que a loja paga a você e nunca aparece no site. Depois de mexer em comissões, recalcule para o selo acompanhar.</p>' +
      '<div class="admin-acoes"><button type="button" class="botao" id="dest-recalcular">Recalcular destaques (top 5 por comissão)</button></div>' +
      "<h3>Ranking por comissão (15 primeiras)</h3>" + tabelaComissao(top) + "</section>";
  }
  function ligarDestaques() {
    document.getElementById("dest-recalcular").addEventListener("click", function () {
      var top5 = porComissao().slice(0, 5).map(function (o) { return o.id; });
      var mudancas = dados.ofertas.filter(function (o) {
        return o.destaque !== (top5.indexOf(o.id) !== -1);
      });
      if (!mudancas.length) { avisar("Destaques já estão certos: selo nas 5 maiores comissões."); return; }
      avisar("Recalculando…");
      Promise.all(mudancas.map(function (o) {
        return sb.from("ofertas").update({ destaque: top5.indexOf(o.id) !== -1 }).eq("id", o.id);
      })).then(function (rs) {
        var falhou = rs.filter(function (r) { return r.error; })[0];
        if (falhou) { erroAmigavel(falhou, "recalcular os destaques"); return; }
        carregarTudo(function () { avisar("✅ Destaques recalculados: selo nas 5 maiores comissões."); });
      });
    });
  }

  // ---------- Cupons ----------
  function abaCupons() {
    return '<section class="admin-painel"><h2>🎟️ Cupons</h2>' +
      '<p class="admin-nota">Cupom ativo aparece na seção logo após os destaques do site, com as regras que você escrever aqui. Desativar tira do ar sem apagar.</p>' +
      '<div class="admin-acoes"><button type="button" class="botao" id="cup-novo">＋ Novo cupom</button></div>' +
      '<div id="cup-form-area"></div>' +
      (dados.cupons.length
        ? '<div class="admin-rolagem"><table class="admin-tabela"><thead><tr><th>Código</th><th>Loja</th><th>Desconto</th><th>Ordem</th><th>Estado</th><th>Ações</th></tr></thead><tbody>' +
          dados.cupons.map(function (c) {
            return "<tr><td><strong>" + escapar(c.codigo) + "</strong><br>" + escapar(c.titulo || "") + "</td>" +
              "<td>" + escapar(c.loja) + "</td><td>" + escapar(c.percentual || c.desconto_descricao || "") + "</td>" +
              "<td>" + (c.ordem != null ? c.ordem : 0) + "</td>" +
              "<td>" + (c.ativo ? '<span class="selo-admin verde">ativo</span>' : '<span class="selo-admin cinza">inativo</span>') + "</td>" +
              '<td style="white-space:nowrap"><button type="button" class="botao botao-pequeno botao-claro" data-cup-editar="' + c.id + '">Editar</button> ' +
              '<button type="button" class="botao botao-pequeno botao-claro" data-cup-alternar="' + c.id + '">' + (c.ativo ? "Desativar" : "Ativar") + "</button> " +
              '<button type="button" class="botao botao-pequeno botao-perigo" data-cup-excluir="' + c.id + '">Excluir</button></td></tr>';
          }).join("") + "</tbody></table></div>"
        : '<p class="admin-nota">Nenhum cupom cadastrado.</p>') +
      "</section>";
  }
  function formularioCupom(c) {
    c = c || {};
    return '<form class="admin-form" id="form-cupom"><h3>' + (c.id ? "Editar cupom" : "Novo cupom") + "</h3>" +
      '<div class="linha2"><label>Código<input id="cup-codigo" required value="' + escapar(c.codigo || "") + '" placeholder="EX.: MELHORDOMELI"></label>' +
      '<label>Loja<select id="cup-loja">' +
      ["Shopee", "Mercado Livre", "AliExpress"].map(function (l) {
        return "<option" + (c.loja === l ? " selected" : "") + ">" + l + "</option>";
      }).join("") + "</select></label></div>" +
      '<div class="linha2"><label>Desconto em destaque<input id="cup-percentual" required value="' + escapar(c.percentual || "") + '" placeholder="15%"></label>' +
      '<label>Ordem na seção (menor primeiro)<input id="cup-ordem" type="number" step="1" value="' + (c.ordem != null ? c.ordem : 1) + '"></label></div>' +
      '<label>Título do cartão<input id="cup-titulo" required value="' + escapar(c.titulo || "") + '" placeholder="15% OFF comprando pelo link da MZN TECH Ofertas"></label>' +
      '<label>Regras (uma por linha, aparecem no cartão)<textarea id="cup-regras" rows="4">' + escapar(c.regras || "") + "</textarea></label>" +
      '<label>Como usar (texto pequeno)<textarea id="cup-nota" rows="2">' + escapar(c.nota || "") + "</textarea></label>" +
      '<label><span><input type="checkbox" id="cup-ativo"' + (c.id ? (c.ativo ? " checked" : "") : " checked") + "> Ativo no site</span></label>" +
      '<div class="admin-acoes"><button type="submit" class="botao botao-principal">Salvar cupom</button> ' +
      '<button type="button" class="botao botao-claro" id="cup-cancelar">Cancelar</button></div></form>';
  }
  function ligarCupons() {
    function abrir(c) {
      editandoCupom = c ? c.id : null;
      document.getElementById("cup-form-area").innerHTML = formularioCupom(c);
      document.getElementById("cup-cancelar").addEventListener("click", function () {
        editandoCupom = null;
        document.getElementById("cup-form-area").innerHTML = "";
      });
      document.getElementById("form-cupom").addEventListener("submit", function (ev) {
        ev.preventDefault();
        var registro = {
          codigo: document.getElementById("cup-codigo").value.trim().toUpperCase(),
          loja: document.getElementById("cup-loja").value,
          percentual: document.getElementById("cup-percentual").value.trim(),
          desconto_descricao: document.getElementById("cup-percentual").value.trim() + " OFF",
          titulo: document.getElementById("cup-titulo").value.trim(),
          regras: document.getElementById("cup-regras").value.trim(),
          nota: document.getElementById("cup-nota").value.trim(),
          ordem: parseInt(document.getElementById("cup-ordem").value, 10) || 0,
          ativo: document.getElementById("cup-ativo").checked
        };
        avisar("Salvando cupom…");
        var q = editandoCupom
          ? sb.from("cupons").update(registro).eq("id", editandoCupom)
          : sb.from("cupons").insert(registro);
        q.then(function (r) {
          if (r.error) { erroAmigavel(r, "salvar o cupom"); return; }
          editandoCupom = null;
          carregarTudo(function () { avisar("✅ Cupom salvo — a seção do site já reflete."); });
        });
      });
    }
    document.getElementById("cup-novo").addEventListener("click", function () { abrir(null); });
    document.querySelector(".admin-painel").addEventListener("click", function (ev) {
      var editar = ev.target.getAttribute("data-cup-editar");
      var alternar = ev.target.getAttribute("data-cup-alternar");
      var excluir = ev.target.getAttribute("data-cup-excluir");
      function achar(id) { return dados.cupons.filter(function (c) { return String(c.id) === String(id); })[0]; }
      if (editar) abrir(achar(editar));
      if (alternar) {
        var c = achar(alternar);
        sb.from("cupons").update({ ativo: !c.ativo }).eq("id", c.id).then(function (r) {
          if (r.error) { erroAmigavel(r, "alterar o cupom"); return; }
          carregarTudo(function () { avisar(c.ativo ? "Cupom desativado — saiu do site." : "✅ Cupom ativo no site."); });
        });
      }
      if (excluir) {
        var alvo = achar(excluir);
        if (!window.confirm('Excluir o cupom "' + alvo.codigo + '" de vez?')) return;
        sb.from("cupons").delete().eq("id", alvo.id).then(function (r) {
          if (r.error) { erroAmigavel(r, "excluir o cupom"); return; }
          carregarTudo(function () { avisar("Cupom excluído."); });
        });
      }
    });
  }

  // ---------- Configurações ----------
  function abaConfig() {
    var c = dados.config;
    return '<section class="admin-painel"><h2>🔧 Configurações do site</h2>' +
      '<p class="admin-nota">Só entra aqui o que o site lê de verdade. Salvar reflete na home na próxima abertura da página.</p>' +
      '<form class="admin-form" id="form-config">' +
      '<label>Aviso no topo da home (vazio = sem aviso)<input id="cfg-aviso" value="' + escapar(c.aviso_topo || "") + '" placeholder="Ex.: 🔥 Semana do consumidor: cupons novos toda segunda!"></label>' +
      '<label>Título principal (hero)<input id="cfg-hero-titulo" value="' + escapar(c.hero_titulo || "") + '"></label>' +
      '<label>Subtítulo do hero<textarea id="cfg-hero-sub" rows="2">' + escapar(c.hero_subtitulo || "") + "</textarea></label>" +
      '<label><span><input type="checkbox" id="cfg-destaques"' + (c.mostrar_destaques !== "nao" ? " checked" : "") + "> Mostrar a faixa ★ Destaques MZN</span></label>" +
      '<label><span><input type="checkbox" id="cfg-cupons"' + (c.mostrar_cupons !== "nao" ? " checked" : "") + "> Mostrar a seção de cupons</span></label>" +
      '<div class="admin-acoes"><button type="submit" class="botao botao-principal">Salvar configurações</button></div></form></section>';
  }
  function ligarConfig() {
    document.getElementById("form-config").addEventListener("submit", function (ev) {
      ev.preventDefault();
      var linhas = [
        { chave: "aviso_topo", valor: document.getElementById("cfg-aviso").value.trim() },
        { chave: "hero_titulo", valor: document.getElementById("cfg-hero-titulo").value.trim() },
        { chave: "hero_subtitulo", valor: document.getElementById("cfg-hero-sub").value.trim() },
        { chave: "mostrar_destaques", valor: document.getElementById("cfg-destaques").checked ? "sim" : "nao" },
        { chave: "mostrar_cupons", valor: document.getElementById("cfg-cupons").checked ? "sim" : "nao" }
      ];
      avisar("Salvando configurações…");
      sb.from("configuracoes").upsert(linhas, { onConflict: "chave" }).then(function (r) {
        if (r.error) { erroAmigavel(r, "salvar as configurações"); return; }
        carregarTudo(function () { avisar("✅ Configurações salvas — abra o site para conferir."); });
      });
    });
  }

  // ---------- Buscas ----------
  function abaBuscas() {
    var pares = {};
    dados.buscas.forEach(function (b) {
      var k = b.termo + "||" + b.loja;
      if (!pares[k]) pares[k] = { termo: b.termo, loja: b.loja, n: 0, ultima: b.criado_em };
      pares[k].n++;
      if (b.criado_em > pares[k].ultima) pares[k].ultima = b.criado_em;
    });
    var lista = Object.keys(pares).map(function (k) { return pares[k]; })
      .sort(function (a, b) { return b.n - a.n; });
    return '<section class="admin-painel"><h2>🔍 Buscas sem link oficial</h2>' +
      '<p class="admin-nota">Termos que visitantes buscaram e ainda não têm link oficial de afiliado gerado. A rotina semanal usa esta lista para gerar os links nos painéis das lojas. Limpar um termo apaga o registro dele.</p>' +
      (lista.length
        ? '<div class="admin-rolagem"><table class="admin-tabela"><thead><tr><th>Termo</th><th>Loja</th><th>Vezes</th><th>Última busca</th><th></th></tr></thead><tbody>' +
          lista.map(function (b) {
            return "<tr><td><strong>" + escapar(b.termo) + "</strong></td><td>" + escapar(b.loja) + "</td><td>" + b.n + "</td><td>" +
              new Date(b.ultima).toLocaleString("pt-BR") + "</td>" +
              '<td><button type="button" class="botao botao-pequeno botao-claro" data-busca-limpar="' + escapar(b.termo) + '">Limpar</button></td></tr>';
          }).join("") + "</tbody></table></div>"
        : '<p class="admin-nota">Nenhuma busca registrada ainda — quando alguém pesquisar um termo novo no site e clicar numa loja, ele aparece aqui.</p>') +
      "</section>";
  }
  function ligarBuscas() {
    var painel = document.querySelector(".admin-painel");
    if (!painel) return;
    painel.addEventListener("click", function (ev) {
      var termo = ev.target.getAttribute("data-busca-limpar");
      if (!termo) return;
      if (!window.confirm('Limpar os registros do termo "' + termo + '"?')) return;
      sb.from("buscas_lojas").delete().eq("termo", termo).then(function (r) {
        if (r.error) { erroAmigavel(r, "limpar o termo"); return; }
        carregarTudo(function () { avisar("Termo limpo."); });
      });
    });
  }

  sb.auth.onAuthStateChange(function (evento) {
    if (evento === "PASSWORD_RECOVERY" && !document.getElementById("form-nova-senha")) {
      ehRecuperacao = true;
      mostrarDefinirSenha();
    }
  });

  verificarAcesso();
})();
