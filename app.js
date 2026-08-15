/* ============================================================
   Budget Ledger — dashboard logic
   Reads EXPENSE_DATA (from data.js) and renders KPIs, charts,
   a month rail, and a searchable transaction table.
   ============================================================ */

const PALETTE = ["#d9a441","#c6564b","#3fa796","#6c8ebf","#9080c9","#e08a5f","#7fb0d8","#b5c96a","#d17bb0","#8a92a3"];
const CATEGORY_COLORS = {
  "Essentials (Needs)":"#d9a441",
  "Lifestyle (Wants)":"#c6564b",
  "Savings & Investments":"#3fa796",
  "Emergency Fund & Buffer":"#6c8ebf",
  "Credit Card Payment":"#9080c9",
  "Monthly Bills":"#e08a5f",
  "Uncategorized":"#8a92a3"
};
function colorFor(name){
  if(CATEGORY_COLORS[name]) return CATEGORY_COLORS[name];
  let h=0; for(let i=0;i<name.length;i++) h=(h*31+name.charCodeAt(i))>>>0;
  return PALETTE[h % PALETTE.length];
}

const fmtINR = n => "₹" + Math.round(n).toLocaleString("en-IN");
const fmtINRDec = n => "₹" + n.toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});

/* ---------- chronological month order derived from data ---------- */
const MONTH_ORDER = [...new Set(EXPENSE_DATA.map(r=>r.month))]
  .sort((a,b)=> new Date(EXPENSE_DATA.find(r=>r.month===a).date) - new Date(EXPENSE_DATA.find(r=>r.month===b).date));
const YEARS = [...new Set(EXPENSE_DATA.map(r=>r.year))].sort();

let state = { year: "all", month: "all", page: 1, pageSize: 12, search: "", category: "all" };

/* ---------- filtering ---------- */
function filteredBase(){
  return EXPENSE_DATA.filter(r=>{
    if(state.year!=="all" && r.year!==state.year) return false;
    if(state.month!=="all" && r.month!==state.month) return false;
    return true;
  });
}
function filteredForTable(rows){
  return rows.filter(r=>{
    if(state.category!=="all" && r.category!==state.category) return false;
    if(state.search){
      const q = state.search.toLowerCase();
      if(!(r.detail.toLowerCase().includes(q) || r.category.toLowerCase().includes(q) || r.bank.toLowerCase().includes(q))) return false;
    }
    return true;
  });
}

/* ---------- render: year toggle ---------- */
function renderYearToggle(){
  const el = document.getElementById("yearToggle");
  el.innerHTML = "";
  const mk = (label,val)=>{
    const b=document.createElement("button");
    b.textContent=label;
    if(state.year===val) b.classList.add("active");
    b.onclick=()=>{ state.year=val; state.month="all"; state.page=1; renderAll(); };
    return b;
  };
  el.appendChild(mk("All years","all"));
  YEARS.forEach(y=>el.appendChild(mk(String(y),y)));
}

/* ---------- render: month rail ---------- */
function renderMonthRail(){
  const el = document.getElementById("monthRail");
  el.innerHTML="";
  const months = MONTH_ORDER.filter(m=> state.year==="all" || EXPENSE_DATA.find(r=>r.month===m).year===state.year);

  const allChip=document.createElement("div");
  allChip.className="month-chip"+(state.month==="all"?" active":"");
  allChip.innerHTML = `All months`;
  allChip.onclick=()=>{ state.month="all"; state.page=1; renderAll(); };
  el.appendChild(allChip);

  months.forEach((m,i)=>{
    const chip=document.createElement("div");
    chip.className="month-chip"+(state.month===m?" active":"");
    chip.innerHTML = `<span class="n">${String(i+1).padStart(2,'0')}</span>${m}`;
    chip.onclick=()=>{ state.month=m; state.page=1; renderAll(); };
    el.appendChild(chip);
  });
}

