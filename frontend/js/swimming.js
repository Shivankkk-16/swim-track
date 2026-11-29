/**
 * Swimming Activity Tracker (CRUD + Summary Metrics)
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
    todayIso,
    styleBadgeClass,
  } = window.SwimTrackAPI;

  let sessionsCache = [];

  function resetForm() {
    document.getElementById("editingSessionId").value = "";
    document.getElementById("sessionDate").value = todayIso();
    document.getElementById("poolName").value = "";
    document.getElementById("durationMinutes").value = "";
    document.getElementById("distanceMeters").value = "";
    document.getElementById("swimmingStyle").value = "Freestyle";
    document.getElementById("laps").value = "";
    document.getElementById("notes").value = "";
    document.getElementById("sessionFormTitle").textContent = "Add Swimming Session";
    document.getElementById("saveSessionBtn").innerHTML = '<i class="bi bi-save me-1"></i> Save Activity';
    document.getElementById("cancelEditBtn").classList.add("d-none");
  }

  function startEdit(session) {
    document.getElementById("editingSessionId").value = String(session.id);
    document.getElementById("sessionDate").value = session.sessionDate;
    document.getElementById("poolName").value = session.poolName;
    document.getElementById("durationMinutes").value = session.durationMinutes;
    document.getElementById("distanceMeters").value = session.distanceMeters;
    document.getElementById("swimmingStyle").value = session.swimmingStyle;
    document.getElementById("laps").value = session.laps;
    document.getElementById("notes").value = session.notes || "";
    document.getElementById("sessionFormTitle").textContent = "Edit Swimming Session";
    document.getElementById("saveSessionBtn").innerHTML = '<i class="bi bi-check-lg me-1"></i> Update Activity';
    document.getElementById("cancelEditBtn").classList.remove("d-none");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderSummary(summary) {
    document.getElementById("sumTotalDistance").textContent = `${formatNumber(summary.totalDistanceMeters)} m`;
    document.getElementById("sumTotalSessions").textContent = formatNumber(summary.totalSessions);
    document.getElementById("sumTotalTime").textContent = `${formatNumber(summary.totalDurationMinutes)} min`;
    document.getElementById("sumTotalTimeFormatted").textContent = formatDuration(summary.totalDurationMinutes);
    document.getElementById("sumAvgSpeed").textContent = `${Number(summary.averageSpeedMetersPerMin).toFixed(1)} m/min`;
    document.getElementById("sumAvgSpeedKmh").textContent = Number(summary.averageSpeedKmPerHour).toFixed(2);
    document.getElementById("sumWeeklyDistance").textContent = `${formatNumber(summary.weeklyDistanceMeters)} m`;
    document.getElementById("sumMonthlyDistance").textContent = `${formatNumber(summary.monthlyDistanceMeters)} m`;
  }

  function renderSessionsTable(sessions) {
    const tbody = document.getElementById("sessionsTableBody");
    if (!tbody) return;

    if (!sessions || sessions.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center text-muted py-4">
            No swimming sessions found. Add your first session using the form!
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = sessions
      .map(
        (s) => `
        <tr>
          <td class="text-nowrap">${escapeHtml(s.sessionDate)}</td>
          <td>
            <div class="fw-medium">${escapeHtml(s.poolName)}</div>
            ${s.notes ? `<div class="small text-muted text-truncate" style="max-width: 180px;" title="${escapeHtml(s.notes)}">${escapeHtml(s.notes)}</div>` : ""}
          </td>
          <td><span class="badge ${styleBadgeClass(s.swimmingStyle)} rounded-pill px-2 py-1">${escapeHtml(s.swimmingStyle)}</span></td>
          <td>${formatNumber(s.distanceMeters)} m</td>
          <td>${s.durationMinutes} min</td>
          <td>${s.laps}</td>
          <td class="text-nowrap">${Number(s.speedMetersPerMin).toFixed(1)} m/min</td>
          <td class="text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-navy me-1 edit-session-btn" data-id="${s.id}" title="Edit">
              <i class="bi bi-pencil"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger delete-session-btn" data-id="${s.id}" title="Delete">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      `
      )
      .join("");
  }

  async function loadData() {
    if (!getToken()) return;
    try {
      const [summary, sessions] = await Promise.all([
        apiRequest("/api/sessions/summary"),
        apiRequest("/api/sessions?filter=all"),
      ]);
      sessionsCache = sessions || [];
      renderSummary(summary);
      renderSessionsTable(sessionsCache);

      // Support ?edit=<id> deep-link from history.html
      const params = new URLSearchParams(window.location.search);
      const editId = params.get("edit");
      if (editId) {
        const target = sessionsCache.find((s) => String(s.id) === editId);
        if (target) {
          startEdit(target);
        }
        window.history.replaceState({}, document.title, "swimming.html");
      }
    } catch (err) {
      showAlert("pageAlert", err.message || "Unable to load swimming sessions.");
    }
  }

  function setupEvents() {
    const form = document.getElementById("sessionForm");
    const cancelBtn = document.getElementById("cancelEditBtn");
    const tbody = document.getElementById("sessionsTableBody");

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        hideAlert("pageAlert");
        resetForm();
      });
    }

    if (tbody) {
      tbody.addEventListener("click", async (e) => {
        const editBtn = e.target.closest(".edit-session-btn");
        if (editBtn) {
          const id = Number(editBtn.dataset.id);
          const target = sessionsCache.find((s) => s.id === id);
          if (target) {
            hideAlert("pageAlert");
            startEdit(target);
          }
          return;
        }

        const delBtn = e.target.closest(".delete-session-btn");
        if (delBtn) {
          const id = Number(delBtn.dataset.id);
          if (!window.confirm("Delete this swimming session?")) return;
          hideAlert("pageAlert");
          try {
            await apiRequest(`/api/sessions/${id}`, { method: "DELETE" });
            if (document.getElementById("editingSessionId").value === String(id)) {
              resetForm();
            }
            await loadData();
            showAlert("pageAlert", "Swimming session deleted.", "success");
          } catch (err) {
            showAlert("pageAlert", err.message || "Unable to delete session.");
          }
        }
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideAlert("pageAlert");

        const editingId = document.getElementById("editingSessionId").value.trim();
        const sessionDate = document.getElementById("sessionDate").value;
        const poolName = document.getElementById("poolName").value.trim();
        const durationMinutes = Number(document.getElementById("durationMinutes").value);
        const distanceMeters = Number(document.getElementById("distanceMeters").value);
        const swimmingStyle = document.getElementById("swimmingStyle").value;
        const laps = Number(document.getElementById("laps").value);
        const notes = document.getElementById("notes").value.trim();

        if (!sessionDate) {
          showAlert("pageAlert", "Please select a swimming date.");
          return;
        }
        if (!poolName) {
          showAlert("pageAlert", "Please enter a pool name.");
          return;
        }
        if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 600) {
          showAlert("pageAlert", "Duration must be between 1 and 600 minutes.");
          return;
        }
        if (!Number.isInteger(distanceMeters) || distanceMeters < 1 || distanceMeters > 100000) {
          showAlert("pageAlert", "Distance must be between 1 and 100,000 meters.");
          return;
        }
        if (!Number.isInteger(laps) || laps < 1 || laps > 5000) {
          showAlert("pageAlert", "Laps must be between 1 and 5,000.");
          return;
        }

        const payload = {
          sessionDate,
          poolName,
          durationMinutes,
          distanceMeters,
          swimmingStyle,
          laps,
          notes: notes || null,
        };

        const saveBtn = document.getElementById("saveSessionBtn");
        saveBtn.disabled = true;

        try {
          if (editingId) {
            await apiRequest(`/api/sessions/${editingId}`, { method: "PUT", body: payload });
            showAlert("pageAlert", "Swimming session updated successfully.", "success");
          } else {
            await apiRequest("/api/sessions", { method: "POST", body: payload });
            showAlert("pageAlert", "Swimming session saved successfully.", "success");
          }
          resetForm();
          await loadData();
        } catch (err) {
          showAlert("pageAlert", err.message || "Unable to save swimming session.");
        } finally {
          saveBtn.disabled = false;
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    resetForm();
    setupEvents();
    loadData();
  });
})();
