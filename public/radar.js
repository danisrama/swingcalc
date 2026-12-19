"use strict";
const RadarEngine=(function radarEngine(){
 const mean=a=>a.reduce((s,x)=>s+x,0)/a.length;
 const ema=(a,n)=>a.slice(n).reduce((v,x)=>v+(x-v)*2/(n+1),mean(a.slice(0,n)));
 const rma=(a,n)=>a.slice(n).reduce((v,x)=>(v*(n-1)+x)/n,mean(a.slice(0,n)));
 const tr=b=>b.slice(1).map((x,i)=>Math.max(x[2]-x[3],Math.abs(x[2]-b[i][4]),Math.abs(x[3]-b[i][4])));
 const atr=b=>rma(tr(b),14);
 const rsi=b=>{const d=b.slice(1).map((x,i)=>x[4]-b[i][4]),g=rma(d.map(x=>Math.max(0,x)),14),l=rma(d.map(x=>Math.max(0,-x)),14);return l===0?(g===0?50:100):100-100/(1+g/l);};
 const chop=b=>{const a=b.slice(-15),w=a.slice(1),span=Math.max(...w.map(x=>x[2]))-Math.min(...w.map(x=>x[3]));return span>0?100*Math.log10(tr(a).reduce((s,x)=>s+x,0)/span)/Math.log10(14):100;};
 const width=b=>{const a=b.slice(-20).map(x=>x[4]),m=mean(a);return 4*Math.sqrt(mean(a.map(x=>(x-m)**2)))/m;};
 function keys(tz){const fmt=new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});return t=>{const p=Object.fromEntries(fmt.formatToParts(t*1000).map(x=>[x.type,x.value]));return [p.year+"-"+p.month+"-"+p.day,p.hour+":"+p.minute];};}
 function h4(b,key){const out=[];let group=[];for(const x of b){if(group.length&&(key(group[0][0])[0]!==key(x[0])[0]||x[0]-group.at(-1)[0]!==3600))group=[];group.push(x);if(group.length===4){out.push([group[0][0],group[0][1],Math.max(...group.map(y=>y[2])),Math.min(...group.map(y=>y[3])),x[4],group.reduce((s,y)=>s+y[5],0)]);group=[];}}return out;}
 function evaluate(data,now=Date.now()/1000){
  if(!["EUR","USD"].includes(data.currency)||!data.timezone||!Number.isFinite(data.quoteTime))throw Error("Divisa, horario o cotización no disponible");
  const key=keys(data.timezone),q=Math.min(now,data.quoteTime),today=key(now)[0];
  const d=data.daily.filter(x=>key(x[0])[0]<today),h=data.hourly.filter(x=>x[0]+3600<=q),f=h4(h,key);
  if(d.length<51||h.length<60||f.length<50)throw Error("Histórico insuficiente (D1/H1/H4)");
  const close=b=>b.map(x=>x[4]),last=h.at(-1),price=last[4],ap=100*atr(d)/d.at(-1)[4],r=rsi(h),prevR=rsi(h.slice(0,-1)),e=ema(close(f),20),m=mean(close(f).slice(-50)),e1=ema(close(h),20),c=chop(f),cp=chop(f.slice(0,-1)),w=width(h),wp=width(h.slice(0,-1));
  const history=h.slice(0,-1).filter(x=>key(x[0])[1]===key(last[0])[1]).slice(-20),vol=history.length>=10&&mean(history.map(x=>x[5]))>0?last[5]/mean(history.map(x=>x[5])):null;
  const turnover=mean(d.slice(-20).map(x=>x[4]*x[5])),trend=e>m,liquid=turnover>=5000000,atrOk=ap>=2&&ap<=5,stale=now-data.quoteTime>7200||now-(last[0]+3600)>7200;
  const widths=Array.from({length:20},(_,i)=>width(h.slice(0,-(i+2)))).sort((a,b)=>a-b),compressed=wp<=widths[10];
  const breakout=trend&&compressed&&w>wp&&price>Math.max(...h.slice(-11,-1).map(x=>x[2]))&&vol>=1.5;
  const pullback=trend&&last[3]<=e1*1.005&&last[3]>=e1*0.98&&price>e1&&price>last[1]&&r>=45&&r<=65;
  const reversal=prevR<35&&r>=35&&price>h.at(-2)[4]&&price>last[1];
  const signal=breakout?"S02 · Ruptura":pullback?"S01 · Pullback":reversal?"S03 · Rebote":null;
  const score=(atrOk?20:0)+(liquid?20:0)+(trend?15:0)+(vol>=1.5?15:0)+(c<cp?10:0)+(r>=45&&r<=65?5:0)+(signal?15:0);
  return {symbol:data.symbol,currency:data.currency,price,at:last[0]+3600,quoteTime:data.quoteTime,stale,atr:atr(d),atrp:ap,rsi:r,ema:e,ma:m,chop:c,chopFalling:c<cp,rvol:vol,turnover,score,signal,eligible:!stale&&liquid&&atrOk&&!!signal};
 }
 return {evaluate,h4,ema,rsi,chop,atr};
})();
if(typeof module!=="undefined")module.exports=RadarEngine;

