(() => {
  const $ = id => document.getElementById('pws-' + id);
  const status = $('status'), time = $('time');
  if (!status || !time) return;
  const liveURL = 'https://meteobientina-live.matteoemati.workers.dev/data';
  const backupURL = 'https://raw.githubusercontent.com/iz5rkl/iz5rkl.github.io/main/station.json';
  const format = (v, unit='') => typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('it-IT',{maximumFractionDigits:1})+unit : '—';
  const stamp = value => new Date(value || '').getTime();
  const valid = value => Number.isFinite(stamp(value));
  const minutes = value => (Date.now()-stamp(value))/60000;
  let last = null, busy = false, reachable = false;
  function showState(label,color) { status.textContent = label; status.style.color=color; }
  function render(d, fetchOk) {
    const o = d?.observation;
    const age = o && valid(o.observed_at) ? minutes(o.observed_at) : Infinity;
    const recent = age >= -5 && age <= 15;
    const checkAge = valid(d?.checked_at) ? minutes(d.checked_at) : Infinity;
    const direction = typeof o?.direction === 'number' && o.direction >= 0 && o.direction <= 360 ?
      ['N','NE','E','SE','S','SO','O','NO'][Math.round(o.direction/45)%8]+' · '+format(o.direction,'°') : '—';
    const values = {temp:format(o?.temp,' °C'),humidity:format(o?.humidity,'%'),pressure:format(o?.pressure,' hPa'),wind:format(o?.wind,' km/h'),direction,gust:format(o?.gust,' km/h'),rain:format(o?.rain,' mm'),'rain-rate':format(o?.rain_rate,' mm/h'),dew:format(o?.dew,' °C'),uv:format(o?.uv)};
    for(const [k,v] of Object.entries(values)) if($(k)) $(k).textContent=v;
    if(fetchOk && recent && d?.status==='online') {
      showState(o?.qc===0?'● Dati recenti · qualità da verificare':'● Online · dati recenti','#86efac');
    } else if(fetchOk && d?.status==='offline' && checkAge>=-5 && checkAge<=15 && !recent) {
      showState('● Offline segnalata dalla fonte','#fca5a5');
    } else if(o) {
      showState(recent?'● Ultimo dato disponibile · connessione non verificata':'● Dati non recenti · stato stazione non verificato','#facc15');
    } else {
      showState('● Dati momentaneamente non disponibili','#facc15');
    }
    const observed = o && valid(o.observed_at) ? new Date(o.observed_at).toLocaleString('it-IT',{timeZone:'Europe/Rome'}) : null;
    const ago = Number.isFinite(age) && age>=-5 ? (age<1?'meno di un minuto fa':Math.floor(age)+' min fa') : '';
    time.textContent=(observed?'Ultimo rilevamento: '+observed+(ago?' ('+ago+')':'')+' · ':'')+'Fonte: Weather Underground'+(d?.source?' via '+d.source:'')+' · controllo automatico ogni 2 min.';
  }
  async function getJSON(url, source) {
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),8000);
    try {
      const r=await fetch(url,{cache:'no-store',signal:controller.signal});
      if(!r.ok) throw Error('HTTP '+r.status);
      const d=await r.json();
      if(source==='Cloudflare') {
        if(d.station!=='IBIENT6'||!d.current||!valid(d.current.time)) throw Error('Stazione non valida');
        const p=d.current;
        return {source,station_id:d.station,checked_at:d.collected_at,status:'online',observation:{
          observed_at:p.time,temp:p.temp,humidity:p.humidity,pressure:p.pressure,wind:p.wind,direction:p.winddir,gust:p.gust,rain:p.rain,rain_rate:p.rainrate,dew:p.dew,uv:p.uv,qc:p.qc
        }};
      }
      if(d.station_id!=='IBIENT6') throw Error('Stazione non valida');
      return {...d,source};
    } finally {clearTimeout(timeout);}
  }
  function freshness(d) {
    const n=stamp(d?.observation?.observed_at);
    return Number.isFinite(n)&&minutes(d.observation.observed_at)>=-5?n:-Infinity;
  }
  async function refresh() {
    if(busy) return;
    busy=true;
    try {
      const primary=getJSON(liveURL,'Cloudflare').catch(()=>null);
      const backup=getJSON(backupURL+'?v='+Math.floor(Date.now()/120000),'GitHub (riserva)').catch(()=>null);
      const live=await primary;
      let selected=live;
      if(!live||minutes(live.observation.observed_at)>10||minutes(live.observation.observed_at)<-5) {
        const fallback=await backup;
        if(!live||(fallback&&freshness(fallback)>freshness(live))) selected=fallback;
      }
      reachable=!!selected;
      if(selected && (!last||freshness(selected)>=freshness(last))) last=selected;
      else if(selected && last) reachable=false;
      render(last,reachable);
    } catch(e) {reachable=false;render(last,false);}
    finally {busy=false;}
  }
  refresh();
  setInterval(refresh,120000);
  setInterval(()=>{if(!busy&&last)render(last,reachable)},60000);
})();
