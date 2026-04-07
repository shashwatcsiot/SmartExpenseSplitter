const STORAGE_KEY = "splitwise-lite-state-v1";

const elements = {
  groupForm: document.querySelector("#groupForm"),
  groupName: document.querySelector("#groupName"),
  groupList: document.querySelector("#groupList"),
  memberForm: document.querySelector("#memberForm"),
  memberName: document.querySelector("#memberName"),
  memberList: document.querySelector("#memberList"),
  memberCount: document.querySelector("#memberCount"),
  expenseForm: document.querySelector("#expenseForm"),
  expenseDescription: document.querySelector("#expenseDescription"),
  expenseAmount: document.querySelector("#expenseAmount"),
  expensePayer: document.querySelector("#expensePayer"),
  expenseDate: document.querySelector("#expenseDate"),
  expenseCategory: document.querySelector("#expenseCategory"),
  splitType: document.querySelector("#splitType"),
  participantChecklist: document.querySelector("#participantChecklist"),
  customSplitBox: document.querySelector("#customSplitBox"),
  customSplitInputs: document.querySelector("#customSplitInputs"),
  customSplitHint: document.querySelector("#customSplitHint"),
  metricsGrid: document.querySelector("#metricsGrid"),
  balanceList: document.querySelector("#balanceList"),
  settlementList: document.querySelector("#settlementList"),
  expenseList: document.querySelector("#expenseList"),
  insightList: document.querySelector("#insightList"),
  categoryChart: document.querySelector("#categoryChart"),
  activeGroupTitle: document.querySelector("#activeGroupTitle"),
  activeGroupMeta: document.querySelector("#activeGroupMeta"),
  emptyState: document.querySelector("#emptyState"),
  dashboard: document.querySelector("#dashboard"),
  metricCardTemplate: document.querySelector("#metricCardTemplate"),
  seedDataBtn: document.querySelector("#seedDataBtn"),
};

let state = loadState();

init();

function init() {
  elements.expenseDate.value = todayInputValue();

  elements.groupForm.addEventListener("submit", handleCreateGroup);
  elements.memberForm.addEventListener("submit", handleAddMember);
  elements.expenseForm.addEventListener("submit", handleAddExpense);
  elements.splitType.addEventListener("change", renderSplitControls);
  elements.participantChecklist.addEventListener("change", renderSplitControls);
  elements.seedDataBtn.addEventListener("click", seedDemoData);

  render();
}

