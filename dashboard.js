// ============================================================
// THE METRO REPORT — Analytics Dashboard
// dashboard.js  |  Assignment 5  |  Spring 2026
// ============================================================
//
// 
// 
//
// HOW THIS FILE IS ORGANISED
// ─────────────────────────────────────────────────────────────
//  STEP 1 — Load the CSV using PapaParse              (given)
//  STEP 2 — Calculate KPIs and inject into HTML       (TODO)
//  STEP 3A — Draw the Bar Chart                       (TODO)
//  STEP 3B — Draw the Pie / Doughnut Chart            (TODO)
//  STEP 3C — Draw the Line Chart (trend over months)  (TODO)
//  STEP 4  — Toggle between Sessions and Revenue      (TODO)
//  STEP 5  — Build the data table + source filter     (TODO)
// ─────────────────────────────────────────────────────────────
//
// COLOUR PALETTE — use these for your charts so they match the UI
const COLORS = {
  Organic:  "#4f86c6",
  Paid:     "#f59e0b",
  Social:   "#10b981",
  Email:    "#8b5cf6",
  Referral: "#ef4444",
};

// Keep chart instances here so we can update them later (STEP 4)
let barChartInstance  = null;
let pieChartInstance  = null;
let lineChartInstance = null;

// The full dataset — filled when CSV loads
let allData = [];

// Track which metric the bar chart is showing (used in STEP 4)
let currentMetric = "sessions";



// ============================================================
// STEP 1: LOAD THE CSV FILE WITH PAPAPARSE
// ============================================================
// PapaParse.parse() reads "data.csv" and converts each row
// into a JavaScript object. This is provided for you — study
// the result so you understand the shape of each row object.
//
// Each row will look like:
// {
//   month: "January",  source: "Organic",
//   sessions: 4850,    revenue: 9200,
//   bounceRate: 41,    conversionRate: 3.4,
//   pageviews: 14200,  newVisitors: 3100
// }
// Note: dynamicTyping: true converts number strings to actual numbers.
// ============================================================

Papa.parse("./data.csv", {
  header: true,
  dynamicTyping: true,
  skipEmptyLines: true,

  complete: function (results) {
    allData = results.data;
    console.log("CSV loaded —", allData.length, "rows");
    console.log("First row sample:", allData[0]);

    // ── Once data is ready, run everything ──
    renderKPIs(allData);
    drawBarChart(allData, "sessions");
    drawPieChart(allData);
    drawLineChart(allData);
    buildTable(allData);
    setupToggle();
    setupFilter();
  },

  error: function (err) {
    console.error("CSV load failed:", err);
    alert("Could not load data.csv. Make sure you are running this through a local server (e.g. Live Server in VS Code), not by opening the file directly.");
  }
});



// ============================================================
// STEP 2: CALCULATE KPIs AND INJECT INTO HTML
// ============================================================
// TODO: Complete this function.
//
// Use .reduce() to calculate:
//   - totalSessions     (sum of all sessions)
//   - totalRevenue      (sum of all revenue)
//   - avgBounceRate     (average of all bounceRate values)
//   - avgCVR            (average of all conversionRate values)
//   - totalPageviews    (sum of all pageviews)
//   - totalNewVisitors  (sum of all newVisitors)
//
// Then use document.getElementById("your-id").textContent to
// put each value into the correct KPI card in index.html.
//
// Remember to:
//   - Format numbers with .toLocaleString()    e.g.  19,250
//   - Prefix revenue with "$"                  e.g.  $46,200
//   - Append "%" to rates                      e.g.  3.5%
//   - Round averages to 1 decimal place with .toFixed(1)
// ============================================================

function renderKPIs(rows) {
  const totals = rows.reduce((acc, row) => {
    acc.totalSessions += row.sessions || 0;
    acc.totalRevenue += row.revenue || 0;
    acc.totalBounceRate += row.bounceRate || 0;
    acc.totalCVR += row.conversionRate || 0;
    acc.totalPageviews += row.pageviews || 0;
    acc.totalNewVisitors += row.newVisitors || 0;
    acc.count += 1;
    return acc;
  }, {
    totalSessions: 0,
    totalRevenue: 0,
    totalBounceRate: 0,
    totalCVR: 0,
    totalPageviews: 0,
    totalNewVisitors: 0,
    count: 0,
  });

  const totalSessions = totals.totalSessions;
  const totalRevenue = totals.totalRevenue;
  const avgBounceRate = totals.count ? totals.totalBounceRate / totals.count : 0;
  const avgCVR = totals.count ? totals.totalCVR / totals.count : 0;
  const totalPageviews = totals.totalPageviews;
  const totalNewVisitors = totals.totalNewVisitors;

  document.getElementById("total-sessions").textContent = totalSessions.toLocaleString();
  document.getElementById("total-revenue").textContent = "$" + totalRevenue.toLocaleString();
  document.getElementById("avg-bounce-rate").textContent = avgBounceRate.toFixed(1) + "%";
  document.getElementById("avg-cvr").textContent = avgCVR.toFixed(1) + "%";
  document.getElementById("total-pageviews").textContent = totalPageviews.toLocaleString();
  document.getElementById("total-new-visitors").textContent = totalNewVisitors.toLocaleString();
}



