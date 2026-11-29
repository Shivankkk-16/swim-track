/**
 * Authenticated Shell Layout (Sidebar, Topbar, Auth Guard, Logout)
 */
(function () {
  "use strict";

  const {
    getToken,
    getUser,
    setAuth,
    clearAuth,
    apiRequest,
    escapeHtml,
  } = window.SwimTrackAPI;

  const NAV_ITEMS = [
    { href: "dashboard.html", label: "Dashboard", icon: "bi-speedometer2" },
    { href: "swimming.html", label: "Swimming Log", icon: "bi-water" },
    { href: "history.html", label: "Session History", icon: "bi-clock-history" },
    { href: "weight.html", label: "Body Weight", icon: "bi-heart-pulse" },
    { href: "goals.html", label: "Personal Goals", icon: "bi-trophy" },
    { href: "checklist.html", label: "Swim Checklist", icon: "bi-check2-square" },
    { href: "profile.html", label: "My Profile", icon: "bi-person-circle" },
    { href: "knowledge.html", label: "Swimming Guide", icon: "bi-book" },
  ];

  function currentPageName() {
    const parts = window.location.pathname.split("/");
    return parts[parts.length - 1] || "dashboard.html";
  }

  function renderLayout() {
    const sidebarContainer = document.getElementById("sidebarContainer");
    const topbarContainer = document.getElementById("topbarContainer");
    const activePage = currentPageName();
    const user = getUser();

    if (sidebarContainer) {
      const linksHtml = NAV_ITEMS.map((item) => {
        const isActive = activePage === item.href ? "active" : "";
        return `
          <a href="${item.href}" class="sidebar-link ${isActive}">
            <i class="bi ${item.icon}"></i>
            <span>${item.label}</span>
          </a>
        `;
      }).join("");

      sidebarContainer.innerHTML = `
        <div id="sidebarBackdrop" class="sidebar-backdrop"></div>
        <aside id="appSidebar" class="sidebar">
          <div class="sidebar-header">
            <a href="dashboard.html" class="brand-mark">
              <span class="brand-icon"><i class="bi bi-water"></i></span>
              <span>SwimTrack</span>
            </a>
          </div>
          <nav class="sidebar-nav">
            ${linksHtml}
          </nav>
          <div class="sidebar-footer">
            <div class="px-2 pb-2 small text-white-50 text-truncate" id="sidebarUserLabel">
              ${user ? escapeHtml(user.fullName) : "Swimmer"}
            </div>
            <button type="button" id="logoutBtn" class="btn btn-sm btn-outline-light w-100 d-flex align-items-center justify-content-center gap-2">
              <i class="bi bi-box-arrow-right"></i>
              <span>Logout</span>
            </button>
          </div>
        </aside>
      `;
    }

    if (topbarContainer) {
      const title = topbarContainer.dataset.title || "SwimTrack";
      const displayName = user ? escapeHtml(user.fullName) : "Swimmer";
      const displayUsername = user ? `@${escapeHtml(user.username)}` : "";

      topbarContainer.innerHTML = `
        <header class="topbar">
          <div class="d-flex align-items-center gap-3">
            <button type="button" id="sidebarToggleBtn" class="btn btn-sm btn-outline-navy d-lg-none" aria-label="Toggle navigation">
              <i class="bi bi-list fs-5"></i>
            </button>
            <h5 class="mb-0 fw-bold" style="color: var(--navy-900);">${escapeHtml(title)}</h5>
          </div>
          <div class="d-flex align-items-center gap-3">
            <a href="profile.html" class="d-flex align-items-center gap-2 text-decoration-none">
              <span class="badge badge-aqua rounded-pill px-3 py-2">
                <i class="bi bi-person-fill me-1"></i>
                <span id="topbarUserName">${displayName}</span>
                ${displayUsername ? `<span class="opacity-75 ms-1 d-none d-sm-inline">${displayUsername}</span>` : ""}
              </span>
            </a>
          </div>
        </header>
      `;
    }

    const sidebar = document.getElementById("appSidebar");
    const backdrop = document.getElementById("sidebarBackdrop");
    const toggleBtn = document.getElementById("sidebarToggleBtn");

    function closeSidebar() {
      if (sidebar) sidebar.classList.remove("open");
      if (backdrop) backdrop.classList.remove("show");
    }

    if (toggleBtn && sidebar && backdrop) {
      toggleBtn.addEventListener("click", () => {
        sidebar.classList.toggle("open");
        backdrop.classList.toggle("show");
      });
      backdrop.addEventListener("click", closeSidebar);
    }

    const logoutBtn = document.getElementById("logoutBtn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        try {
          await apiRequest("/api/auth/logout", { method: "POST", skipAuthRedirect: true });
        } catch (_err) {
          // Ignore errors during logout and clear local session anyway
        } finally {
          clearAuth();
          window.location.href = "login.html";
        }
      });
    }
  }

  async function verifySession() {
    if (!getToken()) {
      window.location.href = "login.html";
      return;
    }

    renderLayout();

    try {
      const me = await apiRequest("/api/auth/me");
      setAuth(me);
      const topbarName = document.getElementById("topbarUserName");
      const sidebarLabel = document.getElementById("sidebarUserLabel");
      if (topbarName) topbarName.textContent = me.fullName;
      if (sidebarLabel) sidebarLabel.textContent = me.fullName;
    } catch (_err) {
      // 401 handled inside apiRequest
    }
  }

  window.SwimTrackLayout = {
    refreshUserDisplay(fullName) {
      const topbarName = document.getElementById("topbarUserName");
      const sidebarLabel = document.getElementById("sidebarUserLabel");
      if (topbarName) topbarName.textContent = fullName;
      if (sidebarLabel) sidebarLabel.textContent = fullName;
    },
  };

  document.addEventListener("DOMContentLoaded", verifySession);
})();
