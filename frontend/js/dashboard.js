/**
 * Dashboard Summary & Chart.js Visualizations
 */
(function () {
  "use strict";

  const {
    getToken,
    apiRequest,
    showAlert,
    escapeHtml,
    formatNumber,
    formatDuration,
    styleBadgeClass,
  } = window.SwimTrackAPI;

  let weeklyChart = null;
  let styleChart = null;

  function renderWeeklyChart(labels, distances, durations) {
    const canvas = document.getElementById("weeklyActivityChart");
    if (!canvas || typeof Chart === "undefined") return;

    if (weeklyChart) {
      weeklyChart.destroy();
    }

    weeklyChart = new Chart(canvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Distance (m)",
            data: distances,
            backgroundColor: "#0096C7",
            hoverBackgroundColor: "#0B2545",
            borderRadius: 6,
            maxBarThickness: 38,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              afterLabel(context) {
                const dur = durations[context.dataIndex] || 0;
                return `Duration: ${dur} min`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              callback(value) {
                return `${value} m`;
              },
            },
            grid: { color: "#eef2f6" },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
  }

  function renderStyleChart(styleDistances) {
    const canvas = document.getElementById("styleBreakdownChart");
    if (!canvas || typeof Chart === "undefined") return;

    if (styleChart) {
      styleChart.destroy();
    }

    const entries = Object.entries(styleDistances || {});
    const total = entries.reduce((sum, [, val]) => sum + val, 0);

    const labels = total > 0 ? entries.map(([k]) => k) : ["No sessions yet"];
    const values = total > 0 ? entries.map(([, v]) => v) : [1];
    const colors =
      total > 0
        ? ["#0B2545", "#0096C7", "#00B4D8", "#48CAE4", "#1D4273"]
        : ["#E2E8F0"];

    styleChart = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderWidth: 2,
            borderColor: "#ffffff",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              boxWidth: 12,
              padding: 12,
              font: { size: 11 },
            },
          },
          tooltip: {
            callbacks: {
              label(context) {
                if (total === 0) return "No distance logged yet";
                return `${context.label}: ${formatNumber(context.raw)} m`;
              },
            },
          },
        },
      },
    });
  }

  function renderRecentSessions(sessions) {
    const tbody = document.getElementById("recentSessionsBody");
    if (!tbody) return;

    if (!sessions || sessions.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center text-muted py-4">
            No swimming sessions recorded yet. <a href="swimming.html" class="fw-semibold">Log your first swim!</a>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = sessions
      .map(
        (s) => `
        <tr>
          <td>${escapeHtml(s.sessionDate)}</td>
          <td class="fw-medium">${escapeHtml(s.poolName)}</td>
          <td><span class="badge ${styleBadgeClass(s.swimmingStyle)} rounded-pill px-2 py-1">${escapeHtml(s.swimmingStyle)}</span></td>
          <td>${formatNumber(s.distanceMeters)} m</td>
          <td>${s.durationMinutes} min</td>
          <td>${s.laps}</td>
          <td>${Number(s.speedMetersPerMin).toFixed(1)} m/min</td>
        </tr>
      `
      )
      .join("");
  }

  async function loadDashboard() {
    if (!getToken()) return;

    try {
      const data = await apiRequest("/api/dashboard");

      document.getElementById("welcomeName").textContent = data.fullName || "Swimmer";
      document.getElementById("userLevel").textContent = data.experienceLevel || "Beginner";
      document.getElementById("userPool").textContent = data.preferredPool || "Not set";
      document.getElementById("checklistBadge").textContent = `${data.checklistCompletionPercentage}%`;

      document.getElementById("statSessions").textContent = formatNumber(data.totalSessions);
      document.getElementById("statDistance").textContent = `${formatNumber(data.totalDistanceMeters)} m`;
      document.getElementById("statAvgSpeed").textContent = Number(data.averageSpeedMetersPerMin).toFixed(1);
      document.getElementById("statTime").textContent = `${formatNumber(data.totalDurationMinutes)} min`;
      document.getElementById("statTimeFormatted").textContent = formatDuration(data.totalDurationMinutes);
      document.getElementById("statWeight").textContent =
        data.currentWeightKg !== null && data.currentWeightKg !== undefined
          ? `${Number(data.currentWeightKg).toFixed(1)} kg`
          : "-- kg";
      document.getElementById("statGoals").textContent = formatNumber(data.completedGoalsCount);
      document.getElementById("statPendingGoals").textContent = formatNumber(data.pendingGoalsCount);
      document.getElementById("statWeeklyDistance").textContent = `${formatNumber(data.weeklyDistanceMeters)} m`;
      document.getElementById("statMonthlyDistance").textContent = `${formatNumber(data.monthlyDistanceMeters)} m`;

      renderWeeklyChart(data.weeklyLabels || [], data.weeklyDistances || [], data.weeklyDurations || []);
      renderStyleChart(data.styleDistances || {});
      renderRecentSessions(data.recentSessions || []);
    } catch (err) {
      showAlert("pageAlert", err.message || "Unable to load dashboard data.");
    }
  }

  document.addEventListener("DOMContentLoaded", loadDashboard);
})();