// ============================================================
// STEP 3A: BAR CHART — Sessions or Revenue by Source
// ============================================================
// TODO: Complete this function.
//
// The bar chart shows totals grouped by source (Organic, Paid…).
// The `metric` parameter is either "sessions" or "revenue" —
// use it to decide which field to sum when grouping.
//
// HOW TO GROUP:
//   Loop through `rows`. For each row, add row[metric] to
//   groups[row.source]. (You can reuse the groupBySource pattern
//   from the example, but this time make it work for any metric.)
//
// HOW TO BUILD THE CHART:
//   labels  = Object.keys(groups)           e.g. ["Organic", "Paid"...]
//   values  = labels.map(src => groups[src])
//   colors  = labels.map(src => COLORS[src])
//
// If barChartInstance already exists, call .destroy() before
// creating a new one — otherwise Chart.js draws on top of itself.
//
// Chart options to include:
//   responsive: true
//   plugins.legend.display: false
//   plugins.tooltip showing the value formatted with .toLocaleString()
//   scales.y.beginAtZero: true
//   scales.y.ticks.color: "#94a3b8"
//   scales.x.ticks.color: "#94a3b8"
// ============================================================

function drawBarChart(rows, metric) {
  const groups = rows.reduce((acc, row) => {
    const source = row.source;
    acc[source] = (acc[source] || 0) + (row[metric] || 0);
    return acc;
  }, {});

  const labels = Object.keys(groups);
  const values = labels.map(src => groups[src]);
  const colors = labels.map(src => COLORS[src] || "#64748b");

  if (barChartInstance) {
    barChartInstance.destroy();
  }

  barChartInstance = new Chart(document.getElementById("barChart"), {
    type: "bar",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderWidth: 0,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function (context) {
              return context.parsed.y.toLocaleString();
            }
          }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { color: "#94a3b8" },
        },
        x: {
          ticks: { color: "#94a3b8" },
        }
      }
    }
  });
}



// ============================================================
// STEP 3B: PIE / DOUGHNUT CHART — Revenue share by source
// ============================================================
// TODO: Complete this function.
//
// This chart always shows total revenue per source as a doughnut.
// Group `rows` by source, summing revenue.
// Use type: "doughnut" (or "pie" — your choice).
//
// Recommended options:
//   plugins.legend.position: "bottom"
//   plugins.legend.labels.color: "#94a3b8"
//   plugins.tooltip showing "$" + value.toLocaleString()
//
// Destroy pieChartInstance before recreating if it exists.
// ============================================================

function drawPieChart(rows) {
  const groups = rows.reduce((acc, row) => {
    const source = row.source;
    acc[source] = (acc[source] || 0) + (row.revenue || 0);
    return acc;
  }, {});

  const labels = Object.keys(groups);
  const values = labels.map(src => groups[src]);
  const colors = labels.map(src => COLORS[src] || "#64748b");

  if (pieChartInstance) {
    pieChartInstance.destroy();
  }

  pieChartInstance = new Chart(document.getElementById("pieChart"), {
    type: "doughnut",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderWidth: 0,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: "bottom",
          labels: { color: "#94a3b8" }
        },
        tooltip: {
          callbacks: {
            label: function (context) {
              return "$" + context.parsed.toLocaleString();
            }
          }
        }
      }
    }
  });
}



// ============================================================
// STEP 3C: LINE CHART — Monthly sessions trend per source
// ============================================================
// TODO: Complete this function.
//
// This is the most complex chart. It shows how sessions changed
// month-by-month, with one LINE per traffic source.
//
// HOW TO STRUCTURE THE DATA:
//   1. Get the unique months IN ORDER:
//      const months = [...new Set(rows.map(r => r.month))];
//      ["January","February","March","April","May","June"]
//
//   2. Get the unique sources:
//      const sources = Object.keys(COLORS);
//
//   3. For each source, build a dataset:
//      {
//        label: "Organic",
//        data: months.map(m => {
//          const match = rows.find(r => r.month === m && r.source === source);
//          return match ? match.sessions : 0;
//        }),
//        borderColor: COLORS[source],
//        backgroundColor: COLORS[source] + "33",  // 33 = 20% opacity hex
//        tension: 0.4,
//        fill: false,
//      }
//
// Chart options:
//   responsive: true
//   scales.y.beginAtZero: true
//   scales.y.ticks.color: "#94a3b8"
//   scales.x.ticks.color: "#94a3b8"
//   plugins.legend.labels.color: "#94a3b8"
// ============================================================

