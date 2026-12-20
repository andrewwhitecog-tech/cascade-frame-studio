/* Cascade Frame Studio — Static Public Client Console (Zero Backend Required) */

const CONTACT_EMAIL = "andrew.white.cog@gmail.com";
const W2_SEAT_MONTHLY = 6650;
const FOUNDER_FLOOR = 7000;
const RESERVE_RATIO = 0.10;

const TIERS = {
  pilot: { name: "72-Hour Proof Pilot", price: 850, deposit: 425, spots: 1, stills: 3, trailers: 0, sla: 72 },
  sprint: { name: "Sprint Reel", price: 2500, deposit: 2500, spots: 4, stills: 6, trailers: 0, sla: 72 },
  motion_desk: { name: "Brand Motion Desk", price: 4200, deposit: 4200, spots: 8, stills: 12, trailers: 1, sla: 72 },
  launch_studio: { name: "Full Launch Studio", price: 6000, deposit: 6000, spots: 14, stills: 20, trailers: 2, sla: 48 },
};

const ROLE_LADDER = [
  { seat: 1, title: "Remote Creative Producer & QA Lead", base: 62000 },
  { seat: 2, title: "Remote Motion Designer & 3D Technical Artist", base: 66000 },
  { seat: 3, title: "Remote Client Partnerships & Growth Lead", base: 58000 },
  { seat: 4, title: "Remote Senior Video Editor & Sound Mixer", base: 64000 },
  { seat: 5, title: "Remote 3D Lighting & Look-Dev Artist", base: 68000 },
];

const state = {
  assets: [],
  activeAssetIdx: 0,
  monitorMode: "master",
  clients: { sprint: 0, motion_desk: 4, launch_studio: 0 },
  payment: "card",
  lastBriefText: "",
  lastBriefJson: "",
};

function fmtUsd(n) {
  return "$" + Math.round(Number(n || 0)).toLocaleString("en-US");
}

async function init() {
  const res = await fetch("./assets/public_reels.json");
  state.assets = await res.json();
  document.getElementById("slate-asset-count").textContent = `${state.assets.length} VERIFIED MASTERS`;

  const params = new URLSearchParams(window.location.search);
  const requestedReel = (params.get("reel") || "").trim().toLowerCase();
  let startIdx = 0;
  if (requestedReel) {
    const found = state.assets.findIndex(a => a.id.toLowerCase() === requestedReel || a.full_id.toLowerCase() === requestedReel);
    if (found >= 0) {
      startIdx = found;
      const banner = document.getElementById("deep-link-banner");
      banner.style.display = "block";
      banner.textContent = `CUSTOM 6-SECOND SPEC PROOF LOADED // ${state.assets[found].title.toUpperCase()} (${state.assets[found].specs})`;
    }
  }

  renderChannelRack();
  selectAsset(startIdx);
  renderEconomics();
  document.getElementById("intake-form").addEventListener("submit", handleSlateSubmit);
}

function renderChannelRack() {
  const rack = document.getElementById("channel-rack");
  rack.innerHTML = "";
  state.assets.forEach((asset, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "channel-item" + (idx === state.activeAssetIdx ? " active" : "");
    btn.onclick = () => selectAsset(idx);
    const mb = (asset.bytes / (1024 * 1024)).toFixed(1);
    btn.innerHTML = `
      <div class="ch-num">CH-0${idx + 1} · ${asset.type.toUpperCase()} · ${mb} MB</div>
      <div class="ch-title">${asset.title}</div>
      <div class="ch-meta">${asset.vertical}</div>
      <div class="ch-hash">SHA-256: ${asset.sha256_short}… · ${asset.qa_status}</div>
    `;
    rack.appendChild(btn);
  });
}

function selectAsset(idx) {
  state.activeAssetIdx = idx;
  state.monitorMode = "master";
  renderChannelRack();
  renderMonitor();
}

function setMonitorMode(mode) {
  const asset = state.assets[state.activeAssetIdx];
  if (!asset) return;
  if (mode === "qa" && !asset.qa_sheet_url) return;
  state.monitorMode = mode;
  renderMonitor();
}

function renderMonitor() {
  const asset = state.assets[state.activeAssetIdx];
  if (!asset) return;
  const vid = document.getElementById("mon-video");
  const img = document.getElementById("mon-image");
  const btnMaster = document.getElementById("btn-view-master");
  const btnQa = document.getElementById("btn-view-qa");

  document.getElementById("mon-channel-tag").textContent = `CH-0${state.activeAssetIdx + 1} // ${asset.title.toUpperCase()}`;
  document.getElementById("mon-specs").textContent = asset.specs;
  document.getElementById("mon-qa-badge").textContent = `${asset.qa_status} · SHA ${asset.sha256_short}`;

  btnQa.style.display = asset.qa_sheet_url ? "inline-block" : "none";
  btnMaster.classList.toggle("active", state.monitorMode === "master");
  btnQa.classList.toggle("active", state.monitorMode === "qa");

  if (state.monitorMode === "qa" && asset.qa_sheet_url) {
    vid.pause();
    vid.style.display = "none";
    img.style.display = "block";
    img.src = asset.qa_sheet_url;
    img.alt = `${asset.title} 6-frame QA contact sheet`;
  } else if (asset.type === "video") {
    img.style.display = "none";
    vid.style.display = "block";
    vid.src = asset.url;
    vid.load();
  } else {
    vid.pause();
    vid.style.display = "none";
    img.style.display = "block";
    img.src = asset.url;
    img.alt = asset.title;
  }
}

function selectTier(tierId) {
  const sel = document.getElementById("f-tier");
  if (sel) sel.value = tierId;
  document.getElementById("slate").scrollIntoView({ behavior: "smooth" });
}