function loadState() {
  const fallback = { groups: [], activeGroupId: null };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function todayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function getActiveGroup() {
  return state.groups.find((group) => group.id === state.activeGroupId) || null;
}

function handleCreateGroup(event) {
  event.preventDefault();
  const name = elements.groupName.value.trim();
  if (!name) return;

  const group = {
    id: uid("group"),
    name,
    createdAt: new Date().toISOString(),
    members: [],
    expenses: [],
  };

  state.groups.unshift(group);
  state.activeGroupId = group.id;
  saveState();
  elements.groupForm.reset();
  render();
}

function handleAddMember(event) {
  event.preventDefault();
  const group = getActiveGroup();
  if (!group) return;

  const name = elements.memberName.value.trim();
  if (!name) return;

  group.members.push({ id: uid("member"), name });
  saveState();
  elements.memberForm.reset();
  render();
}

function handleAddExpense(event) {
  event.preventDefault();
  const group = getActiveGroup();
  if (!group || group.members.length === 0) return;

  const description = elements.expenseDescription.value.trim();
  const amount = Number(elements.expenseAmount.value);
  const payerId = elements.expensePayer.value;
  const date = elements.expenseDate.value;
  const categoryValue = elements.expenseCategory.value;
  const splitType = elements.splitType.value;
  const participantIds = getSelectedParticipantIds();

  if (!description || !amount || amount <= 0 || !payerId || participantIds.length === 0) {
    return;
  }

  const category = categoryValue === "auto" ? autoCategorize(description) : categoryValue;
  const splits = splitType === "equal"
    ? buildEqualSplits(participantIds, amount)
    : buildCustomSplits(participantIds, amount);

  if (!splits) {
    alert("Custom split amounts must add up exactly to the total expense.");
    return;
  }

  group.expenses.unshift({
    id: uid("expense"),
    description,
    amount: round2(amount),
    payerId,
    date,
    category,
    splitType,
    participantIds,
    splits,
    createdAt: new Date().toISOString(),
  });

  saveState();
  elements.expenseForm.reset();
  elements.expenseDate.value = todayInputValue();
  render();
}

function buildEqualSplits(participantIds, totalAmount) {
  const base = round2(totalAmount / participantIds.length);
  let runningTotal = 0;

  return participantIds.map((memberId, index) => {
    const share = index === participantIds.length - 1 ? round2(totalAmount - runningTotal) : base;
    runningTotal += share;
    return { memberId, share };
  });
}

function buildCustomSplits(participantIds, totalAmount) {
  const splits = participantIds.map((memberId) => {
    const input = document.querySelector(`[data-member-share="${memberId}"]`);
    return { memberId, share: round2(Number(input?.value || 0)) };
  });

  const sum = round2(splits.reduce((total, item) => total + item.share, 0));
  return Math.abs(sum - round2(totalAmount)) < 0.01 ? splits : null;
}

function getSelectedParticipantIds() {
  return [...elements.participantChecklist.querySelectorAll("input[type='checkbox']:checked")]
    .map((input) => input.value);
}

function render() {
  renderGroupList();

  const group = getActiveGroup();
  const hasGroup = Boolean(group);

  elements.emptyState.classList.toggle("hidden", hasGroup);
  elements.dashboard.classList.toggle("hidden", !hasGroup);

  if (!group) {
    elements.activeGroupTitle.textContent = "Create a group to begin";
    elements.activeGroupMeta.textContent = "Track payments, split costs equally or custom, and see settlements instantly.";
    return;
  }

  elements.activeGroupTitle.textContent = group.name;
  elements.activeGroupMeta.textContent = `${group.members.length} members · ${group.expenses.length} expenses logged`;

  renderMembers(group);
  renderExpenseForm(group);
  renderDashboard(group);
}

function renderGroupList() {
  if (state.groups.length === 0) {
    elements.groupList.innerHTML = `<div class="group-card"><p class="muted">No groups yet. Create one to get started.</p></div>`;
    return;
  }

  elements.groupList.innerHTML = state.groups.map((group) => `
    <article class="group-card ${group.id === state.activeGroupId ? "active" : ""}" data-group-id="${group.id}">
      <h3>${escapeHtml(group.name)}</h3>
      <p class="muted">${group.members.length} members · ${group.expenses.length} expenses</p>
    </article>
  `).join("");

  elements.groupList.querySelectorAll("[data-group-id]").forEach((card) => {
    card.addEventListener("click", () => {
      state.activeGroupId = card.dataset.groupId;
      saveState();
      render();
    });
  });
}

function renderMembers(group) {
  elements.memberCount.textContent = `${group.members.length} ${group.members.length === 1 ? "person" : "people"}`;

  if (group.members.length === 0) {
    elements.memberList.innerHTML = `<div class="member-chip muted">Add members to start splitting</div>`;
    return;
  }

  elements.memberList.innerHTML = group.members.map((member) => `
    <div class="member-chip">${escapeHtml(member.name)}</div>
  `).join("");
}

function renderExpenseForm(group) {
  const options = group.members.map((member) => `
    <option value="${member.id}">${escapeHtml(member.name)}</option>
  `).join("");

  elements.expensePayer.innerHTML = options || `<option value="">Add members first</option>`;

  elements.participantChecklist.innerHTML = group.members.length === 0
    ? `<p class="muted">Add members first.</p>`
    : group.members.map((member) => `
      <label class="checkbox-label">
        <input type="checkbox" value="${member.id}" checked>
        <span>${escapeHtml(member.name)}</span>
      </label>
    `).join("");

  renderSplitControls();
}

function renderSplitControls() {
  const splitType = elements.splitType.value;
  const selectedIds = getSelectedParticipantIds();
  const group = getActiveGroup();
  const membersById = new Map((group?.members || []).map((member) => [member.id, member]));

  elements.customSplitBox.classList.toggle("hidden", splitType !== "custom");

  if (splitType !== "custom") return;

  if (selectedIds.length === 0) {
    elements.customSplitHint.textContent = "Select at least one participant.";
    elements.customSplitInputs.innerHTML = "";
    return;
  }

  elements.customSplitHint.textContent = "Enter exact amounts that add up to the expense total.";
  elements.customSplitInputs.innerHTML = selectedIds.map((memberId) => `
    <label class="custom-input-row">
      <span>${escapeHtml(membersById.get(memberId)?.name || "Member")}</span>
      <input data-member-share="${memberId}" type="number" min="0" step="0.01" placeholder="0.00">
    </label>
  `).join("");
}

function renderDashboard(group) {
  const summary = calculateSummary(group);
  renderMetrics(summary);
  renderBalances(summary, group);
  renderSettlements(summary, group);
  renderExpenses(group);
  renderInsights(summary, group);
}

function calculateSummary(group) {
  const balances = Object.fromEntries(group.members.map((member) => [member.id, 0]));
  const categoryTotals = {};

  for (const expense of group.expenses) {
    balances[expense.payerId] = round2((balances[expense.payerId] || 0) + expense.amount);
    categoryTotals[expense.category] = round2((categoryTotals[expense.category] || 0) + expense.amount);

    for (const split of expense.splits) {
      balances[split.memberId] = round2((balances[split.memberId] || 0) - split.share);
    }
  }

  const settlements = simplifyDebts(balances);
  const totalSpent = round2(group.expenses.reduce((sum, expense) => sum + expense.amount, 0));
  const perHead = group.members.length ? round2(totalSpent / group.members.length) : 0;

  return {
    balances,
    settlements,
    categoryTotals,
    totalSpent,
    perHead,
    expenseCount: group.expenses.length,
  };
}

function simplifyDebts(balances) {
  const creditors = [];
  const debtors = [];

  Object.entries(balances).forEach(([memberId, amount]) => {
    const rounded = round2(amount);
    if (rounded > 0.009) creditors.push({ memberId, amount: rounded });
    if (rounded < -0.009) debtors.push({ memberId, amount: Math.abs(rounded) });
  });

  creditors.sort((a, b) => b.amount - a.amount);
  debtors.sort((a, b) => b.amount - a.amount);

  const settlements = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const payment = round2(Math.min(debtor.amount, creditor.amount));

    settlements.push({
      from: debtor.memberId,
      to: creditor.memberId,
      amount: payment,
    });

    debtor.amount = round2(debtor.amount - payment);
    creditor.amount = round2(creditor.amount - payment);

    if (debtor.amount < 0.01) i += 1;
    if (creditor.amount < 0.01) j += 1;
  }

  return settlements;
}

