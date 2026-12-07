/* Corrector de Exámenes Test
 * - Plantilla con 1..N
 * - Versiones: mapeo por líneas "posición_en_versión pregunta_original"
 * - Calificación y análisis por pregunta ORIGINAL (robusto a permutaciones)
 */

let template = {};
let students = [];
let versions = { A: null, B: null, C: null, D: null };
let numOptions = 4; // k: número de alternativas por pregunta (para penalización)


function switchTab(tabName, evt) {
  document.querySelectorAll(".content").forEach((c) => c.classList.remove("active"));
  document.querySelectorAll(".tab-button").forEach((b) => b.classList.remove("active"));
  const tab = document.getElementById(tabName);
  if (tab) tab.classList.add("active");

  const e = evt || window.event;
  if (e && e.target) e.target.classList.add("active");
}

function showStatus(elementId, message, type) {
  const element = document.getElementById(elementId);
  element.textContent = message;
  element.className = `${type}-box`;
}


function getNumOptions() {
  const el = document.getElementById("numOptions");
  if (el) {
    const v = parseInt(el.value, 10);
    if (!Number.isNaN(v) && v >= 2 && v <= 9) numOptions = v;
  }
  return numOptions;
}

function getNumQuestions() {
  return Object.keys(template).length;
}

function validateTemplateSequential() {
  const keys = Object.keys(template).map((k) => parseInt(k, 10)).sort((a, b) => a - b);
  if (keys.length === 0) throw new Error("No se encontraron preguntas.");
  for (let i = 0; i < keys.length; i++) {
    if (keys[i] !== i + 1) {
      throw new Error("La plantilla debe numerarse secuencialmente 1..N (sin saltos).");
    }
  }
}

function createTemplate() {
  const text = document.getElementById("templateText").value.trim();
  if (!text) {
    showStatus("templateStatus", "Error: Introduzca la plantilla", "error");
    return;
  }

  template = {};
  try {
    for (const line of text.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const parts = trimmed.split(/\s+/);
      if (parts.length < 2) throw new Error(`Formato inválido: "${trimmed}"`);

      const qNum = parseInt(parts[0], 10);
      const answers = parts[1];

      if (Number.isNaN(qNum) || qNum < 1) throw new Error(`Número inválido: ${parts[0]}`);

      const answerArray = answers.split("").map((a) => {
        const n = parseInt(a, 10);
        if (Number.isNaN(n) || n < 1 || n > 4) throw new Error(`Alternativa inválida: ${a}`);
        return n;
      });

      // Elimina duplicados (p.ej., "223" -> [2,3])
      template[qNum] = [...new Set(answerArray)];
    }

    validateTemplateSequential();
    getNumOptions();
    displayTemplate();
    displayTemplateInfo();
    showStatus("templateStatus", `✓ Plantilla creada: ${getNumQuestions()} preguntas`, "success");
  } catch (error) {
    showStatus("templateStatus", `Error: ${error.message}`, "error");
  }
}

function displayTemplate() {
  const container = document.getElementById("templateItems");
  container.innerHTML = "";
  const sorted = Object.keys(template).map((k) => parseInt(k, 10)).sort((a, b) => a - b);
  for (const qNum of sorted) {
    const answers = template[qNum].join(", ");
    const item = document.createElement("div");
    item.className = "template-item";
    item.innerHTML = `<div class="template-info"><strong>Pregunta ${qNum}:</strong> Correctas: ${answers}</div>`;
    container.appendChild(item);
  }
  document.getElementById("templateDisplay").classList.remove("hidden");
}

function displayTemplateInfo() {
  const container = document.getElementById("templateInfo");
  container.innerHTML = "";
  const numQuestions = getNumQuestions();
  const stats = [
    { label: "Número de Preguntas", value: numQuestions },
    { label: "Calificación Máxima", value: "10" },
    { label: "Calificación Mínima", value: "0" },
    { label: "Alternativas (k)", value: String(getNumOptions()) },
  ];
  stats.forEach((stat) => {
    const card = document.createElement("div");
    card.className = "stat-card";
    card.innerHTML = `<h3>${stat.label}</h3><div class="value">${stat.value}</div>`;
    container.appendChild(card);
  });
}

