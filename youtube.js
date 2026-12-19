(() => {
  const groups = [
    {key:'videos', grid:document.getElementById('yt-grid'), status:document.getElementById('yt-status'), name:'video'},
    {key:'shorts', grid:document.getElementById('shorts-grid'), status:document.getElementById('shorts-status'), name:'Shorts'}
  ].filter(g => g.grid && g.status);
  function render(g, data) {
    const isShort = g.key === 'shorts';
    const items = (Array.isArray(data[g.key]) ? data[g.key] : []).filter(v => v && /^[A-Za-z0-9_-]{11}$/.test(v.id) && typeof v.title === 'string').slice(0,6);
    if (!items.length) {
      g.status.textContent = 'Nessun contenuto sincronizzato per ora. Visita il canale dal pulsante qui sotto.';
      return;
    }
    const frag = document.createDocumentFragment();
    for (const v of items) {
      const card = document.createElement('article');
      card.className = 'yt-card';
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label','Riproduci '+v.title);
      const img = document.createElement('img');
      const thumbnail = 'https://i.ytimg.com/vi/'+v.id+'/';
      img.src = thumbnail+(isShort ? 'oar2.jpg' : 'hqdefault.jpg');
      if (isShort) img.addEventListener('error', () => { img.src = thumbnail+'hqdefault.jpg'; }, {once:true});
      img.alt = '';
      img.loading = 'lazy';
      const play = document.createElement('span');
      play.textContent = '▶';
      play.setAttribute('aria-hidden','true');
      button.append(img,play);
      button.onclick = () => {
        const iframe = document.createElement('iframe');
        iframe.src = 'https://www.youtube-nocookie.com/embed/'+v.id+'?autoplay=1';
        iframe.title = v.title;
        iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        iframe.allowFullscreen = true;
        button.replaceWith(iframe);
      };
      const title = document.createElement('h3');
      title.textContent = v.title;
      const link = document.createElement('a');
      link.href = 'https://www.youtube.com/'+(isShort ? 'shorts/'+v.id : 'watch?v='+v.id);
      link.textContent = 'Guarda su YouTube ↗';
      card.append(button,title,link);
      frag.append(card);
    }
    g.grid.replaceChildren(frag);
    const timestamp = data.updated_by_type?.[g.key] || (!isShort ? data.updated : null);
    const date = new Date(timestamp || '');
    g.status.textContent = !Number.isNaN(date.getTime()) ? 'Ultima sincronizzazione: '+date.toLocaleString('it-IT',{timeZone:'Europe/Rome'})+' · Fonte: YouTube' : 'Fonte: YouTube';
  }
  async function load() {
    try {
      const response = await fetch('./videos.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Error('HTTP '+response.status);
      const data = await response.json();
      for (const group of groups) render(group,data);
    } catch (error) {
      for (const group of groups) group.status.textContent = group.grid.children.length ? 'Aggiornamento non disponibile; ultimi contenuti conservati.' : 'Contenuti temporaneamente non disponibili. Visita il canale dal pulsante qui sotto.';
    }
  }
  load();
})();
