const fs=require('fs'),D=process.env.DIR+'/',R=__dirname+'/../',b=(f,m)=>`data:${m};base64,${fs.readFileSync(f).toString('base64')}`;
const S=JSON.parse(fs.readFileSync(D+'plan.json')),T=JSON.parse(fs.readFileSync(D+'t.json'));
const font=w=>`@font-face{font-family:Inter;font-weight:${w};src:url(${b(R+`fonts/inter-latin-${w}-normal.woff2`,'font/woff2')})}`;
const I={up:'M12 2.8 20.4 11.5C21 12.2 20.6 13 19.8 13H15.4V19.4Q15.4 21.2 13.6 21.2H10.4Q8.6 21.2 8.6 19.4V13H4.2C3.4 13 3 12.2 3.6 11.5Z',down:'M12 21.2 20.4 12.5C21 11.8 20.6 11 19.8 11H15.4V4.6Q15.4 2.8 13.6 2.8H10.4Q8.6 2.8 8.6 4.6V11H4.2C3.4 11 3 11.8 3.6 12.5Z',comment:'M12.4 3.2a8.7 8.7 0 1 1-3.6 16.6c-1.7.7-3.7 1-5.8.9 1.2-1.1 1.9-2.4 2-4A8.7 8.7 0 0 1 12.4 3.2Z',reply:'M9.2 3.4 2.8 9.7l6.4 6.3M3.2 9.7H13.4c4.8 0 7.8 2.7 7.8 7.2V20.6',share:'M13.4 4 21.6 11.5 13.4 19V14.9C8.6 14.8 5.4 16.2 2.6 19.8 3.2 13.2 7 8.9 13.4 8.2Z'};
const ic=(n,c='#8BA2AD')=>`<svg class="ic ${n}" viewBox="0 0 24 24"><path d="${I[n]}" fill="none" stroke="${c}" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const words=(id,x)=>`<span class="s" id="${id}">`+x.split(' ').map((w,k)=>`<span class="w">${w}</span>`).join(' ')+'</span>';
const html=`<style>/* TikTok cuts about 47px off each side on tall iPhones, and its buttons start at 900: words stay between 100 and 900 */${[400,500,700].map(font).join('')}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:#000;overflow:hidden;font-family:Inter;color:#DBE4E9;position:relative}
#cam{position:absolute;inset:0;transform-origin:250px 720px}#page{position:absolute;left:0;top:0;width:1080px}
.post{padding:0 0 46px}.head{display:flex;align-items:center;height:92px}.head img,.av{width:84px;height:84px;border-radius:50%;margin-right:20px;flex:none}.av{position:relative}.av i{position:absolute;inset:0;border-radius:50%}.av img{position:absolute;left:-9px;top:-18px;width:102px;height:102px;margin:0;border-radius:0 0 51px 51px}
.nm{font:600 36px Inter;color:#EEF1F3}.c .nm{color:#A9BCC6}.age{font:400 34px Inter;color:#8BA2AD;margin-left:14px;white-space:nowrap}.c .nm{min-width:0;overflow:hidden;text-overflow:ellipsis}.v{padding-left:16px}
.post,.c{position:absolute;left:100px;width:800px}.post .tx{font:700 74px/88px Inter;letter-spacing:-1.6px;color:#EEF1F3;margin:26px 0 34px}
  .c .tx{font:500 57px/80px Inter;letter-spacing:-.6px;margin:20px 0 26px}.s{display:inline;}.w{display:inline-block;position:relative}.p{display:block;margin-bottom:30px}.p:last-child{margin:0}
.v{margin-left:auto;display:flex;align-items:center;gap:12px;font:600 36px Inter;color:#A9BCC6;font-variant-numeric:tabular-nums}.row{display:flex;align-items:center;height:78px;font:600 34px Inter;color:#A9BCC6;gap:18px}.ic{width:42px;height:42px;flex:none}.pill{display:flex;align-items:center;gap:16px;border:2px solid #2A3236;border-radius:39px;height:78px;padding:0 28px;color:#DBE4E9}.c .row{justify-content:flex-end;gap:22px}
.line{position:absolute;left:-100px;width:1080px;height:2px;background:#20282c;top:-44px}
#top{position:absolute;left:0;top:0;width:1080px;height:260px;background:linear-gradient(#000 45%,transparent)}
#bot{position:absolute;left:0;top:1080px;width:1080px;height:840px;background:linear-gradient(transparent,#000 13%)}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse 620px 480px at 470px 720px,transparent 35%,rgba(0,0,0,.94) 100%)}#glow{position:absolute;left:-114px;top:1020px;width:1200px;height:900px;background:radial-gradient(closest-side,rgba(255,95,31,.30),rgba(255,95,31,.10) 55%,transparent)}#black{position:absolute;inset:0;background:#000}
#hook{position:absolute;left:100px;top:225px;width:800px;font:700 88px/100px Inter;letter-spacing:-2.2px;color:#F4EFE6}#rab{position:absolute;left:0;top:0}#end{position:absolute;left:86px;width:800px;top:560px;text-align:center;font:700 82px/98px Inter;letter-spacing:-2.1px;color:#F4EFE6}#end .o2{display:block;font:500 54px/70px Inter;letter-spacing:-.8px;margin-top:44px;color:#B7CAD4}
</style><div id="cam"><div id="hook">${words('h0',S.hook)}</div><div id="page">
<div class="post"><div class="head"><img id="logo" src="${b(R+'icons/icon-192.png','image/png')}"><span class="nm">${S.q.name}</span><span class="age">${S.q.age}</span></div><div class="tx">${words('q0',S.q.text)}</div><div class="row"><div class="pill">${ic('up','#DBE4E9')}<span id="qn"></span>${ic('down','#DBE4E9')}</div><div class="pill">${ic('comment','#DBE4E9')}${S.q.comments}</div></div></div>
${S.r.map((r,i)=>{let out='<span class="p">';r.text.forEach((x,j)=>{if(r.breaks.includes(j))out+='</span><span class="p">';out+=words(`r${i}_${j}`,x)+' '});return `<div class="c" id="c${i}"><div class="line"></div><div class="head"><div class="av"><i style="background:${r.col}"></i><img src="${b(R+'assets/avatar_user.png','image/png')}"></div><span class="nm">${r.name}</span><span class="age">· ${r.age}</span><span class="v">${ic('up')}<span class="n"></span></span></div><div class="tx">${out}</span></div></div>`}).join('')}
</div></div><div id="vig"></div><div id="top"></div><div id="bot"></div><div id="glow"></div><div id="black"></div><div id="end">${words('o0',S.out[0])}<span class="o2">${words('o1',S.out[1])}</span></div><canvas id="rab" width="1080" height="1920"></canvas>`;
const run=(S,T)=>{
const $=i=>document.getElementById(i),cl=x=>Math.max(0,Math.min(1,x)),sm=x=>(x=cl(x),x*x*(3-2*x)),out=x=>1-Math.pow(1-cl(x),3),mix=(a,b,k)=>a+(b-a)*k;
// layout: one under the other
let y=0;const post=document.querySelector('.post');post.style.top='0px';y=post.offsetHeight+60;const tops=S.r.map((_,i)=>{const c=$('c'+i);c.style.top=y+'px';const v=y;y+=c.offsetHeight+88;return v});
const sent=[];const add=(id,times,g)=>{const el=$(id),r=el.getClientRects()[0];sent.push({el,times,g,ws:[...el.querySelectorAll('.w')].map(w=>({w,y:w.getBoundingClientRect().top+w.offsetHeight/2}))})};
add('q0',T.q[0],-1);S.r.forEach((r,i)=>r.text.forEach((_,j)=>add(`r${i}_${j}`,T.r[i][j],i)));
// The opening: the hook big at the top, the question smaller below it. When the hook is said, the question takes its place.
const hw=[...$('h0').querySelectorAll('.w')],HE=T.hook.at(-1)[1],hy=225+$('hook').offsetHeight+58,hz=Math.min(.86,(1045-hy)/(post.offsetHeight-46));post.style.transformOrigin='0 0';
const O=S.out.map((_,i)=>({ws:[...$('o'+i).querySelectorAll('.w')],times:T.out[i],el:$('o'+i)}));
const st=(i,j)=>T.r[i][j][0][0],en=(i,j)=>T.r[i][j].at(-1)[1],last=i=>en(i,T.r[i].length-1),Z=S.r.length-1,TW=T.twist,DARK=last(Z),END=T.out[0][0][0];
// what the page should stand at
const goal=t=>{let k=sent[0],wy=0;for(const s of sent)if(t+.42>=s.times[0][0]){k=s;for(let q=0;q<s.ws.length;q++)if(t+.3>=s.times[q][0]||!q)wy=s.ws[q].y}const top=k.g<0?0:tops[k.g];return Math.max(top-(k.g<0?330:310),wy-(k.g==Z?740:800))};
// springs, worked out once from the start so that every frame is the same no matter who draws it
const HZ=240,N=Math.ceil((T.dur+1)*HZ),Y=new Float32Array(N);{let p=goal(0),v=0;for(let i=0;i<N;i++){const a=28*(goal(i/HZ)-p)-10.6*v;v+=a/HZ;p+=v/HZ;Y[i]=p}}
const at=(A,t)=>{const x=Math.max(0,Math.min(N-1.001,t*HZ)),i=x|0;return A[i]+(A[i+1]-A[i])*(x-i)};
// rabbit: up 0 hidden..1 out, ear 0 relaxed..1 straight up, fold = ears back, eye size, look x y, lean, paws
const MOOD={calm:{up:1,ear:0,fold:0,eye:1,lx:0,ly:-1,lean:0},curious:{ear:.9,fold:0,eye:1.12,lean:0},left:{lean:-5},right:{lean:5},sad:{ear:0,fold:.45,eye:.95},shock:{ear:1,fold:0,eye:1.4,up:.98,lean:0},scared:{up:.88,fold:.42,ear:0,eye:1.3,lean:0},worried:{up:.93,fold:.25,ear:.2,eye:1.25,lean:0},gone:{up:-.1,fold:1}};
const cues=[[0,{up:.985,ear:.35,fold:0,eye:1.2,lx:0,ly:-1,lean:0}],[.004,MOOD.shock],[T.q[0][0][0]-.05,{ear:.7,eye:1.08,lean:-4}],[T.q[0].at(-1)[1]-.2,{lean:0}],...S.r.map((_,i)=>[st(i,0)-.02,MOOD.calm]),...T.cues.flatMap(([t,m])=>m=='look'?[[t,{lx:-1,ly:-.2}],[t+.5,{lx:1}],[t+1.1,{lx:0,ly:-1}]]:[[t,MOOD[m]]]),
[(DARK+st(Z,T.r[Z].length-1))/2,MOOD.gone],[DARK+.55,{up:.97,eye:1.1,ly:0}],[END-.25,{up:.95,fold:.35,eye:1.3,ly:0}],[T.out[1][0][0],{up:1,fold:0,ear:.7,eye:1}]].sort((a,b)=>a[0]-b[0]);
const K=['up','ear','fold','eye','lx','ly','lean'],P={};for(const k of K){const A=P[k]=new Float32Array(N);let p=cues[0][1][k],v=0,g=p,c=0;const w=k=='up'?11:k[0]=='l'&&k!='lean'?20:13,z=k=='up'?.6:k=='ear'?.42:.8;for(let i=0;i<N;i++){while(c<cues.length&&cues[c][0]<=i/HZ){if(k in cues[c][1])g=cues[c][1][k];c++}v+=(w*w*(g-p)-2*z*w*v)/HZ;p+=v/HZ;A[i]=p}}
const blinks=[];{let b=1.9,n=0;while(b<T.dur){blinks.push(b);b+=2.3+((n++*7919)%17)/9}}
const g=$('rab').getContext('2d'),C='#F4EFE6',OR='#FF5F1F',KK='#0B0B0C',Q=(d)=>new Path2D(d),PAW=Q('M-26 4C-26-14-15-23 0-23S26-14 26 4A9.5 10 0 0 1 8.5 11A9 9 0 0 1-8.5 11A9.5 10 0 0 1-26 4Z'),TOES=Q('M8.5 11Q9.5 5 7.5 0M-8.5 11Q-9.5 5-7.5 0'),HEAD=Q('M166 500V354C166 298 206 268 256 268S346 298 346 354V500Z'),HOLE=Q('M-900 -2000H1400V376H379.2A123.2 35.2 0 0 1 132.8 376H-900Z'),EAR=Q('M-25 -173A25 25 0 0 1 25 -173V-5A25 25 0 0 1-25 -5Z'),EIN=Q('M-12 -161A12 12 0 0 1 12 -161V-37A12 12 0 0 1-12 -37Z');
const ov=(x,y,a,b,c)=>{g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fillStyle=c;g.fill()},fl=(p,c)=>{g.fillStyle=c;g.fill(p)},gr=f=>{g.save();f();g.restore()};
const talk=[];for(const s of sent)s.times.forEach(w=>talk.push(w));
const rabbit=(t,open,only)=>{g.clearRect(0,0,1080,1920);if(open<=0)return;const v={};for(const k of K)v[k]=at(P[k],t);const k=1.3;
 gr(()=>{g.translate(486,1400);g.scale(k*open,k*open);g.translate(-256,-372);g.globalAlpha=1-only;ov(256,372,176,58,C);ov(256,373,153,46,OR);g.globalAlpha=1;ov(256,376,122,34,only>.5?'#000':KK);
 const breathe=1.6*Math.sin(t*2.1),y=300*(1-v.up)+34*0+breathe,flop=Math.max(-12,Math.min(12,-(at(P.up,t)-at(P.up,t-.05))*90));let lid=1;for(const b of blinks)lid=Math.min(lid,1-.93*Math.max(0,1-Math.abs(t-b)/.08));if(v.eye>1.28)lid=1;
 gr(()=>{g.clip(HOLE);g.translate(256,482+y);g.rotate(v.lean*Math.PI/180);g.translate(-256,-440);
  g.globalAlpha=1-only;for(const s of[-1,1])gr(()=>{const tw=s>0?2.4*Math.max(0,Math.sin(t*1.7))**12*6:0;g.translate(256+s*37,300);g.rotate((s*(11-8*v.ear+58*v.fold)+flop*s+tw)*Math.PI/180);g.scale(1,(.9+.16*v.ear)*(1-.12*v.fold));fl(EAR,C);fl(EIN,OR)});
  fl(HEAD,C);g.globalAlpha=1;
  for(const x of[219,293])gr(()=>{g.translate(x,335);g.scale(v.eye,v.eye*lid);if(only>.02){g.globalAlpha=only;ov(0,0,21,25,C);g.globalAlpha=1}ov(0,0,15,19,KK);ov(4.5*0+v.lx*6,v.ly*7.6,4.8,4.8,C)})});
 const pw=sm((v.up-.35)/.3)*(1-only);if(pw>.01)gr(()=>{const over=60*sm((pw-.75)/.25);g.translate(0,over);g.clip(HOLE);g.translate(0,-over);g.strokeStyle=OR;for(const s of[-1,1])gr(()=>{g.translate(256+s*100,390+70*(1-pw));g.rotate(-s*17*Math.PI/180);g.scale(1.15,1.15);g.lineJoin=g.lineCap='round';g.lineWidth=10;g.stroke(PAW);fl(PAW,C);g.lineWidth=4;g.stroke(TOES)})})})};
const num=n=>n>=1e3?(n/1e3).toFixed(1)+'k':String(Math.round(n));
const col=(a,b,k)=>`rgb(${a.map((x,i)=>Math.round(mix(x,b[i],k)))})`,LO=[219,228,233],HI=[255,95,31],DONE=[219,228,233];
window.draw=t=>{
 const p=at(Y,t),tw=sm((t-TW)/1.1)*(1-sm((t-END+.6)/.4)),z=1+.02*sm((t-TW+8)/4)+.06*tw;
 $('page').style.transform=`translateY(${-p}px)`;$('cam').style.transform=`scale(${z})`;$('vig').style.opacity=.9*tw;$('glow').style.opacity=(1-.85*tw)*(.85+.15*Math.sin(t*.9));$('glow').style.transform=`translate(${40*Math.sin(t*.37)}px,${26*Math.cos(t*.51)}px)`;
 const blk=sm((t-DARK-.05)/.28);$('black').style.opacity=t>END-.4?1:blk;
 let cur=-1;for(const s of sent)if(t+.35>=s.times[0][0])cur=s.g;
 post.style.opacity=mix(1,.22,sm((t-st(0,0)+.5)/.6));
 S.r.forEach((r,i)=>{const c=$('c'+i),a=st(i,0)-.5,k=t-a,e=1-Math.exp(-9*Math.max(0,k))*Math.cos(9*Math.max(0,k));c.style.opacity=cl(k/.22)*(i<Z?mix(1,.22,sm((t-st(i+1,0)+.5)/.6)):1);c.style.transform=`translateY(${(1-e)*90}px) scale(${.94+.06*e})`;c.style.transformOrigin='0 60px';
  const u=out((t-a-.1)/1.1);c.querySelector('.n').textContent=num(r.up*u)});
 $('qn').textContent=num(S.q.up*mix(.55,1,out(t/1.1)));
 const go=sm((t-HE+.06)/.34),pop=1+.035*(1-out(t/.45));$('hook').style.opacity=1-cl(go*1.6);$('hook').style.transform=`translateY(${-90*go}px) scale(${pop})`;$('hook').style.transformOrigin='0 50%';
 post.style.transform=`translateY(${(hy-330)*(1-go)}px) scale(${mix(hz,1,go)})`;
 hw.forEach((w,i)=>{const[b,e]=T.hook[i];w.style.color=col([244,239,230],HI,cl((t-b+.05)/.07)*(1-cl((t-e+.02)/.07)))});
 for(const s of sent){const a=s.times[0][0],k=s.g<0?1:out((t-a+.24)/.3);s.ws.forEach((o,i)=>{const[b,e]=s.times[i],h=cl((t-b+.05)/.07)*(1-cl((t-e+.02)/.07));o.w.style.opacity=k*mix(s.g<0?1:.5,1,cl((t-b+.05)/.07));o.w.style.transform=`translateY(${(1-k)*18}px)`;o.w.style.color=col(s.g<0?[238,241,243]:LO,HI,h)})}
 O.forEach((o,j)=>o.ws.forEach((w,i)=>{const[b,e]=o.times[i],h=cl((t-b+.05)/.07)*(1-cl((t-e+.02)/.07)),k=out((t-b+.16)/.26);w.style.opacity=k;w.style.transform=`translateY(${(1-k)*26}px) scale(${.92+.08*k})`;w.style.color=col(j?[183,202,212]:[244,239,230],HI,h)}));
 $('end').style.display=t>END-.4?'block':'none';
 rabbit(t,1,t>END-.12?0:sm((t-DARK-.05)/.28));
};window.ready=1};
module.exports=async(page)=>{await page.setContent(html);await page.evaluate(()=>document.fonts.ready);await page.evaluate(`(${run})(${JSON.stringify(S)},${JSON.stringify(T)})`)};module.exports.T=T;
