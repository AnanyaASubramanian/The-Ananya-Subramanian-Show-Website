const root = document.querySelector('[data-journeys]');
if (root) {
  const watchKey = 'ananya-watchlist-v1', prefKey = 'ananya-journey-preferences-v1';
  const get = (key,fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const set = (key,value) => { try { localStorage.setItem(key,JSON.stringify(value)); return true; } catch { return false; } };
  const stored = get(watchKey,[]);
  const watch = new Set(Array.isArray(stored) ? stored.filter(x=>typeof x==='string') : []);
  const cards = [...root.querySelectorAll('[data-episode]')];
  const isWatchlist = root.dataset.view === 'watchlist';
  function refresh(){
    for(const card of cards){
      const selected = watch.has(card.dataset.episode);
      const button = card.querySelector('[data-save-episode]');
      button.hidden=false;button.textContent=selected?'Remove from watchlist':'Save interview';button.setAttribute('aria-pressed',String(selected));
      if(isWatchlist)card.hidden=!selected;
    }
    if(isWatchlist){const count=cards.filter(c=>!c.hidden).length;root.querySelector('[data-watchlist-empty]').hidden=count>0;root.querySelector('[data-result-count]').textContent=count+' saved';}
  }
  cards.forEach(card=>card.querySelector('[data-save-episode]').addEventListener('click',()=>{
    const slug=card.dataset.episode;
    watch.has(slug)?watch.delete(slug):watch.add(slug);
    if(!set(watchKey,[...watch])) { alert('This browser could not save the watchlist permanently.'); }
    refresh();
  }));
  refresh();
  const preferences=root.querySelector('[data-preferences]');
  if(preferences){
    preferences.hidden=false;
    const forYou=preferences.querySelector('[data-for-you]'), clear=preferences.querySelector('[data-clear-preference]'), status=preferences.querySelector('[data-preference-status]');
    const allowed=['theme','role','sport','country','q'];
    function updatePreference(){
      const saved=get(prefKey,{});
      const p=new URLSearchParams();
      for(const key of allowed)if(typeof saved?.[key]==='string'&&saved[key])p.set(key,saved[key]);
      forYou.hidden=!p.size;clear.hidden=!p.size;forYou.href='/journeys?'+p.toString();
    }
    preferences.querySelector('[data-save-preference]').addEventListener('click',()=>{
      const params=new URLSearchParams(location.search), saved={};
      for(const key of allowed)if(params.get(key))saved[key]=params.get(key);
      if(!Object.keys(saved).length){status.textContent='Choose a theme or filter first.';return;}
      status.textContent=set(prefKey,saved)?'Preferences saved on this device.':'Preferences could not be saved.';updatePreference();
    });
    clear.addEventListener('click',()=>{set(prefKey,{});status.textContent='Saved preferences cleared.';updatePreference();});
    const surprise=preferences.querySelector('[data-surprise]');
    surprise.disabled=!cards.length;
    surprise.addEventListener('click',()=>{const c=cards[Math.floor(Math.random()*cards.length)];if(c)location.assign(c.querySelector('.tile').href);});
    updatePreference();
  }
}