function clearTemplate() {
  if (confirm("¿Limpiar la plantilla?")) {
    document.getElementById("templateText").value = "";
    template = {};
    versions = { A: null, B: null, C: null, D: null };
    students = [];
    document.getElementById("templateDisplay").classList.add("hidden");
    document.getElementById("templateInfo").innerHTML = "";
    document.getElementById("analysisContent").innerHTML = '<div class="info-box">Introduzca datos primero.</div>';
    document.getElementById("gradesTable").innerHTML = "";
    showStatus("templateStatus", "", "success");
    showStatus("versionStatus", "", "success");
    showStatus("responsesStatus", "", "success");
  }
}

/* Versiones */

function parseVersionMapping(text) {
  // mapping[posInVersion] = originalQuestion
  const mapping = {};
  const lines = text.split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const parts = trimmed.split(/\s+/);
    if (parts.length < 2) throw new Error(`Formato inválido en versiones: "${trimmed}"`);
    const pos = parseInt(parts[0], 10);
    const orig = parseInt(parts[1], 10);
    if (Number.isNaN(pos) || Number.isNaN(orig)) throw new Error(`Números inválidos: "${trimmed}"`);
    mapping[pos] = orig;
  }
  return mapping;
}

function normalizeAndValidateMapping(mapping, label) {
  const n = getNumQuestions();
  if (n === 0) throw new Error("Cree la plantilla antes de configurar versiones.");

  // Relleno por defecto identidad
  const full = {};
  for (let pos = 1; pos <= n; pos++) full[pos] = pos;
  for (const [k, v] of Object.entries(mapping)) full[parseInt(k, 10)] = parseInt(v, 10);

  // Validaciones
  const seenOrig = new Set();
  for (let pos = 1; pos <= n; pos++) {
    const orig = full[pos];
    if (pos < 1 || pos > n) throw new Error(`${label}: posición fuera de rango: ${pos}`);
    if (orig < 1 || orig > n) throw new Error(`${label}: pregunta original fuera de rango: ${orig}`);
    if (seenOrig.has(orig)) throw new Error(`${label}: pregunta original repetida: ${orig} (mapeo debe ser permutación)`);
    seenOrig.add(orig);
  }

  return full;
}

function setupVersions() {
  try {
    versions.A = null; // identidad
    const b = document.getElementById("versionBText").value.trim();
    const c = document.getElementById("versionCText").value.trim();
    const d = document.getElementById("versionDText").value.trim();

    versions.B = b ? normalizeAndValidateMapping(parseVersionMapping(b), "Versión B") : null;
    versions.C = c ? normalizeAndValidateMapping(parseVersionMapping(c), "Versión C") : null;
    versions.D = d ? normalizeAndValidateMapping(parseVersionMapping(d), "Versión D") : null;

    showStatus("versionStatus", "Versiones configuradas correctamente", "success");
  } catch (error) {
    showStatus("versionStatus", `Error: ${error.message}`, "error");
  }
}

/* Respuestas y calificación */


function isValidVector(vec, n, k) {
  if (!vec || vec.length !== n) return false;
  if (!/^[0-9]+$/.test(vec)) return false;
  for (const ch of vec) {
    const d = parseInt(ch, 10);
    if (Number.isNaN(d) || d < 0 || d > k) return false;
  }
  return true;
}

