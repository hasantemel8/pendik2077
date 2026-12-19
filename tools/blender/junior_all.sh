#!/bin/bash
# Asistan doktor modelleri: MPFB govde -> hero klipleri -> oyun GLB -> glbopt -> onizleme
# kullanim: bash tools/blender/junior_all.sh dilara 1.66   |   bash tools/blender/junior_all.sh berk 1.78
set -e
N="$1"; H="$2"
G="C:/Users/Monster/Desktop/acilde-bir-gun"
M="C:/Users/Monster/Desktop/3d modelle"
W="$M/outputs/asistan_$N"
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
A="$M/outputs/FINAL_kahraman/animasyonlar"
mkdir -p "$W/dokular"
"$B" -b --python-exit-code 1 --python "$G/tools/blender/junior_build.py" -- "$N" "$W" 2>&1 | grep -E "BODY|GOVDE|silindi|^TRI |TOPLAM|SAVED|Error|Traceback"
# retarget ciktisi alt klasore: watch_hero.py yalniz outputs/<klasor>/ dogrudan icindeki *animasyonlu.glb'ye bakar
"$B" -b "$W/$N.blend" --factory-startup --python-exit-code 1 --python "$M/tools/mh/retarget.py" -- "$W/anim" "$N" \
  "$A/kahraman_yurume.fbx:Yurume" "$A/kahraman_kosma.fbx:Kosma" "$A/kahraman_ziplama.fbx:Ziplama" 2>&1 | grep -E "ANIM|RETARGET_OK|Error|Traceback"
JR_SRC="$W/anim/${N}_animasyonlu.glb" JR_OUT="$W/jr_${N}_ham.glb" JR_H="$H" JR_NAME="jr_$N" \
  "$B" -b --factory-startup --python-exit-code 1 -P "$G/tools/blender/junior.py" 2>&1 | grep -E "BOY|ZEMIN|EXPORTED|Error|Traceback"
cd "$G" && python tools/glbopt.py "$W/jr_${N}_ham.glb" "models/gta/jr_$N.glb" --tex 1024 | tail -1
"$B" -b --factory-startup --python-exit-code 1 -P "$G/tools/blender/junior_preview.py" -- "models/gta/jr_$N.glb" "jr_$N" 2>&1 | grep -E "WALK|PREVIEW_OK|Error|Traceback"
echo "JR_OK $N"
