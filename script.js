const CHART_COLORS = {
  blue: '#5B8CFF',
  amber: '#F5A524',
  green: '#22C58B',
  grid: 'rgba(255,255,255,0.06)',
  text: '#8B97B5'
};

Chart.defaults.font.family = "'IBM Plex Mono', monospace";
Chart.defaults.font.size = 11;
Chart.defaults.color = CHART_COLORS.text;

function fmtInt(n) { return Math.round(n).toLocaleString('es-MX'); }
function fmtDateShort(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
}
function fmtDateLong(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
}

fetch('assets/resultados.json')
  .then(r => r.json())
  .then(data => {
    fillKPIs(data);
    drawCapacidadChart(data);
    drawProyeccionChart(data);
    drawModelosChart(data);
    fillModelosTable(data);
    drawVentaStockChart(data);
    fillSensibilidadTable(data);
    setupCapSlider(data);
    setupTurnoSlider(data);
  })
  .catch(err => console.error('No se pudieron cargar los resultados:', err));

function fillKPIs(data) {
  document.getElementById('heroCap').textContent = fmtInt(data.capacidad_promedio_historica);
  document.getElementById('heroDeficit').textContent = '10-jul';
  document.getElementById('heroHeadcount').textContent = data.headcount_wk29;

  document.getElementById('kpiCapHist').textContent = fmtInt(data.capacidad_promedio_historica) + ' m³';
  document.getElementById('kpiCapInst').textContent = fmtInt(data.capacidad_instalada_promedio) + ' m³';
  document.getElementById('kpiCV').textContent = data.cv_capacidad + '%';

  document.getElementById('kpiProdB').textContent = data.productividad_metodo_b.toFixed(1);
  document.getElementById('kpiHeadcount').textContent = data.headcount_wk29;
  document.getElementById('kpiHorasHombre').textContent = data.horas_hombre_wk29.toFixed(1);

  document.getElementById('mesaPequeno').textContent = data.mesas_pequeno;
  document.getElementById('mesaGrande').textContent = data.mesas_grande;
  document.getElementById('mixPequeno').textContent = data.mix_pequeno + '% del volumen';
  document.getElementById('mixGrande').textContent = data.mix_grande + '% del volumen';
}

function baseLineOptions(extra = {}) {
  return Object.assign({
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: CHART_COLORS.grid }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
      y: { grid: { color: CHART_COLORS.grid } }
    }
  }, extra);
}

function drawCapacidadChart(data) {
  const ctx = document.getElementById('chartCapacidad');
  const avg = data.capacidad_historica.valores.reduce((a, b) => a + b, 0) / data.capacidad_historica.valores.length;
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.capacidad_historica.fechas.map(fmtDateShort),
      datasets: [
        {
          label: 'Capacidad instalada implícita (m³)',
          data: data.capacidad_historica.valores,
          borderColor: CHART_COLORS.blue,
          backgroundColor: 'rgba(91,140,255,0.08)',
          fill: true,
          tension: 0.25,
          pointRadius: 3,
          pointBackgroundColor: CHART_COLORS.blue
        },
        {
          label: 'Promedio',
          data: data.capacidad_historica.valores.map(() => avg),
          borderColor: CHART_COLORS.amber,
          borderDash: [6, 6],
          pointRadius: 0,
          borderWidth: 1.5
        }
      ]
    },
    options: baseLineOptions()
  });
}

function drawProyeccionChart(data, capacidad = 3780) {
  const ctx = document.getElementById('chartProyeccion');
  if (window._proyChart) { window._proyChart.destroy(); }
  window._proyChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.proyeccion_m3.fechas.map(fmtDateShort),
      datasets: [
        {
          label: 'm³ proyectados',
          data: data.proyeccion_m3.valores,
          borderColor: CHART_COLORS.green,
          backgroundColor: 'rgba(34,197,139,0.08)',
          fill: true,
          tension: 0.25,
          pointRadius: 0
        },
        {
          label: 'Capacidad asumida',
          data: data.proyeccion_m3.valores.map(() => capacidad),
          borderColor: CHART_COLORS.amber,
          borderDash: [6, 6],
          pointRadius: 0,
          borderWidth: 1.5
        }
      ]
    },
    options: baseLineOptions()
  });
}

function drawModelosChart(data) {
  const ctx = document.getElementById('chartModelos');
  const modelos = data.modelos_forecast;
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: modelos.map(m => m.modelo.replace('Suavizacion Exponencial', 'S.E.')),
      datasets: [{
        data: modelos.map(m => m.mae),
        backgroundColor: modelos.map(m => m.ganador ? CHART_COLORS.green : 'rgba(139,151,181,0.35)'),
        borderRadius: 4
      }]
    },
    options: baseLineOptions({
      indexAxis: 'y',
      scales: {
        x: { grid: { color: CHART_COLORS.grid }, title: { display: true, text: 'MAE (menor es mejor)', color: CHART_COLORS.text } },
        y: { grid: { display: false }, ticks: { autoSkip: false } }
      }
    })
  });
}

