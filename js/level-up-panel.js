/* The victory panel reads settled growth. It never awards XP or mutates a party. */
window.LevelUpPanel = (() => {
  'use strict';

  const abilities = [
    ['hp','最大HP'], ['mp','最大MP'], ['atk','攻撃力'],
    ['def','守備力'], ['spd','素早さ'], ['wis','賢さ']
  ];
  const stars = [
    [11,26,0], [28,15,80], [81,19,30], [91,43,140],
    [13,76,120], [79,80,50], [25,58,160]
  ];
  const number = new Intl.NumberFormat('ja-JP');
  const value = count => Number.isSafeInteger(count) ? count : 0;
  const signed = count => (count < 0 ? '−' : '+')+number.format(Math.abs(count));
  let nextId = 0;

  function el(tag, className, text) {
    const node=document.createElement(tag);
    if (className) node.className=className;
    if (text!=null) node.textContent=text;
    return node;
  }

  function image(row, resolve) {
    const img=el('img','lu-creature');
    const source=resolve?.(row) || window.BattleData?.sprite?.(row.species,row.uid);
    const url=typeof source==='string' ? source : source?.getAttribute?.('src') || source?.currentSrc;
    if (url) img.src=url;
    img.alt='';
    img.draggable=false;
    return img;
  }

  function mount(host,{rows,portrait,reward,onSound,onClose,reduced=false}) {
    if (!host?.isConnected || !rows?.length) return null;

    const id='level-up-'+ ++nextId;
    const dialog=el('dialog','lu-panel');
    dialog.dataset.levelUpPanel='';
    const card=el('div','lu-card');
    const heading=el('h2','lu-heading','LEVEL UP!');
    heading.id=id+'-heading';
    dialog.setAttribute('aria-labelledby',heading.id);
    const count=el('span','lu-count');
    count.hidden=rows.length<2;
    const top=el('header','lu-top');
    top.append(heading,count);

    const result=el('p','lu-reward');
    const summary=(Array.isArray(reward)?reward:[reward]).filter(Boolean).join('　・　');
    result.hidden=!summary;
    if (summary) result.textContent=summary;

    const hero=el('div','lu-hero');
    const picture=el('div','lu-stage');
    picture.setAttribute('aria-hidden','true');
    const particles=el('div','lu-stars');
    for (const [x,y,delay] of stars) {
      const star=el('i','lu-star');
      star.style.setProperty('--lu-x',x+'%');
      star.style.setProperty('--lu-y',y+'%');
      star.style.setProperty('--lu-delay',delay+'ms');
      particles.append(star);
    }
    const copy=el('div','lu-hero-copy');
    const name=el('h3','lu-name');
    name.dataset.levelUpName='';
    const level=el('p','lu-level');
    const from=el('span','lu-from');
    const arrow=el('span','lu-arrow','→');
    const to=el('strong','lu-to');
    level.dataset.levelUpRange='';
    level.append(from,arrow,to);
    copy.append(name,level);
    hero.append(picture,copy);

    const stats=el('dl','lu-stats');
    const values=Object.fromEntries([...abilities,['sp','獲得SP']].map(([key,label])=>{
      const stat=el('div',key==='sp'?'lu-stat lu-sp':'lu-stat');
      const dd=el('dd','lu-increase');
      dd.dataset.levelUpStat=key;
      const visible=el('span');
      visible.setAttribute('aria-hidden','true');
      const accessible=el('span','lu-visually-hidden');
      dd.append(visible,accessible);
      stat.append(el('dt',null,label),dd);
      stats.append(stat);
      return [key,{visible,accessible}];
    }));

    const learned=el('section','lu-learned');
    const learnedTitle=el('h4',null,'新しく覚えた特技');
    learnedTitle.id=id+'-learned';
    const skillList=el('ul');
    skillList.setAttribute('aria-labelledby',learnedTitle.id);
    learned.append(learnedTitle,skillList);

    const announce=el('p','lu-visually-hidden');
    announce.setAttribute('role','status');
    const actions=el('div','lu-actions');
    const skip=el('button','lu-skip','スキップ');
    const next=el('button','lu-next');
    skip.type=next.type='button';
    skip.dataset.levelUpSkip='';
    next.dataset.levelUpNext='';
    actions.append(skip,next);
    card.append(top,result,hero,stats,learned,announce,actions);
    dialog.append(card);
    host.append(dialog);

    const quiet=reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;
    dialog.classList.toggle('lu-quiet',quiet);
    let index=0,frame=0,active=true,advanceAt=0;

    function destroy() {
      if (!active) return;
      active=false;
      cancelAnimationFrame(frame);
      if (dialog.open) dialog.close();
      dialog.remove();
    }

    function close(skipped) {
      if (!active) return;
      destroy();
      onClose?.({skipped});
    }

    function present() {
      cancelAnimationFrame(frame);
      const row=rows[index];
      const steps=Object.keys(values).map(key=>{
        const goal=value(key==='sp'?row.sp:row.stats?.[key]);
        const field=values[key];
        field.accessible.textContent=signed(goal);
        return [field.visible,goal];
      });
      dialog.dataset.levelUpUid=row.uid;
      name.textContent=row.name;
      from.textContent='Lv.'+row.from;
      to.textContent='Lv.'+row.to+(row.atCap?' MAX':'');
      picture.replaceChildren(particles,image(row,portrait));
      particles.classList.remove('lu-spark');
      if (!quiet) {
        void particles.offsetWidth;
        particles.classList.add('lu-spark');
      }
      count.textContent=(index+1)+' / '+rows.length;
      count.setAttribute('aria-label',rows.length+'体中の'+(index+1)+'体目');
      const skills=Array.isArray(row.skills) ? row.skills : [];
      learned.hidden=!skills.length;
      skillList.replaceChildren(...skills.map(skill=>el('li',null,skill)));
      next.textContent=index===rows.length-1?'結果へ戻る':'次へ';
      announce.textContent=row.name+'、レベル'+row.from+'から'+row.to+'。'+
        (row.atCap?'現在のレベル上限に到達しました。':'')+
        (rows.length>1 ? rows.length+'体中の'+(index+1)+'体目。' : '');

      const started=performance.now();
      function tick(now) {
        const t=quiet ? 1 : Math.max(0,Math.min(1,(now-started)/420));
        const progress=1-(1-t)**3;
        for (const [text,goal] of steps) {
          const display=goal<0 ? -Math.floor(-goal*progress) : Math.floor(goal*progress);
          text.textContent=signed(display);
        }
        if (t<1 && active) frame=requestAnimationFrame(tick);
      }
      tick(started);
      dialog.scrollTop=0;
      next.focus({preventScroll:true});
      onSound?.();
    }

    next.addEventListener('click',()=>{
      const now=performance.now();
      if (!active || now<advanceAt) return;
      if (index===rows.length-1) {close(false);return;}
      ++index;
      advanceAt=now+180;
      present();
    });
    skip.addEventListener('click',()=>close(true));
    dialog.addEventListener('click',event=>event.stopPropagation());
    dialog.addEventListener('cancel',event=>{event.preventDefault();close(true);});
    dialog.addEventListener('keydown',event=>{
      event.stopPropagation();
      if (event.repeat && (event.key==='Enter'||event.key===' ')) {
        event.preventDefault();
      } else if (event.key==='Tab') {
        event.preventDefault();
        const controls=[skip,next];
        if (!learned.hidden && skillList.scrollHeight>skillList.clientHeight) {
          skillList.tabIndex=0;
          controls.unshift(skillList);
        } else {
          skillList.removeAttribute('tabindex');
        }
        const current=controls.indexOf(document.activeElement);
        const offset=event.shiftKey?-1:1;
        controls[(current+controls.length+offset)%controls.length].focus();
      }
    });
    dialog.addEventListener('close',()=>close(true));
    dialog.showModal();
    present();
    return Object.freeze({destroy});
  }

  return Object.freeze({mount});
})();
