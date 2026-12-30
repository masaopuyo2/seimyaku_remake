// Title-screen reader. Entries are inert until selected, including their art.
window.ReleaseNotes=(()=>{
  'use strict';
  const normalize=text=>text.normalize('NFKC').toLowerCase().replaceAll('預り所','預かり所').replace(/[‐‑–−ー](?=\d)/g,'-').trim();
  function bind(show){
    const source=document.getElementById('updateArchive').content;
    const entries=Array.from(source.children,article=>{
      const version=article.dataset.version;
      return {version,article,title:article.querySelector('h3').textContent,
        text:normalize(version+' '+article.textContent)};
    });
    const launch=document.getElementById('titleUpdates');
    launch.querySelector('span').textContent=entries[0].version+'　'+entries[0].title;
    launch.onclick=()=>{
      const counter=document.createElement('span');
      show(reader(entries,counter),counter);
    };
  }
  function reader(entries,counter){
    const root=document.getElementById('updateReader').content.firstElementChild.cloneNode(true);
    const input=root.querySelector('input'),clear=root.querySelector('.update-find button');
    const tabs=root.querySelector('nav'),page=root.querySelector('.update-page');
    const [newer,older]=root.querySelectorAll('[data-step]');
    root.querySelector('.update-close').onclick=()=>root.closest('dialog').close();
    let rows=entries,index=0;
    function display(at){
      index=at;
      const entry=rows[at];
      newer.disabled=at===0;
      older.disabled=at>=rows.length-1;
      tabs.hidden=!entry;
      counter.textContent=entry?(at+1)+' / '+rows.length+' 件':'0 件';
      page.replaceChildren();
      page.scrollTop=0;
      if(!entry){
        const empty=document.createElement('p');
        empty.textContent='該当する更新はありません。';
        page.append(empty);
        return;
      }
      const limit=6;
      const start=Math.min(Math.max(0,at-2),Math.max(0,rows.length-limit));
      if(tabs.dataset.start!==String(start)){
        tabs.dataset.start=start;
        tabs.replaceChildren();
        for(const [i,row] of rows.slice(start,start+limit).entries()){
          const b=document.createElement('button');
          b.type='button';
          b.textContent=row.version;
          b.onclick=()=>turn(start+i-index);
          tabs.append(b);
        }
      }
      for(const [i,b] of Array.from(tabs.children).entries()){
        b.setAttribute('aria-pressed',String(start+i===at));
      }
      const article=entry.article.cloneNode(true),version=document.createElement('strong');
      version.textContent=entry.version+(entry===entries[0]?'　最新':'');
      article.querySelector('h3').prepend(version);
      page.append(article);
    }
    function turn(delta){
      const at=index+delta;
      if(at<0||at>=rows.length)return;
      const active=document.activeElement;
      const focusTab=tabs.contains(active);
      display(at);
      if(focusTab||active.disabled)tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    }
    function filter(){
      const words=normalize(input.value).split(/\s+/);
      clear.hidden=!input.value;
      const exact=words.length===1&&entries.find(row=>normalize(row.version)==='r'+words[0].replace(/^r/,''));
      rows=exact?[exact]:entries.filter(row=>words.every(w=>row.text.includes(w)));
      delete tabs.dataset.start;
      display(0);
    }
    clear.onclick=()=>{input.value='';filter()};
    input.oninput=e=>{if(!e.isComposing)filter()};
    input.oncompositionend=filter;
    newer.onclick=()=>turn(-1);
    older.onclick=()=>turn(1);
    root.onkeydown=e=>{
      if(e.isComposing||e.keyCode===229||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.target===input){
        if(e.key==='Enter'){
          e.preventDefault();
          const selected=tabs.hidden?clear:tabs.querySelector('[aria-pressed=true]');
          selected.focus({preventScroll:true});
        }
        return;
      }
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        turn(e.key==='ArrowLeft'?-1:1);
      }
    };
    let touch;
    page.ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null};
    page.ontouchcancel=()=>{touch=null};
    page.ontouchend=e=>{
      if(!touch||!e.changedTouches.length)return;
      const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
      touch=null;
      if(Math.abs(dx)>45&&Math.abs(dx)>1.6*Math.abs(dy))turn(dx<0?1:-1);
    };
    display(0);
    return root;
  }
  return Object.freeze({bind});
})();
