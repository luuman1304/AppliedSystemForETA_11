const get = (id) => document.getElementById(id);
const scenarioSelect = get("scenario");
const modelSelect = get("model");
const nextStop = get("next-stop");
const notice = get("confirmation");
const approve = get("approve");

const option = (value, label) => new Option(label, value);
const displayMinutes = (value) => value + " phút";
const atMinute = (stamp, fromCheckpoint) => {
  const date = new Date(stamp + "Z");
  date.setUTCMinutes(date.getUTCMinutes() + fromCheckpoint);
  return date.toISOString();
};
const clock = (stamp, minutes) => atMinute(stamp, minutes).slice(11, 16);

function createCell(row, content) {
  const cell = row.insertCell();
  cell.textContent = content;
  return cell;
}

function mount(scenarios) {
  let ordered = [];
  let elapsed = 0;
  const completed = new Set();

  function update() {
    const scenario = scenarios.find((item) => item.id === scenarioSelect.value);
    const source = modelSelect.value;
    const rows = scenario.orders.filter((order) => !completed.has(order.id)).map((order) => {
      const forecast = Math.max(1, Math.ceil(order[source] - elapsed));
      return {
        ...order,
        forecast,
        overdue: elapsed > order.due,
        atRisk: elapsed + forecast > order.due,
      };
    });
    ordered = rows.toSorted((left, right) => left.forecast - right.forecast);
    const riskCount = rows.filter((order) => order.atRisk).length;

    get("checkpoint").textContent = clock(scenario.checkpoint, elapsed);
    get("checkpoint-date").textContent = atMinute(scenario.checkpoint, elapsed).slice(0, 10).split("-").reverse().join("/");
    get("pending").textContent = rows.length + " đơn";
    get("location").textContent = scenario.city;
    get("at-risk").textContent = rows.length ? riskCount + "/" + rows.length : "0 đơn";
    get("model-note").textContent = source === "eta"
      ? "Kết quả dự báo đã lưu trên tập kiểm tra LaDe-D."
      : "Dùng thời gian điển hình của các đơn tương tự.";

    const body = get("orders");
    body.replaceChildren();
    for (const order of rows) {
      const row = body.insertRow();
      createCell(row, order.id);
      createCell(row, displayMinutes(order.forecast));
      createCell(row, clock(scenario.checkpoint, order.due));
      const badge = document.createElement("span");
      badge.className = order.atRisk ? "pill risk" : "pill";
      badge.textContent = order.overdue ? "Đã quá hạn" : order.atRisk ? "Có nguy cơ trễ" : "Trong hạn";
      createCell(row, "").append(badge);
    }
    const stops = ordered.map((order) => {
      const row = document.createElement("li");
      const id = document.createElement("strong");
      id.textContent = order.id;
      const eta = document.createElement("span");
      eta.textContent = displayMinutes(order.forecast);
      row.append(id, eta);
      return row;
    });
    get("route").replaceChildren(...stops);
    nextStop.replaceChildren(...ordered.map((order) => option(order.id, order.id)));
    nextStop.disabled = approve.disabled = rows.length === 0;
    get("route-empty").hidden = rows.length > 0;
    if (!rows.length) {
      const cell = createCell(body.insertRow(), "Đã hoàn tất tất cả đơn trong ca minh họa.");
      cell.colSpan = 4;
    }
  }

  function reset() {
    elapsed = 0;
    completed.clear();
    notice.hidden = true;
    update();
  }

  for (const scenario of scenarios) {
    scenarioSelect.add(option(scenario.id, scenario.city));
  }
  scenarioSelect.disabled = false;
  scenarioSelect.addEventListener("change", reset);
  get("reset").addEventListener("click", reset);
  modelSelect.addEventListener("change", () => {
    notice.hidden = true;
    update();
  });
  approve.addEventListener("click", () => {
    const stop = ordered.find((order) => order.id === nextStop.value);
    if (!stop) return;
    elapsed += stop.forecast;
    completed.add(stop.id);
    update();
    const remaining = ordered.length ? `Đã cập nhật ETA cho ${ordered.length} đơn còn lại.` : "Ca minh họa đã hoàn tất.";
    const onTime = elapsed > stop.due ? "sau hạn giao" : "trong hạn";
    notice.textContent = `Đã mô phỏng giao xong ${stop.id} sau ${displayMinutes(stop.forecast)}, ${onTime}. ${remaining}`;
    notice.hidden = false;
  });
  update();
  get("dashboard").hidden = false;
}

try {
  const response = await fetch("./scenarios.json");
  if (!response.ok) throw new Error("Unable to load the scenario snapshot");
  const scenarios = await response.json();
  mount(scenarios);
} catch {
  const error = get("error");
  error.textContent = "Chưa tải được ca minh họa. Hãy thử tải lại trang.";
  error.hidden = false;
}
