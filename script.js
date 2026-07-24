const COLORS = {
  blue: '#3483FA',
  blueDark: '#2968C8',
  yellow: '#FFE600',
  green: '#00A650',
  red: '#FF7733',
  grid: 'rgba(0,0,0,0.06)',
  text: '#666666'
};

Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.font.size = 11;
Chart.defaults.color = COLORS.text;

function fmtInt(n) { return Math.round(n).toLocaleString('es-MX'); }
function fmtDateShort(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
}
function fmtDateLong(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '');
}

let DATA = null;

fetch('assets/resultados.json')
  .then(r => r.json())
  .then(data => {
    DATA = data;
    fillKPIs(data);
    drawCapacidadChart(data);
    drawModelosChart(data);
    fillModelosTable(data);
    drawVentaStockChart(data);
    fillSensibilidadTable(data);
    setupSimulator(data);
    setupTurnoSlider(data);
    renderGaleria(data);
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

function baseOptions(extra = {}) {
  return Object.assign({
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: COLORS.grid }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
      y: { grid: { color: COLORS.grid } }
    }
  }, extra);
}

function drawCapacidadChart(data) {
  const avg = data.capacidad_historica.valores.reduce((a, b) => a + b, 0) / data.capacidad_historica.valores.length;
  new Chart(document.getElementById('chartCapacidad'), {
    type: 'line',
    data: {
      labels: data.capacidad_historica.fechas.map(fmtDateShort),
      datasets: [
        {
          label: 'Capacidad instalada implícita (m³)',
          data: data.capacidad_historica.valores,
          borderColor: COLORS.blue,
          backgroundColor: 'rgba(52,131,250,0.08)',
          fill: true, tension: 0.25, pointRadius: 3, pointBackgroundColor: COLORS.blue
        },
        {
          label: 'Promedio',
          data: data.capacidad_historica.valores.map(() => avg),
          borderColor: COLORS.red, borderDash: [6, 6], pointRadius: 0, borderWidth: 1.5
        }
      ]
    },
    options: baseOptions()
  });
}

function drawModelosChart(data) {
  const modelos = data.modelos_forecast;
  new Chart(document.getElementById('chartModelos'), {
    type: 'bar',
    data: {
      labels: modelos.map(m => m.modelo.replace('Suavizacion Exponencial', 'S.E.')),
      datasets: [{
        data: modelos.map(m => m.mae),
        backgroundColor: modelos.map(m => m.ganador ? COLORS.green : '#D9D9D9'),
        borderRadius: 4
      }]
    },
    options: baseOptions({
      indexAxis: 'y',
      scales: {
        x: { grid: { color: COLORS.grid }, title: { display: true, text: 'MAE (menor es mejor)', color: COLORS.text } },
        y: { grid: { display: false }, ticks: { autoSkip: false } }
      }
    })
  });
}

function fillModelosTable(data) {
  const tbody = document.getElementById('tablaModelos');
  data.modelos_forecast.slice().sort((a, b) => a.mae - b.mae).forEach(m => {
    const tr = document.createElement('tr');
    if (m.ganador) tr.classList.add('highlight');
    tr.innerHTML = `<td>${m.modelo}${m.ganador ? ' ✓' : ''}</td><td>${m.mae.toFixed(2)}</td>`;
    tbody.appendChild(tr);
  });
}

function drawVentaStockChart(data) {
  const labels = data.venta_hist.fechas.concat(data.stock_forecast.fechas).map(fmtDateShort);
  const ventaPast = data.venta_hist.valores.concat(data.stock_forecast.fechas.map(() => null));
  const ventaForecast = data.venta_hist.fechas.map(() => null).concat(data.stock_forecast.fechas.map(() => data.venta_forecast_plano));

  new Chart(document.getElementById('chartVentaStock'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Venta histórica (u/día)', data: ventaPast, borderColor: COLORS.blue, yAxisID: 'y', pointRadius: 0, tension: 0.2 },
        { label: 'Venta forecast SES', data: ventaForecast, borderColor: COLORS.blue, borderDash: [4, 4], yAxisID: 'y', pointRadius: 0 },
        { label: 'Stock histórico', data: data.stock_hist.valores.concat(data.stock_forecast.fechas.map(() => null)), borderColor: COLORS.red, yAxisID: 'y1', pointRadius: 0, tension: 0.2 },
        { label: 'Stock forecast', data: data.venta_hist.fechas.map(() => null).concat(data.stock_forecast.valores), borderColor: COLORS.red, borderDash: [4, 4], yAxisID: 'y1', pointRadius: 0 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: true, position: 'top', labels: { boxWidth: 10, padding: 16 } } },
      scales: {
        x: { grid: { color: COLORS.grid }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 8 } },
        y: { position: 'left', grid: { color: COLORS.grid }, title: { display: true, text: 'Venta (u/día)', color: COLORS.text } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: 'Stock (u)', color: COLORS.text } }
      }
    }
  });
}

