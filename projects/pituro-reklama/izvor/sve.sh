cd /tmp/claude-0/s/011613919403/scratchpad/rek; P=../bl/v/bin/python; mkdir -p dio; rm -f dio/*
N=$($P -c "import json,math;print(math.ceil(json.load(open('plan.json'))['trajanje']*30))"); K=8; : > dio/l.txt
for i in $(seq 0 $((K-1))); do echo "file $i.mp4" >> dio/l.txt; done
seq 0 $((K-1)) | xargs -P4 -I{} sh -c "$P film.py pl \$(( {}*$N/$K )) \$(( ({}+1)*$N/$K )) dio/{}.mp4 2>&1 | grep -E 'Error|line'"
ffmpeg -v error -y -f concat -i dio/l.txt -c copy slika.mp4; echo "KADROVA $(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 slika.mp4) od $N $(date +%T)"
