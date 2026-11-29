/**
 * Personal Swimming Goals Page Logic
 */
(function () {
  "use strict";

  const {
    getToken,
    apiRequest,
    showAlert,
    hideAlert,
    escapeHtml,
  } = window.SwimTrackAPI;

  let goalsCache = [];

  function resetForm() {
    document.getElementById("editingGoalId").value = "";
    document.getElementById("goalTitle").value = "";
    document.getElementById("goalDescription").value = "";
    document.getElementById("goalTargetDate").value = "";
    document.getElementById("goalCompleted").checked = false;
    document.getElementById("goalFormTitle").textContent = "Add Swimming Goal";
    document.getElementById("saveGoalBtn").innerHTML = '<i class="bi bi-plus-circle me-1"></i> Save Goal';
    document.getElementById("cancelGoalEditBtn").classList.add("d-none");
  }

  function startEdit(goal) {
    document.getElementById("editingGoalId").value = String(goal.id);
    document.getElementById("goalTitle").value = goal.title;
    document.getElementById("goalDescription").value = goal.description || "";
    document.getElementById("goalTargetDate").value = goal.targetDate || "";
    document.getElementById("goalCompleted").checked = Boolean(goal.completed);
    document.getElementById("goalFormTitle").textContent = "Edit Swimming Goal";
    document.getElementById("saveGoalBtn").innerHTML = '<i class="bi bi-check-lg me-1"></i> Update Goal';
    document.getElementById("cancelGoalEditBtn").classList.remove("d-none");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderGoals(goals) {
    const completedCount = goals.filter((g) => g.completed).length;
    const pendingCount = goals.length - completedCount;

    document.getElementById("goalsTotal").textContent = goals.length;
    document.getElementById("goalsCompleted").textContent = completedCount;
    document.getElementById("goalsPending").textContent = pendingCount;

    const container = document.getElementById("goalsListContainer");
    if (!goals.length) {
      container.innerHTML = `
        <div class="text-center text-muted py-4">
          No swimming goals yet. Create your first milestone using the form!
        </div>
      `;
      return;
    }

    container.innerHTML = goals
      .map((g) => {
        const badgeHtml = g.completed
          ? '<span class="badge bg-success-subtle text-success rounded-pill px-2 py-1">Completed</span>'
          : '<span class="badge badge-aqua rounded-pill px-2 py-1">In Progress</span>';
        const targetText = g.targetDate
          ? `<span class="small text-muted"><i class="bi bi-calendar3 me-1"></i>Target: ${escapeHtml(g.targetDate)}</span>`
          : "";
        return `
          <div class="border rounded-3 p-3 mb-3 ${g.completed ? "bg-light" : "bg-white"}">
            <div class="d-flex flex-wrap justify-content-between align-items-start gap-2">
              <div class="flex-grow-1">
                <div class="d-flex align-items-center gap-2 mb-1">
                  <button type="button" class="btn btn-sm ${g.completed ? "btn-success" : "btn-outline-navy"} toggle-goal-btn" data-id="${g.id}" title="Toggle completion">
                    <i class="bi ${g.completed ? "bi-check-lg" : "bi-circle"}"></i>
                  </button>
                  <h6 class="mb-0 fw-bold ${g.completed ? "text-decoration-line-through text-muted" : ""}" style="${g.completed ? "" : "color: var(--navy-900);"}">
                    ${escapeHtml(g.title)}
                  </h6>
                  ${badgeHtml}
                </div>
                ${g.description ? `<p class="small text-secondary mb-1 ms-4 ps-2">${escapeHtml(g.description)}</p>` : ""}
                <div class="ms-4 ps-2 d-flex flex-wrap gap-3">
                  ${targetText}
                </div>
              </div>
              <div class="d-flex gap-1">
                <button type="button" class="btn btn-sm btn-outline-navy edit-goal-btn" data-id="${g.id}" title="Edit">
                  <i class="bi bi-pencil"></i>
                </button>
                <button type="button" class="btn btn-sm btn-outline-danger delete-goal-btn" data-id="${g.id}" title="Delete">
                  <i class="bi bi-trash"></i>
                </button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  async function loadGoals() {
    if (!getToken()) return;
    try {
      goalsCache = (await apiRequest("/api/goals")) || [];
      renderGoals(goalsCache);
    } catch (err) {
      showAlert("pageAlert", err.message || "Unable to load swimming goals.");
    }
  }

  function setupEvents() {
    const form = document.getElementById("goalForm");
    const cancelBtn = document.getElementById("cancelGoalEditBtn");
    const listContainer = document.getElementById("goalsListContainer");

    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => {
        hideAlert("pageAlert");
        resetForm();
      });
    }

    if (listContainer) {
      listContainer.addEventListener("click", async (e) => {
        const toggleBtn = e.target.closest(".toggle-goal-btn");
        if (toggleBtn) {
          const id = Number(toggleBtn.dataset.id);
          hideAlert("pageAlert");
          try {
            await apiRequest(`/api/goals/${id}/toggle`, { method: "PATCH" });
            await loadGoals();
          } catch (err) {
            showAlert("pageAlert", err.message || "Unable to update goal status.");
          }
          return;
        }

        const editBtn = e.target.closest(".edit-goal-btn");
        if (editBtn) {
          const id = Number(editBtn.dataset.id);
          const target = goalsCache.find((g) => g.id === id);
          if (target) {
            hideAlert("pageAlert");
            startEdit(target);
          }
          return;
        }

        const delBtn = e.target.closest(".delete-goal-btn");
        if (delBtn) {
          const id = Number(delBtn.dataset.id);
          if (!window.confirm("Delete this swimming goal?")) return;
          hideAlert("pageAlert");
          try {
            await apiRequest(`/api/goals/${id}`, { method: "DELETE" });
            if (document.getElementById("editingGoalId").value === String(id)) {
              resetForm();
            }
            await loadGoals();
            showAlert("pageAlert", "Goal deleted.", "success");
          } catch (err) {
            showAlert("pageAlert", err.message || "Unable to delete goal.");
          }
        }
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideAlert("pageAlert");

        const editingId = document.getElementById("editingGoalId").value.trim();
        const title = document.getElementById("goalTitle").value.trim();
        const description = document.getElementById("goalDescription").value.trim();
        const targetDate = document.getElementById("goalTargetDate").value || null;
        const completed = document.getElementById("goalCompleted").checked;

        if (title.length < 2) {
          showAlert("pageAlert", "Goal title must be at least 2 characters.");
          return;
        }

        const payload = {
          title,
          description: description || null,
          targetDate,
          completed,
        };

        const saveBtn = document.getElementById("saveGoalBtn");
        saveBtn.disabled = true;

        try {
          if (editingId) {
            await apiRequest(`/api/goals/${editingId}`, { method: "PUT", body: payload });
            showAlert("pageAlert", "Goal updated successfully.", "success");
          } else {
            await apiRequest("/api/goals", { method: "POST", body: payload });
            showAlert("pageAlert", "Goal created successfully.", "success");
          }
          resetForm();
          await loadGoals();
        } catch (err) {
          showAlert("pageAlert", err.message || "Unable to save goal.");
        } finally {
          saveBtn.disabled = false;
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    resetForm();
    setupEvents();
    loadGoals();
  });
})();
