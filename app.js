const MODELS = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/";
const BG = { happy:"Радост", sad:"Тъга", angry:"Гняв", fearful:"Страх", surprised:"Изненада", disgusted:"Отвращение", neutral:"Неутрално" };
const EMO = { happy:"😄", sad:"😢", angry:"😠", fearful:"😨", surprised:"😮", disgusted:"🤢", neutral:"😐" };

const $ = id => document.getElementById(id);
const video = $("video"), img = $("img"), canvas = $("overlay");
let running = false, ready = false;

// Лентички за всяка емоция
Object.keys(BG).forEach(k => {
  $("bars").insertAdjacentHTML("beforeend",
    `<div class="bar"><span>${BG[k]}</span><div class="track"><div class="fill" id="f-${k}"></div></div><span id="p-${k}">0%</span></div>`);
});

async function init() {
  try {
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODELS);
    await faceapi.nets.faceExpressionNet.loadFromUri(MODELS);
    ready = true;
    $("status").textContent = "Моделът е готов.";
  } catch (e) {
    $("status").textContent = "Грешка при зареждане на модела (нужна е интернет връзка).";
  }
}
init();

const opts = () => new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });

function show(results, w, h) {
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  results.forEach(r => {
    const [emo, p] = Object.entries(r.expressions).sort((a, b) => b[1] - a[1])[0];
    const b = r.detection.box;
    ctx.strokeStyle = "#22c55e"; ctx.lineWidth = Math.max(2, w / 300);
    ctx.strokeRect(b.x, b.y, b.width, b.height);
    ctx.font = `bold ${Math.max(16, w / 30)}px system-ui`;
    ctx.fillStyle = "#22c55e";
    ctx.fillText(`${EMO[emo]} ${BG[emo]} ${Math.round(p * 100)}%`, b.x, Math.max(b.y - 8, 20));
  });
  if (results[0]) {
    const ex = results[0].expressions;
    const top = Object.entries(ex).sort((a, b) => b[1] - a[1])[0];
    $("top").textContent = `${EMO[top[0]]} ${BG[top[0]]}`;
    Object.keys(BG).forEach(k => {
      $("f-" + k).style.width = (ex[k] * 100) + "%";
      $("p-" + k).textContent = Math.round(ex[k] * 100) + "%";
    });
  } else {
    $("top").textContent = "Няма открито лице";
  }
}

async function loop() {
  if (!running) return;
  const res = await faceapi.detectAllFaces(video, opts()).withFaceExpressions();
  show(res, video.videoWidth, video.videoHeight);
  requestAnimationFrame(loop);
}

$("camBtn").onclick = async () => {
  if (!ready) return;
  if (running) {
    running = false;
    video.srcObject.getTracks().forEach(t => t.stop());
    video.hidden = true;
    $("camBtn").textContent = "Старт на камерата";
    return;
  }
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
    img.hidden = true; video.hidden = false;
    await video.play();
    running = true;
    $("camBtn").textContent = "Стоп";
    $("status").textContent = "Анализ в реално време…";
    loop();
  } catch (e) {
    $("status").textContent = "Няма достъп до камерата.";
  }
};

$("file").onchange = async e => {
  const f = e.target.files[0];
  if (!f || !ready) return;
  running = false;
  if (video.srcObject) video.srcObject.getTracks().forEach(t => t.stop());
  video.hidden = true;
  img.src = URL.createObjectURL(f);
  img.hidden = false;
  await img.decode();
  const res = await faceapi.detectAllFaces(img, opts()).withFaceExpressions();
  show(res, img.naturalWidth, img.naturalHeight);
  $("status").textContent = `Открити лица: ${res.length}`;
};