function renderMetrics(summary) {
  const richestCategory = Object.entries(summary.categoryTotals).sort((a, b) => b[1] - a[1])[0];
  const metrics = [
    {
      label: "Total spent",
      value: formatCurrency(summary.totalSpent),
      subtext: `${summary.expenseCount} shared expenses`,
    },
    {
      label: "Per member",
      value: formatCurrency(summary.perHead),
      subtext: "Average share across the group",
    },
    {
      label: "Settlements",
      value: String(summary.settlements.length),
      subtext: summary.settlements.length ? "Payments to close balances" : "All settled up",
    },
    {
      label: "Top category",
      value: richestCategory ? richestCategory[0] : "None",
      subtext: richestCategory ? formatCurrency(richestCategory[1]) : "No spending yet",
    },
  ];

  elements.metricsGrid.innerHTML = "";
  metrics.forEach((metric) => {
    const card = elements.metricCardTemplate.content.firstElementChild.cloneNode(true);
    card.querySelector(".metric-label").textContent = metric.label;
    card.querySelector(".metric-value").textContent = metric.value;
    card.querySelector(".metric-subtext").textContent = metric.subtext;
    elements.metricsGrid.appendChild(card);
  });
}

function renderBalances(summary, group) {
  if (group.members.length === 0) {
    elements.balanceList.innerHTML = `<div class="balance-card"><p class="muted">Add members to calculate balances.</p></div>`;
    return;
  }

  const membersById = new Map(group.members.map((member) => [member.id, member.name]));
  const ordered = [...group.members].sort((a, b) => (summary.balances[b.id] || 0) - (summary.balances[a.id] || 0));

  elements.balanceList.innerHTML = ordered.map((member) => {
    const balance = round2(summary.balances[member.id] || 0);
    const tone = balance > 0 ? "positive" : balance < 0 ? "negative" : "";
    const label = balance > 0 ? "gets back" : balance < 0 ? "owes" : "settled";
    return `
      <article class="balance-card">
        <strong>${escapeHtml(membersById.get(member.id) || member.name)}</strong>
        <span class="${tone}">${label} ${formatCurrency(Math.abs(balance))}</span>
      </article>
    `;
  }).join("");
}

