// Personal-use, experimental Yahoo chart adapter. No public cache.
const headers={"content-type":"application/json; charset=utf-8","cache-control":"private, no-store","vary":"Authorization"};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers});
export async function radarRequest(request,env){
  if(request.method!=="GET")return json({error:"Método no permitido"},405);
  const token=env.RADAR_TOKEN;
  if(typeof token!=="string"||token.length<24)return json({error:"Radar no configurado: añade el secreto RADAR_TOKEN en Cloudflare (mínimo 24 caracteres)."},503);
  if(request.headers.get("Authorization")!=="Bearer "+token)return json({error:"Clave de radar incorrecta."},401);
  const symbol=new URL(request.url).searchParams.get("symbol")||"";
  if(!/^[A-Z0-9][A-Z0-9.-]{0,15}$/.test(symbol))return json({error:"Símbolo inválido."},400);
  async function chart(interval,range){
    const url=new URL("https://query1.finance.yahoo.com/v8/finance/chart/"+encodeURIComponent(symbol));
    url.search=new URLSearchParams({interval,range,includePrePost:"false"}).toString();
    const res=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(12000),cache:"no-store"});
    if(!res.ok)throw Object.assign(new Error("Yahoo HTTP "+res.status),{status:res.status});
    const result=(await res.json()).chart?.result?.[0];
    const q=result?.indicators?.quote?.[0];
    if(!q||!result.timestamp?.length)throw new Error("Sin velas");
    const bars=result.timestamp.map((t,i)=>[t,q.open[i],q.high[i],q.low[i],q.close[i],q.volume[i]])
      .filter(b=>b.every(Number.isFinite)&&b[2]>=b[3]&&b[3]>0&&b[4]>0&&b[5]>=0);
    if(!bars.length)throw new Error("Sin velas válidas");
    return {bars,meta:{currency:result.meta?.currency,timezone:result.meta?.exchangeTimezoneName,quoteTime:result.meta?.regularMarketTime}};
  }
  try{
    const [daily,hourly]=await Promise.all([chart("1d","6mo"),chart("1h","60d")]);
    return json({symbol,source:"Yahoo Finance (no oficial)",daily:daily.bars,hourly:hourly.bars,...hourly.meta});
  }catch(e){return json({error:e.message||"Proveedor no disponible"},e.status===429?429:502);}
}
