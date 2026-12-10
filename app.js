(function () {
  var normalCar = function (c) { return c.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); };
  var normal = function (s) { return normalCar(s); };

  // Personatges oberts a l'ordinador, plegats al mòbil
  var rep = document.querySelector(".repartiment");
  if (rep && window.matchMedia("(min-width: 861px)").matches) rep.open = true;

  // ---------- Llibret: tots dos / original / català ----------
  var llibret = document.querySelector(".llibret");
  if (llibret) {
    var botons = llibret.querySelectorAll(".controls button[data-mode]");
    var posa = function (mode) {
      llibret.setAttribute("data-mode", mode);
      botons.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mode === mode)); });
      try { localStorage.setItem("mode-llibret", mode); } catch (e) {}
      if (cerca) cerca.refes();
    };
    var desat = null;
    try { desat = localStorage.getItem("mode-llibret"); } catch (e) {}
    botons.forEach(function (b) { b.addEventListener("click", function () { posa(b.dataset.mode); }); });

    // ---------- Cerca dins del llibret ----------
    var cerca = (function () {
      var input = document.getElementById("cl");
      if (!input) return null;
      // Al mòbil la cerca està plegada darrere la lupa
      var obre = llibret.querySelector(".obre-cerca");
      var barra = llibret.querySelector(".barra");
      if (obre && barra) obre.addEventListener("click", function () {
        var oberta = barra.classList.toggle("cerca-oberta");
        obre.setAttribute("aria-expanded", String(oberta));
        if (oberta) input.focus();
      });
      var info = llibret.querySelector(".cerca-llibret .resultats");
      var ant = llibret.querySelector(".cerca-llibret .ant");
      var seg = llibret.querySelector(".cerca-llibret .seg");
      var spans = Array.prototype.slice.call(llibret.querySelectorAll(".text .fila span"));
      spans.forEach(function (s) { s.dataset.t = s.textContent; });
      var marques = [], actual = -1, tocats = [];

      var neteja = function () {
        tocats.forEach(function (s) { s.textContent = s.dataset.t; });
        tocats = []; marques = []; actual = -1;
      };
      var visible = function (s) { return s.offsetParent !== null; };
      var marca = function (s, q) {
        var t = s.dataset.t, n = "", map = [];
        for (var i = 0; i < t.length; i++) {
          var c = normalCar(t[i]);
          for (var j = 0; j < c.length; j++) { n += c[j]; map.push(i); }
        }
        var pos = 0, trobat = [], k;
        while ((k = n.indexOf(q, pos)) !== -1) { trobat.push([map[k], map[k + q.length - 1] + 1]); pos = k + q.length; }
        if (!trobat.length) return;
        var html = "", ultim = 0;
        var esc = function (x) { return x.replace(/&/g, "&amp;").replace(/</g, "&lt;"); };
        trobat.forEach(function (r) { html += esc(t.slice(ultim, r[0])) + "<mark>" + esc(t.slice(r[0], r[1])) + "</mark>"; ultim = r[1]; });
        s.innerHTML = html + esc(t.slice(ultim));
        tocats.push(s);
        Array.prototype.push.apply(marques, s.querySelectorAll("mark"));
      };
      var ves = function (i) {
        if (!marques.length) return;
        if (actual >= 0) marques[actual].classList.remove("actual");
        actual = (i + marques.length) % marques.length;
        var m = marques[actual];
        m.classList.add("actual");
        m.scrollIntoView({ block: "center", behavior: "smooth" });
        info.textContent = (actual + 1) + " de " + marques.length;
      };
      var busca = function (salta) {
        neteja();
        var q = normal(input.value.trim());
        if (q.length < 2) { info.textContent = ""; ant.disabled = seg.disabled = true; return; }
        spans.forEach(function (s) { if (visible(s)) marca(s, q); });
        ant.disabled = seg.disabled = marques.length === 0;
        if (!marques.length) { info.textContent = "Cap resultat"; return; }
        info.textContent = marques.length + (marques.length === 1 ? " resultat" : " resultats");
        if (salta) ves(0);
      };
      var espera;
      input.addEventListener("input", function () { clearTimeout(espera); espera = setTimeout(function () { busca(false); }, 200); });
      input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); if (!marques.length) busca(true); else ves(actual + (e.shiftKey ? -1 : 1)); }
        if (e.key === "Escape") { input.value = ""; busca(false); }
      });
      seg.addEventListener("click", function () { ves(actual + 1); });
      ant.addEventListener("click", function () { ves(actual - 1); });
      return { refes: function () { if (input.value.trim().length >= 2) busca(false); } };
    })();

    posa(desat || "tots");

    // ---------- Traducció natural / literal ----------
    var bVersio = llibret.querySelectorAll(".controls button[data-versio]");
    if (bVersio.length) {
      var posaVersio = function (v) {
        llibret.setAttribute("data-versio", v);
        bVersio.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.versio === v)); });
        try { localStorage.setItem("versio-llibret", v); } catch (e) {}
        if (cerca) cerca.refes();
      };
      var vDesada = null;
      try { vDesada = localStorage.getItem("versio-llibret"); } catch (e) {}
      bVersio.forEach(function (b) { b.addEventListener("click", function () { posaVersio(b.dataset.versio); }); });
      posaVersio(vDesada === "literal" ? "literal" : "natural");
    }

    // ---------- Moments destacats: ressalta el fragment fins al canvi de personatge ----------
    var ressalta = function () {
      llibret.querySelectorAll(".fila.ressaltada").forEach(function (f) { f.classList.remove("ressaltada"); });
      var id = decodeURIComponent(location.hash.slice(1));
      if (!/^m\d+$/.test(id)) return;
      var f = document.getElementById(id), n = 0, vist = false;
      while (f && n < 40) {
        if (f.classList.contains("f-vers")) vist = true;
        if (vist && (f.classList.contains("f-personatge") || f.classList.contains("f-acte") || f.classList.contains("f-escena") || f.classList.contains("f-numero"))) break;
        f.classList.add("ressaltada");
        f = f.nextElementSibling; n++;
      }
    };
    window.addEventListener("hashchange", ressalta);
    ressalta();
  }

  // ---------- Formulari de contacte ----------
  var fc_ = document.getElementById("form-contacte");
  if (fc_) {
    var resposta = fc_.querySelector(".resposta");
    var boto = fc_.querySelector('button[type="submit"]');
    var obra = new URLSearchParams(location.search).get("obra");
    if (obra) fc_.obra.value = obra.slice(0, 200);
    var diu = function (text, error) { resposta.textContent = text; resposta.classList.toggle("error", !!error); };
    fc_.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!fc_.checkValidity()) {
        var primer = fc_.querySelector(":invalid");
        diu(primer && primer.type === "checkbox" ? "Cal que acceptis l'ús de les dades per poder respondre't."
          : primer && primer.type === "email" && primer.value ? "L'adreça de correu no sembla correcta."
          : "Cal omplir tots els camps.", true);
        if (primer) primer.focus();
        return;
      }
      if (!fc_.dataset.clau) { diu("El formulari encara no està connectat: aviat el podràs fer servir.", true); return; }
      var dades = new FormData(fc_);
      var nomObra = fc_.obra.value.trim();
      dades.delete("consentiment");
      dades.set("access_key", fc_.dataset.clau);
      dades.set("subject", "Òpera per llegir · " + dades.get("motiu") + (fc_.obra.value ? " · " + nomObra : ""));
      dades.set("from_name", dades.get("nom") + " " + dades.get("cognoms"));
      boto.disabled = true; diu("S'està enviant…");
      fetch(fc_.dataset.endpoint, { method: "POST", body: dades, headers: { Accept: "application/json" } })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (r) {
          if (r.success) { fc_.reset(); diu("Gràcies! Hem rebut el missatge i et respondrem tan aviat com puguem."); }
          else diu("No s'ha pogut enviar. Torna-ho a provar d'aquí a una estona.", true);
        })
        .catch(function () { diu("No s'ha pogut enviar. Comprova la connexió i torna-ho a provar.", true); })
        .then(function () { boto.disabled = false; });
    });
  }

  // ---------- Selecció del mes: es mostra la del mes en curs (les 12 són a la pàgina) ----------
  var mesos = document.querySelectorAll(".del-mes .mes");
  if (mesos.length) {
    var ara = String(new Date().getMonth() + 1);
    var hiEs = Array.prototype.some.call(mesos, function (m) { return m.dataset.mes === ara; });
    if (hiEs) Array.prototype.forEach.call(mesos, function (m) { m.hidden = m.dataset.mes !== ara; });
  }

  // ---------- Catàleg: cerca i filtres ----------
  var cataleg = document.getElementById("cataleg");
  if (cataleg) {
    var q = document.getElementById("q");
    var fc = document.getElementById("f-compositor");
    var fi = document.getElementById("f-idioma");
    var fs = document.getElementById("f-segle");
    var recompte = document.getElementById("recompte");
    var targetes = Array.prototype.slice.call(cataleg.children);
    var filtra = function () {
      var paraules = normal(q.value).split(/\s+/).filter(Boolean);
      // compositor: n'hi ha prou d'escriure'n una part («wagner»); triat de la llista ve com «Wagner, Richard»
      var comp = normal(fc.value).replace(/,/g, " ").split(/\s+/).filter(Boolean);
      var n = 0;
      targetes.forEach(function (t) {
        var text = normal(t.dataset.text);
        var any = parseInt(t.dataset.any, 10);
        var segle = any ? String(Math.floor((any - 1) / 100) + 1) : "";
        var ok = paraules.every(function (p) { return text.indexOf(p) !== -1; }) &&
          comp.every(function (p) { return normal(t.dataset.compositor).indexOf(p) !== -1; }) &&
          (!fi.value || t.dataset.idioma === fi.value) &&
          (!fs.value || segle === fs.value);
        t.hidden = !ok;
        if (ok) n++;
      });
      recompte.textContent = n === 1 ? "1 obra" : n + " obres";
    };
    [q, fc, fi, fs].forEach(function (el) { el.addEventListener("input", filtra); });
    filtra();
  }
})();
