/**
 * Anonymisation des signalements communautaires, avant tout enregistrement.
 * Retire : e-mails, numéros de téléphone, IBAN, numéros de carte, adresses
 * postales, codes, chemins et paramètres des liens (qui contiennent souvent un
 * identifiant de la victime), et noms après une formule de politesse.
 * Garde : le nom de domaine des liens (utile pour repérer l'arnaque), les montants.
 * Le texte anonymisé est montré à l'auteur avant l'envoi, et relu en modération.
 */
export const MASKS = {
  email: "[e-mail]",
  phone: "[téléphone]",
  iban: "[IBAN]",
  card: "[carte]",
  address: "[adresse]",
  code: "[code]",
  name: "[nom]",
  id: "[identifiant]",
} as const;

function luhn(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return sum % 10 === 0;
}

export function anonymize(input: string): string {
  let text = input.normalize("NFC");

  // Liens : on garde seulement « domaine/… ».
  text = text.replace(/\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,})(\/[^\s<>"')]*)/gi, (_m, host: string, path: string) => (path.length > 1 ? `${host}/…` : host));

  // E-mails.
  text = text.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, MASKS.email);

  // IBAN (FR76 3000 6000 ...).
  text = text.replace(/\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]{4}){2,7}(?:[ -]?[A-Z0-9]{1,4})?\b/g, MASKS.iban);

  // Numéros de carte (13 à 19 chiffres, contrôle de Luhn).
  text = text.replace(/\b(?:\d[ -]?){12,18}\d\b/g, (m) => {
    const digits = m.replace(/\D/g, "");
    return digits.length >= 13 && digits.length <= 19 && luhn(digits) ? MASKS.card : m;
  });

  // Téléphones (France et international).
  text = text.replace(/(?:\+|00)\d{1,3}[ .-]?\(?\d{1,4}\)?(?:[ .-]?\d{2,4}){2,5}/g, MASKS.phone);
  text = text.replace(/\b0[1-9](?:[ .-]?\d{2}){4}\b/g, MASKS.phone);

  // Adresses postales françaises.
  text = text.replace(
    /\b\d{1,4}(?:\s?(?:bis|ter))?,?\s+(?:rue|avenue|av\.|boulevard|bd|place|allée|allee|chemin|impasse|quai|route|cours|square|résidence|residence)\s+[^\n,.;]{2,60}/gi,
    MASKS.address,
  );
  text = text.replace(/\b\d{5}\s+[A-ZÉÈÀ][\p{L}' -]{1,40}\b/gu, MASKS.address);

  // Codes de validation et identifiants (6 à 12 chiffres isolés, ou après « code », « réf », « n° »).
  text = text.replace(/\b(code|réf(?:érence)?|ref|n°|numéro de (?:dossier|client|commande|suivi))\s*[:#]?\s*[A-Z0-9-]{4,}\b/gi, (_m, label: string) => `${label} ${MASKS.id}`);
  text = text.replace(/\b\d{6,12}\b/g, MASKS.code);

  // Nom après une formule d'appel (« Bonjour Marie Dupont, »). Formule en minuscule ou majuscule initiale,
  // nom obligatoirement en majuscule initiale (pour ne pas masquer « bonjour à tous »).
  const greetings = ["bonjour", "bonsoir", "salut", "cher", "chère", "madame", "monsieur", "mme", "mlle", "hello", "hi", "dear", "mr", "mrs", "ms"]
    .flatMap((g) => [g, g[0].toUpperCase() + g.slice(1)])
    .join("|");
  text = text.replace(
    new RegExp(`(^|[^\\p{L}])(${greetings})\\.?\\s+([A-ZÉÈÀÂÎÔÛ][\\p{L}'-]+(?:\\s+[A-ZÉÈÀÂÎÔÛ][\\p{L}'-]+){0,2})`, "gu"),
    (_m, before: string, greet: string) => `${before}${greet} ${MASKS.name}`,
  );

  return text.replace(/[ \t]{2,}/g, " ").trim();
}