function parseStudentLine(line) {
  // Formatos soportados:
  // 1) Nuevo (preferente): "Apellidos, Nombre␠␠[10 chars DOC]␠Versión␠Vector"
  //    - El campo DOC ocupa EXACTAMENTE 10 caracteres (puede incluir espacios; se recorta).
  //    - Si tras el DOC NO hay versión/vector, se considera NP.
  // 2) Antiguo (compatibilidad): "Nombre Apellidos DNI VERSION VECTOR" o "Nombre Apellidos DNI" (NP)
  //
  // Objetivo: evitar confundir la versión con el DNI cuando faltan campos.

  const raw = (line || "").replace(/\r/g, "");
  const n = getNumQuestions();
  if (n === 0) throw new Error("Cree la plantilla antes de introducir respuestas.");

  // ---- 1) Parser fixed-width (coma + DOC de 10 caracteres) ----
  // Requisito: debe haber coma y al menos un separador antes del DOC.
  const commaIdx = raw.indexOf(",");
  if (commaIdx !== -1) {
    // Captura:
    //  (1) Nombre con coma: "Apellidos, Nombre"
    //  (2) DOC: 10 caracteres exactos
    //  (3) Tail opcional: "VERSION VECTOR" (o vacío)
    const match = raw.match(/^(.+?,\s*.+?)\s+(.{10})(?:\s+(.*))?$/);
    if (match) {
      const fullName = match[1].trim();
      const docFieldRaw = match[2];          // 10 chars
      const tail = (match[3] || "").trim();
      const doc = docFieldRaw.trim();        // puede quedar vacío

      // Si tras el DOC no hay nada -> NP
      if (!tail) {
        return { fullName, dni: doc || "—", version: "NP", responses: [], presented: false };
      }

      const tailParts = tail.split(/\s+/);
      if (tailParts.length >= 2) {
        const version = tailParts[0].toUpperCase();
        const vec = tailParts[1];

        const k = getNumOptions();
        if (["A", "B", "C", "D"].includes(version) && isValidVector(vec, n, k)) {
          const responses = vec.split("").map((x) => parseInt(x, 10));
          return { fullName, dni: doc || "—", version, responses, presented: true };
        }
      }

      // Si no se interpreta bien VERSION+VECTOR, marcamos NP (más seguro que error duro)
      return { fullName, dni: doc || "—", version: "NP", responses: [], presented: false };
    }
  }

  // ---- 2) Parser antiguo (compatibilidad) ----
  const parts = raw.trim().split(/\s+/);
  if (parts.length < 2) throw new Error(`Línea inválida: "${line}"`);

  // Presentado: ... DNI VERSION VECTOR
  if (parts.length >= 3) {
    const maybeVersion = parts[parts.length - 2].toUpperCase();
    const maybeResp = parts[parts.length - 1];
    const k = getNumOptions();
    if (["A", "B", "C", "D"].includes(maybeVersion) && isValidVector(maybeResp, n, k)) {
      const dni = parts[parts.length - 3];
      const fullName = parts.slice(0, parts.length - 3).join(" ").trim();
      if (!fullName) throw new Error(`Nombre vacío en: "${line}"`);

      // Si el supuesto DNI parece una versión, tratamos como NP (evita: DNI="A")
      if (["A", "B", "C", "D"].includes((dni || "").toUpperCase())) {
        return { fullName, dni: "—", version: "NP", responses: [], presented: false };
      }

      // Valida documento flexible
      if (!/^[A-Za-z0-9]{5,20}$/.test(dni)) {
        // En vez de abortar por un falso positivo, degradamos a NP
        return { fullName, dni: dni || "—", version: "NP", responses: [], presented: false };
      }

      const responses = maybeResp.split("").map((x) => parseInt(x, 10));
      return { fullName, dni, version: maybeVersion, responses, presented: true };
    }
  }

  // NP: ... DNI (sin versión ni vector)
  const dni = parts[parts.length - 1];
  const fullName = parts.slice(0, parts.length - 1).join(" ").trim();
  if (!fullName) throw new Error(`Nombre vacío en: "${line}"`);

  // Si lo último es una versión suelta, no es documento: NP sin doc
  if (["A", "B", "C", "D"].includes((dni || "").toUpperCase())) {
    return { fullName, dni: "—", version: "NP", responses: [], presented: false };
  }

  if (!/^[A-Za-z0-9]{5,20}$/.test(dni)) throw new Error(`DNI/Pasaporte no válido: "${dni}"`);
  return { fullName, dni, version: "NP", responses: [], presented: false };
}

//
// Dado el mapeo pos->orig, devuelve pos tal que mapping[pos] == origQ
function getPositionForOriginal(versionMap, origQ, n) {
  if (!versionMap) return origQ;
  for (let pos = 1; pos <= n; pos++) {
    if (versionMap[pos] === origQ) return pos;
  }
  // fallback (si el mapeo es incompleto, aunque ya se normaliza)
  return origQ;
}