function renderSettlements(summary, group) {
  if (summary.settlements.length === 0) {
    elements.settlementList.innerHTML = `<div class="settlement-card"><p class="muted">No pending settlements. Everyone is square.</p></div>`;
    return;
  }

  const membersById = new Map(group.members.map((member) => [member.id, member.name]));

  elements.settlementList.innerHTML = summary.settlements.map((item) => `
    <article class="settlement-card">
      <strong>${escapeHtml(membersById.get(item.from) || "Member")}</strong>
      <span>pays <strong>${formatCurrency(item.amount)}</strong> to ${escapeHtml(membersById.get(item.to) || "Member")}</span>
    </article>
  `).join("");
}

function renderExpenses(group) {
  if (group.expenses.length === 0) {
    elements.expenseList.innerHTML = `<div class="expense-card"><p class="muted">No expenses yet. Add one to start tracking.</p></div>`;
    return;
  }

  const membersById = new Map(group.members.map((member) => [member.id, member.name]));
  elements.expenseList.innerHTML = group.expenses.map((expense) => {
    const splitSummary = expense.splits
      .map((split) => `${membersById.get(split.memberId) || "Member"}: ${formatCurrency(split.share)}`)
      .join(" · ");

    return `
      <article class="expense-card">
        <h3>${escapeHtml(expense.description)}</h3>
        <span class="muted">${formatDate(expense.date)} · ${escapeHtml(expense.category)} · Paid by ${escapeHtml(membersById.get(expense.payerId) || "Member")}</span>
        <strong>${formatCurrency(expense.amount)}</strong>
        <span class="muted">${expense.splitType === "equal" ? "Equal split" : "Custom split"} · ${escapeHtml(splitSummary)}</span>
      </article>
    `;
  }).join("");
}

function renderInsights(summary, group) {
  const insights = buildInsights(group, summary);
  elements.insightList.innerHTML = insights.map((text) => `
    <article class="insight-card">${escapeHtml(text)}</article>
  `).join("");

  renderCategoryChart(summary.categoryTotals);
}

function renderCategoryChart(categoryTotals) {
  const entries = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) {
    elements.categoryChart.innerHTML = `<div class="insight-card"><p class="muted">Spending categories will appear here automatically.</p></div>`;
    return;
  }

  const max = entries[0][1];
  elements.categoryChart.innerHTML = entries.map(([category, value]) => `
    <div class="category-row">
      <div class="panel-header">
        <strong>${escapeHtml(category)}</strong>
        <span class="muted">${formatCurrency(value)}</span>
      </div>
      <div class="category-bar"><span style="width:${(value / max) * 100}%"></span></div>
    </div>
  `).join("");
}

function buildInsights(group, summary) {
  if (group.expenses.length === 0) {
    return [
      "The AI-style categorizer will label expenses automatically from their descriptions.",
      "Once you add a few expenses, this panel will surface weekly shifts and the heaviest spending category.",
    ];
  }

  const totalsByCategory = Object.entries(summary.categoryTotals).sort((a, b) => b[1] - a[1]);
  const topCategory = totalsByCategory[0];
  const last7 = totalForLastDays(group.expenses, 7);
  const previous7 = totalForPreviousWindow(group.expenses, 7);
  const percentChange = previous7 > 0 ? round2(((last7 - previous7) / previous7) * 100) : null;
  const biggestPayer = findBiggestPayer(group);

  const insights = [
    `Top spending category is ${topCategory[0]} at ${formatCurrency(topCategory[1])}.`,
    `${biggestPayer.name} has paid the most upfront so far at ${formatCurrency(biggestPayer.amount)}.`,
  ];

  if (percentChange === null) {
    insights.push(`You logged ${formatCurrency(last7)} in the last 7 days. Add more history to unlock week-over-week comparisons.`);
  } else if (percentChange > 0) {
    insights.push(`Spending increased by ${percentChange}% in the last 7 days compared with the previous 7-day window.`);
  } else if (percentChange < 0) {
    insights.push(`Spending dropped by ${Math.abs(percentChange)}% in the last 7 days compared with the previous 7-day window.`);
  } else {
    insights.push("Spending stayed flat across the last two 7-day windows.");
  }

  return insights;
}

