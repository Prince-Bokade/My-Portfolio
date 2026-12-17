import { PORTFOLIO_DATA } from "../data/portfolio.js";

function createElement(tag, className, textContent) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (textContent !== undefined) el.textContent = textContent;
  return el;
}

const ARROW_SVG = `
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
    <path d="M7 17L17 7M7 7h10v10" />
  </svg>
`;

const CONTACT_ICONS = {
  email: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>`,
  phone: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
  github: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>`,
  linkedin: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`,
};

export function renderPortfolioContent() {
  const { profile, about, skills, certificates, projects, socials } = PORTFOLIO_DATA;

  const availabilityEl = document.getElementById("availability-text");
  if (availabilityEl) availabilityEl.textContent = profile.availability;

  const eyebrowEl = document.getElementById("hero-eyebrow");
  if (eyebrowEl) eyebrowEl.textContent = profile.eyebrow;

  const subtitleEl = document.getElementById("hero-subtitle");
  if (subtitleEl) subtitleEl.textContent = profile.subtitle;

  const resumeBtn = document.getElementById("resume-btn");
  if (resumeBtn && profile.resumeUrl) {
    resumeBtn.href = profile.resumeUrl;
    resumeBtn.target = "_blank";
    resumeBtn.rel = "noopener noreferrer";
  }

  const heroCapsulesEl = document.getElementById("hero-capsules");
  if (heroCapsulesEl && Array.isArray(profile.capsules)) {
    heroCapsulesEl.replaceChildren();
    for (const label of profile.capsules) {
      heroCapsulesEl.appendChild(createElement("span", "highlight-chip", label));
    }
  }

  const aboutHeadingEl = document.getElementById("about-heading");
  if (aboutHeadingEl && about.heading) aboutHeadingEl.textContent = about.heading;

  const aboutLeadEl = document.getElementById("about-lead");
  if (aboutLeadEl) {
    aboutLeadEl.replaceChildren();
    const strong = createElement("strong", "", about.name);
    aboutLeadEl.append(about.leadPrefix || "Hey, I'm ", strong, about.leadSuffix);
  }

  const aboutBodyEl = document.getElementById("about-body");
  if (aboutBodyEl && Array.isArray(about.paragraphs)) {
    aboutBodyEl.replaceChildren();
    for (const text of about.paragraphs) {
      aboutBodyEl.appendChild(createElement("p", "about-body", text));
    }
  }

  const aboutTaglineEl = document.getElementById("about-tagline");
  if (aboutTaglineEl && about.tagline) {
    aboutTaglineEl.replaceChildren(createElement("strong", "", about.tagline));
  }

  const pillarsEl = document.getElementById("about-pillars");
  if (pillarsEl && Array.isArray(about.pillars)) {
    pillarsEl.replaceChildren();
    for (const pillar of about.pillars) {
      const card = createElement("a", "glass-card pillar-card reveal");
      card.href = pillar.target || "#skills";
      card.setAttribute("data-scroll-to", pillar.target || "#skills");

      const num = createElement("span", "pillar-card__index", pillar.index);
      const body = createElement("div", "pillar-card__body");
      body.append(
        createElement("h3", "pillar-card__title", pillar.title),
        createElement("p", "pillar-card__desc", pillar.description)
      );

      const arrow = createElement("span", "pillar-card__arrow");
      arrow.innerHTML = ARROW_SVG;

      card.append(num, body, arrow);
      pillarsEl.appendChild(card);
    }
  }

  const skillsGridEl = document.getElementById("skills-grid");
  if (skillsGridEl) {
    skillsGridEl.replaceChildren();
    for (const group of skills) {
      const card = createElement("article", "glass-card skill-group reveal");
      const header = createElement("div", "skill-group__header");
      header.append(
        createElement("h3", "skill-group__title", group.category),
        createElement("span", "skill-group__tag", group.tag)
      );

      const pills = createElement("div", "skill-pills");
      for (const item of group.items) {
        pills.appendChild(createElement("span", "skill-pill", item));
      }

      card.append(header, pills);
      skillsGridEl.appendChild(card);
    }
  }

  const certificatesGridEl = document.getElementById("certificates-grid");
  if (certificatesGridEl && Array.isArray(certificates)) {
    certificatesGridEl.replaceChildren();
    certificates.forEach((cert, idx) => {
      const hasDetails = Boolean(cert.title || cert.issuer || cert.description);
      const card = createElement(
        "article",
        `glass-card certificate-card reveal${hasDetails ? "" : " placeholder-card"}`
      );

      if (!hasDetails) {
        card.appendChild(
          createElement(
            "span",
            "highlight-chip placeholder-card__label",
            cert.label || `Certificate ${idx + 1}`
          )
        );
        certificatesGridEl.appendChild(card);
        return;
      }

      const topBlock = createElement("div");
      const meta = createElement("div", "certificate-card__top");
      if (cert.issuer) meta.appendChild(createElement("span", "certificate-card__issuer", cert.issuer));
      if (cert.year) meta.appendChild(createElement("span", "certificate-card__year", cert.year));

      if (meta.childElementCount > 0) topBlock.appendChild(meta);
      if (cert.title) topBlock.appendChild(createElement("h3", "certificate-card__title", cert.title));
      if (cert.description) topBlock.appendChild(createElement("p", "certificate-card__desc", cert.description));

      card.appendChild(topBlock);

      if (cert.credentialUrl) {
        const footer = createElement("div", "certificate-card__footer");
        const link = createElement("a", "project-link");
        link.href = cert.credentialUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.innerHTML = `<span>View Credential</span>${ARROW_SVG}`;
        footer.appendChild(link);
        card.appendChild(footer);
      }

      certificatesGridEl.appendChild(card);
    });
  }

  const projectsGridEl = document.getElementById("projects-grid");
  if (projectsGridEl && Array.isArray(projects)) {
    projectsGridEl.replaceChildren();
    projects.forEach((project, idx) => {
      const hasDetails = Boolean(project.title || project.description);
      const card = createElement(
        "article",
        `glass-card project-card reveal${hasDetails ? "" : " placeholder-card"}`
      );

      if (!hasDetails) {
        card.appendChild(
          createElement(
            "span",
            "highlight-chip placeholder-card__label",
            project.label || `Project ${idx + 1}`
          )
        );
        projectsGridEl.appendChild(card);
        return;
      }

      const topBlock = createElement("div");
      const meta = createElement("div", "project-card__top");
      meta.append(
        createElement("span", "project-card__index", `0${idx + 1}`),
        createElement("span", "project-card__year", project.year || "")
      );

      topBlock.append(
        meta,
        createElement("h3", "project-card__title", project.title || ""),
        createElement("p", "project-card__desc", project.description || "")
      );

      const bottomBlock = createElement("div");
      const tags = createElement("div", "project-card__tags");
      if (Array.isArray(project.tags)) {
        for (const tag of project.tags) {
          tags.appendChild(createElement("span", "project-tag", tag));
        }
      }

      const links = createElement("div", "project-card__links");
      if (project.liveUrl) {
        const live = createElement("a", "project-link");
        live.href = project.liveUrl;
        live.target = "_blank";
        live.rel = "noopener noreferrer";
        live.innerHTML = `<span>Live Demo</span>${ARROW_SVG}`;
        links.appendChild(live);
      }
      if (project.repoUrl) {
        const repo = createElement("a", "project-link");
        repo.href = project.repoUrl;
        repo.target = "_blank";
        repo.rel = "noopener noreferrer";
        repo.innerHTML = `<span>Source Code</span>${ARROW_SVG}`;
        links.appendChild(repo);
      }

      bottomBlock.append(tags, links);
      card.append(topBlock, bottomBlock);
      projectsGridEl.appendChild(card);
    });
  }

  const contactGridEl = document.getElementById("contact-grid");
  if (contactGridEl) {
    contactGridEl.replaceChildren();
    const githubSocial = socials.find((s) => s.label.toLowerCase().includes("github"));
    const linkedinSocial = socials.find((s) => s.label.toLowerCase().includes("linkedin"));

    const contactItems = [
      {
        label: "EMAIL",
        value: profile.email,
        href: `mailto:${profile.email}`,
        icon: CONTACT_ICONS.email,
        copyValue: profile.email,
        external: false,
      },
      {
        label: "PHONE",
        value: profile.phone,
        href: `tel:${(profile.phone || "").replace(/\s+/g, "")}`,
        icon: CONTACT_ICONS.phone,
        copyValue: profile.phone,
        external: false,
      },
      {
        label: "CODE",
        value: "GitHub",
        href: githubSocial?.url || "https://github.com/Prince-Bokade",
        icon: CONTACT_ICONS.github,
        external: true,
      },
      {
        label: "LINKEDIN",
        value: "LinkedIn",
        href: linkedinSocial?.url || "https://www.linkedin.com/in/prince-bokade-8b42503b6",
        icon: CONTACT_ICONS.linkedin,
        external: true,
      },
    ];

    for (const item of contactItems) {
      const card = createElement("a", "glass-card contact-item reveal");
      card.href = item.href;
      if (item.external) {
        card.target = "_blank";
        card.rel = "noopener noreferrer";
      }
      if (item.copyValue) {
        card.setAttribute("data-copy-value", item.copyValue);
      }

      const iconBox = createElement("span", "contact-item__icon");
      iconBox.innerHTML = item.icon;

      const body = createElement("span", "contact-item__body");
      body.append(
        createElement("span", "contact-item__label", item.label),
        createElement("span", "contact-item__value", item.value)
      );

      card.append(iconBox, body);
      contactGridEl.appendChild(card);
    }
  }

  const footerCopyEl = document.getElementById("footer-copy");
  if (footerCopyEl) {
    footerCopyEl.textContent = `© ${new Date().getFullYear()} ${profile.brandName}. Built with Three.js & Lenis.`;
  }
}

export function initRevealObserver() {
  const revealEls = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );

  revealEls.forEach((el) => observer.observe(el));
}

export function initCardInteractions() {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (!hasHover) return;

  const glassCards = document.querySelectorAll(".glass-card");

  glassCards.forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty("--mouse-x", `${x}px`);
      card.style.setProperty("--mouse-y", `${y}px`);

      if (!prefersReducedMotion && card.classList.contains("project-card")) {
        const rotateY = ((x / rect.width) - 0.5) * 6;
        const rotateX = (0.5 - (y / rect.height)) * 6;
        card.style.transform = `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
      }
    });

    card.addEventListener("pointerleave", () => {
      if (card.classList.contains("project-card")) {
        card.style.transform = "";
      }
    });
  });
}