function inputResponses() {
  const text = document.getElementById("responsesText").value.trim();
  if (!text) {
    showStatus("responsesStatus", "Error: Introduzca respuestas", "error");
    return;
  }
  if (getNumQuestions() === 0) {
    showStatus("responsesStatus", "Error: Cree la plantilla primero", "error");
    return;
  }

  students = [];
  try {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const s = parseStudentLine(line);
      students.push({
        ...s,
        score: 0,
        correct: 0,
        wrong: 0,
        blank: 0,
      });
    }
    if (students.length === 0) throw new Error("No se encontraron estudiantes");

    calculateGrades();
    displayAnalysis();
    displayGradesTable();
    showStatus("responsesStatus", `${students.length} estudiantes procesados`, "success");
  } catch (error) {
    showStatus("responsesStatus", `Error: ${error.message}`, "error");
  }
}

function calculateGrades() {
  const n = getNumQuestions();
  for (const student of students) {
    if (!student.presented) {
      student.correct = 0;
      student.wrong = 0;
      student.blank = 0;
      student.score = 0;
      continue;
    }

    let correct = 0, wrong = 0, blank = 0;
    const versionMap = versions[student.version];

    for (let origQ = 1; origQ <= n; origQ++) {
      const pos = getPositionForOriginal(versionMap, origQ, n);
      const ans = student.responses[pos - 1];
      const correctAnswers = template[origQ] || [];

      if (ans === 0) { blank++; continue; }
      if (correctAnswers.includes(ans)) correct++;
      else wrong++;
    }

    student.correct = correct;
    student.wrong = wrong;
    student.blank = blank;
    // Nota (0-10) con penalización por azar (k alternativas), usando N total:
// score = ((C - W/(k-1)) / N) * 10, acotada a [0,10]
    const k = getNumOptions();
    const raw = ((correct - (wrong / (k - 1))) / n) * 10;
    student.score = Math.max(0, Math.min(10, raw));
  }
}

/* Análisis */

function displayAnalysis() {
            const container = document.getElementById('analysisContent');
            const n = Object.keys(template).length;
            const k = getNumOptions();
            const presented = students.filter(s => s.presented);

            if (n === 0 || students.length === 0) {
                container.innerHTML = '<div class="info-box">Introduzca datos primero.</div>';
                return;
            }
            if (presented.length === 0) {
                container.innerHTML = '<div class="info-box">No hay estudiantes presentados (con vector de respuestas).</div>';
                return;
            }

            const topScorers = presented.filter(s => s.score >= 7.5);
            const bottomScorers = presented.filter(s => s.score < 7.5);

            const maxBarHeight = 90;

            let html = '';
            for (let origQ = 1; origQ <= n; origQ++) {
                const correctSet = new Set(template[origQ] || []);
                const ansDistribution = Array.from({length: k + 1}, () => 0); // 0..k
                let correctCount = 0;
                let topCorrect = 0;
                let bottomCorrect = 0;

                for (const s of presented) {
                    const versionMap = versions[s.version];
                    const pos = getPositionForOriginal(versionMap, origQ, n);
                    const ans = s.responses[pos - 1];

                    if (ans >= 0 && ans <= k) ansDistribution[ans]++;

                    if (ans !== 0 && correctSet.has(ans)) {
                        correctCount++;
                        if (topScorers.includes(s)) topCorrect++;
                        else if (bottomScorers.includes(s)) bottomCorrect++;
                    }
                }

                const pTop = topScorers.length > 0 ? topCorrect / topScorers.length : 0;
                const pBottom = bottomScorers.length > 0 ? bottomCorrect / bottomScorers.length : 0;
                const discrimination = pTop - pBottom;

                const discClass = discrimination > 0.40 ? 'disc-excellent' : (discrimination >= 0.20 ? 'disc-acceptable' : 'disc-weak');

                const correctAnswersHtml = (template[origQ] || [])
                    .map(ans => `<span style="color: #27ae60; font-weight: 700;">${ans}</span>`)
                    .join(', ');

                const blanks = ansDistribution[0] || 0;

                // barras 1..k
                let bars = '';
                for (let opt = 1; opt <= k; opt++) {
                    const count = ansDistribution[opt];
                    const frac = presented.length > 0 ? count / presented.length : 0;
                    const pct = Math.round(frac * 100);
                    const height = frac * maxBarHeight + 20;
                    const isCorrect = correctSet.has(opt);
                    const bg = isCorrect ? 'background: #27ae60;' : '';
                    bars += `<div class="bar">
                        <div class="bar-fill" style="height: ${height}px; ${bg}">${pct}%</div>
                        <div class="bar-label">Op ${opt}</div>
                    </div>`;
                }

                html += `<div class="question-stats">
                    <h4>Pregunta ${origQ} (original) - Correcta: ${correctAnswersHtml || '<em>—</em>'}</h4>
                    <p style="font-size: 12px; color: #666; margin: 8px 0;">
                        Aciertos: ${correctCount}/${presented.length} · Blancos: ${blanks}/${presented.length}
                    </p>
                    <div class="bar-chart" style="grid-template-columns: repeat(${k}, 1fr);">
                        ${bars}
                    </div>
                    <div class="discrimination-note">
                        <strong>Discriminación (U-L):</strong>
                        <span class="${discClass}">${discrimination.toFixed(3)}</span>
                        <br>
                        <span style="opacity:0.85;">(pU: ${(pTop*100).toFixed(1)}% · pL: ${(pBottom*100).toFixed(1)}%)</span>
                    </div>
                </div>`;
            }

            container.innerHTML = html;
        }