function fillSensibilidadTable(data) {
  const tbody = document.getElementById('tablaSensibilidad');
  data.sensibilidad.forEach(row => {
    const tr = document.createElement('tr');
    if (row.escenario === 'Conservador') tr.classList.add('highlight');
    tr.innerHTML = `<td>${row.escenario}</td><td>${fmtInt(row.capacidad)} m³</td><td>${fmtDateLong(row.inicio_deficit)}</td><td>+${fmtInt(row.faltante_25jul)} m³</td>`;
    tbody.appendChild(tr);
  });
}

/* ---------- SIMULADOR: capacidad + tasa de crecimiento de stock ---------- */
let proyeccionChart = null;

function simularProyeccion(data, crecimientoPct) {
  const base = data.simulador_forecast.valor_base_m3;
  const n = data.simulador_forecast.dias_horizonte;
  const factorFinal = 1 + crecimientoPct / 100;
  // interpolacion lineal del m3 proyectado, extremo a extremo, segun la tasa simulada
  const valores = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    valores.push(base * (1 + t * (factorFinal - 1)));
  }
  return valores;
}

function calcularFechaDeficit(fechas, valores, cap) {
  for (let i = 0; i < valores.length; i++) {
    if (valores.slice(i).every(v => v > cap)) return fmtDateLong(fechas[i]);
  }
  return 'sin déficit en el horizonte simulado';
}

function drawProyeccionChart(data, valores, capacidad) {
  const ctx = document.getElementById('chartProyeccion');
  if (proyeccionChart) proyeccionChart.destroy();
  proyeccionChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: data.proyeccion_m3.fechas.map(fmtDateShort),
      datasets: [
        { label: 'm³ proyectados (simulado)', data: valores, borderColor: COLORS.green, backgroundColor: 'rgba(0,166,80,0.08)', fill: true, tension: 0.2, pointRadius: 0 },
        { label: 'Capacidad asumida', data: valores.map(() => capacidad), borderColor: COLORS.red, borderDash: [6, 6], pointRadius: 0, borderWidth: 1.5 }
      ]
    },
    options: baseOptions()
  });
}

function setupSimulator(data) {
  const capSlider = document.getElementById('capSlider');
  const crecSlider = document.getElementById('crecSlider');
  const capValor = document.getElementById('capValor');
  const crecValor = document.getElementById('crecValor');
  const fechaDeficit = document.getElementById('fechaDeficit');

  function update() {
    const cap = +capSlider.value;
    const crecimiento = +crecSlider.value;
    capValor.textContent = fmtInt(cap);
    crecValor.textContent = crecimiento;
    const valores = simularProyeccion(data, crecimiento);
    fechaDeficit.textContent = calcularFechaDeficit(data.proyeccion_m3.fechas, valores, cap);
    drawProyeccionChart(data, valores, cap);
  }

  capSlider.addEventListener('input', update);
  crecSlider.addEventListener('input', update);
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
    const mesasPeq = Math.ceil((pico * data.mix_pequeno / 100) / throughput);
    const mesasGra = Math.ceil((pico * data.mix_grande / 100) / throughput);
    mesasResultado.textContent = `${mesasPeq} / ${mesasGra} mesas`;
  }

  slider.addEventListener('input', update);
  update();
}

/* ---------- GALERIA: acepta imagenes reales o muestra placeholder ---------- */
function renderGaleria(data) {
  const wrap = document.getElementById('galeria');
  data.galeria_evidencia.forEach(item => {
    const el = document.createElement('div');
    el.className = 'gallery-item';

    const imgWrap = document.createElement('div');
    imgWrap.className = 'gallery-img-wrap';

    const badge = document.createElement('span');
    badge.className = 'gallery-source';
    badge.textContent = item.fuente;
    imgWrap.appendChild(badge);

    const img = document.createElement('img');
    img.src = item.archivo;
    img.alt = item.titulo;
    img.loading = 'lazy';
    img.onerror = () => {
      img.remove();
      const ph = document.createElement('div');
      ph.className = 'gallery-placeholder';
      ph.innerHTML = `<span style="font-size:26px;">🖼️</span><span>Coloca tu imagen en<br><code>${item.archivo}</code></span>`;
      imgWrap.appendChild(ph);
    };
    imgWrap.appendChild(img);

    const body = document.createElement('div');
    body.className = 'gallery-body';
    body.innerHTML = `<h4>${item.titulo}</h4><p>${item.descripcion}</p>`;

    el.appendChild(imgWrap);
    el.appendChild(body);
    wrap.appendChild(el);
  });
}

function checkOrientation() {

    const isMobile = window.innerWidth <= 900;
    const isPortrait = window.innerHeight > window.innerWidth;

    const overlay = document.getElementById("rotate-message");

    if (isMobile && isPortrait) {
        overlay.style.display = "flex";
    } else {
        overlay.style.display = "none";
    }

}

window.addEventListener("resize", checkOrientation);
window.addEventListener("orientationchange", checkOrientation);

checkOrientation();