export function initContactToast() {
  const toastEl = document.getElementById("toast");
  const copyCards = document.querySelectorAll("[data-copy-value]");
  const resumeBtn = document.getElementById("resume-btn");
  if (!toastEl) return;

  let toastTimer = null;

  const showToast = (message) => {
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2600);
  };

  if (resumeBtn) {
    resumeBtn.addEventListener("click", (e) => {
      if (!PORTFOLIO_DATA.profile.resumeUrl) {
        e.preventDefault();
        showToast("Add your resume PDF path in src/data/portfolio.js");
      }
    });
  }

  copyCards.forEach((card) => {
    card.addEventListener("click", async () => {
      const value = card.getAttribute("data-copy-value");
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        showToast(`Copied ${value} to clipboard`);
      } catch {
        showToast(value);
      }
    });
  });
}

export function initNavigationUI(scrollToTarget) {
  const header = document.getElementById("site-header");
  const menuToggle = document.getElementById("menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  const navLinks = document.querySelectorAll(".nav-link");
  const sections = document.querySelectorAll("section[data-scene-section]");

  const closeDrawer = () => {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.classList.remove("is-open");
    mobileDrawer.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    mobileDrawer.setAttribute("aria-hidden", "true");
  };

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mobileDrawer.classList.toggle("is-open");
      menuToggle.classList.toggle("is-open", isOpen);
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    });
  }

  document.querySelectorAll("[data-scroll-to]").forEach((el) => {
    el.addEventListener("click", (e) => {
      const targetSelector = el.getAttribute("data-scroll-to");
      if (!targetSelector) return;
      e.preventDefault();
      closeDrawer();
      scrollToTarget(targetSelector);
    });
  });

  let cachedSections = [];
  let cachedTriggerOffset = 0;

  const measureSections = () => {
    cachedTriggerOffset = window.innerHeight * 0.35;
    cachedSections = Array.from(sections).map((sec) => ({
      id: sec.id,
      top: sec.offsetTop,
    }));
  };

  let lastScrolled = null;
  let lastActiveId = null;
  let scrollRafPending = false;

  const updateActiveSection = () => {
    scrollRafPending = false;
    const isScrolled = window.scrollY > 24;
    if (header && isScrolled !== lastScrolled) {
      lastScrolled = isScrolled;
      header.classList.toggle("is-scrolled", isScrolled);
    }

    let activeId = "hero";
    const triggerY = window.scrollY + cachedTriggerOffset;
    for (let i = 0; i < cachedSections.length; i++) {
      if (triggerY >= cachedSections[i].top) {
        activeId = cachedSections[i].id;
      }
    }

    if (activeId !== lastActiveId) {
      lastActiveId = activeId;
      navLinks.forEach((link) => {
        const target = link.getAttribute("href")?.replace("#", "");
        link.classList.toggle("is-active", target === activeId);
      });
    }
  };

  const onScroll = () => {
    if (scrollRafPending) return;
    scrollRafPending = true;
    requestAnimationFrame(updateActiveSection);
  };

  measureSections();
  window.addEventListener("resize", () => {
    measureSections();
    updateActiveSection();
  }, { passive: true });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measureSections();
      updateActiveSection();
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  updateActiveSection();
}