/* Tabla de calificaciones */

function displayGradesTable() {
  const container = document.getElementById("gradesTable");
  if (students.length === 0) {
    container.innerHTML = '<div class="info-box">Sin datos.</div>';
    return;
  }

  const sorted = [...students].sort((a, b) => b.score - a.score);
  let html = '<div class="table-container"><table><thead><tr><th>#</th><th>Nombre</th><th>DNI</th><th>Versión</th><th>Aciertos</th><th>Errores</th><th>Blancos</th><th>Calificación</th></tr></thead><tbody>';

  for (let i = 0; i < sorted.length; i++) {
    const s = sorted[i];
    if (!s.presented) {
      html += `<tr><td>${i + 1}</td><td>${s.fullName}</td><td>${s.dni}</td><td style="color:#e74c3c;">NP</td><td>-</td><td>-</td><td>-</td><td style="color:#e74c3c;">NP</td></tr>`;
    } else {
      html += `<tr><td>${i + 1}</td><td>${s.fullName}</td><td>${s.dni}</td><td>${s.version}</td><td>${s.correct}</td><td>${s.wrong}</td><td>${s.blank}</td><td style="color:#27ae60; font-weight:600;">${s.score.toFixed(2)}</td></tr>`;
    }
  }

  html += "</tbody></table></div>";
  container.innerHTML = html;

  const presented = students.filter((s) => s.presented);
  const avgGrade = presented.length > 0 ? (presented.reduce((sum, s) => sum + s.score, 0) / presented.length).toFixed(2) : "0.00";
  const maxGrade = presented.length > 0 ? Math.max(...presented.map((s) => s.score)).toFixed(2) : "0.00";
  const minGrade = presented.length > 0 ? Math.min(...presented.map((s) => s.score)).toFixed(2) : "0.00";

  document.getElementById("totalStudents").textContent = `${presented.length}/${students.length}`;
  document.getElementById("avgGrade").textContent = avgGrade;
  document.getElementById("maxGrade").textContent = maxGrade;
  document.getElementById("minGrade").textContent = minGrade;
}

/* Exportaciones */

function exportToCSV() {
  if (students.length === 0) { alert("No hay datos"); return; }
  let csv = `Nombre,DNI,Versión,Aciertos,Errores,Blancos,Calificación\n`;
  for (const s of students) {
    const blanks = s.presented ? (s.blank ?? 0) : "";
    const grade = s.presented ? s.score.toFixed(2) : "";
    const nameEsc = String(s.fullName ?? "").replaceAll('"', '""');
    const dniEsc = String(s.dni ?? "").replaceAll('"', '""');
    csv += `"${nameEsc}","${dniEsc}","${s.version}",${s.correct ?? 0},${s.wrong ?? 0},${blanks},${grade}\n`;
  }
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "listado_notas.csv";
  a.click();
}

