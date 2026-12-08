#!/usr/bin/env bash
# Build a signed release APK of MurMur, and write the matching
# public/.well-known/assetlinks.json for the website.
#
#   ./android/build-apk.sh
#
# Needs JDK 17 and the Android SDK (platform 36, build-tools 36).
# On the first run it creates a signing key. Back that key up: every future
# update of the app must be signed with it, or phones will refuse to install it.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(dirname "$HERE")"

# ── Java 17 ──────────────────────────────────────────────────────────────────
if [[ -z "${JAVA_HOME:-}" ]]; then
  for c in /opt/homebrew/opt/openjdk@17 /usr/local/opt/openjdk@17; do
    [[ -x "$c/bin/java" ]] && export JAVA_HOME="$c" && break
  done
  [[ -z "${JAVA_HOME:-}" ]] && JAVA_HOME="$(/usr/libexec/java_home -v 17 2>/dev/null || true)" && export JAVA_HOME
fi
[[ -x "${JAVA_HOME:-}/bin/java" ]] || { echo "JDK 17 not found. Install it (brew install openjdk@17) or set JAVA_HOME." >&2; exit 1; }
export PATH="$JAVA_HOME/bin:$PATH"

# ── Android SDK ──────────────────────────────────────────────────────────────
if [[ -z "${ANDROID_HOME:-}" ]]; then
  for c in "$(dirname "$REPO")/.android-sdk" "$HOME/Library/Android/sdk"; do
    [[ -d "$c/platforms" ]] && export ANDROID_HOME="$c" && break
  done
fi
[[ -d "${ANDROID_HOME:-}/platforms" ]] || { echo "Android SDK not found. Set ANDROID_HOME." >&2; exit 1; }
BUILD_TOOLS="$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)"

# ── Signing key (created once) ───────────────────────────────────────────────
PROPS="$HERE/keystore.properties"
if [[ ! -f "$PROPS" ]]; then
  KEY_DIR="${MURMUR_KEY_DIR:-$(dirname "$REPO")/MurMur-signing}"
  command -v cygpath >/dev/null && KEY_DIR="$(cygpath -m "$KEY_DIR")"  # Windows: Java needs C:/ paths
  KEYSTORE="$KEY_DIR/murmur-release.jks"
  [[ -e "$KEYSTORE" ]] && { echo "$KEYSTORE exists but $PROPS is missing. Restore keystore.properties rather than making a new key." >&2; exit 1; }
  mkdir -p "$KEY_DIR"
  PASS="$(openssl rand -base64 24 | tr -d '/+=')"
  keytool -genkeypair -v -keystore "$KEYSTORE" -alias murmur -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass "$PASS" -keypass "$PASS" -dname "CN=MurMur, O=MurMur" >/dev/null
  printf 'storeFile=%s\nstorePassword=%s\nkeyAlias=murmur\nkeyPassword=%s\n' "$KEYSTORE" "$PASS" "$PASS" > "$PROPS"
  cp "$PROPS" "$KEY_DIR/keystore.properties"
  chmod 600 "$PROPS" "$KEY_DIR/keystore.properties" "$KEYSTORE"
  echo "Created signing key: $KEYSTORE (password in $KEY_DIR/keystore.properties). Back up that folder."
fi

# ── Build ────────────────────────────────────────────────────────────────────
cd "$HERE"
./gradlew --no-daemon clean assembleRelease

VERSION="$(sed -nE 's/.*versionName[ =]+"([^"]+)".*/\1/p' app/build.gradle)"
mkdir -p release
OUT="release/MurMur-v$VERSION.apk"
cp app/build/outputs/apk/release/app-release.apk "$OUT"

# ── Verify the signature and publish the fingerprint ─────────────────────────
APKSIGNER="$BUILD_TOOLS/apksigner"; [[ -f "$APKSIGNER.bat" ]] && APKSIGNER="$APKSIGNER.bat"  # Windows
"$APKSIGNER" verify --print-certs "$OUT" | tee release/signature.txt
SHA256="$(sed -n 's/.*certificate SHA-256 digest: //p' release/signature.txt | head -1 \
  | tr 'a-f' 'A-F' | sed 's/../&:/g; s/:$//')"
[[ -n "$SHA256" ]] || { echo "Could not read the signing fingerprint." >&2; exit 1; }

PACKAGE="$(sed -nE 's/.*applicationId[ =]+"([^"]+)".*/\1/p' app/build.gradle)"
mkdir -p "$REPO/public/.well-known"
cat > "$REPO/public/.well-known/assetlinks.json" <<JSON
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "$PACKAGE",
      "sha256_cert_fingerprints": ["$SHA256"]
    }
  }
]
JSON

echo
echo "APK:         $HERE/$OUT"
echo "Fingerprint: $SHA256"
echo "Deploy public/.well-known/assetlinks.json with the website to remove the address bar."
