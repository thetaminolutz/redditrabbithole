"""Records every part, listens to it, and does it again if a word is wrong. Then mixes, and writes down when each word is said.
Run in the work folder: py/bin/python voice.py folder      (again only for some parts: voice.py folder 1_3 2_0)"""
import sys,os,re,json,glob,time,difflib,numpy as np,torch,torchaudio,soundfile as sf,sherpa_onnx
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
from transformers import AutoModelForCausalLM,AutoTokenizer,Wav2Vec2ForCTC
D=sys.argv[1];again=sys.argv[2:];HERE=os.path.dirname(os.path.abspath(__file__));M=os.environ.get('WORK','/tmp/story-video')+'/models/'
torch.set_num_threads(os.cpu_count());P=json.load(open(D+'/plan.json'));parts=P['parts'];os.makedirs(D+'/takes',exist_ok=True)
REF="It was raining when I got home that evening. The kitchen light was still on. I made some tea and sat down by the window. And for a long time, I just listened to the quiet, and I didn't say a word."

# ears
asr=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=M+'ears/base.en-encoder.int8.onnx',decoder=M+'ears/base.en-decoder.int8.onnx',tokens=M+'ears/base.en-tokens.txt',num_threads=os.cpu_count())
W=Wav2Vec2ForCTC.from_pretrained(M+'align').eval();VO=json.load(open(M+'align/vocab.json'))
r16=lambda x,sr:torchaudio.functional.resample(torch.tensor(x,dtype=torch.float32),sr,16000)
def hear(x,sr):
    s=asr.create_stream();s.accept_waveform(16000,np.pad(r16(x,sr).numpy(),4000));asr.decode_stream(s);return s.result.text.strip()
ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split();TENS='x x twenty thirty forty fifty sixty seventy eighty ninety'.split()
def spell(n):
    if n<20:return ONES[n]
    if n<100:return TENS[n//10]+('' if n%10==0 else ' '+ONES[n%10])
    if n<1000:return ONES[n//100]+' hundred'+('' if n%100==0 else ' '+spell(n%100))
    return str(n)
def norm(s):
    s=re.sub(r'(\d+):(\d\d)',lambda m:spell(int(m[1]))+' '+(spell(int(m[2])) if m[2]!='00' else ''),s.lower()).replace('-',' ')
    s=re.sub(r'(\d)(\d\d)(?= ?(am|pm|a\.m|p\.m|\.|$))',lambda m:spell(int(m[1]))+' '+spell(int(m[2])),s)
    return re.sub("[^a-z' ]",' ',re.sub(r'\d+',lambda m:spell(int(m[0])),s)).replace("'",'').split()
match=lambda a,b:difflib.SequenceMatcher(None,norm(a),norm(b)).ratio()
def words(x,sr,text):
    y=r16(x,sr);y=(y-y.mean())/(y.std()+1e-7)
    with torch.no_grad():lp=W(y[None]).logits.log_softmax(-1)
    ws=[re.sub("[^A-Z']",'',w.upper()) for w in text.split()];T=[];o=[]
    for i,w in enumerate(ws):
        for c in w:T.append(VO[c]);o.append(i)
        if i<len(ws)-1:T.append(VO['|']);o.append(-1)
    al,sc=torchaudio.functional.forced_align(lp,torch.tensor([T]),blank=0);k=len(y)/16000/lp.shape[1];R=[[9e9,0] for _ in ws];S=[]
    for s,i in zip(torchaudio.functional.merge_tokens(al[0],sc[0].exp()),o):
        if i>=0:R[i][0]=min(R[i][0],s.start*k);R[i][1]=max(R[i][1],s.end*k);S.append(s.score)
    return R,float(np.mean(S))
def trim(x):
    e=np.convolve(np.abs(x),np.ones(480)/480,'same');k=np.where(e>.025*e.max())[0];return x[max(0,k[0]-2000):k[-1]+2200]

# voice
def file(i):return f'{D}/takes/{i}.wav'
todo=[p for p in parts if p['id'] in again or not os.path.exists(file(p['id']))]
if todo:
    tok=AutoTokenizer.from_pretrained(M+'voice');m=AutoModelForCausalLM.from_pretrained(M+'voice',trust_remote_code=True,dtype=torch.bfloat16).eval();w,sr=sf.read(HERE+'/voice.wav',dtype='float32')
    codes=m._encode_reference(torch.tensor(w),sr);print('voice loaded',flush=True)
for p in todo:
    best=None;a=time.time();limit=int(len(p['text'].split())*.75*25)+120
    for n in range(4):
        torch.manual_seed(int(time.time()*1000)%2**31)
        x=m.generate_speech(p['say'],tok,reference_codes=codes,reference_text=REF,temperature=.8,top_p=.95,top_k=50,max_new_tokens=limit).numpy()
        if len(x)<6000 or np.abs(x).max()<.02:continue
        x=trim(x);h=hear(x,24000);t,sc=words(x,24000,p['text']);hit=match(p['text'],h);v=hit*10+sc*3
        if best is None or v>best[0]:best=(v,x,hit,sc,h)
        if hit>.985 and sc>.85:break
    v,x,hit,sc,h=best;sf.write(file(p['id']),x,24000);print(f"{p['id']}  {len(x)/24000:.1f}s  {'ok' if hit>.985 and sc>.85 else 'CHECK: heard '+h}  ({time.time()-a:.0f}s of work, {n+1} takes)",flush=True)

# mix
SR=48000;t=.03;clips=[];WT={}
for p in parts:
    x,sr=sf.read(file(p['id']))
    if p['id']=='h':e=np.convolve(np.abs(x),np.ones(240)/240,'same');x=x[max(0,np.argmax(e>.06*e.max())-700):]   # it speaks at once
    w,_=words(x,sr,p['text']);y=sosfilt(butter(2,75,'high',fs=SR,output='sos'),resample_poly(x,2,1));y[:200]*=np.linspace(0,1,200);y[-1500:]*=np.linspace(1,0,1500)
    y*=.11/np.sqrt(np.mean(y[np.abs(y)>.06*np.abs(y).max()]**2));clips.append((t,y));WT[p['id']]=[[t+a,t+b] for a,b in w];t+=len(x)/sr+p['gap']
L=t
for l in WT.values():
    for a,b in zip(l,l[1:]):   # a word stays lit until the next one, except over a pause
        if b[0]-a[1]<.3:a[1]=b[0]
    for a in l:a[1]=max(a[1],a[0]+.12);a[0]=round(a[0],3);a[1]=round(a[1],3)
def cut(p):
    o=0;R=[]
    for s in p['sents']:n=len(s.split());R.append(WT[p['id']][o:o+n]);o+=n
    return R
T=dict(dur=L,hook=cut(parts[0])[0],q=cut(parts[1]),r=[[] for _ in P['r']],out=cut(parts[-1]),cues=[],parts={p['id']:[WT[p['id']][0][0],WT[p['id']][-1][1]] for p in parts})
for p in parts[2:-1]:T['r'][int(p['id'].split('_')[0])]+=cut(p)
for p in parts:
    for mood,k in p['rabbit']:T['cues'].append([WT[p['id']][k][0],mood])
k=next(i for i,p in enumerate(parts) if p['twist']);T['twist']=T['parts'][parts[k-1]['id']][1];json.dump(T,open(D+'/t.json','w'))
n=int(L*SR);tt=np.arange(n)/SR;v=np.zeros(n)
for s,y in clips:k=int(s*SR);q=min(len(y),n-k);v[k:k+q]+=y[:q]
r=np.random.default_rng(4);TW=T['twist'];DK=T['r'][-1][-1][-1][1];EN=T['out'][0][0][0];sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
# a quiet, warm bed of slow chords that sinks to a low hum at the twist
chords=[(110,130.81,164.81,220),(87.31,130.81,174.61,220),(73.42,110,146.83,174.61),(82.41,123.47,164.81,196)];bar=7.0;A=np.zeros(n);B=np.zeros(n)
for b in range(int(L/bar)+2):
    env=sm((tt-b*bar+1.6)/3)*(1-sm((tt-(b+1)*bar+1.6)/3))
    if env.max()<=0:continue
    for f in chords[b%4]:
        for ch,dt in((A,-.35),(B,.35)):ph=r.uniform(0,6.28);ch+=env*(np.sin(2*np.pi*(f+dt*.5)*tt+ph)+.35*np.sin(2*np.pi*(2*f+dt)*tt+ph*2)*(.6+.4*np.sin(2*np.pi*.11*tt+ph)))*(110/f)**.5
pad=sosfilt(butter(2,900,fs=SR,output='sos'),np.stack([A,B],1),axis=0);pad/=np.abs(pad).max()
hum=(np.sin(2*np.pi*46*tt)+.7*np.sin(2*np.pi*46.6*tt)+.35*np.sin(2*np.pi*69*tt))/2;tw=sm((tt-TW)/1.0)*(1-sm((tt-DK-.05)/.25))
bed=(pad*(.034*(1-sm((tt-TW)/.8))+.026*sm((tt-EN+.3)/.8))[:,None]+(hum*tw*.075)[:,None])*(sm(tt/.35)*(1-sm((tt-L+.9)/.9)))[:,None]
air=sosfilt(butter(2,[2,5500],'band',fs=SR,output='sos'),r.normal(size=(int(.5*SR),2)),axis=0)*np.exp(-np.arange(int(.5*SR))/SR*13)[:,None]
room=np.stack([fftconvolve(v,air[:,c]/np.sqrt((air[:,c]**2).sum()))[:n] for c in(0,1)],1)
x=np.tanh((v[:,None]+room*.055+bed)*1.9);x*=.89/np.abs(x).max();sf.write(D+'/mix.wav',x,SR)
said=' '.join(p['text'] for p in parts);heard=' '.join(hear(sf.read(file(p['id']))[0],24000) for p in parts)
print(f'{L:.1f} seconds'+(f', first story at {T["r"][0][0][0][0]:.1f}')+('  TOO SHORT: TikTok only pays for more than a minute' if L<62 else '  LONG: people leave, cut it to about 65' if L>71 else '')+f', words right: {match(said,heard)*100:.0f}%')
