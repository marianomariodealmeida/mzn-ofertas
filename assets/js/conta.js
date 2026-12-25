// Conta do usuário via Supabase: login, lista de desejos, histórico, alertas.
(function () {
  "use strict";
  // Link de redefinição de senha caindo na home: manda para conta.html,
  // que é quem mostra o formulário "Definir nova senha" (hash preservado).
  var hashInicial = new URLSearchParams((location.hash || "").replace(/^#/, ""));
  if (hashInicial.get("type") === "recovery" || hashInicial.get("error")) {
    location.replace("conta.html" + location.hash);
    return;
  }
  if (!window.MZN_SUPABASE || !window.supabase) return;
  var sb = window.supabase.createClient(window.MZN_SUPABASE.url, window.MZN_SUPABASE.chavePublica);
  window.MZN_SB = sb;
  var usuario = null;
  var desejos = {};

  function el(id) { return document.getElementById(id); }
  function traduzirErro(m) {
    m = String(m || "");
    if (/already registered/i.test(m)) return "Este e-mail já tem conta. Toque em \u201cJá tenho conta\u201d para entrar.";
    if (/invalid login credentials/i.test(m)) return "E-mail ou senha incorretos. Confira e tente de novo.";
    if (/password should be/i.test(m)) return "A senha precisa ter pelo menos 6 caracteres.";
    if (/invalid email|unable to validate email/i.test(m)) return "Digite um e-mail válido.";
    if (/email not confirmed/i.test(m)) return "Confirme seu e-mail pelo link que enviamos e tente entrar.";
    return "Não consegui concluir agora. Tente de novo em instantes.";
  }

  function atualizarBotaoConta() {
    var b = el("botao-conta");
    if (!b) return;
    b.textContent = usuario ? ("Olá, " + (usuario.email || "").split("@")[0]) : "Entrar";
  }

  function marcarCoracoes() {
    document.querySelectorAll(".botao-desejo").forEach(function (btn) {
      var ativo = !!desejos[btn.getAttribute("data-oferta-id")];
      btn.classList.toggle("ativo", ativo);
      btn.textContent = ativo ? "♥" : "♡";
      btn.title = ativo ? "Remover da lista de desejos" : "Adicionar à lista de desejos";
    });
  }
  window.MZN_MARCAR_CORACOES = marcarCoracoes;

  function carregarDesejos() {
    if (!usuario) { desejos = {}; marcarCoracoes(); return; }
    sb.from("lista_desejos").select("oferta_id").eq("usuario_id", usuario.id).then(function (r) {
      desejos = {};
      (r.data || []).forEach(function (d) { desejos[d.oferta_id] = true; });
      marcarCoracoes();
    });
  }

  sb.auth.getSession().then(function (r) {
    usuario = r.data.session ? r.data.session.user : null;
    atualizarBotaoConta(); carregarDesejos();
    document.dispatchEvent(new CustomEvent("mzn-usuario", { detail: usuario }));
  });
  sb.auth.onAuthStateChange(function (_e, session) {
    usuario = session ? session.user : null;
    atualizarBotaoConta(); carregarDesejos();
    document.dispatchEvent(new CustomEvent("mzn-usuario", { detail: usuario }));
  });

  // Cliques: coração (desejos) e Ver oferta (histórico)
  document.addEventListener("click", function (ev) {
    var coracao = ev.target.closest(".botao-desejo");
    if (coracao) {
      ev.preventDefault();
      var id = coracao.getAttribute("data-oferta-id");
      if (!usuario) { abrirLogin(); return; }
      if (desejos[id]) {
        sb.from("lista_desejos").delete().eq("usuario_id", usuario.id).eq("oferta_id", id)
          .then(function () { delete desejos[id]; marcarCoracoes(); });
      } else {
        sb.from("lista_desejos").insert({ usuario_id: usuario.id, oferta_id: id })
          .then(function () { desejos[id] = true; marcarCoracoes(); });
      }
      return;
    }
    var ver = ev.target.closest(".botao-oferta[data-oferta-id]");
    if (ver) {
      sb.rpc("registrar_acesso", { p_oferta_id: ver.getAttribute("data-oferta-id") }).then(function () {});
    }
  });

  function abrirLogin() {
    var d = el("dialogo-login");
    if (d && d.showModal) d.showModal();
  }
  window.MZN_ABRIR_LOGIN = abrirLogin;

  document.addEventListener("DOMContentLoaded", function () {
    var b = el("botao-conta");
    if (b) b.addEventListener("click", function () {
      if (usuario) { location.href = "conta.html"; } else { abrirLogin(); }
    });
    var form = el("form-login");
    if (form) form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var email = el("login-email").value.trim();
      var senha = el("login-senha").value;
      var msg = el("login-msg");
      var modo = form.getAttribute("data-modo") || "entrar";
      msg.textContent = "Aguarde…";
      var promessa = modo === "cadastrar"
        ? sb.auth.signUp({ email: email, password: senha })
        : sb.auth.signInWithPassword({ email: email, password: senha });
      promessa.then(function (r) {
        if (r.error) { msg.textContent = traduzirErro(r.error.message); return; }
        msg.textContent = modo === "cadastrar" ? "Conta criada! Você já está logado." : "Login feito!";
        setTimeout(function () { var d = el("dialogo-login"); if (d) d.close(); }, 600);
      });
    });
    var esqueci = el("login-esqueci");
    if (esqueci) esqueci.addEventListener("click", function (ev) {
      ev.preventDefault();
      var email = el("login-email").value.trim();
      var msg = el("login-msg");
      if (!email) { msg.textContent = "Digite seu e-mail acima e toque em \u201cEsqueci minha senha\u201d de novo."; el("login-email").focus(); return; }
      msg.textContent = "Enviando o link de redefinição…";
      sb.auth.resetPasswordForEmail(email, {
        redirectTo: new URL("conta.html", location.href).href
      }).then(function (r) {
        msg.textContent = r.error
          ? "Não consegui enviar agora. Confira o e-mail e tente de novo."
          : "Link enviado! Abra seu e-mail e toque no link para definir a nova senha.";
      });
    });
    var alternar = el("login-alternar");
    if (alternar) alternar.addEventListener("click", function (ev) {
      ev.preventDefault();
      var form2 = el("form-login");
      var novo = form2.getAttribute("data-modo") === "cadastrar" ? "entrar" : "cadastrar";
      form2.setAttribute("data-modo", novo);
      el("login-titulo").textContent = novo === "cadastrar" ? "Criar conta" : "Entrar";
      el("login-enviar").textContent = novo === "cadastrar" ? "Cadastrar" : "Entrar";
      alternar.textContent = novo === "cadastrar" ? "Já tenho conta" : "Criar conta grátis";
    });
  });
})();
