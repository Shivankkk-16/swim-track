/**
 * Body Weight Tracker (CRUD + Chart.js Line Graph)
 */
(function () {
  "use strict";

  const {
    getToken,
    apiRequest,
    showAlert,
    hideAlert,
    escapeHtml,
    todayIso,
  } = window.SwimTrackAPI;

  let recordsCache = [];
  let weightChart = null;

  function resetForm() {
    document.getElementById("editingWeightId").value = "";
    document.getElementById("recordDate").value = todayIso();
    document.getElementById("weightKg").value = "";
    document.getElementById("weightNotes").value = "";
    document.getElementById("weightFormTitle").textContent = "Record Body Weight";
    document.getElementById("saveWeightBtn").innerHTML = '<i class="bi bi-save me-1"></i> Save Weight Record';
    document.getElementById("cancelWeightEditBtn").classList.add("d-none");
  }

  function startEdit(record) {
    document.getElementById("editingWeightId").value = String(record.id);
    document.getElementById("recordDate").value = record.recordDate;
    document.getElementById("weightKg").value = record.weightKg;
    document.getElementById("weightNotes").value = record.notes || "";
    document.getElementById("weightFormTitle").textContent = "Edit Weight Record";
    document.getElementById("saveWeightBtn").innerHTML = '<i class="bi bi-check-lg me-1"></i> Update Weight Record';
    document.getElementById("cancelWeightEditBtn").classList.remove("d-none");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderSummary(summary) {
    document.getElementById("weightCurrent").textContent =
      summary.currentWeightKg !== null && summary.currentWeightKg !== undefined
        ? `${Number(summary.currentWeightKg).toFixed(1)} kg`
        : "-- kg";

    document.getElementById("weightStart").textContent =
      summary.startingWeightKg !== null && summary.startingWeightKg !== undefined
        ? `${Number(summary.startingWeightKg).toFixed(1)} kg`
        : "-- kg";

    const changeEl = document.getElementById("weightChange");
    if (summary.changeKg !== null && summary.changeKg !== undefined) {
      const val = Number(summary.changeKg);
      const sign = val > 0 ? "+" : "";
      changeEl.textContent = `${sign}${val.toFixed(1)} kg`;
    } else {
      changeEl.textContent = "-- kg";
    }
  }

  function renderChart(records) {
    const canvas = document.getElementById("weightProgressChart");
    if (!canvas || typeof Chart === "undefined") return;

    if (weightChart) {
      weightChart.destroy();
    }

    // API returns newest-first; sort oldest-first for chronological line chart
    const ordered = [...(records || [])].sort((a, b) => {
      if (a.recordDate !== b.recordDate) {
        return a.recordDate.localeCompare(b.recordDate);
      }
      return a.id - b.id;
    });

    const labels = ordered.map((r) => r.recordDate);
    const values = ordered.map((r) => r.weightKg);

    weightChart = new Chart(canvas, {
      type: "line",
      data: {
        labels: labels.length ? labels : ["No records"],
        datasets: [
          {
            label: "Weight (kg)",
            data: values.length ? values : [0],
            borderColor: "#0096C7",
            backgroundColor: "rgba(0, 150, 199, 0.12)",
            pointBackgroundColor: "#0B2545",
            pointRadius: 4,
            pointHoverRadius: 6,
            tension: 0.25,
            fill: true,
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
              label(context) {
                if (!values.length) return "No records yet";
                return `${Number(context.raw).toFixed(1)} kg`;
              },
            },
          },
        },
        scales: {
          y: {
            ticks: {
              callback(val) {
                return `${val} kg`;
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

  function renderTable(records) {
    const tbody = document.getElementById("weightTableBody");
    if (!tbody) return;

    if (!records || records.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" class="text-center text-muted py-4">
            No weight records yet. Add your first measurement using the form.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = records
      .map(
        (r) => `
        <tr>
          <td class="text-nowrap">${escapeHtml(r.recordDate)}</td>
          <td class="fw-semibold" style="color: var(--navy-900);">${Number(r.weightKg).toFixed(1)} kg</td>
          <td>${r.notes ? escapeHtml(r.notes) : '<span class="text-muted">-</span>'}</td>
          <td class="text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-navy me-1 edit-weight-btn" data-id="${r.id}" title="Edit">
              <i class="bi bi-pencil"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger delete-weight-btn" data-id="${r.id}" title="Delete">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      `
      )
      .join("");
  }

  async function loadWeightData() {
    if (!getToken()) return;
    try {
      const summary = await apiRequest("/api/weight");
      recordsCache = summary.records || [];
      renderSummary(summary);
      renderChart(recordsCache);
      renderTable(recordsCache);
    } catch (err) {
      showAlert("pageAlert", err.message || "Unable to load body weight records.");
    }
  }

  function setupEvents() {
    const form = document.getElementById("weightForm");
    const cancelBtn = document.getElementById("cancelWeightEditBtn");
    const tbody = document.getElementById("weightTableBody");

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        hideAlert("pageAlert");
        resetForm();
      });
    }

    if (tbody) {
      tbody.addEventListener("click", async (e) => {
        const editBtn = e.target.closest(".edit-weight-btn");
        if (editBtn) {
          const id = Number(editBtn.dataset.id);
          const target = recordsCache.find((r) => r.id === id);
          if (target) {
            hideAlert("pageAlert");
            startEdit(target);
          }
          return;
        }

        const delBtn = e.target.closest(".delete-weight-btn");
        if (delBtn) {
          const id = Number(delBtn.dataset.id);
          if (!window.confirm("Delete this weight record?")) return;
          hideAlert("pageAlert");
          try {
            await apiRequest(`/api/weight/${id}`, { method: "DELETE" });
            if (document.getElementById("editingWeightId").value === String(id)) {
              resetForm();
            }
            await loadWeightData();
            showAlert("pageAlert", "Weight record deleted.", "success");
          } catch (err) {
            showAlert("pageAlert", err.message || "Unable to delete weight record.");
          }
        }
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideAlert("pageAlert");

        const editingId = document.getElementById("editingWeightId").value.trim();
        const recordDate = document.getElementById("recordDate").value;
        const weightKg = Number(document.getElementById("weightKg").value);
        const notes = document.getElementById("weightNotes").value.trim();

        if (!recordDate) {
          showAlert("pageAlert", "Please select a date.");
          return;
        }
        if (Number.isNaN(weightKg) || weightKg < 20 || weightKg > 300) {
          showAlert("pageAlert", "Body weight must be between 20 and 300 kg.");
          return;
        }

        const payload = {
          recordDate,
          weightKg,
          notes: notes || null,
        };

        const saveBtn = document.getElementById("saveWeightBtn");
        saveBtn.disabled = true;

        try {
          if (editingId) {
            await apiRequest(`/api/weight/${editingId}`, { method: "PUT", body: payload });
            showAlert("pageAlert", "Weight record updated successfully.", "success");
          } else {
            await apiRequest("/api/weight", { method: "POST", body: payload });
            showAlert("pageAlert", "Weight record saved successfully.", "success");
          }
          resetForm();
          await loadWeightData();
        } catch (err) {
          showAlert("pageAlert", err.message || "Unable to save weight record.");
        } finally {
          saveBtn.disabled = false;
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    resetForm();
    setupEvents();
    loadWeightData();
  });
})();
