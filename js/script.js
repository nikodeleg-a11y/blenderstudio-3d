document.addEventListener("DOMContentLoaded", () => {
  window.addEventListener("scroll", () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    const bar = document.getElementById("reading-progress");
    if (bar) bar.style.width = `${pct}%`;
  });

  const btnTheme = document.getElementById("btn-theme");
  btnTheme.addEventListener("click", () => {
    document.body.classList.toggle("light-theme");
    const isLight = document.body.classList.contains("light-theme");
    btnTheme.textContent = isLight ? "🌙 Modo Oscuro" : "☀️ Modo Claro";
  });

  let fontSize = 16;
  document.getElementById("btn-font-inc").addEventListener("click", () => {
    if (fontSize < 20) {
      fontSize += 1;
      document.documentElement.style.setProperty("--font-scale", `${fontSize}px`);
    }
  });

  document.getElementById("btn-font-dec").addEventListener("click", () => {
    if (fontSize > 13) {
      fontSize -= 1;
      document.documentElement.style.setProperty("--font-scale", `${fontSize}px`);
    }
  });

  const btnTts = document.getElementById("btn-tts");
  btnTts.addEventListener("click", () => {
    if (!("speechSynthesis" in window)) {
      alert("Tu navegador no soporta síntesis de voz.");
      return;
    }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      btnTts.textContent = "🔊 Escuchar";
      return;
    }
    const activeStage = document.querySelector(".stage-view.active");
    const text = activeStage ? activeStage.innerText.slice(0, 1200) : "";
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "es-ES";
    utter.onend = () => (btnTts.textContent = "🔊 Escuchar");
    btnTts.textContent = "⏹️ Detener";
    window.speechSynthesis.speak(utter);
  });

  const navTabs = document.querySelectorAll(".nav-tab");
  const stages = document.querySelectorAll(".stage-view");

  function switchStage(stageName) {
    navTabs.forEach((t) => t.classList.toggle("active", t.dataset.stage === stageName));
    stages.forEach((s) => s.classList.toggle("active", s.id === `stage-${stageName}`));
    window.scrollTo({ top: 0, behavior: "smooth" });
    if (stageName === "practicar") {
      setTimeout(resizeThreeJS, 100);
    }
  }

  navTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchStage(tab.dataset.stage));
  });

  document.querySelectorAll(".next-stage-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchStage(btn.dataset.next));
  });

  const searchInput = document.getElementById("shortcut-search");
  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      const term = e.target.value.toLowerCase();
      document.querySelectorAll("#shortcuts-list .shortcut-item").forEach((item) => {
        item.style.display = item.innerText.toLowerCase().includes(term) ? "flex" : "none";
      });
    });
  }

  // Laboratorio 3D con Three.js
  const container = document.getElementById("threejs-container");
  let scene, camera, renderer, mesh;
  let activeAxis = "X";
  let isWireframe = false;

  function initThreeJS() {
    if (!container || typeof THREE === "undefined") return;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d0b12);

    const w = container.clientWidth || 550;
    const h = container.clientHeight || 400;
    camera = new THREE.PerspectiveCamera(50, w / h, 0.1, 100);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.95);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    const grid = new THREE.GridHelper(8, 16, 0x3d3450, 0x221c2e);
    scene.add(grid);

    const axesHelper = new THREE.AxesHelper(2.8);
    scene.add(axesHelper);

    createShape("cube");

    let isDragging = false;
    let prevX = 0, prevY = 0;
    let theta = 0.7, phi = 0.95, radius = 5.2;

    function updateCameraPos() {
      camera.position.x = radius * Math.sin(phi) * Math.sin(theta);
      camera.position.y = radius * Math.cos(phi);
      camera.position.z = radius * Math.sin(phi) * Math.cos(theta);
      camera.lookAt(0, 0, 0);
    }
    updateCameraPos();

    renderer.domElement.addEventListener("mousedown", (e) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
    });
    window.addEventListener("mouseup", () => (isDragging = false));
    window.addEventListener("mousemove", (e) => {
      if (!isDragging) return;
      theta -= (e.clientX - prevX) * 0.01;
      phi = Math.max(0.2, Math.min(Math.PI - 0.2, phi - (e.clientY - prevY) * 0.01));
      prevX = e.clientX;
      prevY = e.clientY;
      updateCameraPos();
    });

    function animate() {
      requestAnimationFrame(animate);
      const autoRot = document.getElementById("chk-autorotate");
      if (mesh && autoRot && autoRot.checked) {
        mesh.rotation.y += 0.006;
      }
      renderer.render(scene, camera);
    }
    animate();
  }

  function createShape(type) {
    if (!scene) return;
    if (mesh) scene.remove(mesh);

    let geo;
    switch (type) {
      case "sphere":
        geo = new THREE.SphereGeometry(1, 24, 16);
        break;
      case "torus":
        geo = new THREE.TorusGeometry(0.85, 0.32, 16, 32);
        break;
      case "cone":
        geo = new THREE.ConeGeometry(0.95, 1.7, 24);
        break;
      case "cylinder":
        geo = new THREE.CylinderGeometry(0.8, 0.8, 1.6, 24);
        break;
      case "icosahedron":
        geo = new THREE.IcosahedronGeometry(1.05, 1);
        break;
      default:
        geo = new THREE.BoxGeometry(1.4, 1.4, 1.4);
    }

    const mat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      roughness: 0.3,
      metalness: 0.25,
      wireframe: isWireframe
    });

    mesh = new THREE.Mesh(geo, mat);
    scene.add(mesh);
    applyTransforms();
  }

  function resizeThreeJS() {
    if (!renderer || !camera || !container) return;
    const w = container.clientWidth || 550;
    const h = container.clientHeight || 400;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", resizeThreeJS);

  const shapeSelect = document.getElementById("sim-shape");
  const rngMove = document.getElementById("rng-move");
  const rngRot = document.getElementById("rng-rot");
  const rngScale = document.getElementById("rng-scale");
  const hud = document.getElementById("sim-hud");

  function applyTransforms() {
    if (!mesh) return;
    const moveVal = parseFloat(rngMove.value);
    const rotDeg = parseFloat(rngRot.value);
    const rotRad = (rotDeg * Math.PI) / 180;
    const scaleVal = parseFloat(rngScale.value) / 100;

    document.getElementById("lbl-move").textContent = moveVal.toFixed(1);
    document.getElementById("lbl-rot").textContent = `${rotDeg}°`;
    document.getElementById("lbl-scale").textContent = `${rngScale.value}%`;

    mesh.position.set(0, 0, 0);
    mesh.scale.set(1, 1, 1);

    if (activeAxis === "X") {
      mesh.position.x = moveVal;
      mesh.rotation.x = rotRad;
      mesh.scale.x = scaleVal;
    } else if (activeAxis === "Y") {
      mesh.position.y = moveVal;
      mesh.rotation.y = rotRad;
      mesh.scale.y = scaleVal;
    } else {
      mesh.position.z = moveVal;
      mesh.rotation.z = rotRad;
      mesh.scale.z = scaleVal;
    }

    const shapeLabel = shapeSelect.options[shapeSelect.selectedIndex].text.trim();
    hud.textContent = `Figura: ${shapeLabel} | Eje ${activeAxis} | Pos: ${moveVal.toFixed(1)} | Rot: ${rotDeg}° | Escala: ${rngScale.value}%`;
  }

  shapeSelect.addEventListener("change", (e) => createShape(e.target.value));
  rngMove.addEventListener("input", applyTransforms);
  rngRot.addEventListener("input", applyTransforms);
  rngScale.addEventListener("input", applyTransforms);

  document.getElementById("btn-wireframe").addEventListener("click", () => {
    isWireframe = !isWireframe;
    if (mesh) mesh.material.wireframe = isWireframe;
  });

  document.querySelectorAll(".axis-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".axis-chip").forEach((c) => c.className = "axis-chip");
      activeAxis = chip.dataset.axis;
      chip.classList.add(`active-${activeAxis.toLowerCase()}`);
      applyTransforms();
    });
  });

  document.getElementById("btn-sim-reset").addEventListener("click", () => {
    rngMove.value = 0;
    rngRot.value = 0;
    rngScale.value = 100;
    if (mesh) mesh.rotation.set(0, 0, 0);
    applyTransforms();
  });

  initThreeJS();

  // Evaluación de 10 preguntas y Certificado PDF
  const questions = [
    {
      q: "1. [Nivel Básico] ¿Qué panel lateral derecho de Blender se abre con la tecla N para consultar las dimensiones exactas (Dimensions) de una pieza?",
      options: ["Timeline", "Sidebar (Panel numérico)", "Status Bar"],
      answer: 1
    },
    {
      q: "2. [Nivel Básico] ¿Qué tecla del teclado numérico (Numpad) cambia directamente la cámara a la vista Superior (Top Orthographic)?",
      options: ["Numpad 1", "Numpad 7", "Numpad 9"],
      answer: 1
    },
    {
      q: "3. [Nivel Básico] ¿Qué formato de archivo exportado desde Blender es el estándar universal para laminar piezas en impresión 3D?",
      options: ["STL (.stl)", "MP3 (.mp3)", "DOCX (.docx)"],
      answer: 0
    },
    {
      q: "4. [Nivel Intermedio] Si deseas mover un objeto únicamente sobre el plano horizontal (ejes X e Y) bloqueando el eje vertical Z, ¿qué combinación debes pulsar?",
      options: ["G + Shift + Z", "R + Alt + X", "S + Ctrl + Y"],
      answer: 0
    },
    {
      q: "5. [Nivel Intermedio] ¿Por qué se recomienda aplicar la escala (Ctrl + A → Scale) después de redimensionar un objeto en Object Mode?",
      options: [
        "Para cambiar el color del fondo",
        "Para restablecer la escala a (1, 1, 1) y evitar que herramientas como Bevel o Inset salgan deformadas",
        "Para borrar la cámara principal"
      ],
      answer: 1
    },
    {
      q: "6. [Nivel Intermedio] ¿Qué atajo activa o desactiva el ajuste magnético (Snapping) para alinear piezas con precisión a vértices o cuadrícula?",
      options: ["Shift + Tab", "Ctrl + Q", "Alt + F1"],
      answer: 0
    },
    {
      q: "7. [Nivel Intermedio] ¿Qué operación realiza el comando Shift + N dentro de Edit Mode?",
      options: [
        "Crea una escena nueva vacía",
        "Recalcula las normales de las caras hacia el exterior del sólido",
        "Cierra Blender sin guardar"
      ],
      answer: 1
    },
    {
      q: "8. [Nivel Avanzado] ¿Qué operación del modificador Boolean permite perforar o restar el volumen de un cilindro dentro de un bloque?",
      options: ["Union (Unión)", "Difference (Diferencia)", "Intersect (Intersección)"],
      answer: 1
    },
    {
      q: "9. [Nivel Avanzado] ¿Cuál es la función del modificador no destructivo 'Solidify'?",
      options: [
        "Otorga espesor uniforme de pared a superficies laminares",
        "Convierte una malla 3D en un texto plano",
        "Duplica un objeto en círculo"
      ],
      answer: 0
    },
    {
      q: "10. [Nivel Avanzado] En un material PBR (Principled BSDF), ¿qué parámetro controla qué tan pulida o difusa se refleja la luz en la superficie?",
      options: ["Roughness (Rugosidad)", "Timeline Frame", "Focal Length"],
      answer: 0
    }
  ];

  const qContainer = document.getElementById("all-questions-container");
  questions.forEach((item, i) => {
    const div = document.createElement("div");
    div.className = "question-block";
    let optsHtml = "";
    item.options.forEach((opt, j) => {
      optsHtml += `
        <label class="option-row">
          <input type="radio" name="q${i}" value="${j}" required>
          <span>${opt}</span>
        </label>
      `;
    });
    div.innerHTML = `<p>${item.q}</p>${optsHtml}`;
    qContainer.appendChild(div);
  });

  const quizForm = document.getElementById("quiz-form");
  const resultPanel = document.getElementById("evaluation-result-panel");

  quizForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const firstName = document.getElementById("student-firstname").value.trim();
    const lastName = document.getElementById("student-lastname").value.trim();
    const course = document.getElementById("student-course").value.trim();

    if (!firstName || !lastName || !course) {
      alert("⚠️ Por favor completa tu Nombre, Apellido y Curso antes de calificar.");
      return;
    }

    let score = 0;
    const wrongList = [];

    questions.forEach((item, i) => {
      const selected = document.querySelector(`input[name="q${i}"]:checked`);
      if (selected && parseInt(selected.value, 10) === item.answer) {
        score += 1;
      } else {
        wrongList.push(`<li><strong>${item.q}</strong><br>Respuesta correcta: <em>${item.options[item.answer]}</em></li>`);
      }
    });

    const finalScore = score.toFixed(1);
    const passed = score >= 7.0;

    document.getElementById("cert-student-fullname").textContent = `${firstName} ${lastName}`;
    document.getElementById("cert-student-course-lbl").textContent = course.toUpperCase();
    document.getElementById("cert-date-lbl").textContent = `Fecha: ${new Date().toLocaleDateString("es-ES")}`;
    document.getElementById("score-number").textContent = finalScore;
    document.getElementById("score-details").textContent = `Has acertado ${score} de 10 preguntas (Nota mínima requerida: 7.0 / 10.0).`;

    const heading = document.getElementById("cert-doc-heading");
    const circle = document.getElementById("cert-score-circle");
    const badge = document.getElementById("cert-pass-badge");
    const msgTitle = document.getElementById("score-message-title");
    const sealBox = document.getElementById("cert-seal-box");
    const sealText = document.getElementById("cert-seal-text");
    const feedbackDiv = document.getElementById("wrong-answers-feedback");

    if (passed) {
      heading.textContent = "CERTIFICADO DE APROBACIÓN ACADÉMICA";
      circle.classList.remove("fail");
      badge.classList.remove("fail");
      sealBox.classList.remove("fail");
      badge.textContent = "ESTADO: APROBADO";
      msgTitle.textContent = "¡Felicitaciones! Has aprobado el módulo teórico de Blender CAD.";
      sealText.textContent = "✔ APROBADO (≥ 7.0)";
    } else {
      heading.textContent = "REPORTE DE EVALUACIÓN ACADÉMICA";
      circle.classList.add("fail");
      badge.classList.add("fail");
      sealBox.classList.add("fail");
      badge.textContent = "ESTADO: NO APROBADO (< 7.0)";
      msgTitle.textContent = "Nota insuficiente. Repasa los niveles teóricos e inténtalo de nuevo.";
      sealText.textContent = "✖ REPROBADO (< 7.0)";
    }

    if (wrongList.length > 0) {
      feedbackDiv.classList.remove("hidden");
      feedbackDiv.innerHTML = `<strong>📌 Retroalimentación de preguntas falladas:</strong><ul style="margin-top:6px;padding-left:18px;">${wrongList.join("")}</ul>`;
    } else {
      feedbackDiv.classList.add("hidden");
    }

    resultPanel.classList.remove("hidden");
    resultPanel.scrollIntoView({ behavior: "smooth" });
  });

  document.getElementById("btn-reset-quiz").addEventListener("click", () => {
    quizForm.reset();
    resultPanel.classList.add("hidden");
  });

  document.getElementById("btn-print-pdf").addEventListener("click", () => {
    window.print();
  });
});