/* ---------- render: hero KPIs ---------- */
function renderHero(rows){
  const total = rows.reduce((s,r)=>s+r.value,0);
  document.getElementById("heroAmount").innerHTML = `<sup>INR</sup>${fmtINR(total)}`;

  const monthsCount = new Set(rows.map(r=>r.month)).size || 1;
  const avgMonth = total/monthsCount;
  const txCount = rows.length;
  const days = new Set(rows.map(r=>r.date)).size;

  document.getElementById("statAvg").textContent = fmtINR(avgMonth);
  document.getElementById("statTx").textContent = txCount.toLocaleString("en-IN");
  document.getElementById("statDays").textContent = days.toLocaleString("en-IN");

  const range = state.month!=="all" ? state.month : (state.year!=="all" ? String(state.year) : `${MONTH_ORDER[0]} – ${MONTH_ORDER[MONTH_ORDER.length-1]}`);
  document.getElementById("heroSub").textContent = `Tracked spend across ${range}, migrated from ${MONTH_ORDER.length} monthly ledger sheets.`;
}

/* ---------- charts ---------- */
let trendChart, catChart, bankChart;

function renderTrendChart(){
  const byMonth = {};
  MONTH_ORDER.forEach(m=>byMonth[m]=0);
  EXPENSE_DATA.forEach(r=>{
    if(state.year!=="all" && r.year!==state.year) return;
    byMonth[r.month]=(byMonth[r.month]||0)+r.value;
  });
  const labels = MONTH_ORDER.filter(m=> state.year==="all" || EXPENSE_DATA.find(r=>r.month===m).year===state.year);
  const data = labels.map(m=>byMonth[m]);

  const ctx = document.getElementById("trendChart");
  if(trendChart) trendChart.destroy();
  trendChart = new Chart(ctx, {
    type:"bar",
    data:{ labels, datasets:[{
      data,
      backgroundColor: labels.map(m => m===state.month ? "#3fa796" : "rgba(63,167,150,0.35)"),
      borderRadius:5, maxBarThickness:34
    }]},
    options:{
      responsive:true, maintainAspectRatio:false,
      onClick:(evt,els)=>{ if(els.length){ state.month = labels[els[0].index]; state.page=1; renderAll(); } },
      plugins:{ legend:{display:false},
        tooltip:{ callbacks:{ label: c => fmtINR(c.raw) } } },
      scales:{
        x:{ ticks:{color:"#8a92a3",font:{family:"JetBrains Mono",size:11}}, grid:{display:false} },
        y:{ ticks:{color:"#8a92a3",font:{family:"JetBrains Mono",size:10},
              callback:v=>"₹"+(v>=1000? (v/1000)+"k": v)},
            grid:{color:"rgba(255,255,255,0.05)"} }
      }
    }
  });
}

function renderCatChart(rows){
  const byCat={};
  rows.forEach(r=> byCat[r.category]=(byCat[r.category]||0)+r.value);
  const entries = Object.entries(byCat).sort((a,b)=>b[1]-a[1]);
  const labels = entries.map(e=>e[0]);
  const data = entries.map(e=>e[1]);
  const colors = labels.map(colorFor);

  const ctx = document.getElementById("catChart");
  if(catChart) catChart.destroy();
  catChart = new Chart(ctx, {
    type:"doughnut",
    data:{ labels, datasets:[{ data, backgroundColor:colors, borderColor:"#161b24", borderWidth:3 }] },
    options:{
      responsive:true, maintainAspectRatio:false, cutout:"68%",
      plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label: c => `${c.label}: ${fmtINR(c.raw)}` } } }
    }
  });

  const total = data.reduce((a,b)=>a+b,0) || 1;
  const legendEl = document.getElementById("catLegend");
  legendEl.innerHTML = entries.slice(0,8).map(([name,val])=>`
    <div class="leg-row">
      <span class="leg-dot" style="background:${colorFor(name)}"></span>
      <span class="leg-name">${name}</span>
      <span class="leg-bar"><span style="width:${(val/total*100).toFixed(1)}%;background:${colorFor(name)}"></span></span>
      <span class="leg-val">${fmtINR(val)}</span>
    </div>`).join("");
}

