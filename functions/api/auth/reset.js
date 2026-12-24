// POST /api/auth/reset  { token, password }
// Finalise une réinitialisation de mot de passe à partir du jeton reçu par
// email (voir forgot.js). Vérifie que le jeton existe et n'a pas expiré,
// met à jour le mot de passe, puis invalide le jeton (usage unique).
import { json, errorJson, hashPassword } from "../../_utils.js";

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return errorJson("Requête invalide.", 400);
  }

  const token = (body.token || "").toString().trim();
  const password = (body.password || "").toString();

  if (!token) return errorJson("Lien de réinitialisation invalide.", 400);
  if (password.length < 8) return errorJson("Le mot de passe doit contenir au moins 8 caractères.", 400);

  const creator = await env.DB.prepare("SELECT id, reset_expires FROM creators WHERE reset_token = ?")
    .bind(token)
    .first();

  if (!creator) return errorJson("Ce lien de réinitialisation est invalide ou a déjà été utilisé.", 400);
  if (!creator.reset_expires || new Date(creator.reset_expires).getTime() < Date.now()) {
    return errorJson("Ce lien a expiré. Refaites une demande de réinitialisation.", 400);
  }

  const { hash, salt } = await hashPassword(password);

  await env.DB.prepare(
    "UPDATE creators SET password_hash = ?, password_salt = ?, reset_token = NULL, reset_expires = NULL WHERE id = ?"
  )
    .bind(hash, salt, creator.id)
    .run();

  return json({ message: "Votre mot de passe a été mis à jour. Vous pouvez maintenant vous connecter." }, 200);
}
