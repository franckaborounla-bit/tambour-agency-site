// POST /api/auth/forgot  { email }
// Déclenche une demande de réinitialisation de mot de passe : génère un
// jeton à durée limitée (1h) et envoie un email avec le lien de
// réinitialisation via l'API Brevo. Ne révèle jamais si l'email existe ou
// non en base (réponse générique dans tous les cas), pour éviter
// l'énumération de comptes.
import { json, errorJson, newId } from "../../_utils.js";

export async function onRequestPost({ request, env }) {
  if (!env.BREVO_API_KEY || !env.BREVO_SENDER_EMAIL) {
    return errorJson(
      "L'envoi d'email n'est pas encore configuré sur ce site (variables BREVO_API_KEY / BREVO_SENDER_EMAIL manquantes). Contactez l'administrateur du site.",
      503
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson("Requête invalide.", 400);
  }

  const email = (body.email || "").toString().trim().toLowerCase();
  if (!email || !email.includes("@")) return errorJson("Adresse email invalide.", 400);

  const generic = {
    message: "Si un compte existe avec cet email, un lien de réinitialisation vient de lui être envoyé.",
  };

  const creator = await env.DB.prepare("SELECT id, name FROM creators WHERE email = ?").bind(email).first();
  if (!creator) return json(generic, 200);

  const token = newId();
  const expires = new Date(Date.now() + 60 * 60 * 1000).toISOString(); // valable 1h

  await env.DB.prepare("UPDATE creators SET reset_token = ?, reset_expires = ? WHERE id = ?")
    .bind(token, expires, creator.id)
    .run();

  const origin = new URL(request.url).origin;
  const resetUrl = origin + "/badges-reinitialiser.html?token=" + encodeURIComponent(token);

  try {
    await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "api-key": env.BREVO_API_KEY,
      },
      body: JSON.stringify({
        sender: { email: env.BREVO_SENDER_EMAIL, name: "Tambour Agency" },
        to: [{ email: email, name: creator.name || "" }],
        subject: "Réinitialisation de votre mot de passe — Badges Tambour Agency",
        htmlContent:
          "<p>Bonjour " + (creator.name || "") + ",</p>" +
          "<p>Vous avez demandé la réinitialisation de votre mot de passe pour l'outil de badges Tambour Agency.</p>" +
          '<p><a href="' + resetUrl + '">Cliquez ici pour choisir un nouveau mot de passe</a> (lien valable 1 heure).</p>' +
          "<p>Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email : votre mot de passe actuel reste inchangé.</p>" +
          "<p>— Tambour Agency</p>",
      }),
    });
  } catch {
    // On ne révèle pas l'échec d'envoi au client (même comportement que succès),
    // pour ne pas laisser deviner si l'email existe en base.
  }

  return json(generic, 200);
}
