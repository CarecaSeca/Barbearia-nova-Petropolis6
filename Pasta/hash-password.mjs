// Uso: npm run admin:hash -- "sua senha longa"
// Gera as variáveis ADMIN_PASSWORD_HASH e SESSION_SECRET para o painel administrativo.
import { randomBytes, scryptSync } from "node:crypto";

const password = process.argv[2];
if (!password || password.length < 10) {
  console.error('Informe uma senha com pelo menos 10 caracteres:  npm run admin:hash -- "sua senha"');
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
console.log(`ADMIN_PASSWORD_HASH=scrypt:${salt.toString("hex")}:${hash.toString("hex")}`);
console.log(`SESSION_SECRET=${randomBytes(32).toString("hex")}`);
console.error("\nCopie as duas linhas acima para o .env.local (ou para as variáveis de ambiente da hospedagem).");
