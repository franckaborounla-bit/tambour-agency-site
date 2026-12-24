// =========================================================
// TAMBOUR AGENCY : badge-generator.js
// Page publique /b/[slug] : charge une campagne, compose la
// photo de l'utilisateur avec le cadre (Canvas), permet de
// zoomer/déplacer la photo, ajoute le filigrane Tambour Agency
// et propose le téléchargement du badge final.
// =========================================================
(function () {
  "use strict";

  var slug = decodeURIComponent(window.location.pathname.replace(/^\/b\//, "").replace(/\/+$/, ""));

  var loading = document.getElementById("bLoading");
  var errorBox = document.getElementById("bError");
  var content = document.getElementById("bContent");
  var title = document.getElementById("bTitle");
  var crumbName = document.getElementById("bCrumbName");
  var canvas = document.getElementById("bCanvas");
  var photoInput = document.getElementById("bPhoto");
  var controls = document.getElementById("bControls");
  var zoomSlider = document.getElementById("bZoom");
  var downloadBtn = document.getElementById("bDownload");

  if (!slug || !canvas) return;

  var ctx = canvas.getContext("2d");
  var frameImg = new Image();
  var userImg = null;
  var scalePct = 100;
  var offsetX = 0, offsetY = 0;
  var dragging = false, lastX = 0, lastY = 0;
  var frameLoaded = false;

  // Dessine le badge complet (photo + cadre + filigrane) sur n'importe quel
  // contexte/canvas, à n'importe quelle résolution W x H. offX/offY doivent
  // être exprimés dans l'échelle de CE canvas (voir exportFullRes ci-dessous
  // pour la mise à l'échelle depuis le canvas d'aperçu).
  function drawOn(targetCtx, W, H, offX, offY) {
    targetCtx.clearRect(0, 0, W, H);
    targetCtx.fillStyle = "#f4efe8";
    targetCtx.fillRect(0, 0, W, H);

    if (userImg) {
      var baseScale = Math.max(W / userImg.naturalWidth, H / userImg.naturalHeight);
      var s = baseScale * (scalePct / 100);
      var iw = userImg.naturalWidth * s;
      var ih = userImg.naturalHeight * s;
      var x = (W - iw) / 2 + offX;
      var y = (H - ih) / 2 + offY;
      targetCtx.drawImage(userImg, x, y, iw, ih);
    }

    if (frameLoaded) {
      targetCtx.drawImage(frameImg, 0, 0, W, H);
    }

    // Filigrane Tambour Agency : fine bande verticale orange, collée au bord
    // droit du badge, texte lu de bas en haut.
    targetCtx.save();
    var fontSize = Math.round(W * 0.011);
    targetCtx.font = "700 " + fontSize + "px Inter, Arial, sans-serif";
    var text = "Tambour Agency";
    var tw = targetCtx.measureText(text).width;
    var padAlongText = fontSize * 0.55; // marge en haut/bas du texte (une fois pivoté)
    var padAcrossText = fontSize * 0.45; // marge de part et d'autre du texte
    var boxLen = tw + padAlongText * 2; // longueur de la bande (verticale)
    var boxThick = fontSize + padAcrossText * 2; // épaisseur de la bande
    var margin = W * 0.01;
    var radius = Math.min(5, boxThick * 0.28);

    targetCtx.translate(W - margin - boxThick / 2, H / 2);
    targetCtx.rotate(-Math.PI / 2);

    targetCtx.fillStyle = "rgba(228,83,39,0.92)"; // orange de marque #E45327
    targetCtx.beginPath();
    if (targetCtx.roundRect) {
      targetCtx.roundRect(-boxLen / 2, -boxThick / 2, boxLen, boxThick, radius);
    } else {
      var x2 = -boxLen / 2, y2 = -boxThick / 2, w2 = boxLen, h2 = boxThick, r2 = radius;
      targetCtx.moveTo(x2 + r2, y2);
      targetCtx.arcTo(x2 + w2, y2, x2 + w2, y2 + h2, r2);
      targetCtx.arcTo(x2 + w2, y2 + h2, x2, y2 + h2, r2);
      targetCtx.arcTo(x2, y2 + h2, x2, y2, r2);
      targetCtx.arcTo(x2, y2, x2 + w2, y2, r2);
      targetCtx.closePath();
    }
    targetCtx.fill();

    targetCtx.fillStyle = "#ffffff";
    targetCtx.textAlign = "center";
    targetCtx.textBaseline = "middle";
    targetCtx.fillText(text, 0, fontSize * 0.03);
    targetCtx.restore();
  }

  function draw() {
    drawOn(ctx, canvas.width, canvas.height, offsetX, offsetY);
  }

  // Rend le badge final à la résolution EXACTE du cadre d'origine (ex. un
  // cadre 2160x2700 donne un badge téléchargé en 2160x2700), même si
  // l'aperçu à l'écran reste limité pour rester fluide à manipuler.
  function exportFullRes() {
    var fullW = frameImg.naturalWidth || canvas.width;
    var fullH = frameImg.naturalHeight || canvas.height;
    var ratio = fullW / canvas.width;
    var full = document.createElement("canvas");
    full.width = fullW;
    full.height = fullH;
    drawOn(full.getContext("2d"), fullW, fullH, offsetX * ratio, offsetY * ratio);
    return full;
  }

  function setCanvasResolution(w, h) {
    var maxDim = 1000;
    var scale = Math.min(1, maxDim / Math.max(w, h));
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    canvas.style.aspectRatio = w + " / " + h;
  }

  function loadCampaign() {
    fetch("/api/campaigns/" + encodeURIComponent(slug))
      .then(function (r) {
        if (!r.ok) throw new Error("not-found");
        return r.json();
      })
      .then(function (data) {
        title.textContent = "Créez votre badge : " + data.name;
        crumbName.textContent = data.name;
        document.title = data.name + " | Badge Tambour Agency";

        frameImg.crossOrigin = "anonymous";
        frameImg.onload = function () {
          setCanvasResolution(frameImg.naturalWidth || 1000, frameImg.naturalHeight || 1000);
          frameLoaded = true;
          draw();
        };
        frameImg.src = data.frameUrl;

        loading.style.display = "none";
        content.style.display = "block";
      })
      .catch(function () {
        loading.style.display = "none";
        errorBox.style.display = "block";
      });
  }

  photoInput.addEventListener("change", function () {
    var file = photoInput.files[0];
    if (!file) return;
    var img = new Image();
    img.onload = function () {
      userImg = img;
      scalePct = 100;
      offsetX = 0;
      offsetY = 0;
      zoomSlider.value = 100;
      controls.style.display = "block";
      downloadBtn.disabled = false;
      draw();
    };
    img.src = URL.createObjectURL(file);
  });

  zoomSlider.addEventListener("input", function () {
    scalePct = parseInt(zoomSlider.value, 10) || 100;
    draw();
  });

  function pointerDown(e) {
    if (!userImg) return;
    dragging = true;
    var p = e.touches ? e.touches[0] : e;
    lastX = p.clientX;
    lastY = p.clientY;
    canvas.style.cursor = "grabbing";
  }
  function pointerMove(e) {
    if (!dragging || !userImg) return;
    var p = e.touches ? e.touches[0] : e;
    var rect = canvas.getBoundingClientRect();
    var ratio = canvas.width / rect.width;
    offsetX += (p.clientX - lastX) * ratio;
    offsetY += (p.clientY - lastY) * ratio;
    lastX = p.clientX;
    lastY = p.clientY;
    draw();
    if (e.touches) e.preventDefault();
  }
  function pointerUp() {
    dragging = false;
    canvas.style.cursor = "grab";
  }

  canvas.addEventListener("mousedown", pointerDown);
  window.addEventListener("mousemove", pointerMove);
  window.addEventListener("mouseup", pointerUp);
  canvas.addEventListener("touchstart", pointerDown, { passive: true });
  canvas.addEventListener("touchmove", pointerMove, { passive: false });
  canvas.addEventListener("touchend", pointerUp);

  downloadBtn.addEventListener("click", function () {
    if (!userImg) return;
    var full = exportFullRes();
    full.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = slug + "-badge.png";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }, "image/png");

    fetch("/api/campaigns/" + encodeURIComponent(slug) + "/track", { method: "POST" }).catch(function () {});
  });

  loadCampaign();
})();