function totalForLastDays(expenses, days) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - days);
  return round2(expenses
    .filter((expense) => new Date(expense.date) >= start)
    .reduce((sum, expense) => sum + expense.amount, 0));
}

function totalForPreviousWindow(expenses, days) {
  const end = new Date();
  const currentStart = new Date();
  currentStart.setDate(end.getDate() - days);
  const previousStart = new Date();
  previousStart.setDate(end.getDate() - days * 2);

  return round2(expenses
    .filter((expense) => {
      const date = new Date(expense.date);
      return date >= previousStart && date < currentStart;
    })
    .reduce((sum, expense) => sum + expense.amount, 0));
}

function findBiggestPayer(group) {
  const paid = {};
  for (const expense of group.expenses) {
    paid[expense.payerId] = round2((paid[expense.payerId] || 0) + expense.amount);
  }

  const top = Object.entries(paid).sort((a, b) => b[1] - a[1])[0];
  const member = group.members.find((item) => item.id === top?.[0]);
  return { name: member?.name || "No one", amount: top?.[1] || 0 };
}

function autoCategorize(description) {
  const text = description.toLowerCase();
  const rules = [
    { category: "Food", terms: ["food", "lunch", "dinner", "breakfast", "snack", "restaurant", "cafe", "pizza"] },
    { category: "Travel", terms: ["taxi", "uber", "flight", "train", "bus", "fuel", "petrol", "travel"] },
    { category: "Stay", terms: ["hotel", "airbnb", "rent", "stay", "room", "hostel"] },
    { category: "Utilities", terms: ["electricity", "internet", "wifi", "water", "gas", "utility"] },
    { category: "Entertainment", terms: ["movie", "party", "club", "game", "concert"] },
    { category: "Shopping", terms: ["shopping", "mall", "groceries", "store", "market"] },
  ];

  const match = rules.find((rule) => rule.terms.some((term) => text.includes(term)));
  return match ? match.category : "Other";
}

function seedDemoData() {
  if (state.groups.length > 0 && !confirm("Load demo data and replace your current local data?")) {
    return;
  }

  const groupId = uid("group");
  const members = [
    { id: uid("member"), name: "Aarav" },
    { id: uid("member"), name: "Diya" },
    { id: uid("member"), name: "Kabir" },
    { id: uid("member"), name: "Meera" },
  ];

  const expenses = [
    makeSeedExpense("Beach house stay", 7200, members[0].id, "2026-04-01", "Stay", [1800, 1800, 1800, 1800], members),
    makeSeedExpense("Seafood dinner", 2800, members[1].id, "2026-04-03", "Food", [700, 700, 700, 700], members),
    makeSeedExpense("Airport cab", 1450, members[2].id, "2026-04-04", "Travel", [362.5, 362.5, 362.5, 362.5], members),
    makeSeedExpense("Snacks and drinks", 980, members[3].id, "2026-04-06", "Food", [245, 245, 245, 245], members),
  ];

  state = {
    activeGroupId: groupId,
    groups: [{
      id: groupId,
      name: "Goa Weekend",
      createdAt: new Date().toISOString(),
      members,
      expenses,
    }],
  };

  saveState();
  render();
}

function makeSeedExpense(description, amount, payerId, date, category, shares, members) {
  return {
    id: uid("expense"),
    description,
    amount,
    payerId,
    date,
    category,
    splitType: "equal",
    participantIds: members.map((member) => member.id),
    splits: members.map((member, index) => ({ memberId: member.id, share: shares[index] })),
    createdAt: new Date().toISOString(),
  };
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function round2(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
