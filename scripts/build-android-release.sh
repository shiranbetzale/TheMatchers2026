#!/usr/bin/env bash
# Builds the signed Google Play bundle (prodRelease AAB).
# The keystore password is typed at a silent prompt and is never written to
# disk, command arguments or output.
#
# Run in a terminal: bash scripts/build-android-release.sh
{ set +x; } 2>/dev/null
set +v
set +a
set -euo pipefail
umask 077

KEYSTORE="$HOME/tm-secure/android-signing/upload-keystore-v5.p12"
KEY_ALIAS="thematchers-upload"
# Public SHA-256 fingerprint of the upload certificate registered in Play Console.
EXPECTED_SHA256="24:F4:0E:AE:F0:45:0B:EE:D0:E2:33:22:65:9F:EC:EF:C2:C6:2F:A9:8F:A2:1D:CF:22:CE:1E:09:B4:74:4C:92"

fail() {
  echo "error: $*" >&2
  exit 1
}

[ $# -eq 0 ] || fail "this script takes no arguments"

ROOT="$(cd "$(dirname "$0")/.." && pwd -P)"
AAB="$ROOT/android/app/build/outputs/bundle/prodRelease/app-prod-release.aab"

[ -f "$KEYSTORE" ] || fail "keystore not found: $KEYSTORE"

# Gradle properties take precedence over the environment in app/build.gradle.
for props in "${GRADLE_USER_HOME:-$HOME/.gradle}/gradle.properties" "$ROOT/android/gradle.properties"; do
  if [ -f "$props" ] && grep -q '^[[:space:]]*THEMATCHERS_UPLOAD_' "$props"; then
    fail "remove the THEMATCHERS_UPLOAD_* entries from $props"
  fi
done

cd "$ROOT"
APP_ENV=prod node scripts/verify-release-env.js prod

# Drop any inherited variable first: assigning to an exported one would export the password.
unset password
trap 'unset password' EXIT
[ -t 0 ] || fail "run this script in a terminal: the password is typed interactively"
# The default IFS drops spaces and tabs that a paste may add around the password.
read -r -s -p "Upload keystore password: " password || fail "no password entered"
echo
# It was generated with "openssl rand -hex 24".
[[ "$password" =~ ^[0-9a-fA-F]{48}$ ]] ||
  fail "the input does not have the expected password format (48 hexadecimal characters)"

# Check the password and the key before spending time on a build.
if ! listing="$(KEYPASS="$password" keytool -J-Duser.language=en -list -v \
  -storetype PKCS12 -keystore "$KEYSTORE" -alias "$KEY_ALIAS" -storepass:env KEYPASS 2>&1)"; then
  printf '%s\n' "${listing//"$password"/[hidden]}" >&2
  fail "keytool could not read the key '$KEY_ALIAS' (see its message above)"
fi
actual="$(awk '$1 == "SHA256:" {print $2; exit}' <<<"$listing")"
[ "$actual" = "$EXPECTED_SHA256" ] ||
  fail "the keystore key is not the registered upload key (got '${actual:-none}')"

# A bundle left over from an earlier build must not pass the check below.
rm -f "$AAB"

# The password reaches Gradle through the environment of this one command.
# No daemon (Gradle or Kotlin) may outlive the build while holding it.
(
  cd android
  APP_ENV=prod \
    THEMATCHERS_UPLOAD_STORE_FILE="$KEYSTORE" \
    THEMATCHERS_UPLOAD_KEY_ALIAS="$KEY_ALIAS" \
    THEMATCHERS_UPLOAD_STORE_PASSWORD="$password" \
    THEMATCHERS_UPLOAD_KEY_PASSWORD="$password" \
    ./gradlew --no-daemon --no-configuration-cache \
    -Pkotlin.compiler.execution.strategy=in-process \
    bundleProdRelease
)
unset password

[ -f "$AAB" ] || fail "no bundle at $AAB"
actual="$(keytool -J-Duser.language=en -printcert -jarfile "$AAB" | awk '$1 == "SHA256:" {print $2; exit}')"
if [ "$actual" != "$EXPECTED_SHA256" ]; then
  rm -f "$AAB"
  fail "bundle is not signed with the registered upload key (got '${actual:-unsigned}'); bundle deleted"
fi

echo "Signed bundle: $AAB"
echo "Upload certificate SHA-256 verified."