const SwingRadar=(()=>{
 const universe={Europa:"ITX.MC SAN.MC BBVA.MC IBE.MC REP.MC TEF.MC IDR.MC GEST.MC TRE.MC FER.MC ACS.MC ELE.MC ENG.MC CABK.MC SAB.MC AENA.MC MTS.MC ASML.AS AIR.PA SAP.DE SIE.DE DTE.DE RHM.DE MC.PA OR.PA TTE.PA SU.PA BNP.PA ENEL.MI ISP.MI".split(" "),EEUU:"AAPL MSFT NVDA AMD AMZN GOOGL META TSLA AVGO MU SNDK IBM ORCL GE GEV A LLY JPM BAC V WMT COST UNH XOM CVX CAT RTX LMT PLTR NFLX".split(" ")};
 const fmt=(x,n=2)=>Number.isFinite(x)?x.toLocaleString("es-ES",{maximumFractionDigits:n}):"—";
 function mount(root,transfer){
  root.innerHTML='<div class="intro"><h2>Radar experimental</h2><p>Datos Yahoo no oficiales. Velas cerradas, no cotización ejecutable. H4 agrupado desde la apertura (omite el último bloque corto).</p></div><section class="inputs"><div class="fields"><label class="field">Mercado<select id="radar-market"><option value="Europa">Europa · 30</option><option value="EEUU">EE. UU. · 30</option><option value="all">Ambos · 60</option></select></label><label class="field">Clave de acceso<input id="radar-token" name="password" type="password" autocomplete="current-password" placeholder="RADAR_TOKEN"></label></div><p class="note">Filtro inicial: ATR D1 2–5 %, volumen negociado medio 5 M en divisa local, señal y datos recientes. Sin capitalización, spread ni noticias verificados.</p><div class="watch-actions"><button id="radar-run">Escanear</button><button id="radar-stop" disabled>Detener</button></div><label class="field"><span><input id="radar-auto" type="checkbox" style="width:auto;height:auto"> Repetir cada hora con esta pestaña abierta</span></label><label class="field"><span><input id="radar-all" type="checkbox" style="width:auto;height:auto"> Mostrar también descartados</span></label><p class="status" id="radar-status" role="status">Sin datos todavía.</p></section><section class="watch-list" id="radar-results"></section>';
  const q=s=>root.querySelector(s),token=q("#radar-token"),run=q("#radar-run"),stop=q("#radar-stop"),status=q("#radar-status"),box=q("#radar-results");
  try{token.value=sessionStorage.getItem("swingcalc-radar-token")||"";}catch{}
  let rows=[],errors=[],running=false,controller,timer;
  const mounted=()=>run.isConnected;
  function render(){
    box.replaceChildren();let visible=rows.filter(r=>q("#radar-all").checked||r.eligible).sort((a,b)=>Number(b.eligible)-Number(a.eligible)||b.score-a.score);
    for(const r of visible){const a=document.createElement("article"),h=document.createElement("h3"),p=document.createElement("p"),m=document.createElement("p"),link=document.createElement("a"),b=document.createElement("button"),actions=document.createElement("div");
     h.textContent=r.symbol+" · "+r.score+"/100"+(r.stale?" · DATOS ANTIGUOS":r.eligible?" · Candidato":" · Descartado");
     p.textContent=(r.signal||"Sin configuración")+" · "+fmt(r.price,4)+" "+r.currency+" · H1 cerrada "+new Date(r.at*1000).toLocaleString("es-ES");
     m.textContent="ATR "+fmt(r.atrp)+" % · RSI "+fmt(r.rsi)+" · RVOL "+fmt(r.rvol)+"× · CHOP "+fmt(r.chop)+(r.chopFalling?" ↓":"")+" · EMA20/MA50 H4 "+(r.ema>r.ma?"alcista":"no alcista")+" · Volumen medio "+fmt(r.turnover/1e6)+" M";
     actions.className="watch-actions";link.textContent="Gráfico Yahoo";link.href="https://finance.yahoo.com/quote/"+encodeURIComponent(r.symbol)+"/chart/";link.target="_blank";link.rel="noopener noreferrer";b.textContent="Abrir Plan";b.disabled=!r.eligible||Date.now()/1000-r.at>7200;b.onclick=()=>{if(Date.now()/1000-r.at>7200){status.textContent="Datos antiguos; vuelve a escanear.";return;}transfer(r);};actions.append(link,b);a.append(h,p,m,actions);box.append(a);
    }
    if(!visible.length){const p=document.createElement("p");p.className="note";p.textContent="Sin candidatos que cumplan los filtros. Activa Mostrar también descartados para revisar los datos.";box.append(p);}
    if(errors.length){const details=document.createElement("details"),s=document.createElement("summary"),p=document.createElement("p");s.textContent=errors.length+" símbolos sin datos";p.textContent=errors.join(" · ");details.append(s,p);box.append(details);}
  }
  async function scan(){
   if(running||!mounted()||document.hidden)return;
   if(!token.value.trim()){status.textContent="Introduce la clave configurada en Cloudflare.";return;}
   const access=token.value.trim();try{sessionStorage.setItem("swingcalc-radar-token",access);}catch{}
   const symbols=q("#radar-market").value==="all"?Object.values(universe).flat():universe[q("#radar-market").value];
   controller=new AbortController();const signal=controller.signal;running=true;run.disabled=true;stop.disabled=false;rows=[];errors=[];let done=0,fatal="";
   box.replaceChildren();status.textContent="Consultando "+symbols.length+" valores…";
   for(let i=0;i<symbols.length&&!signal.aborted&&mounted()&&!fatal;i+=3){
    await Promise.all(symbols.slice(i,i+3).map(async symbol=>{
     try{const res=await fetch("./api/radar?symbol="+encodeURIComponent(symbol),{headers:{Authorization:"Bearer "+access},cache:"no-store",signal});let d;try{d=await res.json();}catch{throw Error("Endpoint no desplegado");}if(!res.ok){if([401,429,503].includes(res.status))fatal=d.error||"Servicio no disponible";throw Error(d.error||"HTTP "+res.status);}rows.push(RadarEngine.evaluate(d));}
     catch(e){if(!signal.aborted)errors.push(symbol+": "+e.message);}finally{done++;}
    }));
    if(mounted()){status.textContent=done+"/"+symbols.length+" revisados · "+rows.filter(r=>r.eligible).length+" candidatos";render();}
    if(i+3<symbols.length&&!fatal&&!signal.aborted)await new Promise(r=>setTimeout(r,350));
   }
   running=false;if(!mounted())return;run.disabled=false;stop.disabled=true;status.textContent=(fatal?"Detenido: "+fatal+" · ":signal.aborted?"Cancelado · ":"Finalizado · ")+rows.length+"/"+symbols.length+" con datos · "+rows.filter(r=>r.eligible).length+" candidatos · "+new Date().toLocaleTimeString("es-ES");render();
  }
  run.onclick=scan;stop.onclick=()=>controller?.abort();q("#radar-all").onchange=render;
  q("#radar-auto").onchange=e=>{clearInterval(timer);if(e.target.checked)timer=setInterval(()=>{if(!mounted()){clearInterval(timer);return;}scan();},3600000);};
  new MutationObserver((_,observer)=>{if(!mounted()){controller?.abort();clearInterval(timer);observer.disconnect();}}).observe(root,{childList:true});
 }
 return {mount};
})();
