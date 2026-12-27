import sherpa_onnx as so, soundfile as sf, sys, numpy as np, json
M='m2/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
R=["Pukotine na zidu? Ovako ga obnavljamo, od početka do kraja.","Prvo sklonimo namještaj i zaštitimo pod.","Zatim očistimo i zapunimo pukotine.","Cijeli zid gletamo i brusimo, dok ne bude potpuno ravan.","Temeljni premaz veže podlogu, pa se boja jednako upije.","Slijede dva sloja boje.","Nijansu birate vi.","Na kraju očistimo prostor i s vama pregledamo svaki detalj.","Pituro. Ljepota prostora je preciznost izvedbe.","Pošaljite nam poruku i dogovorite pregled."]
c=so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=M+'duration_predictor.int8.onnx',text_encoder=M+'text_encoder.int8.onnx',vector_estimator=M+'vector_estimator.int8.onnx',vocoder=M+'vocoder.int8.onnx',tts_json=M+'tts.json',unicode_indexer=M+'unicode_indexer.bin',voice_style=M+'voice.bin'),num_threads=2))
t=so.OfflineTts(c)
for s in map(int,sys.argv[1].split(',')):
    for i,x in enumerate(R):
        g=so.GenerationConfig(); g.sid=s; g.num_steps=16; g.speed=float(sys.argv[2]); g.extra={'lang':'hr'}; a=t.generate(x,g); sf.write(f't/g{s}-{i}.wav',np.array(a.samples),a.sample_rate)
