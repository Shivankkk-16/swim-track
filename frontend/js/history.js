/**
 * Session History Page Logic (All / Daily / Weekly / Monthly + Style/Pool Filters)
 */
(function () {
  "use strict";

  const {
    getToken,
    apiRequest,
    showAlert,
    hideAlert,
    escapeHtml,
    formatNumber,
    formatDuration,
    styleBadgeClass,
  } = window.SwimTrackAPI;

  let activeFilter = "all";
  let fetchedSessions = [];

  function applyLocalFilters() {
    const styleVal = document.getElementById("styleFilter").value;
    const poolQuery = document.getElementById("poolSearch").value.trim().toLowerCase();

    const filtered = fetchedSessions.filter((s) => {
      if (styleVal && s.swimmingStyle !== styleVal) return false;
      if (poolQuery && !s.poolName.toLowerCase().includes(poolQuery)) return false;
      return true;
    });

    const totalDistance = filtered.reduce((acc, s) => acc + s.distanceMeters, 0);
    const totalDuration = filtered.reduce((acc, s) => acc + s.durationMinutes, 0);
    const avgSpeed = totalDuration > 0 ? totalDistance / totalDuration : 0;

    document.getElementById("histCount").textContent = formatNumber(filtered.length);
    document.getElementById("histDistance").textContent = `${formatNumber(totalDistance)} m`;
    document.getElementById("histDuration").textContent = `${formatNumber(totalDuration)} min`;
    document.getElementById("histDurationFormatted").textContent = formatDuration(totalDuration);
    document.getElementById("histAvgSpeed").textContent = `${avgSpeed.toFixed(1)} m/min`;

    const tbody = document.getElementById("historyTableBody");
    if (!filtered.length) {
      tbody.innerHTML = `
        <tr>
          <td colspan="9" class="text-center text-muted py-4">
            No swimming sessions match this filter.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered
      .map(
        (s) => `
        <tr>
          <td class="text-nowrap">${escapeHtml(s.sessionDate)}</td>
          <td class="fw-medium">${escapeHtml(s.poolName)}</td>
          <td><span class="badge ${styleBadgeClass(s.swimmingStyle)} rounded-pill px-2 py-1">${escapeHtml(s.swimmingStyle)}</span></td>
          <td>${formatNumber(s.distanceMeters)} m</td>
          <td>${s.durationMinutes} min</td>
          <td>${s.laps}</td>
          <td class="text-nowrap">${Number(s.speedMetersPerMin).toFixed(1)} m/min</td>
          <td class="small text-muted" style="max-width: 220px;">${s.notes ? escapeHtml(s.notes) : "-"}</td>
          <td class="text-nowrap">
            <a href="swimming.html?edit=${s.id}" class="btn btn-sm btn-outline-navy me-1" title="Edit">
              <i class="bi bi-pencil"></i>
            </a>
            <button type="button" class="btn btn-sm btn-outline-danger delete-history-btn" data-id="${s.id}" title="Delete">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      `
      )
      .join("");
  }

  async function loadHistory() {
    if (!getToken()) return;
    try {
      fetchedSessions = (await apiRequest(`/api/sessions?filter=${encodeURIComponent(activeFilter)}`)) || [];
      applyLocalFilters();
    } catch (err) {
      showAlert("pageAlert", err.message || "Unable to load swimming history.");
    }
  }

  function setupEvents() {
    const filterGroup = document.getElementById("historyFilterGroup");
    if (filterGroup) {
      filterGroup.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-filter]");
        if (!btn) return;
        activeFilter = btn.dataset.filter;

        filterGroup.querySelectorAll("button[data-filter]").forEach((b) => {
          const isCurrent = b === btn;
          b.classList.toggle("active", isCurrent);
          b.classList.toggle("btn-navy", isCurrent);
          b.classList.toggle("btn-outline-navy", !isCurrent);
        });

        hideAlert("pageAlert");
        loadHistory();
      });
    }

    document.getElementById("styleFilter").addEventListener("change", applyLocalFilters);
    document.getElementById("poolSearch").addEventListener("input", applyLocalFilters);

    document.getElementById("historyTableBody").addEventListener("click", async (e) => {
      const delBtn = e.target.closest(".delete-history-btn");
      if (!delBtn) return;
      const id = Number(delBtn.dataset.id);
      if (!window.confirm("Delete this swimming session?")) return;
      hideAlert("pageAlert");
      try {
        await apiRequest(`/api/sessions/${id}`, { method: "DELETE" });
        await loadHistory();
        showAlert("pageAlert", "Swimming session deleted.", "success");
      } catch (err) {
        showAlert("pageAlert", err.message || "Unable to delete session.");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupEvents();
    loadHistory();
  });
})();