function fillModelosTable(data) {
  const tbody = document.querySelector('#tablaModelos tbody');
  data.modelos_forecast
    .slice()
    .sort((a, b) => a.mae - b.mae)
    .forEach(m => {
      const tr = document.createElement('tr');
      if (m.ganador) tr.classList.add('highlight');
      tr.innerHTML = `<td>${m.modelo}${m.ganador ? ' ✓' : ''}</td><td>${m.mae.toFixed(2)}</td>`;
      tbody.appendChild(tr);
    });
}

function drawVentaStockChart(data) {
  const ctx = document.getElementById('chartVentaStock');
  const labels = data.venta_hist.fechas.concat(data.stock_forecast.fechas).map(fmtDateShort);
  const ventaPast = data.venta_hist.valores.concat(data.stock_forecast.fechas.map(() => null));
  const ventaForecast = data.venta_hist.fechas.map(() => null).concat(data.stock_forecast.fechas.map(() => data.venta_forecast_plano));

  new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Venta histórica (u/día)',
          data: ventaPast,
          borderColor: CHART_COLORS.blue,
          yAxisID: 'y',
          pointRadius: 0,
          tension: 0.2
        },
        {
          label: 'Venta forecast SES (plano)',
          data: ventaForecast,
          borderColor: CHART_COLORS.blue,
          borderDash: [4, 4],
          yAxisID: 'y',
          pointRadius: 0
        },
        {
          label: 'Stock histórico',
          data: data.stock_hist.valores.concat(data.stock_forecast.fechas.map(() => null)),
          borderColor: CHART_COLORS.amber,
          yAxisID: 'y1',
          pointRadius: 0,
          tension: 0.2
        },
        {
          label: 'Stock forecast',
          data: data.venta_hist.fechas.map(() => null).concat(data.stock_forecast.valores),
          borderColor: CHART_COLORS.amber,
          borderDash: [4, 4],
          yAxisID: 'y1',
          pointRadius: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: true, position: 'top', labels: { boxWidth: 10, padding: 16 } } },
      scales: {
        x: { grid: { color: CHART_COLORS.grid }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
        y: { position: 'left', grid: { color: CHART_COLORS.grid }, title: { display: true, text: 'Venta (u/día)', color: CHART_COLORS.text } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: 'Stock (u)', color: CHART_COLORS.text } }
      }
    }
  });
}

function fillSensibilidadTable(data) {
  const tbody = document.querySelector('#tablaSensibilidad tbody');
  data.sensibilidad.forEach(row => {
    const tr = document.createElement('tr');
    if (row.escenario === 'Conservador') tr.classList.add('highlight');
    tr.innerHTML = `
      <td>${row.escenario}</td>
      <td>${fmtInt(row.capacidad)} m³</td>
      <td>${fmtDateLong(row.inicio_deficit)}</td>
      <td>+${fmtInt(row.faltante_25jul)} m³</td>`;
    tbody.appendChild(tr);
  });
}

function setupCapSlider(data) {
  const slider = document.getElementById('capSlider');
  const capValor = document.getElementById('capValor');
  const fechaDeficit = document.getElementById('fechaDeficit');

  function calcularFechaDeficit(cap) {
    const fechas = data.proyeccion_m3.fechas;
    const valores = data.proyeccion_m3.valores;
    let idx = -1;
    for (let i = 0; i < valores.length; i++) {
      if (valores.slice(i).every(v => v > cap)) { idx = i; break; }
    }
    return idx === -1 ? 'sin déficit en el horizonte' : fmtDateLong(fechas[idx]);
  }

  function update() {
    const cap = +slider.value;
    capValor.textContent = fmtInt(cap);
    fechaDeficit.textContent = calcularFechaDeficit(cap);
    drawProyeccionChart(data, cap);
  }

  slider.addEventListener('input', update);
  update();
}

function setupTurnoSlider(data) {
  const slider = document.getElementById('turnoSlider');
  const turnoValor = document.getElementById('turnoValor');
  const mesasResultado = document.getElementById('mesasResultado');
  const pico = data.venta_forecast_plano;
  const prodHora = data.productividad_metodo_b;

  function update() {
    const horas = +slider.value;
    turnoValor.textContent = horas;
    const throughput = prodHora * horas;
    const picoPeq = pico * (data.mix_pequeno / 100);
    const picoGra = pico * (data.mix_grande / 100);
    const mesasPeq = Math.ceil(picoPeq / throughput);
    const mesasGra = Math.ceil(picoGra / throughput);
    mesasResultado.textContent = `${mesasPeq} mesa(s) Pequeño / ${mesasGra} mesa(s) Grande`;
  }

  slider.addEventListener('input', update);
  update();
}
