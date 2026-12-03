// Usage : node tools/make-password-hash.js "votre mot de passe"
// Affiche ADMIN_PASSWORD_HASH et un SESSION_SECRET à copier dans les variables d'environnement Render.
const crypto = require("crypto");
const pw = process.argv[2];
if (!pw || pw.length < 12) { console.error("Donnez un mot de passe d'au moins 12 caractères entre guillemets."); process.exit(1); }
const salt = crypto.randomBytes(16);
console.log("ADMIN_PASSWORD_HASH=scrypt$" + salt.toString("hex") + "$" + crypto.scryptSync(pw, salt, 64).toString("hex"));
console.log("SESSION_SECRET=" + crypto.randomBytes(32).toString("hex"));
