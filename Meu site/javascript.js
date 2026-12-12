(() => {
  "use strict";

  // ================= UTILITÁRIOS =================

  /** localStorage seguro: em navegação privada ou com cookies bloqueados ele pode lançar erro. */
  const storage = {
    get(key) {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch {
        /* sem armazenamento disponível: a preferência vale só nesta visita */
      }
    },
  };

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;
  const hasHover = window.matchMedia("(hover: hover)").matches;

  // ================= TEMA CLARO / ESCURO =================
  // A classe "dark" inicial já é aplicada por um mini-script no <head>
  // (evita o flash de tema errado). Aqui cuidamos do botão e dos detalhes.

  const root = document.documentElement;
  const themeBtn = document.getElementById("theme-btn");
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const THEME_KEY = "theme";
  const THEME_COLORS = { light: "#ffffff", dark: "#0b1120" };
  const systemDarkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  /** Aplica o tema: classe no <html>, cor da barra do navegador e estado do botão. */
  const applyTheme = (dark) => {
    root.classList.toggle("dark", dark);
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", dark ? THEME_COLORS.dark : THEME_COLORS.light);
    }
    if (themeBtn) themeBtn.setAttribute("aria-pressed", String(dark));
  };

  applyTheme(root.classList.contains("dark"));

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const dark = !root.classList.contains("dark");
      applyTheme(dark);
      storage.set(THEME_KEY, dark ? "dark" : "light");
    });
  }

  // Se a pessoa nunca escolheu manualmente, acompanha o sistema em tempo real
  systemDarkQuery.addEventListener("change", (event) => {
    if (!storage.get(THEME_KEY)) applyTheme(event.matches);
  });

  // ================= MENU HAMBÚRGUER =================

  const menuBtn = document.getElementById("menu-btn");
  const menu = document.getElementById("menu");

  if (menuBtn && menu) {
    /** Abre/fecha o menu e sincroniza os atributos de acessibilidade.
     *  (a troca de ícone é feita pelo CSS, via aria-expanded) */
    const setMenu = (open) => {
      menu.classList.toggle("active", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    };

    const isMenuOpen = () => menu.classList.contains("active");

    menuBtn.addEventListener("click", () => setMenu(!isMenuOpen()));

    // Fecha ao clicar em um link
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenu(false));
    });

    // Fecha com Esc e devolve o foco ao botão
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isMenuOpen()) {
        setMenu(false);
        menuBtn.focus();
      }
    });

    // Fecha ao clicar fora do menu
    document.addEventListener("click", (event) => {
      if (isMenuOpen() && !menu.contains(event.target) && !menuBtn.contains(event.target)) {
        setMenu(false);
      }
    });

    // Ao voltar para a tela larga, garante o estado "fechado"
    window.matchMedia("(min-width: 901px)").addEventListener("change", (event) => {
      if (event.matches) setMenu(false);
    });
  }

  // ================= ANO AUTOMÁTICO =================

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();

  // ================= HEADER COM SOMBRA AO ROLAR + VOLTAR AO TOPO =================

  const header = document.querySelector(".header");
  const backToTopBtn = document.getElementById("back-to-top");

  const onScroll = () => {
    if (header) header.classList.toggle("scrolled", window.scrollY > 10);
    if (backToTopBtn) backToTopBtn.classList.toggle("visible", window.scrollY > 400);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  if (backToTopBtn) {
    backToTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  }

  // ================= BRILHO QUE SEGUE O CURSOR =================
  // Escreve duas variáveis CSS no elemento. Só roda com mouse e sem
  // preferência por menos movimento. Atualiza no máximo 1x por quadro.

  /** Liga o rastreamento do ponteiro: escreve xVar/yVar (em %) no elemento. */
  const trackPointer = (el, xVar, yVar) => {
    let frame = null;
    let lastEvent = null;

    el.addEventListener("mousemove", (event) => {
      lastEvent = event;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        el.style.setProperty(xVar, `${((lastEvent.clientX - rect.left) / rect.width) * 100}%`);
        el.style.setProperty(yVar, `${((lastEvent.clientY - rect.top) / rect.height) * 100}%`);
        frame = null;
      });
    });
  };

  if (!prefersReducedMotion && hasHover) {
    document
      .querySelectorAll(".about-card, .skill, .project, .service")
      .forEach((card) => trackPointer(card, "--glow-x", "--glow-y"));

    const hero = document.querySelector(".hero");
    if (hero) trackPointer(hero, "--spot-x", "--spot-y");
  }

  // ================= LINK ATIVO NO MENU (CONFORME O SCROLL) =================

  const navLinks = document.querySelectorAll("[data-nav-link]");
  const trackedSections = document.querySelectorAll("main section[id]");

  if (navLinks.length && trackedSections.length && "IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute("id");

          navLinks.forEach((link) => {
            const isActive = link.getAttribute("href") === `#${id}`;
            link.classList.toggle("active", isActive);
            if (isActive) link.setAttribute("aria-current", "true");
            else link.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-40% 0px -55% 0px" } // "ativa" = seção perto do centro da tela
    );

    trackedSections.forEach((section) => sectionObserver.observe(section));
  }

  // ================= ANIMAÇÃO AO APARECER =================

  const sections = document.querySelectorAll(".section");

  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("show");
            revealObserver.unobserve(entry.target); // anima apenas uma vez
          }
        });
      },
      { threshold: 0.1 }
    );

    sections.forEach((section) => revealObserver.observe(section));
  } else {
    // Fallback: exibe todas as seções sem animação
    sections.forEach((section) => section.classList.add("show"));
  }

  // ================= E-MAIL MONTADO POR JS (anti-spam) =================
  // O endereço não aparece em texto puro no HTML: ele é montado a partir de
  // data-email-user + data-email-domain.

  const emailLink = document.getElementById("email-link");
  const emailAddress = emailLink
    ? `${emailLink.dataset.emailUser}@${emailLink.dataset.emailDomain}`
    : "";

  if (emailLink) {
    emailLink.setAttribute("href", `mailto:${emailAddress}`);
  }

  // ================= FORMULÁRIO DE CONTATO =================
  // • Com data-endpoint preenchido (Formspree, Web3Forms...): envia por fetch.
  // • Sem endpoint: abre o app de e-mail do visitante com a mensagem pronta.

  const form = document.getElementById("formulario");

  if (form) {
    const status = form.querySelector(".form-status");
    const submitBtn = form.querySelector('button[type="submit"]');

    const setStatus = (message, type = "") => {
      status.textContent = message;
      status.dataset.type = type;
    };

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      const data = new FormData(form);
      if (data.get("_gotcha")) return; // campo-armadilha preenchido: é robô

      const endpoint = (form.dataset.endpoint || "").trim();

      // Sem serviço configurado: usa o app de e-mail do visitante
      if (!endpoint) {
        const subject = encodeURIComponent(`Contato pelo portfólio - ${data.get("name")}`);
        const body = encodeURIComponent(
          `${data.get("message")}\n\n${data.get("name")}\n${data.get("email")}`
        );
        window.location.href = `mailto:${emailAddress}?subject=${subject}&body=${body}`;
        setStatus("Abrindo seu aplicativo de e-mail…");
        return;
      }

      submitBtn.disabled = true;
      setStatus("Enviando…");

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" },
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        form.reset();
        setStatus("Mensagem enviada! Respondo assim que possível.", "success");
      } catch {
        setStatus(
          "Não foi possível enviar agora. Tente pelo WhatsApp ou por e-mail.",
          "error"
        );
      } finally {
        submitBtn.disabled = false;
      }
    });
  }
})();