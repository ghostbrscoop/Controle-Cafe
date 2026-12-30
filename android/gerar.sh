#!/usr/bin/env bash
# Gera o APK sem Gradle. Uso: android/gerar.sh <número da versão>
# Precisa de: apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 (e python3 com Pillow)
set -euo pipefail
cd "$(dirname "$0")"
V=${1:?informe o número da versão, maior que o anterior}
JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
B=$(mktemp -d); trap 'rm -rf "$B"' EXIT
cp -r res "$B/res"; mkdir -p "$B/assets/www/fontes" "$B/classes" "$B/gen"
cp ../fontes/*.woff2 "$B/assets/www/fontes/"

python3 - "$B" <<'PY'
import sys,os
sys.path.insert(0,'..')
from fontes import com_fontes
from PIL import Image
B=sys.argv[1]
s=open('../www/index.html',encoding='utf-8').read()
s=com_fontes(s)
open(B+'/assets/www/index.html','w',encoding='utf-8').write(s)
for pasta,k in [('mdpi',1),('hdpi',1.5),('xhdpi',2),('xxhdpi',3),('xxxhdpi',4)]:
    d=f'{B}/res/mipmap-{pasta}';os.makedirs(d)
    for arq,nome,t in [('icon-only','icone',48),('icon-foreground','icone_frente',108),('icon-background','icone_fundo',108)]:
        Image.open(f'../assets/{arq}.png').convert('RGBA').resize((int(t*k),)*2,Image.LANCZOS).save(f'{d}/{nome}.png')
PY

aapt package -f -m -J "$B/gen" -M AndroidManifest.xml -S "$B/res" -A "$B/assets" -I "$JAR" \
  --min-sdk-version 23 --target-sdk-version 34 --version-code "$V" --version-name "1.$V" -F "$B/app.apk"
javac -nowarn -source 8 -target 8 -encoding UTF-8 -bootclasspath "$JAR" -d "$B/classes" $(find src "$B/gen" -name '*.java')
dalvik-exchange --dex --output="$B/classes.dex" "$B/classes"
(cd "$B" && aapt add app.apk classes.dex >/dev/null)
zipalign -f -p 4 "$B/app.apk" "$B/alinhado.apk"
# a mesma chave precisa assinar todas as versões, senão o celular recusa a atualização
[ -f chave.jks ] || keytool -genkeypair -keystore chave.jks -storepass controlecafe -alias cafe -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Controle de Cafe"
apksigner sign --ks chave.jks --ks-pass pass:controlecafe --out ../controle-de-cafe.apk "$B/alinhado.apk"
rm -f ../controle-de-cafe.apk.idsig
