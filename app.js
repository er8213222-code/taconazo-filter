import { FaceLandmarker, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14";

const video = document.querySelector("#video");
const canvas = document.querySelector("#overlay");
const ctx = canvas.getContext("2d");
const startButton = document.querySelector("#startButton");
const flipButton = document.querySelector("#flipButton");
const status = document.querySelector("#status");
const placeholder = document.querySelector("#placeholder");
const trackingPill = document.querySelector("#trackingPill");
const trackingText = document.querySelector("#trackingText");

let landmarker;
let stream;
let facingMode = "user";
let running = false;
let lastVideoTime = -1;

async function loadTracker() {
  if (landmarker) return landmarker;
  status.textContent = "Preparando el seguimiento facial…";
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
  );
  landmarker = await FaceLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true
  });
  return landmarker;
}

async function openCamera() {
  startButton.disabled = true;
  try {
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode, width: { ideal: 1280 }, height: { ideal: 960 } }
    });
    video.srcObject = stream;
    await video.play();
    await loadTracker();
    placeholder.hidden = true;
    flipButton.hidden = false;
    startButton.textContent = "CÁMARA ACTIVADA";
    startButton.disabled = false;
    status.textContent = "¡Listo! Mueve la cabeza para probar el seguimiento.";
    running = true;
    resizeCanvas();
    requestAnimationFrame(detectFrame);
  } catch (error) {
    console.error(error);
    status.textContent = error.name === "NotAllowedError"
      ? "No diste permiso para usar la cámara. Actívalo en los ajustes del navegador."
      : "No pudimos iniciar la cámara. Comprueba que estés usando HTTPS y vuelve a intentarlo.";
    startButton.disabled = false;
  }
}

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function detectFrame() {
  if (!running || video.readyState < 2) {
    if (running) requestAnimationFrame(detectFrame);
    return;
  }
  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    const result = landmarker.detectForVideo(video, performance.now());
    ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    const face = result.faceLandmarks?.[0];
    if (face) {
      trackingPill.classList.add("active");
      trackingText.textContent = "ROSTRO DETECTADO";
      drawTrackingGuide(face);
      const matrix = result.facialTransformationMatrixes?.[0]?.data;
      if (matrix) {
        const yaw = Math.atan2(matrix[8], matrix[10]) * 180 / Math.PI;
        const pitch = Math.atan2(-matrix[9], Math.hypot(matrix[8], matrix[10])) * 180 / Math.PI;
        status.textContent = `Seguimiento activo · giro ${Math.round(yaw)}° · inclinación ${Math.round(pitch)}°`;
      }
    } else {
      trackingPill.classList.remove("active");
      trackingText.textContent = "BUSCANDO ROSTRO";
      status.textContent = "Acerca tu rostro y procura tener buena iluminación.";
    }
  }
  requestAnimationFrame(detectFrame);
}

function drawTrackingGuide(points) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const key = [10, 152, 234, 454, 1, 33, 263, 61, 291];
  ctx.fillStyle = "#b7e36a";
  for (const index of key) {
    const point = points[index];
    if (!point) continue;
    ctx.beginPath();
    ctx.arc(point.x * w, point.y * h, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const top = points[10], chin = points[152], left = points[234], right = points[454];
  if (top && chin && left && right) {
    ctx.strokeStyle = "rgba(183,227,106,.72)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.ellipse(
      ((left.x + right.x) / 2) * w,
      ((top.y + chin.y) / 2) * h,
      Math.abs(right.x - left.x) * w * .57,
      Math.abs(chin.y - top.y) * h * .58,
      0, 0, Math.PI * 2
    );
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

startButton.addEventListener("click", () => {
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = "Tu navegador no permite cámara aquí. Abre la página mediante HTTPS.";
    return;
  }
  if (!running) openCamera();
});

flipButton.addEventListener("click", async () => {
  facingMode = facingMode === "user" ? "environment" : "user";
  await openCamera();
});

window.addEventListener("resize", resizeCanvas);
window.addEventListener("pagehide", () => {
  running = false;
  stream?.getTracks().forEach(track => track.stop());
});