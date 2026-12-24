module.exports = function () {
  return `
  <section class="section" style="padding-top:180px; padding-bottom:120px">
    <div class="container" style="max-width:480px">
      <div class="crumb"><a href="/badges-connexion.html" style="color:inherit">Connexion</a> / <b>Réinitialiser le mot de passe</b></div>
      <h1>Choisir un nouveau mot de passe</h1>
      <p class="lede" id="rzLede">Saisissez votre nouveau mot de passe.</p>

      <form id="resetForm">
        <div class="field"><label for="rz-password">Nouveau mot de passe *</label><input id="rz-password" type="password" required minlength="8" /></div>
        <div class="field"><label for="rz-password2">Confirmer le mot de passe *</label><input id="rz-password2" type="password" required minlength="8" /></div>
        <p class="form-note">8 caractères minimum.</p>
        <div id="rzError" style="display:none; color:#E45327; margin-bottom:16px; font-size:.9rem"></div>
        <button type="submit" class="btn btn-primary btn-block">Mettre à jour le mot de passe</button>
      </form>

      <div id="rzSuccess" style="display:none">
        <p class="lede">Votre mot de passe a été mis à jour.</p>
        <a href="/badges-connexion.html" class="btn btn-primary">Se connecter</a>
      </div>

      <div id="rzNoToken" style="display:none">
        <p class="lede">Ce lien est invalide. Refaites une demande depuis <a href="/badges-mot-de-passe-oublie.html" style="color:var(--orange)">mot de passe oublié</a>.</p>
      </div>
    </div>
  </section>
  <script>
  (function () {
    var form = document.getElementById("resetForm");
    var errorBox = document.getElementById("rzError");
    var successBox = document.getElementById("rzSuccess");
    var noTokenBox = document.getElementById("rzNoToken");

    var params = new URLSearchParams(window.location.search);
    var token = params.get("token");

    if (!token) {
      form.style.display = "none";
      noTokenBox.style.display = "block";
      return;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      errorBox.style.display = "none";
      var password = document.getElementById("rz-password").value;
      var password2 = document.getElementById("rz-password2").value;

      if (password !== password2) {
        errorBox.textContent = "Les deux mots de passe ne correspondent pas.";
        errorBox.style.display = "block";
        return;
      }

      var btn = form.querySelector("button[type=submit]");
      var originalLabel = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Mise à jour...";

      fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token, password: password }),
        credentials: "same-origin",
      })
        .then(function (r) {
          return r.json().then(function (data) {
            return { ok: r.ok, data: data };
          });
        })
        .then(function (res) {
          if (!res.ok) throw new Error(res.data.error || "Une erreur est survenue.");
          form.style.display = "none";
          successBox.style.display = "block";
        })
        .catch(function (err) {
          errorBox.textContent = err.message;
          errorBox.style.display = "block";
          btn.disabled = false;
          btn.textContent = originalLabel;
        });
    });
  })();
  </script>
  `;
};