function drawLineChart(rows) {
  const months = [...new Set(rows.map(r => r.month))];
  const sources = Object.keys(COLORS);

  const datasets = sources.map(source => ({
    label: source,
    data: months.map(month => {
      const match = rows.find(r => r.month === month && r.source === source);
      return match ? match.sessions : 0;
    }),
    borderColor: COLORS[source],
    backgroundColor: COLORS[source] + "33",
    tension: 0.4,
    fill: false,
  }));

  if (lineChartInstance) {
    lineChartInstance.destroy();
  }

  lineChartInstance = new Chart(document.getElementById("lineChart"), {
    type: "line",
    data: {
      labels: months,
      datasets,
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          labels: { color: "#94a3b8" }
        }
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: { color: "#94a3b8" },
        },
        x: {
          ticks: { color: "#94a3b8" },
        }
      }
    }
  });
}



// ============================================================
// STEP 4: TOGGLE — Switch bar chart between Sessions / Revenue
// ============================================================
// TODO: Complete this function.
//
// In index.html TASK 4, you added two buttons:
//   <button id="btn-sessions">Sessions</button>
//   <button id="btn-revenue">Revenue</button>
//
// Here, add click event listeners to each button.
// When clicked:
//   1. Update currentMetric ("sessions" or "revenue")
//   2. Call drawBarChart(allData, currentMetric) to redraw
//   3. Update document.getElementById("bar-chart-title").textContent
//      to say either "Sessions by Traffic Source"
//      or "Revenue by Traffic Source ($)"
//   4. Toggle an "active" CSS class on the buttons so the
//      selected one looks highlighted
// ============================================================

function setupToggle() {
  const sessionsBtn = document.getElementById("btn-sessions");
  const revenueBtn = document.getElementById("btn-revenue");

  function setActive(metric) {
    currentMetric = metric;
    drawBarChart(allData, currentMetric);
    document.getElementById("bar-chart-title").textContent =
      metric === "sessions"
        ? "Sessions by Traffic Source"
        : "Revenue by Traffic Source ($)";

    sessionsBtn.classList.toggle("active", metric === "sessions");
    revenueBtn.classList.toggle("active", metric === "revenue");
  }

  sessionsBtn.addEventListener("click", () => setActive("sessions"));
  revenueBtn.addEventListener("click", () => setActive("revenue"));
  setActive(currentMetric);
}



// ============================================================
// STEP 5: DATA TABLE + SOURCE FILTER
// ============================================================
// TODO: Complete both functions below.
//
// buildTable(rows):
//   - Get the <tbody id="tableBody"> element
//   - Loop through `rows`
//   - For each row, create a <tr> with <td> cells for:
//       month, source, sessions (toLocaleString),
//       "$" + revenue (toLocaleString),
//       bounceRate + "%", conversionRate + "%",
//       pageviews (toLocaleString), newVisitors (toLocaleString)
//   - Set tableBody.innerHTML to your built rows
//
// setupFilter():
//   - In index.html TASK 5B, you added a <select id="sourceFilter">
//     with <option> values: "All", "Organic", "Paid", "Social", "Email", "Referral"
//   - Add a "change" event listener to the select
//   - When it changes, filter allData and call buildTable() with filtered rows
//   - If value is "All", pass allData unchanged
// ============================================================

function buildTable(rows) {
  const tableBody = document.getElementById("tableBody");
  const tableRows = rows.map(row => `
    <tr>
      <td>${row.month}</td>
      <td><span class="badge badge-${String(row.source).toLowerCase()}">${row.source}</span></td>
      <td>${(row.sessions || 0).toLocaleString()}</td>
      <td>$${(row.revenue || 0).toLocaleString()}</td>
      <td>${row.bounceRate}%</td>
      <td>${row.conversionRate}%</td>
      <td>${(row.pageviews || 0).toLocaleString()}</td>
      <td>${(row.newVisitors || 0).toLocaleString()}</td>
    </tr>
  `).join("");

  tableBody.innerHTML = tableRows;
}

function setupFilter() {
  const sourceFilter = document.getElementById("sourceFilter");
  sourceFilter.addEventListener("change", function () {
    const filteredRows = this.value === "All"
      ? allData
      : allData.filter(row => row.source === this.value);
    buildTable(filteredRows);
  });
}
