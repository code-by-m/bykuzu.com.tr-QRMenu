const Admin = {
  data: null,
  editingProductId: null,
  editingCategoryId: null,
  currentView: "products",
  dashboardRange: "today",
  dragState: null,
  sessionTimerId: null,
  sessionCountdownId: null,
  sessionWarningSeconds: 15,
  sessionExtendMinutes: 10,
  themePalettes: [
    {
      id: "classic-gold",
      name: "Classic Gold",
      light: {
        "--bg-color": "#f9f8f4",
        "--text-color": "#2b2b2b",
        "--card-bg": "#ffffff",
        "--accent-color": "#c5a059",
      },
      dark: {
        "--bg-color": "#121212",
        "--text-color": "#e0e0e0",
        "--card-bg": "#1e1e1e",
        "--accent-color": "#c5a059",
      },
    },
    {
      id: "olive-herb",
      name: "Olive Herb",
      light: {
        "--bg-color": "#f7f7f0",
        "--text-color": "#2a2a24",
        "--card-bg": "#ffffff",
        "--accent-color": "#6b8a4f",
      },
      dark: {
        "--bg-color": "#111410",
        "--text-color": "#d8dccf",
        "--card-bg": "#1b2219",
        "--accent-color": "#6b8a4f",
      },
    },
    {
      id: "terracotta",
      name: "Terracotta",
      light: {
        "--bg-color": "#fff7f2",
        "--text-color": "#3a2e2a",
        "--card-bg": "#ffffff",
        "--accent-color": "#d07a4b",
      },
      dark: {
        "--bg-color": "#171210",
        "--text-color": "#e7d9d2",
        "--card-bg": "#201813",
        "--accent-color": "#d07a4b",
      },
    },
    {
      id: "sea-glass",
      name: "Sea Glass",
      light: {
        "--bg-color": "#f3f7f9",
        "--text-color": "#20313b",
        "--card-bg": "#ffffff",
        "--accent-color": "#2b7a78",
      },
      dark: {
        "--bg-color": "#0f1518",
        "--text-color": "#d1e2e4",
        "--card-bg": "#162025",
        "--accent-color": "#2b7a78",
      },
    },
  ],

  async init() {
    if (!window.AuthService || !window.DataService) {
      console.error("AuthService or DataService is missing.");
      return;
    }

    await AuthService.init();

    if (!AuthService.getSession()) {
      this.showLogin();
      return;
    }

    this.showApp();
    await DataService.init();
    this.data = DataService.data;
    AuthService.applyPermissionsToUI();
    this.updateHeaderUser();

    this.bindHeaderEvents();
    this.bindNavEvents();
    this.bindGlobalEvents();
    this.initSessionTimeout();

    await this.renderView(this.currentView);
  },

  showLogin() {
    const loginScreen = document.getElementById("login-screen");
    const loginForm = document.getElementById("login-form");
    const errorEl = document.getElementById("login-error");

    if (loginScreen) loginScreen.style.display = "block";

    if (!loginForm) return;

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (errorEl) errorEl.textContent = "";

      const email = document.getElementById("username").value.trim();
      const password = document.getElementById("password").value;

      if (!email || !password) {
        if (errorEl) errorEl.textContent = "Lütfen bilgileri girin.";
        return;
      }

      const result = await AuthService.login(email, password);
      if (!result.success) {
        if (errorEl) errorEl.textContent = result.message || "Giriş başarısız.";
        return;
      }

      this.showApp();
      await DataService.init();
      this.data = DataService.data;
      AuthService.applyPermissionsToUI();
      this.updateHeaderUser();

      this.bindHeaderEvents();
      this.bindNavEvents();
      this.bindGlobalEvents();
      this.initSessionTimeout();

      await this.renderView(this.currentView);
    });
  },

  showApp() {
    const loginScreen = document.getElementById("login-screen");
    const header = document.getElementById("header");
    const sidebar = document.getElementById("sidebar");
    const main = document.getElementById("main");

    if (loginScreen) loginScreen.style.display = "none";
    if (header) header.style.display = "flex";
    if (sidebar) sidebar.style.display = "block";
    if (main) main.style.display = "block";
  },

  bindHeaderEvents() {
    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async (e) => {
        e.preventDefault();
        await AuthService.logout();
        location.reload();
      });
    }

    const toggleBtn = document.querySelector(".toggle-sidebar-btn");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", (e) => {
        e.preventDefault();
        document.body.classList.toggle("toggle-sidebar");
      });
    }
  },

  initSessionTimeout() {
    this.clearSessionTimers();

    if (!document.getElementById("session-timeout-modal")) {
      const backdrop = document.createElement("div");
      backdrop.id = "session-timeout-backdrop";
      backdrop.className = "session-timeout-backdrop";
      backdrop.style.display = "none";

      const modal = document.createElement("div");
      modal.id = "session-timeout-modal";
      modal.className = "session-timeout-modal";
      modal.style.display = "none";
      modal.innerHTML = `
        <div class="session-timeout-card">
          <h5>Oturumunuz kapanıyor</h5>
          <p>Güvenlik için oturumunuz kapanmak üzere. Devam etmek ister misiniz?</p>
          <p class="session-timeout-countdown">
            <span id="session-timeout-seconds">${this.sessionWarningSeconds}</span> sn içinde kapanacak.
          </p>
          <div class="session-timeout-actions">
            <button type="button" class="btn btn-outline-secondary" id="session-timeout-cancel">Hayır</button>
            <button type="button" class="btn btn-primary" id="session-timeout-extend">Evet, uzat</button>
          </div>
        </div>
      `;

      document.body.appendChild(backdrop);
      document.body.appendChild(modal);

      const extendBtn = document.getElementById("session-timeout-extend");
      const cancelBtn = document.getElementById("session-timeout-cancel");

      if (extendBtn) {
        extendBtn.addEventListener("click", () => this.extendSession());
      }
      if (cancelBtn) {
        cancelBtn.addEventListener("click", () => this.expireSession());
      }
    }

    this.scheduleSessionWarning();
  },

  scheduleSessionWarning() {
    this.clearSessionTimers();

    const delayMs = this.sessionExtendMinutes * 60 * 1000;
    this.sessionTimerId = setTimeout(() => {
      this.showSessionWarning();
    }, delayMs);
  },

  showSessionWarning() {
    const backdrop = document.getElementById("session-timeout-backdrop");
    const modal = document.getElementById("session-timeout-modal");
    const secondsEl = document.getElementById("session-timeout-seconds");

    let remaining = this.sessionWarningSeconds;
    if (secondsEl) secondsEl.textContent = remaining;

    if (backdrop) backdrop.style.display = "block";
    if (modal) modal.style.display = "flex";

    this.sessionCountdownId = setInterval(() => {
      remaining -= 1;
      if (secondsEl) secondsEl.textContent = remaining;

      if (remaining <= 0) {
        this.expireSession();
      }
    }, 1000);
  },

  hideSessionWarning() {
    const backdrop = document.getElementById("session-timeout-backdrop");
    const modal = document.getElementById("session-timeout-modal");
    if (backdrop) backdrop.style.display = "none";
    if (modal) modal.style.display = "none";
  },

  clearSessionTimers() {
    if (this.sessionTimerId) {
      clearTimeout(this.sessionTimerId);
      this.sessionTimerId = null;
    }
    if (this.sessionCountdownId) {
      clearInterval(this.sessionCountdownId);
      this.sessionCountdownId = null;
    }
  },

  extendSession() {
    this.hideSessionWarning();
    this.scheduleSessionWarning();
  },

  async expireSession() {
    this.hideSessionWarning();
    this.clearSessionTimers();
    await AuthService.logout();
    location.reload();
  },

  updateHeaderUser() {
    const nameEl = document.getElementById("header-user-name");
    if (!nameEl) return;

    const profile = AuthService.getProfile?.();
    const user = AuthService.getUser?.();
    const label =
      profile?.display_name || profile?.username || user?.email || "Yönetici";

    nameEl.textContent = label;
  },


  bindNavEvents() {
    const navLinks = document.querySelectorAll("[data-view]");
    navLinks.forEach((link) => {
      link.addEventListener("click", async (e) => {
        e.preventDefault();
        const view = link.dataset.view;
        if (view) {
          await this.renderView(view);
        }
      });
    });
  },

  bindGlobalEvents() {
    document.addEventListener("click", async (e) => {
      if (e.target.closest("#logout-btn")) {
        e.preventDefault();
        try {
          await AuthService.logout();
        } finally {
          location.reload();
        }
        return;
      }

      if (e.target.closest(".palette-card")) {
        const card = e.target.closest(".palette-card");
        const paletteId = card.dataset.paletteId;
        if (paletteId) {
          this.applyPalette(paletteId);
        }
      }

      if (e.target.closest("#btn-add-product")) {
        this.openProductModal();
      }

      if (e.target.closest(".btn-edit")) {
        const id = e.target.closest(".btn-edit").dataset.id;
        this.openProductModal(id);
      }

      if (e.target.closest(".btn-delete")) {
        const id = e.target.closest(".btn-delete").dataset.id;
        if (confirm("Ürünü silmek istiyor musunuz?")) {
          await this.deleteProduct(id);
        }
      }

      if (e.target.closest("#btn-save-product")) {
        await this.saveProduct();
      }

      if (e.target.closest("#btn-add-category")) {
        this.openCategoryModal();
      }

      if (e.target.closest(".btn-edit-category")) {
        const id = e.target.closest(".btn-edit-category").dataset.id;
        this.openCategoryModal(id);
      }

      if (e.target.closest(".btn-delete-category")) {
        const id = e.target.closest(".btn-delete-category").dataset.id;
        if (confirm("Kategoriyi silmek istiyor musunuz?")) {
          await this.deleteCategory(id);
        }
      }

      if (e.target.closest("#btn-save-category")) {
        await this.saveCategory();
      }

      if (e.target.closest("#btn-save-header")) {
        await this.saveHeader();
      }

      if (e.target.closest("#btn-save-hero")) {
        await this.saveHero();
      }

      if (e.target.closest("#btn-save-footer")) {
        await this.saveFooter();
      }

      if (e.target.closest("#btn-save-settings")) {
        await this.saveSettings();
      }

      if (e.target.closest("#btn-add-branch")) {
        await this.addBranch();
      }

      if (e.target.closest(".btn-save-user-role")) {
        const id = e.target.closest(".btn-save-user-role").dataset.id;
        await this.updateUserRole(id);
      }

      if (e.target.closest(".dashboard-range-btn")) {
        const btn = e.target.closest(".dashboard-range-btn");
        const range = btn.dataset.range;
        if (range) {
          this.dashboardRange = range;
          await this.loadDashboardStats();
        }
      }

      if (e.target.closest(".modal-close")) {
        this.closeModal();
      }
    });

    document.addEventListener("change", (e) => {
      if (e.target && e.target.id === "hero-bg-file") {
        const input = e.target;
        const preview = document.querySelector(".hero-image-preview");
        if (!preview) return;

        if (input.files && input.files[0]) {
          const file = input.files[0];
          preview.src = URL.createObjectURL(file);
          preview.style.display = "block";
        } else {
          const current = document.getElementById("hero-bg");
          if (current && current.value) {
            preview.src = current.value;
            preview.style.display = "block";
          } else {
            preview.src = "";
            preview.style.display = "none";
          }
        }
      }
    });

    document.addEventListener("change", (e) => {
      if (e.target && e.target.id === "product-serving-unit") {
        this.updateServingValueVisibility();
      }
    });

    document.addEventListener("dragstart", (e) => {
      const row = e.target.closest("tr.draggable-row");
      if (!row) return;

      this.dragState = {
        type: row.dataset.listType,
        id: row.dataset.id,
        categoryId: row.dataset.categoryId || null,
      };

      row.classList.add("is-dragging");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", row.dataset.id || "");
      }
    });

    document.addEventListener("dragover", (e) => {
      const row = e.target.closest("tr.draggable-row");
      if (!row || !this.dragState) return;

      if (this.dragState.type !== row.dataset.listType) return;
      if (
        this.dragState.type === "products" &&
        this.dragState.categoryId !== row.dataset.categoryId
      ) {
        return;
      }

      e.preventDefault();

      const dragging = document.querySelector("tr.is-dragging");
      if (!dragging || dragging === row) return;

      const rect = row.getBoundingClientRect();
      const after = e.clientY - rect.top > rect.height / 2;
      const parent = row.parentElement;

      if (after) {
        parent.insertBefore(dragging, row.nextSibling);
      } else {
        parent.insertBefore(dragging, row);
      }
    });

    document.addEventListener("drop", async (e) => {
      const row = e.target.closest("tr.draggable-row");
      if (!row || !this.dragState) return;

      if (this.dragState.type !== row.dataset.listType) return;
      if (
        this.dragState.type === "products" &&
        this.dragState.categoryId !== row.dataset.categoryId
      ) {
        return;
      }

      e.preventDefault();
      await this.persistDragOrder(this.dragState.type);
    });

    document.addEventListener("dragend", (e) => {
      const row = e.target.closest("tr.draggable-row");
      if (!row) return;
      row.classList.remove("is-dragging");
      this.dragState = null;
    });
  },

  setPageTitle(title) {
    const pageTitle = document.getElementById("page-title");
    const breadcrumb = document.getElementById("breadcrumb-active");
    if (pageTitle) pageTitle.textContent = title;
    if (breadcrumb) breadcrumb.textContent = title;
  },

  async renderView(view) {
    this.currentView = view;
    this.setActiveNav(view);

    switch (view) {
      case "dashboard":
        await this.renderDashboard();
        break;
      case "categories":
        this.renderCategoriesView();
        break;
      case "products":
        this.renderProductsView();
        break;
      case "users":
        if (!AuthService.hasPermission("canManageUsers")) {
          this.renderAccessDenied(view);
          break;
        }
        await this.renderUsersView();
        break;
      case "logs":
        if (!AuthService.hasPermission("canViewLogs")) {
          this.renderAccessDenied(view);
          break;
        }
        await this.renderLogsView();
        break;
      case "header-manager":
        this.renderHeaderView();
        break;
      case "hero-manager":
        this.renderHeroView();
        break;
      case "footer-manager":
        this.renderFooterView();
        break;
      case "settings":
        this.renderSettingsView();
        break;
      default:
        this.renderPlaceholder(view);
        break;
    }
  },

  setActiveNav(view) {
    const nav = document.getElementById("sidebar-nav");
    if (!nav) return;

    nav.querySelectorAll(".nav-link").forEach((link) => {
      link.classList.remove("active");
    });

    nav.querySelectorAll(".nav-content a").forEach((link) => {
      link.classList.remove("active");
    });

    nav.querySelectorAll(".nav-content").forEach((list) => {
      list.classList.remove("show");
    });

    nav
      .querySelectorAll(".nav-link[data-bs-target]")
      .forEach((link) => link.classList.add("collapsed"));

    const activeLink = nav.querySelector(`[data-view="${view}"]`);
    if (!activeLink) return;

    activeLink.classList.add("active");

    const parentNavItem = activeLink.closest(".nav-item");
    if (!parentNavItem) return;

    const parentToggle = parentNavItem.querySelector(
      ".nav-link[data-bs-target]"
    );
    if (!parentToggle) return;

    parentToggle.classList.remove("collapsed");
    parentToggle.classList.add("active");

    const targetId = parentToggle.getAttribute("data-bs-target");
    if (targetId) {
      const targetEl = document.querySelector(targetId);
      if (targetEl) {
        targetEl.classList.add("show");
      }
    }
  },

  async renderDashboard() {
    this.setPageTitle("Gösterge Paneli");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    const productsCount = this.data?.products?.length || 0;
    const categoriesCount = this.data?.categories?.length || 0;

    contentArea.innerHTML = `
      <div class="row g-3">
        <div class="col-md-3">
          <div class="card">
            <div class="card-body">
              <h5 class="card-title">Ürünler</h5>
              <p class="display-6">${productsCount}</p>
            </div>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card">
            <div class="card-body">
              <h5 class="card-title">Kategoriler</h5>
              <p class="display-6">${categoriesCount}</p>
            </div>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card">
            <div class="card-body">
              <h5 class="card-title">Son 30 Dakika</h5>
              <p class="display-6" id="pv-last-30">-</p>
            </div>
          </div>
        </div>
        <div class="col-md-3">
          <div class="card">
            <div class="card-body">
              <h5 class="card-title" id="pv-range-title">Ziyaretçiler</h5>
              <p class="display-6" id="pv-range-count">-</p>
              <p class="text-muted small mb-0" id="pv-range-label">Bugün</p>
            </div>
          </div>
        </div>
      </div>

      <div class="card mt-3">
        <div class="card-body">
          <div class="d-flex flex-wrap gap-2 align-items-center justify-content-between">
            <h5 class="card-title mb-0">Ziyaret Aralığı</h5>
            <div class="btn-group btn-group-sm" role="group">
              <button class="btn btn-outline-primary dashboard-range-btn" data-range="today">Bugün</button>
              <button class="btn btn-outline-primary dashboard-range-btn" data-range="7d">Son 7 Gün</button>
              <button class="btn btn-outline-primary dashboard-range-btn" data-range="14d">Son 14 Gün</button>
              <button class="btn btn-outline-primary dashboard-range-btn" data-range="30d">Son 30 Gün</button>
            </div>
          </div>
          <div class="mt-3">
            <h6>Ülkelere Göre</h6>
            <div id="country-list" class="list-group list-group-flush">
              <div class="text-muted small">Plausible verisi yükleniyor...</div>
            </div>
          </div>
        </div>
      </div>
    `;

    await this.loadDashboardStats();
  },

  async loadDashboardStats() {
    const last30El = document.getElementById("pv-last-30");
    const rangeCountEl = document.getElementById("pv-range-count");
    const rangeLabelEl = document.getElementById("pv-range-label");

    const range = this.dashboardRange || "today";
    const branchId = this.data?.activeBranchId;
    const last30Since = new Date(Date.now() - 30 * 60 * 1000).toISOString();

    const last30 = await DataService.countPageviews({
      since: last30Since,
      branchId,
    });

    if (last30El) {
      last30El.textContent = last30.success ? last30.count : "-";
    }

    const rangeConfig = this.getRangeConfig(range);
    const rangeResult = await DataService.countPageviews({
      since: rangeConfig.since,
      branchId,
    });

    if (rangeCountEl) {
      rangeCountEl.textContent = rangeResult.success ? rangeResult.count : "-";
    }
    if (rangeLabelEl) {
      rangeLabelEl.textContent = rangeConfig.label;
    }

    document.querySelectorAll(".dashboard-range-btn").forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.range === this.dashboardRange
      );
    });

    await this.loadPlausibleCountries(range);
  },

  getRangeConfig(range) {
    const now = new Date();
    if (range === "today") {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      return { since: start.toISOString(), label: "Bugün" };
    }

    const days = Number(range.replace("d", "")) || 7;
    const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return { since: start.toISOString(), label: `Son ${days} Gün` };
  },

  async loadPlausibleCountries(range) {
    const list = document.getElementById("country-list");
    if (!list) return;

    const settings = this.data?.settings || {};
    if (!settings.plausibleSite || !settings.plausibleSharedLink) {
      list.innerHTML =
        '<div class="text-muted small">Plausible ayarlanmadı.</div>';
      return;
    }

    const period = range === "today" ? "day" : range;
    const params = new URLSearchParams({
      site_id: settings.plausibleSite,
      period,
      property: "visit:country",
      limit: "7",
      auth: settings.plausibleSharedLink,
    });

    try {
      const res = await fetch(
        `https://plausible.io/api/v1/stats/breakdown?${params.toString()}`
      );
      if (!res.ok) {
        list.innerHTML =
          '<div class="text-muted small">Plausible verisine ulaşılamıyor.</div>';
        return;
      }

      const data = await res.json();
      const results = data?.results || [];

      if (!results.length) {
        list.innerHTML =
          '<div class="text-muted small">Henüz ülke verisi yok.</div>';
        return;
      }

      list.innerHTML = results
        .map(
          (row) => `
            <div class="list-group-item d-flex justify-content-between align-items-center">
              <span>${row.name}</span>
              <span class="badge bg-primary rounded-pill">${row.visitors}</span>
            </div>
          `
        )
        .join("");
    } catch (err) {
      list.innerHTML =
        '<div class="text-muted small">Plausible verisine ulaşılamıyor.</div>';
    }
  },
  renderHeaderView() {
    this.setPageTitle("Üst Menü Yönetimi");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    const company = this.data?.company || { name: {}, logoText: {} };

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-body">
          <h5 class="card-title">Marka</h5>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="company-name-tr">Firma Adı (TR)</label>
              <input class="form-control" id="company-name-tr" type="text" value="${
                company.name?.tr || ""
              }" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="company-name-en">Firma Adı (EN)</label>
              <input class="form-control" id="company-name-en" type="text" value="${
                company.name?.en || ""
              }" />
            </div>
          </div>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="company-logo-tr">Logo Text (TR)</label>
              <input class="form-control" id="company-logo-tr" type="text" value="${
                company.logoText?.tr || ""
              }" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="company-logo-en">Logo Text (EN)</label>
              <input class="form-control" id="company-logo-en" type="text" value="${
                company.logoText?.en || ""
              }" />
            </div>
          </div>
          <button id="btn-save-header" class="btn btn-primary">Kaydet</button>
        </div>
      </div>
    `;
  },

  renderHeroView() {
    this.setPageTitle("Ana Görsel Bölümü");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    const hero = this.data?.hero || {};

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-body">
          <h5 class="card-title">Ana Görsel</h5>
          <div class="mb-3">
            <label class="form-label" for="hero-bg-file">Arka Plan Görseli</label>
            <input class="form-control" id="hero-bg-file" type="file" accept="image/*" />
            <input type="hidden" id="hero-bg" value="${
              hero.backgroundImage || ""
            }" />
            <div class="form-text">Select an image from your computer.</div>
            <div class="hero-image-preview-wrapper">
              <img class="hero-image-preview" src="${
                hero.backgroundImage || ""
              }" alt="Ana görsel önizleme" ${
      hero.backgroundImage ? "" : 'style="display:none"'
    } />
            </div>
          </div>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="hero-title-tr">Başlık (TR)</label>
              <input class="form-control" id="hero-title-tr" type="text" value="${
                hero.title?.tr || ""
              }" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="hero-title-en">Başlık (EN)</label>
              <input class="form-control" id="hero-title-en" type="text" value="${
                hero.title?.en || ""
              }" />
            </div>
          </div>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="hero-subtitle-tr">Alt Başlık (TR)</label>
              <input class="form-control" id="hero-subtitle-tr" type="text" value="${
                hero.subtitle?.tr || ""
              }" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="hero-subtitle-en">Alt Başlık (EN)</label>
              <input class="form-control" id="hero-subtitle-en" type="text" value="${
                hero.subtitle?.en || ""
              }" />
            </div>
          </div>
          <div class="mb-3">
            <label class="form-label" for="hero-status">Durum</label>
            <select class="form-select" id="hero-status">
              <option value="active" ${
                hero.status === "active" ? "selected" : ""
              }>Aktif</option>
              <option value="passive" ${
                hero.status === "passive" ? "selected" : ""
              }>Pasif</option>
            </select>
          </div>
          <button id="btn-save-hero" class="btn btn-primary">Kaydet</button>
        </div>
      </div>
    `;
  },

  renderFooterView() {
    this.setPageTitle("Alt Menü Yönetimi");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    const footer = this.data?.footer || { socials: [] };
    const instagram = this.getSocial(footer, "instagram");
    const facebook = this.getSocial(footer, "facebook");

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-body">
          <h5 class="card-title">Alt Menü</h5>
          <div class="form-check mb-3">
            <input class="form-check-input" type="checkbox" id="footer-active" ${
              footer.isActive ? "checked" : ""
            } />
            <label class="form-check-label" for="footer-active">Alt Menü Aktif</label>
          </div>
          <div class="mb-3">
            <label class="form-label" for="footer-brand">Marka Adı</label>
            <input class="form-control" id="footer-brand" type="text" value="${
              footer.brandName || ""
            }" />
          </div>
          <div class="mb-3">
            <label class="form-label" for="footer-review">Review Link</label>
            <input class="form-control" id="footer-review" type="text" value="${
              footer.reviewLink || ""
            }" />
          </div>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="footer-address-tr">Adres (TR)</label>
              <input class="form-control" id="footer-address-tr" type="text" value="${
                footer.address?.tr || ""
              }" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="footer-address-en">Address (EN)</label>
              <input class="form-control" id="footer-address-en" type="text" value="${
                footer.address?.en || ""
              }" />
            </div>
          </div>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="footer-copy-tr">Copyright (TR)</label>
              <input class="form-control" id="footer-copy-tr" type="text" value="${
                footer.copyright?.tr || ""
              }" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="footer-copy-en">Copyright (EN)</label>
              <input class="form-control" id="footer-copy-en" type="text" value="${
                footer.copyright?.en || ""
              }" />
            </div>
          </div>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="footer-instagram">Instagram Bağlantısı</label>
              <input class="form-control" id="footer-instagram" type="text" value="${
                instagram.url || ""
              }" />
              <div class="form-check mt-2">
                <input class="form-check-input" type="checkbox" id="footer-instagram-active" ${
                  instagram.isActive ? "checked" : ""
                } />
                <label class="form-check-label" for="footer-instagram-active">Instagram Aktif</label>
              </div>
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="footer-facebook">Facebook Bağlantısı</label>
              <input class="form-control" id="footer-facebook" type="text" value="${
                facebook.url || ""
              }" />
              <div class="form-check mt-2">
                <input class="form-check-input" type="checkbox" id="footer-facebook-active" ${
                  facebook.isActive ? "checked" : ""
                } />
                <label class="form-check-label" for="footer-facebook-active">Facebook Aktif</label>
              </div>
            </div>
          </div>
          <button id="btn-save-footer" class="btn btn-primary">Kaydet</button>
        </div>
      </div>
    `;
  },

  renderSettingsView() {
    this.setPageTitle("Ayarlar");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    const settings = this.data?.settings || {};
    const theme = this.data?.theme || { light: {}, dark: {} };
    const sections = this.data?.sections || {};
    const branches = this.data?.branches || [];
    const isDeveloper = AuthService.hasRole("developer");
    const activeBranch =
      branches.find((branch) => branch.isActive) ||
      branches.find((branch) => branch.id === this.data?.activeBranchId) ||
      branches[0];
    const activeBranchId = activeBranch ? activeBranch.id : "";
    const branchOptions = branches
      .map(
        (branch) =>
          `<option value="${branch.id}" ${
            branch.id === activeBranchId ? "selected" : ""
          }>${branch.name?.tr || branch.id}</option>`
      )
      .join("");
    const branchSection = isDeveloper
      ? `
          <h5 class="card-title mt-4">Branches</h5>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="active-branch">Aktif Şube</label>
              <select class="form-select" id="active-branch">
                ${branchOptions}
              </select>
            </div>
          </div>
          <div class="row">
            <div class="col-md-3 mb-3">
              <label class="form-label" for="branch-id">Şube ID</label>
              <input class="form-control" id="branch-id" type="text" placeholder="beykoz" />
            </div>
            <div class="col-md-3 mb-3">
              <label class="form-label" for="branch-name-tr">Ad (TR)</label>
              <input class="form-control" id="branch-name-tr" type="text" />
            </div>
            <div class="col-md-3 mb-3">
              <label class="form-label" for="branch-name-en">Ad (EN)</label>
              <input class="form-control" id="branch-name-en" type="text" />
            </div>
            <div class="col-md-2 mb-3">
              <label class="form-label" for="branch-order">Sıra</label>
              <input class="form-control" id="branch-order" type="number" min="0" />
            </div>
            <div class="col-md-1 mb-3 d-flex align-items-end">
              <button id="btn-add-branch" class="btn btn-outline-primary">Ekle</button>
            </div>
          </div>
        `
      : "";

    const palettes = this.themePalettes || [];
    const paletteCards = palettes
      .map((palette) => {
        const isActive = this.paletteMatchesTheme(palette, theme);
        const activeClass = isActive ? "is-active" : "";

        return `
          <button class="palette-card ${activeClass}" type="button" data-palette-id="${palette.id}">
            <div class="palette-name">${palette.name}</div>
            <div class="palette-sub">Light</div>
            <div class="palette-row">
              <span class="palette-swatch" style="background:${palette.light["--bg-color"]}"></span>
              <span class="palette-swatch" style="background:${palette.light["--text-color"]}"></span>
              <span class="palette-swatch" style="background:${palette.light["--card-bg"]}"></span>
              <span class="palette-swatch" style="background:${palette.light["--accent-color"]}"></span>
            </div>
            <div class="palette-sub">Dark</div>
            <div class="palette-row">
              <span class="palette-swatch" style="background:${palette.dark["--bg-color"]}"></span>
              <span class="palette-swatch" style="background:${palette.dark["--text-color"]}"></span>
              <span class="palette-swatch" style="background:${palette.dark["--card-bg"]}"></span>
              <span class="palette-swatch" style="background:${palette.dark["--accent-color"]}"></span>
            </div>
          </button>
        `;
      })
      .join("");

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-body">
          <h5 class="card-title">Genel Ayarlar</h5>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="site-title-tr">Site Başlık (TR)</label>
              <input class="form-control" id="site-title-tr" type="text" value="${
                settings.siteTitle?.tr || ""
              }" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="site-title-en">Site Başlık (EN)</label>
              <input class="form-control" id="site-title-en" type="text" value="${
                settings.siteTitle?.en || ""
              }" />
            </div>
          </div>
          <div class="row">
            <div class="col-md-4 mb-3">
              <label class="form-label" for="default-language">Varsayılan Dil</label>
              <select class="form-select" id="default-language">
                <option value="tr" ${
                  settings.defaultLanguage === "tr" ? "selected" : ""
                }>TR</option>
                <option value="en" ${
                  settings.defaultLanguage === "en" ? "selected" : ""
                }>EN</option>
              </select>
            </div>
            <div class="col-md-4 mb-3">
              <label class="form-label" for="default-theme">Varsayılan Tema</label>
              <select class="form-select" id="default-theme">
                <option value="light" ${
                  settings.defaultTheme === "light" ? "selected" : ""
                }>Light</option>
                <option value="dark" ${
                  settings.defaultTheme === "dark" ? "selected" : ""
                }>Dark</option>
                <option value="system" ${
                  settings.defaultTheme === "system" ? "selected" : ""
                }>System</option>
              </select>
            </div>
            <div class="col-md-4 mb-3">
              <label class="form-label" for="currency">Para Birimi</label>
              <input class="form-control" id="currency" type="text" value="${
                settings.currency || ""
              }" />
            </div>
          </div>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="ga-id">Google Analytics ID</label>
              <input class="form-control" id="ga-id" type="text" value="${
                settings.googleAnalyticsId || ""
              }" />
            </div>
            <div class="col-md-6 mb-3 d-flex align-items-center">
              <div class="form-check mt-4">
                <input class="form-check-input" type="checkbox" id="theme-toggle" ${
                  settings.themeToggleAllowed ? "checked" : ""
                } />
                <label class="form-check-label" for="theme-toggle">Tema Değiştirmeye İzin Ver</label>
              </div>
            </div>
          </div>
          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="plausible-site">Plausible Site Kimliği</label>
              <input class="form-control" id="plausible-site" type="text" value="${
                settings.plausibleSite || ""
              }" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="plausible-shared">Plausible Paylaşım Tokeni</label>
              <input class="form-control" id="plausible-shared" type="text" value="${
                settings.plausibleSharedLink || ""
              }" />
            </div>
          </div>

          <div class="row">
            <div class="col-md-6 mb-3">
              <label class="form-label" for="favicon-file">Favicon logo</label>
              <input class="form-control" id="favicon-file" type="file" accept="image/*" />
            </div>
            <div class="col-md-6 mb-3">
              <label class="form-label" for="favicon-url">Favicon URL</label>
              <input class="form-control" id="favicon-url" type="text" value="${
                settings.faviconUrl || ""
              }" placeholder="https://..." />
            </div>
          </div>

          <h5 class="card-title mt-4">Bakim Modu</h5>
          <div class="row">
            <div class="col-md-4 mb-3">
              <div class="form-check mt-2">
                <input class="form-check-input" type="checkbox" id="maintenance-mode" ${
                  settings.maintenanceMode ? "checked" : ""
                } />
                <label class="form-check-label" for="maintenance-mode">Siteyi bakima al</label>
              </div>
            </div>
            <div class="col-md-8 mb-3">
              <label class="form-label" for="maintenance-message">Bakim mesaji</label>
              <input class="form-control" id="maintenance-message" type="text" value="${
                settings.maintenanceMessage || ""
              }" placeholder="Bakim calismasi var. Lutfen daha sonra tekrar deneyin." />
            </div>
          </div>

          <h5 class="card-title mt-4">Sections</h5>
          <div class="row">
            <div class="col-md-4 mb-3">
              <div class="form-check">
                <input class="form-check-input" type="checkbox" id="section-header" ${
                  sections.header ? "checked" : ""
                } />
                <label class="form-check-label" for="section-header">Üst Menü</label>
              </div>
            </div>
            <div class="col-md-4 mb-3">
              <div class="form-check">
                <input class="form-check-input" type="checkbox" id="section-hero" ${
                  sections.hero ? "checked" : ""
                } />
                <label class="form-check-label" for="section-hero">Ana Görsel</label>
              </div>
            </div>
            <div class="col-md-4 mb-3">
              <div class="form-check">
                <input class="form-check-input" type="checkbox" id="section-menu" ${
                  sections.menu ? "checked" : ""
                } />
                <label class="form-check-label" for="section-menu">Menü</label>
              </div>
            </div>
          </div>

          <h5 class="card-title mt-4">Tema Renkleri</h5>
          <p class="text-muted small mb-3">Açık ve koyu temayı güncellemek için bir palet seçin.</p>
          <div class="palette-grid">
            ${paletteCards}
          </div>
          <div class="d-none">
            <input id="light-bg" type="text" value="${
              theme.light?.["--bg-color"] || ""
            }" />
            <input id="light-text" type="text" value="${
              theme.light?.["--text-color"] || ""
            }" />
            <input id="light-card" type="text" value="${
              theme.light?.["--card-bg"] || ""
            }" />
            <input id="light-accent" type="text" value="${
              theme.light?.["--accent-color"] || ""
            }" />
            <input id="dark-bg" type="text" value="${
              theme.dark?.["--bg-color"] || ""
            }" />
            <input id="dark-text" type="text" value="${
              theme.dark?.["--text-color"] || ""
            }" />
            <input id="dark-card" type="text" value="${
              theme.dark?.["--card-bg"] || ""
            }" />
            <input id="dark-accent" type="text" value="${
              theme.dark?.["--accent-color"] || ""
            }" />
          </div>

          ${branchSection}
          <button id="btn-save-settings" class="btn btn-primary mt-3">Kaydet</button>
        </div>
      </div>
    `;
  },

  paletteMatchesTheme(palette, theme) {
    if (!palette || !theme) return false;
    const keys = ["--bg-color", "--text-color", "--card-bg", "--accent-color"];
    return (
      keys.every((key) => palette.light[key] === theme.light?.[key]) &&
      keys.every((key) => palette.dark[key] === theme.dark?.[key])
    );
  },

  applyPalette(paletteId) {
    const palette = (this.themePalettes || []).find(
      (entry) => entry.id === paletteId
    );
    if (!palette) return;

    const updates = [
      ["light-bg", palette.light["--bg-color"]],
      ["light-text", palette.light["--text-color"]],
      ["light-card", palette.light["--card-bg"]],
      ["light-accent", palette.light["--accent-color"]],
      ["dark-bg", palette.dark["--bg-color"]],
      ["dark-text", palette.dark["--text-color"]],
      ["dark-card", palette.dark["--card-bg"]],
      ["dark-accent", palette.dark["--accent-color"]],
    ];

    updates.forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input) input.value = value;
    });

    document.querySelectorAll(".palette-card").forEach((card) => {
      card.classList.toggle("is-active", card.dataset.paletteId === paletteId);
    });
  },
  renderCategoriesView() {
    this.setPageTitle("Kategoriler");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="card-title mb-0">Kategoriler</h5>
            <button id="btn-add-category" class="btn btn-primary">Ekle Kategori</button>
          </div>
          <div class="table-responsive">
            <table class="table table-striped">
              <thead>
                <tr>
                  <th>Ad (TR)</th>
                  <th>Ad (EN)</th>
                  <th>İkon</th>
                  <th>Sıra</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody id="category-table-body"></tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="modal" id="category-modal" style="display:none;">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">Kategori</h5>
              <button type="button" class="btn-close modal-close" aria-label="Kapat"></button>
            </div>
            <div class="modal-body">
              <form id="category-form">
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="category-name-tr">Ad (TR)</label>
                    <input class="form-control" id="category-name-tr" type="text" />
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="category-name-en">Ad (EN)</label>
                    <input class="form-control" id="category-name-en" type="text" />
                  </div>
                </div>
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="category-icon">İkon (emoji veya metin)</label>
                    <input class="form-control" id="category-icon" type="text" />
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="category-order">Sıra</label>
                    <input class="form-control" id="category-order" type="number" min="0" />
                  </div>
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary modal-close">Kapat</button>
              <button type="button" id="btn-save-category" class="btn btn-primary">Kaydet</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.renderCategoriesTable();
  },

  renderCategoriesTable() {
    const tbody = document.getElementById("category-table-body");
    if (!tbody || !this.data || !Array.isArray(this.data.categories)) return;

    tbody.innerHTML = "";

    const categories = [...this.data.categories].sort(
      (a, b) => (a.order || 0) - (b.order || 0)
    );

    categories.forEach((c) => {
      const tr = document.createElement("tr");
      tr.className = "draggable-row";
      tr.draggable = true;
      tr.dataset.listType = "categories";
      tr.dataset.id = c.id;
      tr.innerHTML = `
        <td>${c.name?.tr || "-"}</td>
        <td>${c.name?.en || "-"}</td>
        <td>${c.icon || "-"}</td>
        <td data-col="order">${c.order ?? 0}</td>
        <td>
          <button class="btn btn-sm btn-outline-primary btn-edit-category" data-id="${
            c.id
          }">Düzenle</button>
          <button class="btn btn-sm btn-outline-danger btn-delete-category" data-id="${
            c.id
          }">Sil</button>
        </td>
      `;
      tbody.appendChild(tr);
    });
  },

  renderProductsView() {
    this.setPageTitle("Ürünler");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h5 class="card-title mb-0">Ürünler</h5>
            <button id="btn-add-product" class="btn btn-primary">Ürün Ekle</button>
          </div>
          <div class="table-responsive">
            <table class="table table-striped">
              <thead>
                <tr>
                  <th>Ad (TR)</th>
                  <th>Kategori</th>
                  <th>Fiyat</th>
                  <th>Durum</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody id="product-table-body"></tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="modal" id="product-modal" style="display:none;">
        <div class="modal-dialog modal-lg">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">Ürün</h5>
              <button type="button" class="btn-close modal-close" aria-label="Kapat"></button>
            </div>
            <div class="modal-body">
              <form id="product-form">
                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="title-tr">Ad (TR)</label>
                    <input class="form-control" id="title-tr" type="text" />
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="title-en">Ad (EN)</label>
                    <input class="form-control" id="title-en" type="text" />
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="product-category">Kategori</label>
                    <select class="form-select" id="product-category"></select>
                  </div>
                  <div class="col-md-3 mb-3">
                    <label class="form-label" for="price">Fiyat</label>
                    <input class="form-control" id="price" type="number" min="0" step="0.01" />
                  </div>
                  <div class="col-md-3 mb-3">
                    <label class="form-label" for="product-serving-unit">Porsiyon Tipi</label>
                    <select class="form-select" id="product-serving-unit">
                      <option value="portion">Porsiyon</option>
                      <option value="adet">Adet</option>
                      <option value="gram">Gram</option>
                      <option value="kg">Kilogram</option>
                      <option value="kase">Kase</option>
                      <option value="tabak">Tabak</option>
                      <option value="ml">Ml</option>
                    </select>
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-3 mb-3" id="product-serving-value-wrap" style="display:none;">
                    <label class="form-label" for="product-serving-value">Miktar</label>
                    <input class="form-control" id="product-serving-value" type="number" min="0" step="1" />
                  </div>
                  <div class="col-md-3 mb-3">
                    <label class="form-label" for="product-status">Durum</label>
                    <select class="form-select" id="product-status">
                      <option value="active">Aktif</option>
                      <option value="passive">Pasif</option>
                    </select>
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="product-image">Gorsel URL</label>
                    <input class="form-control" id="product-image" type="text" />
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="product-image-file">Gorsel Yukle</label>
                    <input class="form-control" id="product-image-file" type="file" accept="image/*" />
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="product-image-note-tr">Gorsel Notu (TR)</label>
                    <input class="form-control" id="product-image-note-tr" type="text" placeholder="Gorsel alti kisa not" />
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="product-image-note-en">Image Note (EN)</label>
                    <input class="form-control" id="product-image-note-en" type="text" placeholder="Short note under image" />
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="desc-tr">Açıklama (TR)</label>
                    <textarea class="form-control" id="desc-tr" rows="3"></textarea>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="desc-en">Açıklama (EN)</label>
                    <textarea class="form-control" id="desc-en" rows="3"></textarea>
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="long-desc-tr">Uzun Açıklama (TR)</label>
                    <textarea class="form-control" id="long-desc-tr" rows="4"></textarea>
                  </div>
                  <div class="col-md-6 mb-3">
                    <label class="form-label" for="long-desc-en">Uzun Açıklama (EN)</label>
                    <textarea class="form-control" id="long-desc-en" rows="4"></textarea>
                  </div>
                </div>

                <div class="row">
                  <div class="col-md-4 mb-3">
                    <label class="form-label" for="product-order">Sıra</label>
                    <input class="form-control" id="product-order" type="number" min="0" />
                  </div>
                  <div class="col-md-8 mb-3">
                    <label class="form-label">Etiketler</label>
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" id="tag-gluten" />
                      <label class="form-check-label" for="tag-gluten">Gluten</label>
                    </div>
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" id="tag-dairy" />
                      <label class="form-check-label" for="tag-dairy">Süt</label>
                    </div>
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" id="tag-spicy" />
                      <label class="form-check-label" for="tag-spicy">Acı</label>
                    </div>
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" id="tag-vegan" />
                      <label class="form-check-label" for="tag-vegan">Vegan</label>
                    </div>
                    <div class="form-check">
                      <input class="form-check-input" type="checkbox" id="tag-vegetarian" />
                      <label class="form-check-label" for="tag-vegetarian">Vejetaryen</label>
                    </div>
                  </div>
                </div>
              </form>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-secondary modal-close">Kapat</button>
              <button type="button" id="btn-save-product" class="btn btn-primary">Kaydet</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.renderProductsTable();
    this.populateCategorySelect();
  },

  renderProductsTable() {
    const tbody = document.getElementById("product-table-body");
    if (!tbody || !this.data || !Array.isArray(this.data.products)) return;

    tbody.innerHTML = "";

    const categories = Array.isArray(this.data.categories)
      ? [...this.data.categories]
      : [];
    categories.sort((a, b) => (a.order || 0) - (b.order || 0));

    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const grouped = new Map();

    this.data.products.forEach((p) => {
      const key = categoryMap.has(p.categoryId)
        ? p.categoryId
        : "__uncategorized__";
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(p);
    });

    const renderGroup = (label, products) => {
      if (!products || !products.length) return;

      products.sort((a, b) => (a.order || 0) - (b.order || 0));

      const header = document.createElement("tr");
      header.className = "table-light";
      header.innerHTML = `<td colspan="5"><strong>${label}</strong></td>`;
      tbody.appendChild(header);

      products.forEach((p) => {
        const tr = document.createElement("tr");
        tr.className = "draggable-row";
        tr.draggable = true;
        tr.dataset.listType = "products";
        tr.dataset.id = p.id;
        tr.dataset.categoryId = p.categoryId || "";
        tr.innerHTML = `
          <td>${p.name?.tr || "-"}</td>
          <td>${this.getCategoryName(p.categoryId)}</td>
          <td>${p.price ?? "-"}</td>
          <td>${p.status || "-"}</td>
          <td>
            <button class="btn btn-sm btn-outline-primary btn-edit" data-id="${
              p.id
            }">Düzenle</button>
            <button class="btn btn-sm btn-outline-danger btn-delete" data-id="${
              p.id
            }">Sil</button>
          </td>
        `;
        tbody.appendChild(tr);
      });
    };

    categories.forEach((category) => {
      const label = category.name?.tr || category.id;
      renderGroup(label, grouped.get(category.id));
    });

    renderGroup("Kategorisiz", grouped.get("__uncategorized__"));
  },

  async persistDragOrder(type) {
    if (type === "categories") {
      await this.persistCategoryOrder();
    }
    if (type === "products") {
      await this.persistProductOrder();
    }
  },

  async persistCategoryOrder() {
    const tbody = document.getElementById("category-table-body");
    if (!tbody) return;

    const rows = Array.from(tbody.querySelectorAll("tr.draggable-row"));
    const updates = [];

    rows.forEach((row, index) => {
      const id = row.dataset.id;
      const order = index + 1;
      const category = this.data.categories.find((c) => c.id === id);
      if (!category) return;

      if (category.order !== order) {
        category.order = order;
        updates.push(DataService.upsertCategory(category));
      }

      const orderCell = row.querySelector('[data-col="order"]');
      if (orderCell) orderCell.textContent = String(order);
    });

    if (updates.length) {
      await Promise.all(updates);
      await AuthService.logAction("category_reorder", "drag");
      await DataService.refreshFromSupabase();
      this.data = DataService.data;
    }
  },

  async persistProductOrder() {
    const tbody = document.getElementById("product-table-body");
    if (!tbody) return;

    const rows = Array.from(tbody.querySelectorAll("tr.draggable-row"));
    const counters = {};
    const updates = [];

    rows.forEach((row) => {
      const id = row.dataset.id;
      const categoryId = row.dataset.categoryId || "";
      const product = this.data.products.find((p) => p.id === id);
      if (!product) return;

      counters[categoryId] = (counters[categoryId] || 0) + 1;
      const order = counters[categoryId];

      if (product.order !== order) {
        product.order = order;
        updates.push(DataService.upsertProduct(product));
      }
    });

    if (updates.length) {
      await Promise.all(updates);
      await AuthService.logAction("product_reorder", "drag");
      await DataService.refreshFromSupabase();
      this.data = DataService.data;
    }
  },

  populateCategorySelect() {
    const select = document.getElementById("product-category");
    if (!select || !Array.isArray(this.data.categories)) return;

    select.innerHTML = "";
    this.data.categories.forEach((c) => {
      const option = document.createElement("option");
      option.value = c.id;
      option.textContent = c.name?.tr || c.id;
      select.appendChild(option);
    });
  },

  getCategoryName(categoryId) {
    const category = this.data?.categories?.find((c) => c.id === categoryId);
    return category ? category.name?.tr || category.id : categoryId || "-";
  },

  getSocial(footer, platform) {
    const socials = Array.isArray(footer?.socials) ? footer.socials : [];
    return (
      socials.find((s) => s.platform === platform) || {
        platform,
        url: "",
        isActive: false,
      }
    );
  },
  openProductModal(id) {
    this.editingProductId = id || null;
    const modal = document.getElementById("product-modal");
    const form = document.getElementById("product-form");
    if (form) form.reset();

    this.populateCategorySelect();
    const unitEl = document.getElementById("product-serving-unit");
    if (unitEl) unitEl.value = "portion";

    if (id) {
      const product = this.data.products.find((p) => p.id == id);
      if (product) {
        document.getElementById("title-tr").value = product.name?.tr || "";
        document.getElementById("title-en").value = product.name?.en || "";
        document.getElementById("price").value = product.price ?? "";
        document.getElementById("product-category").value = product.categoryId;
        document.getElementById("product-status").value =
          product.status || "active";
        document.getElementById("product-serving-unit").value =
          product.servingUnit || "portion";
        document.getElementById("product-serving-value").value =
          product.servingValue ?? "";
        document.getElementById("product-image").value = product.image || "";
        const note = product.imageNote;
        const noteTr =
          typeof note === "object" && note ? note.tr || "" : note || "";
        const noteEn = typeof note === "object" && note ? note.en || "" : "";
        document.getElementById("product-image-note-tr").value = noteTr;
        document.getElementById("product-image-note-en").value = noteEn;
        document.getElementById("desc-tr").value =
          product.description?.tr || "";
        document.getElementById("desc-en").value =
          product.description?.en || "";
        document.getElementById("long-desc-tr").value =
          product.longDescription?.tr || "";
        document.getElementById("long-desc-en").value =
          product.longDescription?.en || "";
        document.getElementById("product-order").value = product.order ?? 0;

        const tags = product.tags || {};
        document.getElementById("tag-gluten").checked = !!tags.gluten;
        document.getElementById("tag-dairy").checked = !!tags.dairy;
        document.getElementById("tag-spicy").checked = !!tags.spicy;
        document.getElementById("tag-vegan").checked = !!tags.vegan;
        document.getElementById("tag-vegetarian").checked = !!tags.vegetarian;
      }
    }

    if (modal) modal.style.display = "block";
    this.updateServingValueVisibility();
  },

  updateServingValueVisibility() {
    const unitEl = document.getElementById("product-serving-unit");
    const valueWrap = document.getElementById("product-serving-value-wrap");
    const valueInput = document.getElementById("product-serving-value");
    if (!unitEl || !valueWrap || !valueInput) return;

    const unit = unitEl.value;
    const needsValue = unit === "gram" || unit === "kg" || unit === "ml";
    valueWrap.style.display = needsValue ? "block" : "none";
    if (!needsValue) valueInput.value = "";
  },

  openCategoryModal(id) {
    this.editingCategoryId = id || null;
    const modal = document.getElementById("category-modal");
    const form = document.getElementById("category-form");
    if (form) form.reset();

    if (id) {
      const category = this.data.categories.find((c) => c.id == id);
      if (category) {
        document.getElementById("category-name-tr").value =
          category.name?.tr || "";
        document.getElementById("category-name-en").value =
          category.name?.en || "";
        document.getElementById("category-icon").value = category.icon || "";
        document.getElementById("category-order").value = category.order ?? 0;
      }
    }

    if (modal) modal.style.display = "block";
  },

  closeModal() {
    const productModal = document.getElementById("product-modal");
    const categoryModal = document.getElementById("category-modal");
    if (productModal) productModal.style.display = "none";
    if (categoryModal) categoryModal.style.display = "none";
  },

  async saveProduct() {
    const nameTr = document.getElementById("title-tr").value.trim();
    const nameEn = document.getElementById("title-en").value.trim();
    const price = document.getElementById("price").value.trim();
    const categoryId = document.getElementById("product-category").value;
    const status = document.getElementById("product-status").value;
    const servingUnit = document.getElementById("product-serving-unit").value;
    const servingValueRaw = document.getElementById("product-serving-value").value;
    const servingValue = servingValueRaw ? Number(servingValueRaw) : null;
    const imageUrl = document.getElementById("product-image").value.trim();
    const imageFile = document.getElementById("product-image-file").files[0];
    const imageNoteTr = document
      .getElementById("product-image-note-tr")
      .value.trim();
    const imageNoteEn = document
      .getElementById("product-image-note-en")
      .value.trim();
    const descTr = document.getElementById("desc-tr").value.trim();
    const descEn = document.getElementById("desc-en").value.trim();
    const longTr = document.getElementById("long-desc-tr").value.trim();
    const longEn = document.getElementById("long-desc-en").value.trim();
    const order = Number(document.getElementById("product-order").value || 0);

    if (!nameTr || !price || !categoryId) {
      alert("Gerekli alanlar eksik.");
      return;
    }

    if (
      (servingUnit === "gram" ||
        servingUnit === "kg" ||
        servingUnit === "ml") &&
      !servingValue
    ) {
      alert("Gram, kilogram veya ml icin miktar girin.");
      return;
    }

    let image = imageUrl;
    if (imageFile) {
      const upload = await DataService.uploadImage(imageFile, "products");
      if (!upload.success) {
        alert(upload.message || "Görsel yükleme başarısız.");
        return;
      }
      image = upload.publicUrl;
    }

    const existing = this.data.products.find(
      (x) => x.id == this.editingProductId
    );

    const existingNote = existing?.imageNote;
    const normalizedExistingNote =
      typeof existingNote === "string"
        ? { tr: existingNote, en: "" }
        : existingNote;
    const imageNote =
      imageNoteTr || imageNoteEn
        ? { tr: imageNoteTr, en: imageNoteEn }
        : null;

    const product = {
      id: existing?.id || `p_${Date.now()}`,
      categoryId,
      price: Number(price),
      servingUnit,
      servingValue,
      name: { tr: nameTr, en: nameEn || nameTr },
      description: { tr: descTr, en: descEn || descTr },
      longDescription: { tr: longTr, en: longEn || longTr },
      tags: {
        gluten: document.getElementById("tag-gluten").checked,
        dairy: document.getElementById("tag-dairy").checked,
        spicy: document.getElementById("tag-spicy").checked,
        vegan: document.getElementById("tag-vegan").checked,
        vegetarian: document.getElementById("tag-vegetarian").checked,
      },
      image: image || existing?.image || "",
      imageNote: imageNote || normalizedExistingNote || null,
      status,
      order,
    };

    const result = await DataService.upsertProduct(product);
    if (!result.success) {
      alert(result.message || "Kaydetme başarısız.");
      return;
    }

    await AuthService.logAction(
      "product_save",
      `${product.id} (${product.name?.tr || "unnamed"})`
    );
    await DataService.refreshFromSupabase();
    this.data = DataService.data;
    this.renderProductsTable();
    this.closeModal();
  },

  async deleteProduct(id) {
    const result = await DataService.deleteProduct(id);
    if (!result.success) {
      alert(result.message || "Silme başarısız.");
      return;
    }

    await AuthService.logAction("product_delete", id);
    await DataService.refreshFromSupabase();
    this.data = DataService.data;
    this.renderProductsTable();
  },

  async saveCategory() {
    const nameTr = document.getElementById("category-name-tr").value.trim();
    const nameEn = document.getElementById("category-name-en").value.trim();
    const icon = document.getElementById("category-icon").value.trim();
    const order = Number(document.getElementById("category-order").value || 0);

    if (!nameTr) {
      alert("Gerekli alanlar eksik.");
      return;
    }

    const existing = this.data.categories.find(
      (x) => x.id == this.editingCategoryId
    );
    const id = existing?.id || nameTr.toLowerCase().replace(/\s+/g, "-");

    const category = {
      id,
      name: { tr: nameTr, en: nameEn || nameTr },
      icon,
      order,
    };

    const result = await DataService.upsertCategory(category);
    if (!result.success) {
      alert(result.message || "Kaydetme başarısız.");
      return;
    }

    await AuthService.logAction(
      "category_save",
      `${category.id} (${category.name?.tr || "unnamed"})`
    );
    await DataService.refreshFromSupabase();
    this.data = DataService.data;
    this.renderCategoriesTable();
    this.populateCategorySelect();
    this.closeModal();
  },

  async deleteCategory(id) {
    const result = await DataService.deleteCategory(id);
    if (!result.success) {
      alert(result.message || "Silme başarısız.");
      return;
    }

    await AuthService.logAction("category_delete", id);
    await DataService.refreshFromSupabase();
    this.data = DataService.data;
    this.renderCategoriesTable();
    this.closeModal();
  },

  async saveHeader() {
    const nameTr = document.getElementById("company-name-tr").value.trim();
    const nameEn = document.getElementById("company-name-en").value.trim();
    const logoTr = document.getElementById("company-logo-tr").value.trim();
    const logoEn = document.getElementById("company-logo-en").value.trim();

    this.data.company = {
      name: { tr: nameTr, en: nameEn || nameTr },
      logoText: { tr: logoTr || nameTr, en: logoEn || nameEn || nameTr },
    };

    await AuthService.logAction("header_save", "company");
    await this.saveConfig();
  },

  async saveHero() {
    const bgInput = document.getElementById("hero-bg");
    const fileInput = document.getElementById("hero-bg-file");
    let backgroundImage = bgInput ? bgInput.value.trim() : "";

    if (fileInput && fileInput.files && fileInput.files[0]) {
      const upload = await DataService.uploadImage(fileInput.files[0], "hero");
      if (!upload.success) {
        alert(upload.message || "Ana görsel yüklenemedi.");
        return;
      }
      backgroundImage = upload.publicUrl;
      if (bgInput) bgInput.value = backgroundImage;
    }

    this.data.hero = {
      backgroundImage,
      title: {
        tr: document.getElementById("hero-title-tr").value.trim(),
        en: document.getElementById("hero-title-en").value.trim(),
      },
      subtitle: {
        tr: document.getElementById("hero-subtitle-tr").value.trim(),
        en: document.getElementById("hero-subtitle-en").value.trim(),
      },
      status: document.getElementById("hero-status").value,
    };

    await AuthService.logAction("hero_save", "hero");
    await this.saveConfig();
  },

  async saveFooter() {
    const socials = [
      {
        platform: "instagram",
        url: document.getElementById("footer-instagram").value.trim(),
        isActive: document.getElementById("footer-instagram-active").checked,
      },
      {
        platform: "facebook",
        url: document.getElementById("footer-facebook").value.trim(),
        isActive: document.getElementById("footer-facebook-active").checked,
      },
    ];

    this.data.footer = {
      isActive: document.getElementById("footer-active").checked,
      brandName: document.getElementById("footer-brand").value.trim(),
      socials,
      reviewLink: document.getElementById("footer-review").value.trim(),
      address: {
        tr: document.getElementById("footer-address-tr").value.trim(),
        en: document.getElementById("footer-address-en").value.trim(),
      },
      copyright: {
        tr: document.getElementById("footer-copy-tr").value.trim(),
        en: document.getElementById("footer-copy-en").value.trim(),
      },
    };

    await AuthService.logAction("footer_save", "footer");
    await this.saveConfig();
  },

  async saveSettings() {
    const faviconInput = document.getElementById("favicon-url");
    const faviconFile = document.getElementById("favicon-file")?.files?.[0];
    let faviconUrl = faviconInput ? faviconInput.value.trim() : "";

    if (faviconFile) {
      const upload = await DataService.uploadImage(faviconFile, "branding");
      if (!upload.success) {
        alert(upload.message || "Favicon yukleme basarisiz.");
        return;
      }
      faviconUrl = upload.publicUrl;
      if (faviconInput) faviconInput.value = faviconUrl;
    }

    this.data.settings = {
      siteTitle: {
        tr: document.getElementById("site-title-tr").value.trim(),
        en: document.getElementById("site-title-en").value.trim(),
      },
      defaultLanguage: document.getElementById("default-language").value,
      defaultTheme: document.getElementById("default-theme").value,
      currency: document.getElementById("currency").value.trim(),
      themeToggleAllowed: document.getElementById("theme-toggle").checked,
      googleAnalyticsId: document.getElementById("ga-id").value.trim(),
      plausibleSite: document.getElementById("plausible-site").value.trim(),
      plausibleSharedLink: document
        .getElementById("plausible-shared")
        .value.trim(),
      maintenanceMode: document.getElementById("maintenance-mode").checked,
      maintenanceMessage: document
        .getElementById("maintenance-message")
        .value.trim(),
      faviconUrl,
    };

    this.data.sections = {
      header: document.getElementById("section-header").checked,
      hero: document.getElementById("section-hero").checked,
      menu: document.getElementById("section-menu").checked,
    };

    this.data.theme = {
      light: {
        "--bg-color": document.getElementById("light-bg").value.trim(),
        "--text-color": document.getElementById("light-text").value.trim(),
        "--card-bg": document.getElementById("light-card").value.trim(),
        "--accent-color": document.getElementById("light-accent").value.trim(),
      },
      dark: {
        "--bg-color": document.getElementById("dark-bg").value.trim(),
        "--text-color": document.getElementById("dark-text").value.trim(),
        "--card-bg": document.getElementById("dark-card").value.trim(),
        "--accent-color": document.getElementById("dark-accent").value.trim(),
      },
    };

    if (AuthService.hasRole("developer")) {
      const activeBranchSelect = document.getElementById("active-branch");
      if (activeBranchSelect && activeBranchSelect.value) {
        localStorage.setItem("gourmet_branch", activeBranchSelect.value);
        this.data.activeBranchId = activeBranchSelect.value;
        const branchResult = await DataService.setActiveBranch(
          activeBranchSelect.value
        );
        if (!branchResult.success) {
          alert(branchResult.message || "Aktif şube güncellenemedi.");
          return;
        }
        await AuthService.logAction(
          "branch_activate",
          activeBranchSelect.value
        );
      }
    }

    await AuthService.logAction("settings_save", "settings");
    await this.saveConfig();
  },

  async addBranch() {
    if (!AuthService.hasRole("developer")) return;

    const id = document.getElementById("branch-id")?.value.trim();
    const nameTr = document.getElementById("branch-name-tr")?.value.trim();
    const nameEn = document.getElementById("branch-name-en")?.value.trim();
    const order = Number(document.getElementById("branch-order")?.value || 0);

    if (!id || !nameTr) {
      alert("Şube ID and Ad (TR) are required.");
      return;
    }

    const result = await DataService.upsertBranch({
      id,
      name: { tr: nameTr, en: nameEn || nameTr },
      order,
      isActive: false,
    });

    if (!result.success) {
      alert(result.message || "Şube eklenemedi.");
      return;
    }

    await AuthService.logAction("branch_add", id);
    await DataService.refreshFromSupabase();
    this.data = DataService.data;
    this.renderSettingsView();
  },

  async saveConfig() {
    const result = await DataService.saveSiteConfig({
      settings: this.data.settings,
      theme: this.data.theme,
      translations: this.data.translations,
      sections: this.data.sections,
      footer: this.data.footer,
      company: this.data.company,
      hero: this.data.hero,
    });

    if (!result.success) {
      alert(result.message || "Kaydetme başarısız.");
      return;
    }

    await DataService.refreshFromSupabase();
    this.data = DataService.data;
    alert("Kaydetd successfully.");
  },

  async updateUserRole(id) {
    if (!id) return;

    const select = document.getElementById(`role-${id}`);
    if (!select) return;
    const role = select.value;

    if (role !== "admin" && role !== "productmanager") {
      alert("Geçersiz rol seçimi.");
      return;
    }

    const result = await DataService.updateProfileRole(id, role);
    if (!result.success) {
      alert(result.message || "Rol güncellenemedi.");
      return;
    }

    await AuthService.logAction("user_role_update", `${id} (${role})`);
  },

  async renderUsersView() {
    this.setPageTitle("Kullanıcılar");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-body">
          <h5 class="card-title">Kullanıcılar</h5>
          <div class="table-responsive">
            <table class="table table-striped">
              <thead>
                <tr>
                  <th>Kullanıcı Adı</th>
                  <th>Görünen Ad</th>
                  <th>Rol</th>
                  <th>İşlemler</th>
                </tr>
              </thead>
              <tbody id="users-table-body"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const result = await DataService.fetchProfiles();
    if (!result.success) {
      alert(result.message || "Kullanıcılar yüklenemedi.");
      return;
    }

    this.renderUsersTable(result.data);
  },

  renderUsersTable(profiles) {
    const tbody = document.getElementById("users-table-body");
    if (!tbody) return;

    tbody.innerHTML = "";
    profiles.forEach((profile) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${profile.username || "-"}</td>
        <td>${profile.display_name || "-"}</td>
        <td>
          ${
            profile.role === "developer"
              ? "developer"
              : `<select class="form-select form-select-sm" id="role-${
                  profile.id
                }">
                   <option value="admin" ${
                     profile.role === "admin" ? "selected" : ""
                   }>admin</option>
                   <option value="productmanager" ${
                     profile.role === "productmanager" ? "selected" : ""
                   }>productmanager</option>
                 </select>`
          }
        </td>
        <td>
          ${
            profile.role === "developer"
              ? "-"
              : `<button class="btn btn-sm btn-outline-primary btn-save-user-role" data-id="${profile.id}">Kaydet</button>`
          }
        </td>
      `;
      tbody.appendChild(tr);
    });
  },

  async renderLogsView() {
    this.setPageTitle("Loglar");

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    contentArea.innerHTML = `
      <div class="card">
        <div class="card-body">
          <h5 class="card-title">Loglar</h5>
          <div class="table-responsive">
            <table class="table table-striped">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Kullanıcı</th>
                  <th>Rol</th>
                  <th>Action</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody id="logs-table-body"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    const result = await DataService.fetchLogs();
    if (!result.success) {
      alert(result.message || "Loglar yüklenemedi.");
      return;
    }

    const tbody = document.getElementById("logs-table-body");
    if (!tbody) return;

    tbody.innerHTML = "";
    result.data.forEach((log) => {
      const tr = document.createElement("tr");
      const time = document.createElement("td");
      const user = document.createElement("td");
      const role = document.createElement("td");
      const action = document.createElement("td");
      const detail = document.createElement("td");

      time.textContent = log.timestamp || "-";
      user.textContent = log.username || "-";
      role.textContent = log.role || "-";
      action.textContent = log.action || "-";
      detail.textContent = log.detail || "-";

      tr.appendChild(time);
      tr.appendChild(user);
      tr.appendChild(role);
      tr.appendChild(action);
      tr.appendChild(detail);
      tbody.appendChild(tr);
    });
  },

  renderAccessDenied(view) {
    this.setPageTitle(view);

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    contentArea.innerHTML = `
      <div class="alert alert-warning">
        Access denied for "${view}".
      </div>
    `;
  },

  renderPlaceholder(view) {
    this.setPageTitle(view);

    const contentArea = document.getElementById("content-area");
    if (!contentArea) return;

    contentArea.innerHTML = `
      <div class="alert alert-info">
        View "${view}" is not configured yet.
      </div>
    `;
  },
};

document.addEventListener("DOMContentLoaded", () => {
  Admin.init();
});