function exportVectorsHTML() {
  if (students.length === 0) { alert("No hay datos"); return; }
  const n = getNumQuestions();
  const k = getNumOptions();

  let html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Respuestas individuales</title>
<style>
  body{font-family:Arial;margin:20px;line-height:1.35;}
  .s{margin:18px 0 22px 0;}
  table{width:100%;border-collapse:collapse;margin-top:8px;}
  th,td{border:1px solid #999;padding:7px;text-align:center;font-size:12px;}
  th{background:#2c5aa0;color:white;}
  .meta{font-size:12px;color:#333;margin-top:4px;}
  .ok{background:#d4edda;color:#1e7e34;font-weight:700;}
  .bad{background:#f8d7da;color:#c0392b;font-weight:700;}
  .blank{background:#eeeeee;color:#666;font-weight:700;}
  .np{color:#c0392b;font-weight:800;}
  .small{font-size:11px;color:#444;}
</style></head><body>
<h2>Respuestas individuales (coloreadas)</h2>
<div class="small">Verde = correcta · Rojo = incorrecta · Gris = en blanco (0)</div>`;

  for (const s of students) {
    html += `<div class="s">`;
    if (!s.presented) {
      html += `<h3 class="np">${s.fullName} (${s.dni || "—"}) - NP</h3></div><hr>`;
      continue;
    }
    html += `<h3>${s.fullName} (${s.dni})</h3>`;
    html += `<div class="meta">Versión: <strong>${s.version}</strong> · Nota: <strong>${s.score.toFixed(2)}</strong></div>`;

    const versionMap = versions[s.version];
    html += `<table><tr><th>Pregunta (original)</th>${Array.from({length:n},(_,i)=>`<th>${i+1}</th>`).join("")}</tr>`;

    let row = `<tr><td><strong>Respuesta</strong></td>`;
    for (let origQ = 1; origQ <= n; origQ++) {
      const pos = getPositionForOriginal(versionMap, origQ, n);
      const ans = s.responses[pos - 1];
      const correct = template[origQ] || [];
      let cls = "bad";
      if (ans === 0) cls = "blank";
      else if (correct.includes(ans)) cls = "ok";
      row += `<td class="${cls}">${ans}</td>`;
    }
    row += `</tr>`;
    html += row;

    html += `<tr><td><strong>Correcta(s)</strong></td>`;
    for (let origQ = 1; origQ <= n; origQ++) {
      const correct = template[origQ] || [];
      html += `<td>${correct.join(",")}</td>`;
    }
    html += `</tr></table></div><hr>`;
  }

  html += `</body></html>`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([html], { type: "text/html" }));
  a.download = "respuestas_individuales.html";
  a.click();
}

function exportWrongAnswers() {
  if (students.length === 0) { alert("No hay datos"); return; }
  const n = getNumQuestions();

  let csv = `Pregunta,Respuesta_alumno,Respuesta_correcta,DNI,Nombre,Versión\n`;

  for (const s of students) {
    if (!s.presented) continue;
    const versionMap = versions[s.version];

    for (let origQ = 1; origQ <= n; origQ++) {
      const pos = getPositionForOriginal(versionMap, origQ, n);
      const ans = s.responses[pos - 1];
      const correctArr = template[origQ] || [];
      const correct = correctArr.join("|");

      const isBlank = ans === 0;
      const isWrong = !isBlank && !correctArr.includes(ans);

      if (isBlank || isWrong) {
        const nameEsc = String(s.fullName ?? "").replaceAll('"', '""');
        const dniEsc = String(s.dni ?? "").replaceAll('"', '""');
        csv += `${origQ},${ans},"${correct}","${dniEsc}","${nameEsc}","${s.version}"\n`;
      }
    }
  }

  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "errores_para_excel.csv";
  a.click();
}

function exportToJSON() {
  if (students.length === 0) { alert("No hay datos"); return; }
  const data = { template, versions, students, numOptions: getNumOptions(), exportedAt: new Date().toISOString() };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = "listado_notas.json";
  a.click();
  setSaveStatus("✓ Archivo JSON generado para descarga.");
}

function printResults() {
            if (students.length === 0) { alert('No hay datos'); return; }
            const sorted = [...students].sort((a, b) => {
  const da = (a.dni || '').toString();
  const db = (b.dni || '').toString();
  return da.localeCompare(db, 'es', { numeric: true, sensitivity: 'base' });
});

            let html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Listado (sin nombre)</title>
            <style>
                body{font-family:Arial;margin:20px;}
                h2{margin-bottom:10px;}
                table{width:100%;border-collapse:collapse;font-size:12px;}
                th,td{border:1px solid #999;padding:8px;text-align:left;}
                th{background:#2c5aa0;color:white;}
                .np{color:#c0392b;font-weight:800;}
            </style></head><body>
            <h2>Listado de estudiantes (sin columna Nombre)</h2>
            <table><thead><tr><th>#</th><th>DNI</th><th>Versión</th><th>Aciertos</th><th>Errores</th><th>Blancos</th><th>Calificación</th></tr></thead><tbody>`;

            for (let i = 0; i < sorted.length; i++) {
                const s = sorted[i];
                if (!s.presented) {
                    html += `<tr><td>${i + 1}</td><td>${s.dni || '—'}</td><td class="np">NP</td><td>-</td><td>-</td><td>-</td><td class="np">NP</td></tr>`;
                } else {
                    html += `<tr><td>${i + 1}</td><td>${s.dni}</td><td>${s.version}</td><td>${s.correct}</td><td>${s.wrong}</td><td>${s.blank ?? 0}</td><td>${s.score.toFixed(2)}</td></tr>`;
                }
            }

            html += `</tbody></table></body></html>`;

            const w = window.open('', '_blank');
            w.document.open();
            w.document.write(html);
            w.document.close();
            w.focus();
            w.print();
        }

/* Guardar / cargar */

function setSaveStatus(msg) {
  const el = document.getElementById("saveStatus");
  if (el) el.textContent = msg || "";
}

function saveData() {
  if (getNumQuestions() === 0) {
    alert("Cree la plantilla primero");
    return;
  }
  const data = {
  template,
  versions,
  students,
  numOptions: getNumOptions(),
  rawTemplateText: (document.getElementById('templateText')?.value ?? ''),
  rawResponsesText: (document.getElementById('responsesText')?.value ?? ''),
  timestamp: new Date().toISOString()
};
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = `examenes_${new Date().toISOString().split("T")[0]}.json`;
  a.click();
  setSaveStatus("✓ Archivo JSON generado para descarga.");
}

function loadData() {
  document.getElementById("fileInput").click();
}

function handleFileLoad(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      template = data.template || {};
      versions = data.versions || { A: null, B: null, C: null, D: null };
      students = data.students || [];
                    if (typeof data.numOptions === 'number') {
                        numOptions = data.numOptions;
                        const el = document.getElementById('numOptions');
                        if (el) el.value = String(numOptions);
                    }

      // Ajusta defaults (por si viene de versiones antiguas)
      for (const s of students) {
        if (s.presented) {
          s.correct = s.correct || 0;
          s.wrong = s.wrong || 0;
          s.blank = s.blank || 0;
          s.score = s.score || 0;
        }
      }

      if (getNumQuestions() > 0) { validateTemplateSequential(); displayTemplate(); displayTemplateInfo(); }
      if (students.length > 0) { calculateGrades(); displayGradesTable(); displayAnalysis(); }

      setSaveStatus("✓ Datos cargados.");
      alert("Datos cargados correctamente");
    } catch (error) {
      alert("Error: " + error.message);
    }
  };
  reader.readAsText(file);
}

function clearResponses() {
  if (confirm("¿Limpiar respuestas?")) {
    document.getElementById("responsesText").value = "";
    students = [];
    document.getElementById("analysisContent").innerHTML = '<div class="info-box">Introduzca datos primero.</div>';
    document.getElementById("gradesTable").innerHTML = "";
    document.getElementById("totalStudents").textContent = "0";
    document.getElementById("avgGrade").textContent = "0.00";
    document.getElementById("maxGrade").textContent = "0.00";
    document.getElementById("minGrade").textContent = "0.00";
    showStatus("responsesStatus", "", "success");
  }
}

// Exponer funciones al ámbito global para los onclick del HTML
window.switchTab = switchTab;
window.createTemplate = createTemplate;
window.clearTemplate = clearTemplate;
window.setupVersions = setupVersions;
window.inputResponses = inputResponses;
window.clearResponses = clearResponses;
window.exportToCSV = exportToCSV;
window.exportVectorsHTML = exportVectorsHTML;
window.exportWrongAnswers = exportWrongAnswers;
window.exportToJSON = exportToJSON;
window.printResults = printResults;
window.saveData = saveData;
window.loadData = loadData;
window.handleFileLoad = handleFileLoad;