function renderBankChart(rows){
  const byBank={};
  rows.forEach(r=> byBank[r.bank]=(byBank[r.bank]||0)+r.value);
  const entries = Object.entries(byBank).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const labels = entries.map(e=>e[0]);
  const data = entries.map(e=>e[1]);

  const ctx = document.getElementById("bankChart");
  if(bankChart) bankChart.destroy();
  bankChart = new Chart(ctx, {
    type:"bar",
    data:{ labels, datasets:[{ data, backgroundColor:"rgba(217,164,65,0.55)", borderRadius:5 }] },
    options:{
      indexAxis:"y", responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label: c => fmtINR(c.raw) } } },
      scales:{
        x:{ ticks:{color:"#8a92a3",font:{family:"JetBrains Mono",size:10},
              callback:v=>"₹"+(v>=1000? (v/1000)+"k": v)}, grid:{color:"rgba(255,255,255,0.05)"} },
        y:{ ticks:{color:"#e9e6dd",font:{family:"Inter",size:12}}, grid:{display:false} }
      }
    }
  });
}

/* ---------- top vendors/details ---------- */
function renderTopDetails(rows){
  const byDetail={};
  rows.forEach(r=> byDetail[r.detail]=(byDetail[r.detail]||0)+r.value);
  const entries = Object.entries(byDetail).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const max = entries.length ? entries[0][1] : 1;
  document.getElementById("topDetails").innerHTML = entries.map(([name,val])=>`
    <div class="leg-row">
      <span class="leg-name">${name}</span>
      <span class="leg-bar"><span style="width:${(val/max*100).toFixed(1)}%;background:#6c8ebf"></span></span>
      <span class="leg-val">${fmtINR(val)}</span>
    </div>`).join("") || `<div class="empty">No transactions in this range.</div>`;
}

/* ---------- category filter dropdown ---------- */
function populateCategoryFilter(){
  const sel = document.getElementById("catFilter");
  const cats = [...new Set(EXPENSE_DATA.map(r=>r.category))].sort();
  sel.innerHTML = `<option value="all">All categories</option>` + cats.map(c=>`<option value="${c}">${c}</option>`).join("");
  sel.value = state.category;
  sel.onchange = e=>{ state.category=e.target.value; state.page=1; renderTable(); };
}

/* ---------- table ---------- */
function renderTable(){
  const base = filteredBase();
  const rows = filteredForTable(base).slice().sort((a,b)=> b.date.localeCompare(a.date));
  const totalPages = Math.max(1, Math.ceil(rows.length/state.pageSize));
  state.page = Math.min(state.page, totalPages);
  const start = (state.page-1)*state.pageSize;
  const pageRows = rows.slice(start, start+state.pageSize);

  const tbody = document.getElementById("txBody");
  tbody.innerHTML = pageRows.map(r=>`
    <tr>
      <td class="date">${r.date}</td>
      <td>${r.detail}</td>
      <td><span class="cat-pill"><i style="background:${colorFor(r.category)}"></i>${r.category}</span></td>
      <td>${r.bank}</td>
      <td class="amt">${fmtINRDec(r.value)}</td>
    </tr>`).join("") || `<tr><td colspan="5" class="empty">No transactions match your filters.</td></tr>`;

  document.getElementById("pagerInfo").textContent =
    rows.length ? `Showing ${start+1}–${Math.min(start+state.pageSize,rows.length)} of ${rows.length} transactions` : "No results";
  document.getElementById("pagePrev").disabled = state.page<=1;
  document.getElementById("pageNext").disabled = state.page>=totalPages;
  document.getElementById("pageLabel").textContent = `Page ${state.page} / ${totalPages}`;
}

/* ---------- master render ---------- */
function renderAll(){
  renderYearToggle();
  renderMonthRail();
  const base = filteredBase();
  renderHero(base);
  renderTrendChart();
  renderCatChart(base);
  renderBankChart(base);
  renderTopDetails(base);
  renderTable();
}

/* ---------- wire up static controls ---------- */
document.addEventListener("DOMContentLoaded", ()=>{
  document.getElementById("footYear").textContent = new Date().getFullYear();
  document.getElementById("dataSpan").textContent = `${MONTH_ORDER[0]} → ${MONTH_ORDER[MONTH_ORDER.length-1]}`;

  populateCategoryFilter();

  document.getElementById("searchBox").addEventListener("input", e=>{
    state.search = e.target.value; state.page=1; renderTable();
  });
  document.getElementById("pagePrev").onclick = ()=>{ state.page--; renderTable(); };
  document.getElementById("pageNext").onclick = ()=>{ state.page++; renderTable(); };

  renderAll();
});
