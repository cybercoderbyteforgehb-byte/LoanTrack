/* =========================================================
   LoanTrack Pro — Admin & User Loan EMI Management Engine
   Pure HTML/CSS/JavaScript with localStorage persistence
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "loantrack_pro_db_v1";
  const SESSION_KEY = "loantrack_pro_session_v1";

  const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];
  const MONTHS_SHORT = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ];

  // ---------------- HELPERS ----------------
  const $ = (id) => document.getElementById(id);

  function formatINR(num) {
    return "₹" + Number(num || 0).toLocaleString("en-IN");
  }

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function uid(prefix) {
    return prefix + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  }

  function getActualDueDate(year, monthIndex, dueDay) {
    const maxDay = new Date(year, monthIndex + 1, 0).getDate();
    const safeDay = Math.min(Math.max(1, Number(dueDay) || 1), maxDay);
    return new Date(year, monthIndex, safeDay);
  }

  function formatDueDate(year, monthIndex, dueDay) {
    const d = getActualDueDate(year, monthIndex, dueDay);
    return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  }

  function daysUntilDue(year, monthIndex, dueDay) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const due = getActualDueDate(year, monthIndex, dueDay);
    return Math.round((due - today) / (1000 * 60 * 60 * 24));
  }

  function showToast(message, type = "") {
    const toast = $("toast");
    toast.textContent = message;
    toast.className = "toast" + (type ? " " + type : "");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 3000);
  }

  // Generate a clean sample UPI payment receipt image as Data URL for demo data
  function createDemoReceiptDataUrl(appName, amount, utr) {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 300;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 480, 300);

    ctx.fillStyle = "#16a34a";
    ctx.fillRect(0, 0, 480, 74);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("✓ Payment Successful", 24, 46);

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 30px sans-serif";
    ctx.fillText(formatINR(amount), 24, 130);

    ctx.fillStyle = "#334155";
    ctx.font = "16px sans-serif";
    ctx.fillText("Paid To: " + appName + " EMI", 24, 170);
    ctx.fillText("UPI Ref / UTR: " + utr, 24, 202);
    ctx.fillStyle = "#64748b";
    ctx.font = "14px sans-serif";
    ctx.fillText("Verified Digital Receipt • LoanTrack Pro Demo", 24, 260);

    return canvas.toDataURL("image/png");
  }

  // ---------------- DEFAULT SEED DATA ----------------
  function createDefaultDB() {
    const year = new Date().getFullYear();
    const curMonth = new Date().getMonth(); // 0..11
    const nextMonth = (curMonth + 1) % 12;

    const rahulId = "usr_rahul";
    const priyaId = "usr_priya";

    return {
      admin: {
        id: "admin_1",
        name: "System Admin",
        email: "admin@loanapp.com",
        password: "admin123",
        role: "admin"
      },
      users: [
        {
          id: rahulId,
          name: "Rahul Sharma",
          email: "rahul@gmail.com",
          password: "user123",
          phone: "9876543210",
          createdAt: new Date().toISOString()
        },
        {
          id: priyaId,
          name: "Priya Verma",
          email: "priya@gmail.com",
          password: "priya123",
          phone: "9123456780",
          createdAt: new Date().toISOString()
        }
      ],
      loans: [
        // January demo loans
        {
          id: "ln_demo_1",
          userId: rahulId,
          appName: "KreditBee",
          amount: 4500,
          year: year,
          month: 0,
          dueDay: 22,
          notes: "Personal Loan EMI #1",
          status: "approved",
          proofImage: createDemoReceiptDataUrl("KreditBee", 4500, "402219834512"),
          proofNote: "UPI Ref 402219834512",
          submittedAt: new Date(year, 0, 22, 11, 30).toISOString(),
          reviewedAt: new Date(year, 0, 22, 14, 15).toISOString(),
          rejectReason: ""
        },
        {
          id: "ln_demo_2",
          userId: rahulId,
          appName: "Navi",
          amount: 6200,
          year: year,
          month: 0,
          dueDay: 23,
          notes: "Cash Loan EMI",
          status: "submitted",
          proofImage: createDemoReceiptDataUrl("Navi", 6200, "402387612390"),
          proofNote: "Paid via GPay - UTR 402387612390",
          submittedAt: new Date().toISOString(),
          reviewedAt: "",
          rejectReason: ""
        },
        {
          id: "ln_demo_3",
          userId: rahulId,
          appName: "Bajaj Finserv",
          amount: 3800,
          year: year,
          month: 0,
          dueDay: 31,
          notes: "Consumer Durable EMI",
          status: "unpaid",
          proofImage: "",
          proofNote: "",
          submittedAt: "",
          reviewedAt: "",
          rejectReason: ""
        },
        // Current month demo loans so reminder banner immediately shows active alerts
        {
          id: "ln_demo_4",
          userId: rahulId,
          appName: "MoneyView",
          amount: 5100,
          year: year,
          month: curMonth,
          dueDay: 22,
          notes: "Monthly Installment",
          status: "unpaid",
          proofImage: "",
          proofNote: "",
          submittedAt: "",
          reviewedAt: "",
          rejectReason: ""
        },
        {
          id: "ln_demo_5",
          userId: rahulId,
          appName: "Slice",
          amount: 2750,
          year: year,
          month: curMonth,
          dueDay: 28,
          notes: "Credit Line EMI",
          status: "unpaid",
          proofImage: "",
          proofNote: "",
          submittedAt: "",
          reviewedAt: "",
          rejectReason: ""
        },
        {
          id: "ln_demo_6",
          userId: rahulId,
          appName: "KreditBee",
          amount: 4500,
          year: year,
          month: nextMonth,
          dueDay: 22,
          notes: "Next Month EMI",
          status: "unpaid",
          proofImage: "",
          proofNote: "",
          submittedAt: "",
          reviewedAt: "",
          rejectReason: ""
        },
        // Priya's sample loans
        {
          id: "ln_demo_7",
          userId: priyaId,
          appName: "Fibe (EarlySalary)",
          amount: 3400,
          year: year,
          month: 0,
          dueDay: 15,
          notes: "EMI #1",
          status: "submitted",
          proofImage: createDemoReceiptDataUrl("Fibe", 3400, "401544889911"),
          proofNote: "PhonePe Ref 401544889911",
          submittedAt: new Date().toISOString(),
          reviewedAt: "",
          rejectReason: ""
        },
        {
          id: "ln_demo_8",
          userId: priyaId,
          appName: "HDFC Personal Loan",
          amount: 8500,
          year: year,
          month: curMonth,
          dueDay: 25,
          notes: "Auto-pay backup check",
          status: "unpaid",
          proofImage: "",
          proofNote: "",
          submittedAt: "",
          reviewedAt: "",
          rejectReason: ""
        }
      ]
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultDB();
        saveDB(fresh);
        return fresh;
      }
      return JSON.parse(raw);
    } catch (err) {
      const fresh = createDefaultDB();
      saveDB(fresh);
      return fresh;
    }
  }

  function saveDB(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      showToast("Storage full! Try uploading smaller screenshots.", "error");
    }
  }

  // ---------------- APP STATE ----------------
  let db = loadDB();
  let session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");

  const uiState = {
    adminTab: "users",
    adminSelectedUserId: db.users[0]?.id || "",
    adminSelectedYear: new Date().getFullYear(),
    adminSelectedMonth: "all", // "all" or 0..11
    approvalFilter: "submitted",
    userTab: "monthly",
    userSelectedYear: new Date().getFullYear(),
    userSelectedMonth: new Date().getMonth(), // 0..11
    userOverallFilter: "unpaid",
    pendingUploadDataUrl: ""
  };

  // ---------------- INITIALIZATION ----------------
  function initStaticSelectors() {
    // Populate Loan Month dropdown (Jan - Dec)
    const loanMonthEl = $("loanMonth");
    loanMonthEl.innerHTML = MONTHS.map((m, i) => `<option value="${i}">${m}</option>`).join("");

    // Populate repeat months checkboxes
    const repeatGrid = $("repeatMonthsPicker");
    repeatGrid.innerHTML = MONTHS_SHORT.map(
      (m, i) => `<label><input type="checkbox" class="repeat-month-cb" value="${i}" /> ${m}</label>`
    ).join("");

    // Set year selectors to current year if available
    const curYear = String(new Date().getFullYear());
    ["feedYearSelect", "userYearSelect"].forEach((id) => {
      const sel = $(id);
      if (![...sel.options].some((o) => o.value === curYear)) {
        const opt = document.createElement("option");
        opt.value = curYear;
        opt.textContent = curYear;
        sel.appendChild(opt);
      }
      sel.value = curYear;
    });
  }

  // ---------------- AUTHENTICATION ----------------
  function handleLogin(e) {
    e.preventDefault();
    const loginId = $("loginId").value.trim().toLowerCase();
    const password = $("loginPassword").value;
    const errBox = $("loginError");
    errBox.classList.add("hidden");

    // Check Admin
    if (loginId === db.admin.email.toLowerCase() && password === db.admin.password) {
      session = { role: "admin", id: db.admin.id, name: db.admin.name, email: db.admin.email };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      renderApp();
      showToast("Logged in as Admin", "success");
      return;
    }

    // Check Users
    const matchedUser = db.users.find(
      (u) => u.email.toLowerCase() === loginId && u.password === password
    );

    if (matchedUser) {
      session = { role: "user", id: matchedUser.id, name: matchedUser.name, email: matchedUser.email };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      renderApp();
      showToast(`Welcome, ${matchedUser.name}!`, "success");
      return;
    }

    errBox.textContent = "Invalid Login ID or Password. Please check your credentials.";
    errBox.classList.remove("hidden");
  }

  function handleLogout() {
    session = null;
    localStorage.removeItem(SESSION_KEY);
    $("loginForm").reset();
    $("loginError").classList.add("hidden");
    renderApp();
    showToast("Logged out successfully");
  }

  function renderApp() {
    // Ensure logged-in user still exists
    if (session && session.role === "user") {
      const exists = db.users.find((u) => u.id === session.id);
      if (!exists) {
        session = null;
        localStorage.removeItem(SESSION_KEY);
      } else {
        session.name = exists.name;
        session.email = exists.email;
      }
    }

    if (!session) {
      $("loginView").classList.remove("hidden");
      $("appShell").classList.add("hidden");
      return;
    }

    $("loginView").classList.add("hidden");
    $("appShell").classList.remove("hidden");

    $("currentUserName").textContent = session.name;
    $("currentUserEmail").textContent = session.email;
    $("currentUserAvatar").textContent = session.name.charAt(0).toUpperCase();

    if (session.role === "admin") {
      $("roleBadge").textContent = "Admin";
      $("notifWrapper").classList.add("hidden");
      $("adminPortal").classList.remove("hidden");
      $("userPortal").classList.add("hidden");
      renderAdminPortal();
    } else {
      $("roleBadge").textContent = "User";
      $("notifWrapper").classList.remove("hidden");
      $("adminPortal").classList.add("hidden");
      $("userPortal").classList.remove("hidden");
      renderUserPortal();
    }
  }

  // =========================================================
  // ADMIN PORTAL RENDERING & ACTIONS
  // =========================================================
  function renderAdminPortal() {
    renderAdminStats();
    updateAdminTabUI();

    if (uiState.adminTab === "users") {
      renderAdminUsersTable();
    } else if (uiState.adminTab === "feeding") {
      renderAdminFeeding();
    } else if (uiState.adminTab === "approvals") {
      renderAdminApprovals();
    }
  }

  function renderAdminStats() {
    const totalUsers = db.users.length;
    const totalLoans = db.loans.length;
    const pendingApprovals = db.loans.filter((l) => l.status === "submitted").length;
    const approvedAmount = db.loans
      .filter((l) => l.status === "approved")
      .reduce((sum, l) => sum + Number(l.amount), 0);
    const pendingAmount = db.loans
      .filter((l) => l.status !== "approved")
      .reduce((sum, l) => sum + Number(l.amount), 0);

    const badge = $("pendingApprovalBadge");
    if (pendingApprovals > 0) {
      badge.textContent = pendingApprovals;
      badge.classList.remove("hidden");
    } else {
      badge.classList.add("hidden");
    }

    $("adminStatsGrid").innerHTML = `
      <div class="stat-card accent-indigo">
        <span class="stat-label">Total Registered Users</span>
        <span class="stat-value">${totalUsers}</span>
        <span class="stat-sub">Active user accounts</span>
      </div>
      <div class="stat-card accent-amber">
        <span class="stat-label">Pending Approvals</span>
        <span class="stat-value">${pendingApprovals}</span>
        <span class="stat-sub">Screenshots waiting review</span>
      </div>
      <div class="stat-card accent-red">
        <span class="stat-label">Total Pending EMIs</span>
        <span class="stat-value">${formatINR(pendingAmount)}</span>
        <span class="stat-sub">${totalLoans} total scheduled entries</span>
      </div>
      <div class="stat-card accent-green">
        <span class="stat-label">Total Approved Paid</span>
        <span class="stat-value">${formatINR(approvedAmount)}</span>
        <span class="stat-sub">Verified with green tick</span>
      </div>
    `;
  }

  function updateAdminTabUI() {
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.adminTab === uiState.adminTab);
    });
    $("adminTabUsers").classList.toggle("hidden", uiState.adminTab !== "users");
    $("adminTabFeeding").classList.toggle("hidden", uiState.adminTab !== "feeding");
    $("adminTabApprovals").classList.toggle("hidden", uiState.adminTab !== "approvals");
  }

  function renderAdminUsersTable() {
    $("usersCountLabel").textContent = `${db.users.length} User${db.users.length === 1 ? "" : "s"}`;
    const tbody = $("adminUsersTableBody");

    if (db.users.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No users created yet. Use the form on the left to add a user.</td></tr>`;
      return;
    }

    tbody.innerHTML = db.users
      .map((u) => {
        const uLoans = db.loans.filter((l) => l.userId === u.id);
        const uPending = uLoans
          .filter((l) => l.status !== "approved")
          .reduce((s, l) => s + Number(l.amount), 0);

        return `
          <tr>
            <td>
              <div class="app-title">${escapeHTML(u.name)}</div>
              ${u.phone ? `<div class="app-note">${escapeHTML(u.phone)}</div>` : ""}
            </td>
            <td>
              <div><strong>ID:</strong> ${escapeHTML(u.email)}</div>
              <div class="app-note"><strong>Pass:</strong> ${escapeHTML(u.password)}</div>
            </td>
            <td>${uLoans.length} EMIs</td>
            <td class="amount-cell">${formatINR(uPending)}</td>
            <td class="text-right">
              <div class="action-group">
                <button type="button" class="btn btn-primary btn-xs" data-feed-user="${u.id}">Feed Loans</button>
                <button type="button" class="btn btn-danger btn-xs" data-delete-user="${u.id}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function handleCreateUser(e) {
    e.preventDefault();
    const name = $("newUserName").value.trim();
    const email = $("newUserEmail").value.trim();
    const password = $("newUserPassword").value.trim();
    const phone = $("newUserPhone").value.trim();

    if (!name || !email || !password) return;

    if (
      email.toLowerCase() === db.admin.email.toLowerCase() ||
      db.users.some((u) => u.email.toLowerCase() === email.toLowerCase())
    ) {
      showToast("This Login ID / Email already exists!", "error");
      return;
    }

    const newUser = {
      id: uid("usr"),
      name,
      email,
      password,
      phone,
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    saveDB(db);
    $("createUserForm").reset();
    uiState.adminSelectedUserId = newUser.id;
    renderAdminPortal();
    showToast(`User "${name}" created successfully!`, "success");
  }

  function handleDeleteUser(userId) {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return;
    if (!confirm(`Delete user "${user.name}" and all their loan records?`)) return;

    db.users = db.users.filter((u) => u.id !== userId);
    db.loans = db.loans.filter((l) => l.userId !== userId);
    if (uiState.adminSelectedUserId === userId) {
      uiState.adminSelectedUserId = db.users[0]?.id || "";
    }
    saveDB(db);
    renderAdminPortal();
    showToast(`User "${user.name}" deleted.`, "success");
  }

  // ---------------- ADMIN MONTHLY FEEDING (JAN - DEC) ----------------
  function renderAdminFeeding() {
    const userSel = $("feedUserSelect");
    if (db.users.length === 0) {
      userSel.innerHTML = `<option value="">No users available</option>`;
      $("feedUserSummary").innerHTML = `<span class="text-muted">Create a user first in "Manage Users".</span>`;
      $("adminMonthStrip").innerHTML = "";
      $("adminLoansTableBody").innerHTML = `<tr><td colspan="5" class="empty-state">No users found.</td></tr>`;
      return;
    }

    if (!db.users.some((u) => u.id === uiState.adminSelectedUserId)) {
      uiState.adminSelectedUserId = db.users[0].id;
    }

    userSel.innerHTML = db.users
      .map((u) => `<option value="${u.id}">${escapeHTML(u.name)} (${escapeHTML(u.email)})</option>`)
      .join("");
    userSel.value = uiState.adminSelectedUserId;

    const year = Number(uiState.adminSelectedYear);
    const userLoansYear = db.loans.filter(
      (l) => l.userId === uiState.adminSelectedUserId && Number(l.year) === year
    );

    const totalYearAmt = userLoansYear.reduce((s, l) => s + Number(l.amount), 0);
    const paidYearAmt = userLoansYear
      .filter((l) => l.status === "approved")
      .reduce((s, l) => s + Number(l.amount), 0);
    const remainingYearAmt = totalYearAmt - paidYearAmt;

    $("feedUserSummary").innerHTML = `
      <span><strong>${year} Total:</strong> ${formatINR(totalYearAmt)}</span>
      <span><strong>Paid:</strong> <span style="color:var(--success)">${formatINR(paidYearAmt)}</span></span>
      <span><strong>Remaining:</strong> <span style="color:var(--danger)">${formatINR(remainingYearAmt)}</span></span>
    `;

    // Build Month Strip: All + Jan..Dec
    const stripHTML = [
      `<button type="button" class="month-pill ${uiState.adminSelectedMonth === "all" ? "active" : ""}" data-admin-month="all">
        <span>All</span>
        <span class="m-count">${userLoansYear.length}</span>
      </button>`
    ];

    MONTHS_SHORT.forEach((mShort, idx) => {
      const count = userLoansYear.filter((l) => Number(l.month) === idx).length;
      stripHTML.push(`
        <button type="button" class="month-pill ${uiState.adminSelectedMonth === idx ? "active" : ""}" data-admin-month="${idx}">
          <span>${mShort}</span>
          <span class="m-count">${count}</span>
        </button>
      `);
    });
    $("adminMonthStrip").innerHTML = stripHTML.join("");

    // Sync default month in form when not editing
    if (!$("editLoanId").value && uiState.adminSelectedMonth !== "all") {
      $("loanMonth").value = String(uiState.adminSelectedMonth);
    }

    // Filter loans table
    const filtered = userLoansYear
      .filter((l) => uiState.adminSelectedMonth === "all" || Number(l.month) === Number(uiState.adminSelectedMonth))
      .sort((a, b) => a.month - b.month || a.dueDay - b.dueDay);

    const monthLabel =
      uiState.adminSelectedMonth === "all"
        ? `All Months (${year})`
        : `${MONTHS[uiState.adminSelectedMonth]} ${year}`;

    $("adminLoansListTitle").textContent = `Scheduled Loans — ${monthLabel}`;
    $("adminLoansListSub").textContent = `${filtered.length} loan entry(s) fed`;
    const filteredTotal = filtered.reduce((s, l) => s + Number(l.amount), 0);
    $("adminMonthTotalPill").textContent = `Total: ${formatINR(filteredTotal)}`;

    const tbody = $("adminLoansTableBody");
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No loans fed for ${monthLabel}. Add one using the form.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((l) => {
        return `
          <tr class="${l.status === "approved" ? "row-approved" : ""}">
            <td>
              <div class="app-title">${escapeHTML(l.appName)}</div>
              ${l.notes ? `<div class="app-note">${escapeHTML(l.notes)}</div>` : ""}
            </td>
            <td>${formatDueDate(l.year, l.month, l.dueDay)}</td>
            <td class="amount-cell">${formatINR(l.amount)}</td>
            <td>${renderStatusBadge(l)}</td>
            <td class="text-right">
              <div class="action-group">
                <button type="button" class="btn btn-outline btn-xs" data-edit-loan="${l.id}">Edit</button>
                <button type="button" class="btn btn-danger btn-xs" data-delete-loan="${l.id}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  function handleSaveLoanEntry(e) {
    e.preventDefault();
    if (!uiState.adminSelectedUserId) {
      showToast("Please create and select a user first.", "error");
      return;
    }

    const editId = $("editLoanId").value;
    const appName = $("loanAppName").value.trim();
    const amount = Number($("loanAmount").value);
    const dueDay = Number($("loanDueDay").value);
    const month = Number($("loanMonth").value);
    const year = Number(uiState.adminSelectedYear);
    const notes = $("loanNotes").value.trim();

    if (!appName || amount <= 0 || dueDay < 1 || dueDay > 31) {
      showToast("Please enter valid app name, amount, and due day (1-31).", "error");
      return;
    }

    if (editId) {
      const loan = db.loans.find((l) => l.id === editId);
      if (loan) {
        loan.appName = appName;
        loan.amount = amount;
        loan.dueDay = dueDay;
        loan.month = month;
        loan.year = year;
        loan.notes = notes;
        saveDB(db);
        resetLoanForm();
        renderAdminPortal();
        showToast("Loan entry updated!", "success");
      }
      return;
    }

    // Adding new loan(s)
    let targetMonths = [month];
    if ($("repeatAllMonths").checked) {
      const checkedMonths = [...document.querySelectorAll(".repeat-month-cb:checked")].map((cb) =>
        Number(cb.value)
      );
      if (checkedMonths.length > 0) {
        targetMonths = checkedMonths;
      }
    }

    targetMonths.forEach((mIdx) => {
      db.loans.push({
        id: uid("ln"),
        userId: uiState.adminSelectedUserId,
        appName,
        amount,
        year,
        month: mIdx,
        dueDay,
        notes,
        status: "unpaid",
        proofImage: "",
        proofNote: "",
        submittedAt: "",
        reviewedAt: "",
        rejectReason: ""
      });
    });

    saveDB(db);
    resetLoanForm();
    renderAdminPortal();
    showToast(
      targetMonths.length > 1
        ? `${targetMonths.length} monthly EMI entries added!`
        : "Loan entry added!",
      "success"
    );
  }

  function startEditLoan(loanId) {
    const loan = db.loans.find((l) => l.id === loanId);
    if (!loan) return;
    $("editLoanId").value = loan.id;
    $("loanAppName").value = loan.appName;
    $("loanAmount").value = loan.amount;
    $("loanDueDay").value = loan.dueDay;
    $("loanMonth").value = String(loan.month);
    $("loanNotes").value = loan.notes || "";
    $("loanFormTitle").textContent = "Edit Loan Entry";
    $("saveLoanBtn").textContent = "Save Changes";
    $("cancelEditLoanBtn").classList.remove("hidden");
    $("repeatMonthsWrapper").classList.add("hidden");
    $("loanAppName").focus();
  }

  function resetLoanForm() {
    $("loanEntryForm").reset();
    $("editLoanId").value = "";
    $("loanFormTitle").textContent = "Add Loan / EMI Entry";
    $("saveLoanBtn").textContent = "Add Loan Entry";
    $("cancelEditLoanBtn").classList.add("hidden");
    $("repeatMonthsWrapper").classList.remove("hidden");
    $("repeatMonthsPicker").classList.add("hidden");
    document.querySelectorAll(".repeat-month-cb").forEach((cb) => (cb.checked = false));
    if (uiState.adminSelectedMonth !== "all") {
      $("loanMonth").value = String(uiState.adminSelectedMonth);
    }
  }

  function handleDeleteLoan(loanId) {
    if (!confirm("Delete this loan entry?")) return;
    db.loans = db.loans.filter((l) => l.id !== loanId);
    saveDB(db);
    renderAdminPortal();
    showToast("Loan entry deleted.");
  }

  // ---------------- ADMIN PAYMENT APPROVALS ----------------
  function renderAdminApprovals() {
    document.querySelectorAll("#approvalFilterPills .filter-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.filter === uiState.approvalFilter);
    });

    const submittedLoans = db.loans
      .filter((l) => l.proofImage) // only those with uploaded screenshot
      .filter((l) => uiState.approvalFilter === "all" || l.status === uiState.approvalFilter)
      .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));

    const container = $("approvalsContainer");
    if (submittedLoans.length === 0) {
      container.innerHTML = `<div class="empty-state" style="grid-column:1/-1">No payment screenshots found under this filter.</div>`;
      return;
    }

    container.innerHTML = submittedLoans
      .map((l) => {
        const user = db.users.find((u) => u.id === l.userId);
        const userName = user ? user.name : "Unknown User";
        const submittedDate = l.submittedAt
          ? new Date(l.submittedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
          : "—";

        return `
          <div class="approval-card">
            <div class="approval-thumb-wrap" data-view-proof="${l.id}">
              <img src="${l.proofImage}" alt="Payment Screenshot" />
              <span class="thumb-hint">Click to zoom</span>
            </div>
            <div class="approval-body">
              <div class="flex-between">
                <span class="app-title">${escapeHTML(l.appName)}</span>
                ${renderStatusBadge(l)}
              </div>
              <div style="font-size:1.15rem; font-weight:800; color:var(--primary)">${formatINR(l.amount)}</div>
              <div class="app-note"><strong>User:</strong> ${escapeHTML(userName)}</div>
              <div class="app-note"><strong>Due Date:</strong> ${formatDueDate(l.year, l.month, l.dueDay)}</div>
              <div class="app-note"><strong>Submitted:</strong> ${submittedDate}</div>
              ${l.proofNote ? `<div class="app-note"><strong>Ref/Note:</strong> ${escapeHTML(l.proofNote)}</div>` : ""}
              ${l.rejectReason ? `<div class="app-note" style="color:var(--danger)"><strong>Rejected Reason:</strong> ${escapeHTML(l.rejectReason)}</div>` : ""}

              ${
                l.status === "submitted"
                  ? `<div class="approval-actions">
                      <button type="button" class="btn btn-success btn-sm" data-approve-loan="${l.id}">✓ Approve</button>
                      <button type="button" class="btn btn-danger btn-sm" data-reject-loan="${l.id}">✕ Reject</button>
                    </div>`
                  : `<div class="approval-actions">
                      <button type="button" class="btn btn-outline btn-sm" data-view-proof="${l.id}" style="grid-column:1/-1">View Full Screenshot</button>
                    </div>`
              }
            </div>
          </div>
        `;
      })
      .join("");
  }

  function handleApproveLoan(loanId) {
    const loan = db.loans.find((l) => l.id === loanId);
    if (!loan) return;
    loan.status = "approved";
    loan.reviewedAt = new Date().toISOString();
    loan.rejectReason = "";
    saveDB(db);
    renderAdminPortal();
    showToast(`Approved! Green tick mark activated for ${loan.appName}.`, "success");
  }

  function handleRejectLoan(loanId) {
    const loan = db.loans.find((l) => l.id === loanId);
    if (!loan) return;
    const reason = prompt("Enter reason for rejection (optional):", "Screenshot unclear or amount mismatch");
    if (reason === null) return;
    loan.status = "rejected";
    loan.reviewedAt = new Date().toISOString();
    loan.rejectReason = reason.trim() || "Rejected by Admin. Please re-upload valid screenshot.";
    saveDB(db);
    renderAdminPortal();
    showToast("Payment proof rejected. User can re-upload.", "error");
  }

  // =========================================================
  // USER PORTAL RENDERING & ACTIONS
  // =========================================================
  function renderUserPortal() {
    $("userGreeting").textContent = `Hello, ${session.name}`;
    const year = Number(uiState.userSelectedYear);
    const myLoans = db.loans.filter((l) => l.userId === session.id && Number(l.year) === year);

    renderUserReminders(myLoans);
    renderUserStats(myLoans);
    updateUserTabUI();

    if (uiState.userTab === "monthly") {
      renderUserMonthlyView(myLoans);
    } else {
      renderUserOverallView(myLoans);
    }
  }

  function renderUserReminders(myLoans) {
    const now = new Date();
    const curMonth = now.getMonth();

    // Unpaid or rejected loans across the selected year
    const activeReminders = myLoans
      .filter((l) => l.status === "unpaid" || l.status === "rejected")
      .map((l) => ({ ...l, diffDays: daysUntilDue(l.year, l.month, l.dueDay) }))
      .sort((a, b) => a.diffDays - b.diffDays);

    // Highlight current month's unpaid loans OR overdue loans
    const urgentOrMonthLoans = activeReminders.filter(
      (l) => l.diffDays <= 7 || Number(l.month) === Number(uiState.userSelectedMonth) || Number(l.month) === curMonth
    );

    const banner = $("userReminderBanner");
    if (urgentOrMonthLoans.length > 0) {
      const hasOverdue = urgentOrMonthLoans.some((l) => l.diffDays < 0);
      const totalDue = urgentOrMonthLoans.reduce((s, l) => s + Number(l.amount), 0);
      const previewItems = urgentOrMonthLoans
        .slice(0, 4)
        .map((l) => `<strong>${escapeHTML(l.appName)}</strong> (${formatDueDate(l.year, l.month, l.dueDay)} — ${formatINR(l.amount)})`)
        .join(", ");

      banner.className = "reminder-banner" + (hasOverdue ? " urgent" : "");
      banner.innerHTML = `
        <div>
          <h4>${hasOverdue ? "⚠️ Overdue / Upcoming EMI Payment Reminder!" : "🔔 Upcoming Loan EMI Reminder"}</h4>
          <p>
            आपको इन ऐप्स पर पेमेंट करना है: ${previewItems}${urgentOrMonthLoans.length > 4 ? ` + ${urgentOrMonthLoans.length - 4} more` : ""}.
            <strong>कुल बकाया: ${formatINR(totalDue)}</strong>
          </p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="jumpToPendingBtn">View All Pending</button>
      `;
      banner.classList.remove("hidden");

      const jumpBtn = $("jumpToPendingBtn");
      if (jumpBtn) {
        jumpBtn.onclick = () => {
          uiState.userTab = "overall";
          uiState.userOverallFilter = "unpaid";
          renderUserPortal();
        };
      }
    } else {
      banner.classList.add("hidden");
    }

    // Notification Bell List
    const countBadge = $("notifCount");
    if (activeReminders.length > 0) {
      countBadge.textContent = activeReminders.length;
      countBadge.classList.remove("hidden");
    } else {
      countBadge.classList.add("hidden");
    }

    $("notifSummaryText").textContent = `${activeReminders.length} due`;
    const listEl = $("notifList");

    if (activeReminders.length === 0) {
      listEl.innerHTML = `<div class="empty-state" style="padding:20px">🎉 All EMIs for ${uiState.userSelectedYear} are paid or under review!</div>`;
    } else {
      listEl.innerHTML = activeReminders
        .map((l) => {
          let dueLabel = `Due in ${l.diffDays} days`;
          let cls = "upcoming";
          if (l.diffDays < 0) {
            dueLabel = `Overdue by ${Math.abs(l.diffDays)} days`;
            cls = "overdue";
          } else if (l.diffDays === 0) {
            dueLabel = "Due Today!";
            cls = "overdue";
          }
          return `
            <div class="notif-item ${cls}">
              <div class="flex-between">
                <strong>${escapeHTML(l.appName)}</strong>
                <strong>${formatINR(l.amount)}</strong>
              </div>
              <div class="text-muted">${MONTHS[l.month]} • ${formatDueDate(l.year, l.month, l.dueDay)} • ${dueLabel}</div>
            </div>
          `;
        })
        .join("");
    }
  }

  function renderUserStats(myLoans) {
    const totalAmt = myLoans.reduce((s, l) => s + Number(l.amount), 0);
    const approvedLoans = myLoans.filter((l) => l.status === "approved");
    const submittedLoans = myLoans.filter((l) => l.status === "submitted");
    const unpaidLoans = myLoans.filter((l) => l.status === "unpaid" || l.status === "rejected");

    const approvedAmt = approvedLoans.reduce((s, l) => s + Number(l.amount), 0);
    const submittedAmt = submittedLoans.reduce((s, l) => s + Number(l.amount), 0);
    const unpaidAmt = unpaidLoans.reduce((s, l) => s + Number(l.amount), 0);

    const pct = totalAmt > 0 ? Math.round((approvedAmt / totalAmt) * 100) : 0;
    $("overallProgressBar").style.width = pct + "%";
    $("overallProgressText").textContent = `${pct}% Paid & Approved (${approvedLoans.length}/${myLoans.length} EMIs)`;

    const pendingBadge = $("userPendingBadge");
    if (unpaidLoans.length > 0) {
      pendingBadge.textContent = unpaidLoans.length;
      pendingBadge.classList.remove("hidden");
    } else {
      pendingBadge.classList.add("hidden");
    }

    $("userStatsGrid").innerHTML = `
      <div class="stat-card accent-indigo">
        <span class="stat-label">Overall Total EMIs (${uiState.userSelectedYear})</span>
        <span class="stat-value">${formatINR(totalAmt)}</span>
        <span class="stat-sub">${myLoans.length} total scheduled loans</span>
      </div>
      <div class="stat-card accent-red">
        <span class="stat-label">Overall Remaining / Pending</span>
        <span class="stat-value">${formatINR(unpaidAmt)}</span>
        <span class="stat-sub">${unpaidLoans.length} EMIs left to pay</span>
      </div>
      <div class="stat-card accent-amber">
        <span class="stat-label">Awaiting Admin Approval</span>
        <span class="stat-value">${formatINR(submittedAmt)}</span>
        <span class="stat-sub">${submittedLoans.length} screenshot(s) submitted</span>
      </div>
      <div class="stat-card accent-green">
        <span class="stat-label">Paid &amp; Approved (✓)</span>
        <span class="stat-value">${formatINR(approvedAmt)}</span>
        <span class="stat-sub">${approvedLoans.length} verified loans</span>
      </div>
    `;
  }

  function updateUserTabUI() {
    document.querySelectorAll("[data-user-tab]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.userTab === uiState.userTab);
    });
    $("userTabMonthly").classList.toggle("hidden", uiState.userTab !== "monthly");
    $("userTabOverall").classList.toggle("hidden", uiState.userTab !== "overall");
  }

  function renderUserMonthlyView(myLoans) {
    // Month strip Jan..Dec
    const strip = $("userMonthStrip");
    strip.style.gridTemplateColumns = "repeat(12, minmax(0, 1fr))";
    strip.innerHTML = MONTHS_SHORT.map((mShort, idx) => {
      const mLoans = myLoans.filter((l) => Number(l.month) === idx);
      const pendingCount = mLoans.filter((l) => l.status !== "approved").length;
      const countText = mLoans.length === 0 ? "0" : pendingCount === 0 ? "✓" : `${pendingCount} due`;
      return `
        <button type="button" class="month-pill ${uiState.userSelectedMonth === idx ? "active" : ""}" data-user-month="${idx}">
          <span>${mShort}</span>
          <span class="m-count">${countText}</span>
        </button>
      `;
    }).join("");

    const mIdx = Number(uiState.userSelectedMonth);
    const monthLoans = myLoans
      .filter((l) => Number(l.month) === mIdx)
      .sort((a, b) => a.dueDay - b.dueDay);

    $("userMonthHeading").textContent = `${MONTHS[mIdx]} ${uiState.userSelectedYear} — Loan Schedule`;
    $("userMonthSubheading").textContent =
      monthLoans.length > 0
        ? `इस महीने में कुल ${monthLoans.length} लोन शेड्यूल हैं। पेमेंट के बाद स्क्रीनशॉट अपलोड करें।`
        : `No loans scheduled for ${MONTHS[mIdx]} ${uiState.userSelectedYear}.`;

    const mTotal = monthLoans.reduce((s, l) => s + Number(l.amount), 0);
    const mRemaining = monthLoans
      .filter((l) => l.status !== "approved")
      .reduce((s, l) => s + Number(l.amount), 0);

    $("userMonthSummaryPills").innerHTML = `
      <span class="pill-info">Month Total: ${formatINR(mTotal)}</span>
      <span class="pill-info" style="background:var(--danger-soft); color:var(--danger)">Pending: ${formatINR(mRemaining)}</span>
    `;

    const tbody = $("userMonthlyTableBody");
    if (monthLoans.length === 0) {
      tbody.innerHTML = `<tr><td colspan="5" class="empty-state">No EMIs due in ${MONTHS[mIdx]} ${uiState.userSelectedYear}.</td></tr>`;
      return;
    }

    tbody.innerHTML = monthLoans
      .map((l) => `
        <tr class="${l.status === "approved" ? "row-approved" : ""}">
          <td>
            <div class="app-title">${escapeHTML(l.appName)}</div>
            ${l.notes ? `<div class="app-note">${escapeHTML(l.notes)}</div>` : ""}
            ${l.status === "rejected" && l.rejectReason ? `<div class="app-note" style="color:var(--danger)">Admin Note: ${escapeHTML(l.rejectReason)}</div>` : ""}
          </td>
          <td>
            <strong>${formatDueDate(l.year, l.month, l.dueDay)}</strong>
            <div class="app-note">${getDueDayHint(l)}</div>
          </td>
          <td class="amount-cell">${formatINR(l.amount)}</td>
          <td>${renderStatusBadge(l)}</td>
          <td class="text-right">${renderUserActionButtons(l)}</td>
        </tr>
      `)
      .join("");
  }

  function renderUserOverallView(myLoans) {
    document.querySelectorAll("#userOverallFilters .filter-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.ufilter === uiState.userOverallFilter);
    });

    const filtered = myLoans
      .filter((l) => {
        if (uiState.userOverallFilter === "unpaid") return l.status === "unpaid" || l.status === "rejected";
        if (uiState.userOverallFilter === "submitted") return l.status === "submitted";
        if (uiState.userOverallFilter === "approved") return l.status === "approved";
        return true;
      })
      .sort((a, b) => a.month - b.month || a.dueDay - b.dueDay);

    const tbody = $("userOverallTableBody");
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="empty-state">No EMIs found under this filter.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtered
      .map((l) => `
        <tr class="${l.status === "approved" ? "row-approved" : ""}">
          <td><strong>${MONTHS[l.month]}</strong></td>
          <td>
            <div class="app-title">${escapeHTML(l.appName)}</div>
            ${l.notes ? `<div class="app-note">${escapeHTML(l.notes)}</div>` : ""}
          </td>
          <td>${formatDueDate(l.year, l.month, l.dueDay)}</td>
          <td class="amount-cell">${formatINR(l.amount)}</td>
          <td>${renderStatusBadge(l)}</td>
          <td class="text-right">${renderUserActionButtons(l)}</td>
        </tr>
      `)
      .join("");
  }

  function getDueDayHint(loan) {
    if (loan.status === "approved") return "Completed";
    if (loan.status === "submitted") return "Proof uploaded";
    const diff = daysUntilDue(loan.year, loan.month, loan.dueDay);
    if (diff < 0) return `Overdue by ${Math.abs(diff)} day(s)`;
    if (diff === 0) return "Due Today!";
    if (diff === 1) return "Due Tomorrow";
    return `Due in ${diff} days`;
  }

  function renderStatusBadge(loan) {
    if (loan.status === "approved") {
      return `<span class="status-badge status-approved"><span class="green-tick">✓</span> Paid &amp; Approved</span>`;
    }
    if (loan.status === "submitted") {
      return `<span class="status-badge status-submitted">⏳ Pending Approval</span>`;
    }
    if (loan.status === "rejected") {
      return `<span class="status-badge status-rejected">✕ Rejected — Re-upload</span>`;
    }
    const diff = daysUntilDue(loan.year, loan.month, loan.dueDay);
    if (diff < 0) {
      return `<span class="status-badge status-overdue">Overdue</span>`;
    }
    if (diff === 0) {
      return `<span class="status-badge status-overdue">Due Today</span>`;
    }
    return `<span class="status-badge status-unpaid">Pending Payment</span>`;
  }

  function renderUserActionButtons(loan) {
    if (loan.status === "approved") {
      return `
        <div class="action-group">
          <button type="button" class="btn btn-outline btn-xs" data-view-proof="${loan.id}">View Receipt</button>
        </div>
      `;
    }
    if (loan.status === "submitted") {
      return `
        <div class="action-group">
          <button type="button" class="btn btn-outline btn-xs" data-view-proof="${loan.id}">View Proof</button>
        </div>
      `;
    }
    return `
      <div class="action-group">
        <button type="button" class="btn btn-primary btn-xs" data-open-upload="${loan.id}">
          ${loan.status === "rejected" ? "Re-upload Screenshot" : "Upload Screenshot"}
        </button>
      </div>
    `;
  }

  // ---------------- SCREENSHOT UPLOAD & IMAGE COMPRESSION ----------------
  function openUploadModal(loanId) {
    const loan = db.loans.find((l) => l.id === loanId);
    if (!loan) return;

    uiState.pendingUploadDataUrl = "";
    $("uploadLoanId").value = loan.id;
    $("uploadProofForm").reset();
    $("proofPreviewWrap").classList.add("hidden");

    $("uploadLoanSummary").innerHTML = `
      <div><strong>Loan App:</strong> ${escapeHTML(loan.appName)}</div>
      <div><strong>Due Date:</strong> ${formatDueDate(loan.year, loan.month, loan.dueDay)}</div>
      <div><strong>Amount:</strong> ${formatINR(loan.amount)}</div>
    `;

    $("uploadModal").classList.remove("hidden");
  }

  function handleProofFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (evt) {
      const img = new Image();
      img.onload = function () {
        // Compress & resize to max 900px width so localStorage stays fast and spacious
        const maxDim = 900;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const compressedUrl = canvas.toDataURL("image/jpeg", 0.78);

        uiState.pendingUploadDataUrl = compressedUrl;
        $("proofPreviewImg").src = compressedUrl;
        $("proofPreviewWrap").classList.remove("hidden");
      };
      img.src = evt.target.result;
    };
    reader.readAsDataURL(file);
  }

  function handleSubmitProof(e) {
    e.preventDefault();
    const loanId = $("uploadLoanId").value;
    const note = $("proofNoteInput").value.trim();
    if (!uiState.pendingUploadDataUrl) {
      showToast("Please select a payment screenshot image.", "error");
      return;
    }

    const loan = db.loans.find((l) => l.id === loanId);
    if (!loan) return;

    loan.proofImage = uiState.pendingUploadDataUrl;
    loan.proofNote = note;
    loan.status = "submitted";
    loan.submittedAt = new Date().toISOString();
    loan.rejectReason = "";

    saveDB(db);
    $("uploadModal").classList.add("hidden");
    renderUserPortal();
    showToast("Screenshot submitted! Waiting for Admin approval.", "success");
  }

  function openProofLightbox(loanId) {
    const loan = db.loans.find((l) => l.id === loanId);
    if (!loan || !loan.proofImage) return;
    const user = db.users.find((u) => u.id === loan.userId);
    $("imageModalTitle").textContent = `${loan.appName} — ${formatINR(loan.amount)}`;
    $("imageModalImg").src = loan.proofImage;
    $("imageModalMeta").textContent = `User: ${user ? user.name : "N/A"} | Due: ${formatDueDate(
      loan.year,
      loan.month,
      loan.dueDay
    )}${loan.proofNote ? " | Note: " + loan.proofNote : ""}`;
    $("imageModal").classList.remove("hidden");
  }

  // ---------------- EXPORT & RESET ----------------
  function handleExportJSON() {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `loantrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup JSON downloaded!", "success");
  }

  function handleResetDemo() {
    if (!confirm("Reset all users and loan entries back to default demo data?")) return;
    db = createDefaultDB();
    saveDB(db);
    uiState.adminSelectedUserId = db.users[0]?.id || "";
    renderAdminPortal();
    showToast("Demo data restored!", "success");
  }

  // ---------------- EVENT LISTENERS ----------------
  function bindEvents() {
    // Login form
    $("loginForm").addEventListener("submit", handleLogin);
    $("logoutBtn").addEventListener("click", handleLogout);

    $("toggleLoginPass").addEventListener("click", () => {
      const inp = $("loginPassword");
      inp.type = inp.type === "password" ? "text" : "password";
    });

    document.querySelectorAll(".demo-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        $("loginId").value = btn.dataset.email;
        $("loginPassword").value = btn.dataset.pass;
        $("loginError").classList.add("hidden");
      });
    });

    // Notification dropdown toggle
    $("notifBellBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      $("notifDropdown").classList.toggle("hidden");
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest("#notifWrapper")) {
        $("notifDropdown").classList.add("hidden");
      }
    });

    // Admin Tabs
    document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.adminTab = btn.dataset.adminTab;
        renderAdminPortal();
      });
    });

    // User Tabs
    document.querySelectorAll("[data-user-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        uiState.userTab = btn.dataset.userTab;
        renderUserPortal();
      });
    });

    // Forms
    $("createUserForm").addEventListener("submit", handleCreateUser);
    $("loanEntryForm").addEventListener("submit", handleSaveLoanEntry);
    $("cancelEditLoanBtn").addEventListener("click", resetLoanForm);
    $("uploadProofForm").addEventListener("submit", handleSubmitProof);
    $("proofFileInput").addEventListener("change", handleProofFileChange);

    // Repeat months checkbox
    $("repeatAllMonths").addEventListener("change", (e) => {
      const picker = $("repeatMonthsPicker");
      picker.classList.toggle("hidden", !e.target.checked);
      if (e.target.checked) {
        // Pre-check from selected month to December
        const startMonth = Number($("loanMonth").value);
        document.querySelectorAll(".repeat-month-cb").forEach((cb) => {
          cb.checked = Number(cb.value) >= startMonth;
        });
      }
    });

    // Feeding selectors
    $("feedUserSelect").addEventListener("change", (e) => {
      uiState.adminSelectedUserId = e.target.value;
      resetLoanForm();
      renderAdminFeeding();
    });
    $("feedYearSelect").addEventListener("change", (e) => {
      uiState.adminSelectedYear = Number(e.target.value);
      renderAdminFeeding();
    });
    $("userYearSelect").addEventListener("change", (e) => {
      uiState.userSelectedYear = Number(e.target.value);
      renderUserPortal();
    });

    // Admin Backup & Reset
    $("exportDataBtn").addEventListener("click", handleExportJSON);
    $("resetDemoBtn").addEventListener("click", handleResetDemo);

    // Global delegated clicks
    document.addEventListener("click", (e) => {
      const feedUserBtn = e.target.closest("[data-feed-user]");
      if (feedUserBtn) {
        uiState.adminSelectedUserId = feedUserBtn.dataset.feedUser;
        uiState.adminTab = "feeding";
        resetLoanForm();
        renderAdminPortal();
        return;
      }

      const delUserBtn = e.target.closest("[data-delete-user]");
      if (delUserBtn) {
        handleDeleteUser(delUserBtn.dataset.deleteUser);
        return;
      }

      const adminMonthBtn = e.target.closest("[data-admin-month]");
      if (adminMonthBtn) {
        const val = adminMonthBtn.dataset.adminMonth;
        uiState.adminSelectedMonth = val === "all" ? "all" : Number(val);
        renderAdminFeeding();
        return;
      }

      const userMonthBtn = e.target.closest("[data-user-month]");
      if (userMonthBtn) {
        uiState.userSelectedMonth = Number(userMonthBtn.dataset.userMonth);
        renderUserPortal();
        return;
      }

      const editLoanBtn = e.target.closest("[data-edit-loan]");
      if (editLoanBtn) {
        startEditLoan(editLoanBtn.dataset.editLoan);
        return;
      }

      const delLoanBtn = e.target.closest("[data-delete-loan]");
      if (delLoanBtn) {
        handleDeleteLoan(delLoanBtn.dataset.deleteLoan);
        return;
      }

      const approvalFilterBtn = e.target.closest("#approvalFilterPills .filter-pill");
      if (approvalFilterBtn) {
        uiState.approvalFilter = approvalFilterBtn.dataset.filter;
        renderAdminApprovals();
        return;
      }

      const userOverallFilterBtn = e.target.closest("#userOverallFilters .filter-pill");
      if (userOverallFilterBtn) {
        uiState.userOverallFilter = userOverallFilterBtn.dataset.ufilter;
        renderUserPortal();
        return;
      }

      const approveBtn = e.target.closest("[data-approve-loan]");
      if (approveBtn) {
        handleApproveLoan(approveBtn.dataset.approveLoan);
        return;
      }

      const rejectBtn = e.target.closest("[data-reject-loan]");
      if (rejectBtn) {
        handleRejectLoan(rejectBtn.dataset.rejectLoan);
        return;
      }

      const uploadBtn = e.target.closest("[data-open-upload]");
      if (uploadBtn) {
        openUploadModal(uploadBtn.dataset.openUpload);
        return;
      }

      const viewProofBtn = e.target.closest("[data-view-proof]");
      if (viewProofBtn) {
        openProofLightbox(viewProofBtn.dataset.viewProof);
        return;
      }

      const closeModalBtn = e.target.closest("[data-close-modal]");
      if (closeModalBtn) {
        $(closeModalBtn.dataset.closeModal).classList.add("hidden");
        return;
      }

      if (e.target.classList.contains("modal-backdrop")) {
        e.target.classList.add("hidden");
      }
    });
  }

  // Boot
  initStaticSelectors();
  bindEvents();
  renderApp();
})();
