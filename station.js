(() => {
  const $ = id => document.getElementById('pws-' + id);
  const status = $('status'), time = $('time');
  if (!status || !time) return;
  const url = 'https://raw.githubusercontent.com/iz5rkl/iz5rkl.github.io/main/station.json';
  const format = (v, unit='') => typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString('it-IT',{maximumFractionDigits:1})+unit : '—';
  const stamp = value => new Date(value || '').getTime();
  const valid = value => Number.isFinite(stamp(value));
  let last = null;
  let busy = false;
  function showState(label,color) { status.textContent = label; status.style.color=color; }
  function render(d, fetchOk) {
    const o = d?.observation;
    const age = o && valid(o.observed_at) ? (Date.now()-stamp(o.observed_at))/60000 : Infinity;
    const checkAge = valid(d?.checked_at) ? (Date.now()-stamp(d.checked_at))/60000 : Infinity;
    const recent = age >= -5 && age <= 60;
    const checked = checkAge >= -5 && checkAge <= 45;
    const direction = typeof o?.direction === 'number' && o.direction >= 0 && o.direction <= 360 ?
      ['N','NE','E','SE','S','SO','O','NO'][Math.round(o.direction/45)%8]+' · '+format(o.direction,'°') : '—';
    const values = {temp:format(o?.temp,' °C'),humidity:format(o?.humidity,'%'),pressure:format(o?.pressure,' hPa'),wind:format(o?.wind,' km/h'),direction,gust:format(o?.gust,' km/h'),rain:format(o?.rain,' mm'),'rain-rate':format(o?.rain_rate,' mm/h'),dew:format(o?.dew,' °C'),uv:format(o?.uv)};
    for (const [k,v] of Object.entries(values)) if ($(k)) $(k).textContent=v;
    if (fetchOk && checked && d?.status === 'online' && recent) {
      showState(o?.qc === 0?'● Online · dato da verificare':'● Online · rilevamento recente','#86efac');
    } else if (fetchOk && checked && d?.status === 'offline') {
      showState('● Offline · ultimo rilevamento non recente','#fca5a5');
    } else if (o && !recent) {
      showState('● Dati non aggiornati · stato stazione non verificato','#facc15');
    } else if (!o && d?.status === 'pending') {
      showState('In attesa del primo aggiornamento','#a6b6c8');
    } else {
      showState('● Aggiornamento non disponibile · stato non verificato','#facc15');
    }
    const observed = o && valid(o.observed_at) ? new Date(o.observed_at).toLocaleString('it-IT',{timeZone:'Europe/Rome'}) : null;
    time.textContent=(observed?'Ultimo rilevamento: '+observed+' · ':'')+'Fonte: Weather Underground · aggiornamento indicativo ogni 15 minuti.';
  }
  async function refresh() {
    if (busy) return;
    busy=true;
    try {
      const response=await fetch(url+'?v='+Math.floor(Date.now()/300000),{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Error('HTTP '+response.status);
      const data=await response.json();
      if(data.station_id!=='IBIENT6') throw Error('Stazione non valida');
      last=data;
      render(data,true);
    } catch(e) { render(last,false); }
    finally { busy=false; }
  }
  refresh();
  setInterval(refresh,300000);
})();