function stepClients(tierKey, delta) {
  state.clients[tierKey] = Math.max(0, Math.min(30, state.clients[tierKey] + delta));
  document.getElementById(`count-${tierKey}`).textContent = String(state.clients[tierKey]);
  renderEconomics();
}

function setPayment(method) {
  state.payment = method;
  document.getElementById("pay-card").classList.toggle("active", method === "card");
  document.getElementById("pay-ach").classList.toggle("active", method === "ach");
  renderEconomics();
}

function renderEconomics() {
  const s = state.clients.sprint;
  const m = state.clients.motion_desk;
  const l = state.clients.launch_studio;
  const total = s + m + l;

  const mrr = s * 2500 + m * 4200 + l * 6000;
  const arr = mrr * 12;
  const rate = state.payment === "ach" ? 0.008 : 0.029;
  const fee = mrr * rate + (total ? 0.30 * total : 0);
  const ops = fee + total * 150;
  const profit = mrr - ops;
  const marginPct = mrr > 0 ? ((profit / mrr) * 100).toFixed(1) : "0.0";

  const reserve = profit > 0 ? profit * RESERVE_RATIO : 0;
  const payrollPool = Math.max(0, profit - FOUNDER_FLOOR - reserve);
  const seats = Math.floor(payrollPool / W2_SEAT_MONTHLY);
  const payroll = seats * W2_SEAT_MONTHLY;
  const benefitsYr = seats * (800 + 150 + 124) * 12;
  const founder = profit - payroll;
  const reserveReq = (seats + 1) * W2_SEAT_MONTHLY * 2;
  const gap = Math.max(0, (seats + 1) * W2_SEAT_MONTHLY - payrollPool);

  const nextRole = ROLE_LADDER[seats] || { seat: seats + 1, title: `Remote Production Specialist #${seats + 1}`, base: 62000 };
  const spots = s * 4 + m * 8 + l * 14;
  const stills = s * 6 + m * 12 + l * 20;
  const trailers = m * 1 + l * 2;
  const pieces = spots + Math.floor(stills / 6) + trailers * 2;
  const utilPct = Math.min(100, (pieces / 500) * 100).toFixed(1);

  document.getElementById("econ-w2-seats").textContent = String(seats);
  document.getElementById("econ-mrr").textContent = fmtUsd(mrr);
  document.getElementById("econ-arr").textContent = fmtUsd(arr);
  document.getElementById("econ-ops").textContent = fmtUsd(ops);
  document.getElementById("econ-margin").textContent = `${fmtUsd(profit)} (${marginPct}%)`;
  document.getElementById("econ-payroll").textContent = fmtUsd(payroll);
  document.getElementById("econ-benefits").textContent = `${fmtUsd(benefitsYr)} / yr`;
  document.getElementById("econ-founder").textContent = fmtUsd(founder);
  document.getElementById("econ-reserve").textContent = fmtUsd(reserveReq);
  document.getElementById("econ-next-role").textContent = `Seat #${nextRole.seat}: ${nextRole.title} (${fmtUsd(nextRole.base)} base + full benefits)`;
  document.getElementById("econ-next-gap").textContent = `Gap to unlock next W-2 seat: ${fmtUsd(gap)}/mo net · Load: ${spots} spots, ${stills} stills, ${trailers} trailers/mo (${utilPct}% studio capacity)`;
  document.getElementById("econ-util-bar").style.width = `${Math.max(4, Number(utilPct))}%`;
}

function handleSlateSubmit(ev) {
  ev.preventDefault();
  const fd = new FormData(ev.target);
  const d = Object.fromEntries(fd.entries());
  const t = TIERS[d.tier] || TIERS.pilot;

  const summary = [
    `CASCADE FRAME COMMERCIAL PRODUCTION SLATE`,
    `=========================================`,
    `Company:       ${d.company}`,
    `Contact:       ${d.contact_name} <${d.contact_email}>`,
    `Engagement:    ${t.name} (${fmtUsd(t.price)} | Deposit ${fmtUsd(t.deposit)} | ${t.sla}h SLA)`,
    `Vertical:      ${d.vertical}`,
    `Aspect Ratio:  ${d.aspect}`,
    `Campaign:      ${d.project_title}`,
    `Reference URL: ${d.reference_url || "None provided"}`,
    ``,
    `Creative Brief:`,
    d.creative_brief,
  ].join("\n");

  state.lastBriefText = summary;
  state.lastBriefJson = JSON.stringify({ ...d, tier_details: t, created_utc: new Date().toISOString() }, null, 2);

  const out = document.getElementById("receipt-output");
  out.style.color = "var(--emerald)";
  out.textContent = summary;

  const subject = encodeURIComponent(`[Cascade Frame Brief] ${d.company} — ${t.name} (${d.project_title})`);
  const body = encodeURIComponent(summary);
  const mailto = document.getElementById("btn-mailto");
  mailto.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;

  const actions = document.getElementById("brief-actions");
  actions.style.display = "flex";
  document.getElementById("btn-copy-brief").onclick = (e) => {
    navigator.clipboard.writeText(state.lastBriefText);
    e.target.textContent = "Copied!";
    setTimeout(() => { e.target.textContent = "Copy Brief Text"; }, 1800);
  };
  document.getElementById("btn-dl-json").onclick = () => {
    const blob = new Blob([state.lastBriefJson], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `cascade_frame_brief_${d.company.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.json`;
    a.click();
  };
}

window.selectTier = selectTier;
window.stepClients = stepClients;
window.setPayment = setPayment;
window.setMonitorMode = setMonitorMode;

document.addEventListener("DOMContentLoaded", init);
