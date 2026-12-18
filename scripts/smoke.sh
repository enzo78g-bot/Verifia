#!/usr/bin/env bash
# Vérifie les routes principales sur un serveur lancé (npm run build && npm start).
# Usage : bash scripts/smoke.sh [http://localhost:3000]
set -u
BASE="${1:-http://localhost:3000}"
fail=0
check() { # libellé, code attendu, code obtenu
  if [[ "$3" == "$2" ]]; then echo "ok    $1 ($3)"; else echo "ÉCHEC $1 : obtenu $3, attendu $2"; fail=1; fi
}
code() { curl -s -o /dev/null -w "%{http_code}" "$@"; }

for p in /fr /en /fr/check /fr/how-it-works /fr/prevention /fr/community /fr/pricing /fr/faq /fr/contact /fr/developers /fr/login /fr/signup /fr/legal-notice /fr/privacy /fr/terms /en/developers; do
  check "page $p" 200 "$(code "$BASE$p")"
done
check "page inconnue" 404 "$(code "$BASE/fr/nexiste-pas")"
check "compte sans connexion → connexion" 307 "$(code "$BASE/fr/account")"
check "admin sans connexion → connexion" 307 "$(code "$BASE/fr/admin")"
check "export RGPD sans connexion" 401 "$(code "$BASE/api/account/export")"
check "robots.txt" 200 "$(code "$BASE/robots.txt")"
check "sitemap.xml" 200 "$(code "$BASE/sitemap.xml")"
check "analyse texte trop court" 400 "$(code -X POST "$BASE/api/analyze" -F mode=text --form-string text=court)"
check "analyse lien invalide" 400 "$(code -X POST "$BASE/api/analyze" -F mode=url --form-string url=javascript:alert)"
printf 'MZ\x90\x00binarybinarybinary' > /tmp/verifia-fake.png
check "fichier exécutable déguisé refusé" 400 "$(code -X POST "$BASE/api/analyze" -F mode=file -F "file=@/tmp/verifia-fake.png;type=image/png")"
check "analyse texte" 200 "$(code -X POST "$BASE/api/analyze" -F mode=text --form-string 'text=Votre colis est en attente, réglez 1,99 € de frais sur https://colis-suivi.top')"
check "webhook Stripe sans signature" "$( [[ -n "${STRIPE_SECRET_KEY:-}" ]] && echo 400 || echo 503 )" "$(code -X POST "$BASE/api/stripe/webhook" -d '{}')"
check "API v1 sans clé" "$( [[ -n "${SUPABASE_SECRET_KEY:-}" ]] && echo 401 || echo 503 )" "$(code -X POST "$BASE/api/v1/analyze" -d '{}')"
hdr=$(curl -s -D - -o /dev/null "$BASE/fr")
grep -qi "x-frame-options: DENY" <<<"$hdr" && echo "ok    en-tête anti-clickjacking" || { echo "ÉCHEC en-tête X-Frame-Options"; fail=1; }
grep -qi "content-security-policy" <<<"$hdr" && echo "ok    en-tête CSP" || { echo "ÉCHEC en-tête CSP"; fail=1; }
exit $fail
