const App = {
  state: {
    language: null,
    theme: "light",
  },

  init: () => {
    console.log("App Initialized v2.1");

    document.body.style.overflow = "hidden";

    App.cacheDOM();

    const t = DataService.getTranslations();
    if (t && t.splashText && App.dom.splashText) {
      App.dom.splashText.textContent = t.splashText.tr;
    }

    App.applyGeneralSettings();
    App.initTheme();
    const maintenanceActive = App.applyMaintenanceMode();
    if (maintenanceActive) {
      App.bindEvents();
      return;
    }
    App.applyCompanyInfo();
    App.applyHero();
    App.bindEvents();
  },

  applyGeneralSettings: () => {
    const settings = DataService.getSettings();
    if (!settings) return;

    if (settings.themeToggleAllowed === false && App.dom.themeToggle) {
      App.dom.themeToggle.style.display = "none";
    }

    const defaultLang = settings.defaultLanguage || "tr";
    if (settings.siteTitle && settings.siteTitle[defaultLang]) {
      document.title = settings.siteTitle[defaultLang];
    }

    if (settings.faviconUrl) {
      App.applyFavicon(settings.faviconUrl);
    }
  },

  getLocalizedValue: (value, lang) => {
    if (!value) return "";
    if (typeof value === "string") return value;
    if (value[lang]) return value[lang];
    return value.tr || value.en || "";
  },

  getServingLabel: (product, lang) => {
    if (!product) return "";
    const unit = product.servingUnit;
    const value = product.servingValue;
    if (!unit) return "";

    const labels = {
      portion: { tr: "Porsiyon", en: "Portion" },
      adet: { tr: "Adet", en: "Pcs" },
      gram: { tr: "Gr", en: "Gr" },
      kg: { tr: "Kg", en: "Kg" },
      kase: { tr: "Kase", en: "Bowl" },
      tabak: { tr: "Tabak", en: "Plate" },
      ml: { tr: "Ml", en: "Ml" },
    };

    const label = labels[unit]?.[lang] || unit;
    if ((unit === "gram" || unit === "kg" || unit === "ml") && value) {
      return `${value} ${label}`;
    }
    if (unit === "gram" || unit === "kg" || unit === "ml") {
      return "";
    }
    return label;
  },

  applyFavicon: (url) => {
    if (!url) return;
    let link = document.getElementById("favicon-link");
    if (!link) {
      link = document.createElement("link");
      link.id = "favicon-link";
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = url;
  },

  isMaintenanceActive: () => {
    const settings = DataService.getSettings();
    return settings && settings.maintenanceMode === true;
  },

  applyMaintenanceMode: () => {
    const settings = DataService.getSettings();
    const isActive = settings && settings.maintenanceMode === true;
    const existing = document.getElementById("maintenance-overlay");

    if (!isActive) {
      if (existing) existing.remove();
      return false;
    }

    const message =
      (settings.maintenanceMessage || "").trim() ||
      "Site su anda bakimda. Lutfen daha sonra tekrar deneyin.";

    let overlay = existing;
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "maintenance-overlay";
      overlay.innerHTML = `
        <div class="maintenance-card">
          <div class="maintenance-title">Bakim Modu</div>
          <div class="maintenance-message"></div>
        </div>
      `;
      document.body.appendChild(overlay);
    }

    const messageEl = overlay.querySelector(".maintenance-message");
    if (messageEl) messageEl.textContent = message;

    if (App.dom.splashScreen) App.dom.splashScreen.style.display = "none";
    if (App.dom.mainHeader) App.dom.mainHeader.style.display = "none";
    if (App.dom.heroSection) App.dom.heroSection.style.display = "none";
    if (App.dom.mainContent) App.dom.mainContent.style.display = "none";
    if (App.dom.footer) App.dom.footer.style.display = "none";

    document.body.style.overflow = "hidden";
    return true;
  },

  applyCompanyInfo: () => {
    const company = DataService.getCompany();
    if (!company) return;
    const lang = App.state.language || "tr";

    const logoEl = document.querySelector(".logo");
    if (logoEl) {
      const text =
        typeof company.logoText === "object"
          ? company.logoText[lang]
          : company.logoText;

      const parts = text.split(" ");
      if (parts.length > 1) {
        logoEl.innerHTML = `<span class="brand-prefix">${
          parts[0]
        }</span><span class="brand-main">${parts.slice(1).join(" ")}</span>`;
      } else {
        logoEl.textContent = text;
      }
    }

    const splashLogoEl = document.querySelector(".splash-logo");
    if (splashLogoEl && company.logoText) {
      const text =
        typeof company.logoText === "object"
          ? company.logoText[lang]
          : company.logoText;

      const parts = text.split(" ");
      if (parts.length > 1) {
        splashLogoEl.innerHTML = `<span class="brand-prefix">${
          parts[0]
        }</span><span class="brand-main">${parts.slice(1).join(" ")}</span>`;
      } else {
        splashLogoEl.textContent = text;
      }
    }
  },

  applyHero: () => {
    const hero = DataService.getHero();
    const heroSection = document.querySelector(".hero");

    if (heroSection && hero && hero.backgroundImage) {
      heroSection.style.backgroundImage = `url('${hero.backgroundImage}')`;
    }
  },

  initTheme: () => {
    const savedTheme = localStorage.getItem("gourmet_theme");
    const settings = DataService.getSettings();

    if (savedTheme) {
      App.state.theme = savedTheme;
    } else if (
      settings &&
      settings.defaultTheme &&
      settings.defaultTheme !== "system"
    ) {
      App.state.theme = settings.defaultTheme.toLowerCase();
    } else {
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)",
      ).matches;
      App.state.theme = prefersDark ? "dark" : "light";
    }

    App.applyThemeColors();
  },

  applyThemeColors: () => {
    const themeMode = App.state.theme;
    const themeData = DataService.getTheme();

    if (themeData && themeData[themeMode]) {
      const colors = themeData[themeMode];
      Object.entries(colors).forEach(([key, value]) => {
        document.documentElement.style.setProperty(key, value);
      });
    }

    document.documentElement.setAttribute("data-theme", themeMode);

    if (App.dom.themeToggle) App.updateThemeIcon();
  },

  toggleTheme: () => {
    const newTheme = App.state.theme === "light" ? "dark" : "light";
    App.state.theme = newTheme;

    App.applyThemeColors();

    localStorage.setItem("gourmet_theme", newTheme);

    if (window.Analytics && typeof Analytics.logThemeChange === "function") {
      Analytics.logThemeChange(newTheme);
    }
  },

  updateThemeIcon: () => {
    const sunIcon = App.dom.themeToggle.querySelector(".icon-sun");
    const moonIcon = App.dom.themeToggle.querySelector(".icon-moon");

    if (App.state.theme === "dark") {
      sunIcon.style.display = "none";
      moonIcon.style.display = "inline";
    } else {
      sunIcon.style.display = "inline";
      moonIcon.style.display = "none";
    }
  },

  cacheDOM: () => {
    App.dom = {
      splashScreen: document.getElementById("lang-splash"),
      splashButtons: document.querySelectorAll(".splash-btn"),
      splashText: document.querySelector(".splash-content p"),

      mainHeader: document.getElementById("main-header"),
      themeToggle: document.getElementById("theme-toggle"),

      heroSection: document.querySelector(".hero"),
      mainContent: document.querySelector("main.container"),

      langButtons: document.querySelectorAll(".lang-toggle"),
      menuContainer: document.getElementById("menu-container"),
      welcomeTitle: document.getElementById("welcome-title"),
      welcomeSubtitle: document.getElementById("welcome-subtitle"),
      footer: document.getElementById("main-footer"),
    };

    if (App.dom.themeToggle) App.updateThemeIcon();
  },

  bindSplashEvents: () => {
    if (!App.dom.splashButtons) return;

    App.dom.splashButtons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const lang = e.currentTarget.dataset.lang;
        if (lang) {
          App.setLanguage(lang);
          App.hideSplash();
        }
      });
    });
  },

  bindEvents: () => {
    if (App.dom.menuContainer) {
      App.dom.menuContainer.addEventListener("click", (e) => {
        const card = e.target.closest(".product-card");
        if (card && card.dataset.id) {
          App.openProductModal(card.dataset.id);
        }
      });
    }

    App.dom.langButtons.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const lang = e.target.closest(".lang-toggle").dataset.lang;
        App.setLanguage(lang);
      });
    });

    if (App.dom.themeToggle) {
      App.dom.themeToggle.addEventListener("click", App.toggleTheme);
    }

    const modalCloseBtn = document.querySelector(".product-modal-close");
    const modalBackdrop = document.querySelector(".product-modal-backdrop");

    if (modalCloseBtn)
      modalCloseBtn.addEventListener("click", App.closeProductModal);
    if (modalBackdrop)
      modalBackdrop.addEventListener("click", App.closeProductModal);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") App.closeProductModal();
    });

    window.addEventListener("storage", async (e) => {
      if (e.key === "gourmet_data") {
        await DataService.init();

        App.applyGeneralSettings();
        App.initTheme();

        const maintenanceActive = App.applyMaintenanceMode();
        if (maintenanceActive) return;

        if (App.state.language) {
          App.applyCompanyInfo();
          App.render();

          if (App.dom.footer && App.dom.footer.style.display !== "none") {
            App.renderFooter();
          }
        }
      }
    });
  },

  hideSplash: () => {
    const splash = App.dom.splashScreen;
    document.body.style.overflow = "hidden";
    splash.style.opacity = "0";
    splash.style.transition = "opacity 0.5s ease";

    setTimeout(() => {
      splash.style.display = "none";
      document.body.style.overflow = "";
      App.renderSections();

      setTimeout(() => {
        App.dom.mainHeader.style.opacity = "1";
        App.dom.heroSection.style.opacity = "1";
        App.dom.mainContent.style.opacity = "1";
      }, 50);
    }, 500);
  },

  setLanguage: (lang) => {
    if (App.state.language === lang) return;
    App.state.language = lang;

    localStorage.setItem("gourmet_language", lang);

    const settings = DataService.getSettings();
    if (settings && settings.siteTitle && settings.siteTitle[lang]) {
      document.title = settings.siteTitle[lang];
    }

    App.dom.langButtons.forEach((btn) => {
      if (btn.dataset.lang === lang) btn.classList.add("active");
      else btn.classList.remove("active");
    });

    App.render();

    if (window.Analytics && typeof Analytics.logLanguageChange === "function") {
      Analytics.logLanguageChange(lang);
    }
  },

  openProductModal: (productId) => {
    const products = DataService.getAllProducts();
    if (!products) return;

    const product = products.find((p) => p.id === productId);
    if (!product) {
      console.error("Product not found:", productId);
      return;
    }

    const lang = App.state.language || "tr";
    const settings = DataService.getSettings();

    const modal = document.getElementById("product-modal");
    const imgContainer = document.querySelector(
      ".product-modal-image-container",
    );
    const img = document.getElementById("pm-image");
    const imageNote = document.getElementById("pm-image-note");
    const title = document.getElementById("pm-title");
    const descEl = document.getElementById("pm-desc");
    const priceEl = document.getElementById("pm-price");
    const tagsContainer = document.getElementById("pm-tags");

    if (
      !modal ||
      !img ||
      !imageNote ||
      !title ||
      !descEl ||
      !priceEl ||
      !tagsContainer
    )
      return;

    if (product.image && product.image.trim() !== "") {
      if (imgContainer) {
        imgContainer.style.display = "flex";

        imgContainer.classList.remove("fit-contain", "fit-cover");

        if (product.categoryId === "drink") {
          imgContainer.classList.add("fit-contain");
        } else {
          imgContainer.classList.add("fit-contain");
        }
      }

      img.style.display = "block";
      img.src = product.image;
      img.alt = product.name[lang] || "";
      img.onerror = () => {
        img.src = "img/logo.jpeg";
      };
    } else {
      if (imgContainer) imgContainer.style.display = "none";
      else img.style.display = "none";
    }

    const noteText = App.getLocalizedValue(product.imageNote, lang);
    if (noteText.trim() !== "") {
      imageNote.textContent = noteText;
      imageNote.style.display = "block";
    } else {
      imageNote.textContent = "";
      imageNote.style.display = "none";
    }

    title.textContent = product.name[lang] || "";

    let descText = "";
    if (product.longDescription && product.longDescription[lang]) {
      descText = product.longDescription[lang];
    } else if (product.description && product.description[lang]) {
      descText = product.description[lang];
    }

    if (descText && descText.trim() !== "") {
      descEl.style.display = "block";
      descEl.textContent = descText;
    } else {
      descEl.style.display = "none";
    }

    if (
      product.price !== undefined &&
      product.price !== null &&
      product.price !== ""
    ) {
      priceEl.style.display = "block";
      const servingLabel = App.getServingLabel(product, lang);
      priceEl.textContent = servingLabel
        ? `${product.price} ${settings.currency} / ${servingLabel}`
        : `${product.price} ${settings.currency}`;
    } else {
      priceEl.style.display = "none";
    }

    tagsContainer.innerHTML = "";
    tagsContainer.style.display = "none";

    if (product.tags) {
      const tagLabels = {
        gluten: { tr: "Gluten İçerir", en: "Contains Gluten", icon: "🌾" },
        dairy: { tr: "Süt Ürünü", en: "Dairy", icon: "🥛" },
        spicy: { tr: "Acılı", en: "Spicy", icon: "🌶️" },
        vegan: { tr: "Vegan", en: "Vegan", icon: "🌱" },
        vegetarian: { tr: "Vejetaryen", en: "Vegetarian", icon: "🥗" },
      };

      let hasTags = false;
      Object.entries(product.tags).forEach(([key, value]) => {
        if (value === true && tagLabels[key]) {
          const tag = document.createElement("span");
          tag.className = "tag-item";
          const icon = tagLabels[key].icon;
          tag.textContent = icon
            ? `${icon} ${tagLabels[key][lang]}`
            : tagLabels[key][lang];
          tagsContainer.appendChild(tag);
          hasTags = true;
        }
      });

      if (hasTags) {
        tagsContainer.style.display = "flex";
      }
    }

    modal.classList.add("active");
    document.body.style.overflow = "hidden";
  },

  closeProductModal: () => {
    const modal = document.getElementById("product-modal");
    modal.classList.remove("active");
    document.body.style.overflow = "";
  },

  render: () => {
    if (App.isMaintenanceActive()) {
      App.applyMaintenanceMode();
      return;
    }
    App.renderSections();
    App.renderStaticTexts();
    App.renderMenu();
    App.renderFooter();
  },

  renderSections: () => {
    if (App.isMaintenanceActive()) {
      App.applyMaintenanceMode();
      return;
    }
    const sections = DataService.getSections();
    const footerData = DataService.getFooter();

    if (!sections) return;

    if (App.dom.mainHeader)
      App.dom.mainHeader.style.display = sections.header ? "block" : "none";
    if (App.dom.heroSection)
      App.dom.heroSection.style.display = sections.hero ? "flex" : "none";
    if (App.dom.mainContent)
      App.dom.mainContent.style.display = sections.menu ? "block" : "none";
    if (App.dom.footer)
      App.dom.footer.style.display = footerData.isActive ? "block" : "none";
  },

  renderFooter: () => {
    const footerData = DataService.getFooter();
    const lang = App.state.language;
    const footer = App.dom.footer;

    if (!footer || !footerData.isActive) return;

    let socialLinksHtml = "";
    const socials = footerData.socials;

    if (Array.isArray(socials)) {
      socials.forEach((social) => {
        if (social.isActive && social.url) {
          const iconClass =
            social.platform === "instagram"
              ? "bi-instagram"
              : social.platform === "facebook"
                ? "bi-facebook"
                : "bi-link";
          socialLinksHtml += `
            <a href="${social.url}" target="_blank" class="footer-social-link" aria-label="${social.platform}">
              <i class="bi ${iconClass}"></i>
            </a>`;
        }
      });
    } else {
      if (socials.instagram) {
        socialLinksHtml += `
          <a href="${socials.instagram}" target="_blank" class="footer-social-link" aria-label="Instagram">
            <i class="bi bi-instagram"></i>
          </a>`;
      }
      if (socials.facebook) {
        socialLinksHtml += `
          <a href="${socials.facebook}" target="_blank" class="footer-social-link" aria-label="Facebook">
            <i class="bi bi-facebook"></i>
          </a>`;
      }
    }

    let reviewHtml = "";
    if (footerData.reviewLink) {
      reviewHtml = `
        <a href="${footerData.reviewLink}" target="_blank" class="btn-review">
          <i class="bi bi-star-fill"></i> ${
            lang === "tr" ? "Bizi De�erlendirin" : "Rate Us"
          }
        </a>`;
    }

    footer.innerHTML = `
      <div class="footer-content">
        <div class="footer-top">
          <div class="footer-brand">
            <span class="footer-brand-name">${footerData.brandName}</span>
            <span class="footer-tagline">
              ${footerData.address?.[lang] || ""}
            </span>
          </div>

          <div class="footer-actions">
            <div class="footer-socials">
              ${socialLinksHtml}
            </div>
            ${reviewHtml}
          </div>
        </div>

        <div class="footer-bottom">
          <p class="footer-copyright">${footerData.copyright[lang]}</p>
        </div>
      </div>
    `;
  },

  renderStaticTexts: () => {
    const t = DataService.getTranslations();
    const hero = DataService.getHero();
    const lang = App.state.language;

    if (App.dom.welcomeTitle) {
      if (hero && hero.title && hero.title[lang]) {
        App.dom.welcomeTitle.textContent = hero.title[lang];
      } else {
        App.dom.welcomeTitle.textContent = t.welcomeTitle[lang];
      }
    }
    if (App.dom.welcomeSubtitle) {
      if (hero && hero.subtitle && hero.subtitle[lang]) {
        App.dom.welcomeSubtitle.textContent = hero.subtitle[lang];
      } else {
        App.dom.welcomeSubtitle.textContent = t.welcomeSubtitle[lang];
      }
    }
  },

  renderMenu: () => {
    const menuContainer = App.dom.menuContainer;
    menuContainer.style.opacity = "0";

    setTimeout(() => {
      menuContainer.innerHTML = "";
      const categories = DataService.getCategories();
      const products = DataService.getAllProducts();
      const lang = App.state.language;
      const settings = DataService.getSettings();

      categories.forEach((category) => {
        const categoryProducts = products.filter(
          (p) => p.categoryId === category.id && p.status === "active",
        );

        if (categoryProducts.length > 0) {
          const section = document.createElement("section");
          section.className = "menu-section";

          const title = document.createElement("h2");
          title.className = "category-title";
          title.innerHTML = `<span>${category.icon}</span> ${category.name[lang]}`;
          section.appendChild(title);

          const grid = document.createElement("div");
          grid.className = "menu-grid";

          categoryProducts.forEach((product) => {
            const card = document.createElement("article");
            card.className = "product-card";
            card.dataset.id = product.id;
            card.style.cursor = "pointer";

            const formattedPrice = `${product.price} ${settings.currency}`;
            const servingLabel = App.getServingLabel(product, lang);
            const priceText = servingLabel
              ? `${formattedPrice} / ${servingLabel}`
              : formattedPrice;

            const noteText = App.getLocalizedValue(product.imageNote, lang);
            const noteHtml =
              noteText.trim() !== ""
                ? `<div class="product-image-note">${noteText}</div>`
                : "";
            card.innerHTML = `
                            <div class="card-image">
                                <img src="${product.image}" alt="${product.name[lang]}" loading="lazy" onerror="this.src='img/logo.jpeg'">
                            </div>
                            ${noteHtml}
                            <div class="card-content">
                                <div class="card-header">
                                    <h3 class="product-name">${product.name[lang]}</h3>
                                    <span class="product-price">${priceText}</span>
                                </div>
                                <p class="product-desc">${product.description[lang]}</p>
                            </div>
                        `;
            grid.appendChild(card);
          });

          section.appendChild(grid);
          menuContainer.appendChild(section);
        }
      });

      menuContainer.style.opacity = "1";
    }, 200);
  },
};

window.App = App;

document.addEventListener("DOMContentLoaded", async () => {
  App.cacheDOM();
  App.bindSplashEvents();

  await DataService.init();
  await DataService.trackPageview();

  if (document.body.dataset.pendingLang) {
    App.state.language = document.body.dataset.pendingLang;
    localStorage.setItem("selectedLanguage", App.state.language);
  }

  App.init();

  if (App.state.language && App.dom.splashScreen.style.display === "none") {
    App.render();
  }
});
