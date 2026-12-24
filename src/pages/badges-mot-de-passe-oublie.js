module.exports = function () {
  return `
  <section class="section" style="padding-top:180px; padding-bottom:120px">
    <div class="container" style="max-width:480px">
      <div class="crumb"><a href="/badges-connexion.html" style="color:inherit">Connexion</a> / <b>Mot de passe oublié</b></div>
      <h1>Mot de passe oublié</h1>
      <p class="lede">Indiquez l'email de votre compte créateur : si un compte existe, vous recevrez un lien pour choisir un nouveau mot de passe.</p>
      <form id="forgotForm">
        <div class="field"><label for="f-email">Email *</label><input id="f-email" type="email" required /></div>
        <div id="forgotError" style="display:none; color:#E45327; margin-bottom:16px; font-size:.9rem"></div>
        <div id="forgotSuccess" style="display:none; color:#1a7a4c; margin-bottom:16px; font-size:.9rem"></div>
        <button type="submit" class="btn btn-primary btn-block">Envoyer le lien</button>
      </form>
      <p class="form-note" style="margin-top:20px"><a href="/badges-connexion.html" style="color:var(--orange)">Retour à la connexion</a></p>
    </div>
  </section>
  <script>
  (function () {
    var form = document.getElementById("forgotForm");
    var errorBox = document.getElementById("forgotError");
    var successBox = document.getElementById("forgotSuccess");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      errorBox.style.display = "none";
      successBox.style.display = "none";
      var email = document.getElementById("f-email").value;
      var btn = form.querySelector("button[type=submit]");
      var originalLabel = btn.textContent;
      btn.disabled = true;
      btn.textContent = "Envoi...";
      fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email }),
        credentials: "same-origin",
      })
        .then(function (r) {
          return r.json().then(function (data) {
            return { ok: r.ok, data: data };
          });
        })
        .then(function (res) {
          if (!res.ok) throw new Error(res.data.error || "Une erreur est survenue.");
          successBox.textContent = res.data.message;
          successBox.style.display = "block";
          form.querySelector("button[type=submit]").textContent = "Lien envoyé";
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
