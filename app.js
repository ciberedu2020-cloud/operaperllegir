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

    // ---------- On ets: índex lateral, barra de dalt i línia de progrés ----------
    var barraLl = llibret.querySelector(".barra"), text = llibret.querySelector(".text");
    var lateral = document.querySelector(".lateral"), indexObra = document.querySelector(".index-obra ol");
    var onSoc = llibret.querySelector(".on-soc"), indexBarra = document.getElementById("index-barra");
    var obrePdf = llibret.querySelector(".obre-pdf"), panellPdf = document.getElementById("panell-pdf");
    var parells = [[onSoc, indexBarra], [obrePdf, panellPdf]];
    var tanca = function (menys) {
      parells.forEach(function (p) { if (p[1] !== menys) { p[1].hidden = true; p[0].setAttribute("aria-expanded", "false"); } });
    };
    parells.forEach(function (p) {
      p[0].addEventListener("click", function () {
        tanca(p[1]);
        p[1].hidden = !p[1].hidden;
        p[0].setAttribute("aria-expanded", String(!p[1].hidden));
        if (p[1] === indexBarra && !p[1].hidden) centra(indexBarra);
      });
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".lloc")) tanca(); });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      parells.forEach(function (p) { if (!p[1].hidden) { tanca(); p[0].focus(); } });
    });

    var seccions = [], acte = null;
    if (indexObra && indexObra.children.length) {
      indexBarra.appendChild(indexObra.cloneNode(true));
      indexBarra.addEventListener("click", function (e) { if (e.target.closest("a")) tanca(); });
      onSoc.hidden = false;
      var copies = indexBarra.querySelectorAll("li");
      Array.prototype.forEach.call(indexObra.children, function (li, i) {
        var a = li.querySelector("a"), fila = document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1)));
        if (!fila) return;
        var s = { fila: fila, nom: a.textContent, lis: [li, copies[i]], acte: null };
        if (li.classList.contains("n-acte")) acte = s; else s.acte = acte;
        seccions.push(s);
      });
    }
    // Mou només la caixa (mai la pàgina) perquè la secció actual hi quedi a la vista
    var centra = function (caixa) {
      var li = caixa.querySelector("li.actual");
      if (!li) return;
      var c = caixa.getBoundingClientRect(), r = li.getBoundingClientRect();
      if (r.top < c.top + 40 || r.bottom > c.bottom - 40) caixa.scrollTop += r.top - c.top - caixa.clientHeight / 2;
    };
    var seguint = function () { if (lateral && !lateral.matches(":hover") && !lateral.contains(document.activeElement)) centra(lateral); };
    if (lateral) lateral.addEventListener("mouseleave", function () { if (document.activeElement && lateral.contains(document.activeElement)) document.activeElement.blur(); seguint(); });

    var ara, demanat = false, linia = llibret.querySelector(".progres span"), perCent = llibret.querySelector(".percentatge");
    var situa = function () {
      demanat = false;
      var baix = barraLl.getBoundingClientRect().bottom, t = text.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (baix - t.top) / Math.max(1, t.height - (window.innerHeight - baix))));
      linia.style.transform = "scaleX(" + p + ")";
      perCent.textContent = Math.round(p * 100) + " %";
      var nova = null;
      for (var i = 0; i < seccions.length; i++) {
        if (seccions[i].fila.getBoundingClientRect().top > baix + 60) break;
        nova = seccions[i];
      }
      if (nova === ara) return;
      ara = nova;
      seccions.forEach(function (s) {
        s.lis.forEach(function (li) {
          li.classList.toggle("actual", s === nova);
          li.classList.toggle("acte-actual", !!nova && s === nova.acte);
          var a = li.querySelector("a");
          if (s === nova) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
        });
      });
      onSoc.querySelector(".on-text").textContent = !nova ? "Índex" : (nova.acte ? nova.acte.nom + " · " : "") + nova.nom;
      if (nova) seguint(); else if (lateral && !lateral.matches(":hover")) lateral.scrollTop = 0;
    };
    var demana = function () { if (!demanat) { demanat = true; requestAnimationFrame(situa); } };
    var mesura = function () { document.documentElement.style.setProperty("--barra", barraLl.offsetHeight + "px"); demana(); };
    window.addEventListener("scroll", demana, { passive: true });
    window.addEventListener("resize", mesura);
    if (window.ResizeObserver) { var ro = new ResizeObserver(mesura); ro.observe(barraLl); ro.observe(text); }
    mesura();

    // ---------- PDF: el fa el navegador amb el text de la pàgina (estils a @media print) ----------
    var titolWeb = document.title, nomObra = titolWeb.replace(/ — Òpera per llegir$/, "");
    var peuPdf = document.createElement("style");
    document.head.appendChild(peuPdf);
    var cadena = function (s) { return '"' + s.replace(/["\\\n]/g, " ") + '"'; };
    var preparaPdf = function (v) {
      var avui = new Date().toLocaleDateString("ca-ES", { day: "numeric", month: "long", year: "numeric" });
      llibret.setAttribute("data-pdf", v);
      peuPdf.textContent = "@page { @bottom-left { content: " + cadena(nomObra + " · català " + v + " · versió del " + avui) + "; } }";
    };
    var delBoto = false;
    // Si s'imprimeix amb Cmd+P, surt la versió que es veu a la pantalla
    window.addEventListener("beforeprint", function () { if (!delBoto) preparaPdf(llibret.getAttribute("data-versio") || "natural"); });
    window.addEventListener("afterprint", function () { delBoto = false; document.title = titolWeb; });
    var ajuda = panellPdf.querySelector(".pdf-titol ~ .pdf-ajuda");
    if (ajuda && /iPhone|iPad/.test(navigator.userAgent)) ajuda.textContent = "S'obrirà la finestra d'impressió: toca Comparteix i desa'l a Fitxers.";
    panellPdf.querySelectorAll("button[data-pdf]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (typeof window.print !== "function") { ajuda.textContent = "Aquest navegador no pot fer el PDF. Obre la pàgina amb Chrome o Safari."; return; }
        tanca();
        delBoto = true;
        preparaPdf(b.dataset.pdf);
        document.title = nomObra + " - català " + b.dataset.pdf + " - Òpera per llegir";  // nom del fitxer
        window.print();
      });
    });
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
