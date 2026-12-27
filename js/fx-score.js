// Presentation score. A school, its damage, and the combat RNG are never read back from here.
window.BattleFXScore = (() => {
  'use strict';
  const elements = {ember:'fire', tide:'water', leaf:'leaf', stone:'earth', volt:'storm', dawn:'light', shade:'dark'};
  const contactTypes = new Set(['claw','bite','blunt','slash','thrust','tackle','arcane','special','wing','double',
    'heal','revive','shield','buff','weak','poison','paralysis','stun','freeze','sleep','confusion']);
  const motifs = {
    ember:'projectile', emberAll:'crown', tide:'projectile', tideAll:'undertow', leaf:'lance', leafAll:'fan',
    stone:'projectile', stoneAll:'eruption', volt:'lance', voltAll:'cage', dawn:'lance', dawnAll:'meteor',
    shade:'lance', shadeAll:'eclipse', eclipse:'eclipse', magma:'meteor', monsoon:'tempest', nova:'lens',
    nx_underflow:'undertow', nx_ice_seam:'cage', nx_stone_wedge:'spire', nx_thorn_bed:'root',
    nx_rubble_ring:'meteor', nx_fault_line:'eruption', nx_bell_arc:'tempest', nx_dawn_focus:'lens',
    nx_seed_sip:'root', nx_fire_ring:'eruption', fin_signature832:'spire', fin_signature833:'undertow',
    fin_signature826:'eruption', fin_signature840:'crown', fin_signature857:'lance', fin_signature834:'eclipse',
    signature823:'fan', fin_signature823:'fan', signature851:'meteor', fin_signature851:'lance',
    signature829:'eruption', signature789:'eruption', signature820:'lens', signature797:'eclipse',
    signature782:'meteor', fin_signature782:'lens', signature785:'fan', signature804:'lance'
  };

  function designMotif(id,a) {
    if(motifs[id]) return motifs[id];
    if(a.kind==='revive') return 'seed';
    if(a.kind==='heal') {
      if(a.cleanse) return 'cleanse';
      if(/穂|芽|樹|森/.test(a.name)) return 'seed';
      if(/鈴|歌|拍|唱|綿/.test(a.name)) return 'chorus';
      return a.all?'spring':'dew';
    }
    if(a.kind==='might') return a.all?'chorus':'pulse';
    if(a.kind==='shield'||a.kind==='guard') return a.all?'bastion':'ward';
    if(/檻|格子|封|鎖/.test(a.name)) return 'cage';
    if(/針|矢|槍|突|穿|刃|閃|鋏|抜刀/.test(a.name)) return 'lance';
    if(/砕|爆|震|割|断層|打ち返し|噴火/.test(a.name)) return 'eruption';
    if(/芽|根|樹|胞子/.test(a.name)) return 'root';
    if(/嵐|連雷|放電|雨/.test(a.name)) return 'tempest';
    if(/潮|渦|引き込|波/.test(a.name)) return 'undertow';
    if(/眼|瞳|鏡|照準|照破|巡光/.test(a.name)) return 'lens';
    if(/月|蝕|夜靄|宙喰/.test(a.name)) return 'eclipse';
    if(/落|星砕|急降下/.test(a.name)) return 'meteor';
    if(/冠|環|輪|戴冠/.test(a.name)) return 'crown';
    if(/扇|薙|翼|羽|刻み/.test(a.name)) return 'fan';
    if(/杭|晶|塔/.test(a.name)) return 'spire';
    return a.all?'field':'projectile';
  }
  function physicalMark(name) {
    if(/牙|噛|喰|捕食/.test(name)) return 'bite';
    if(/爪|刻み|鉤/.test(name)) return 'claw';
    if(/刃|一閃|斬|抜刀|裂|交差|薙|鋏/.test(name)) return 'slash';
    if(/衝角|穿|突き|槍|針|狙い/.test(name)) return 'thrust';
    if(/突進|駆け|踏み込|急降下|跳び/.test(name)) return 'tackle';
    return 'blunt';
  }
  function school(id,a,style) {
    if(id==='hit') return style;
    if(a.hits===2) return 'double';
    if(a.kind==='guard'||a.kind==='shield') return 'shield';
    if(a.kind==='might') return 'buff';
    if(a.kind==='revive'||a.kind==='heal') return a.kind;
    if(a.kind==='status') return a.effect;
    if(/氷|霜|雪羽/.test(a.name)||a.effect==='freeze') return 'ice';
    if(id==='leafAll'||(/風|旋葉/.test(a.name)&&a.el==='leaf')) return 'wind';
    if(a.el) return elements[a.el]||'neutral';
    if(id==='sweep') return 'slash';
    return a.kind==='physical'?physicalMark(a.name):'neutral';
  }

  const timing = {
    normal:     {tier:0, fps:14, frames:6,  contact:3, hold:0},
    basic:      {tier:1, fps:18, frames:8,  contact:4, hold:0},
    developed:  {tier:2, fps:20, frames:14, contact:7, hold:1},
    advanced:   {tier:2, fps:20, frames:17, contact:9, hold:1},
    signature:  {tier:3, fps:18, frames:20, contact:11,hold:1},
    ultimate:   {tier:3, fps:20, frames:25, contact:14,hold:2}
  };
  function strength(id,a) {
    if(id==='hit')return 'normal';
    if(id.startsWith('fin_') || ['eclipse','magma','monsoon','nova','renewal'].includes(id) ||
      (a.special&&a.mp>=23))return 'ultimate';
    if(id.startsWith('signature'))return 'signature';
    if(a.kind==='revive'||a.mp>=15)return 'advanced';
    if(a.special||a.all||a.mp>=8||a.power>=1.5)return 'developed';
    return 'basic';
  }
  function compose(id,a,normal,size) {
    const level=strength(id,a),meter=timing[level];
    const material=school(id,a,normal),motif=designMotif(id,a);
    let frameCount=meter.frames;
    if(id==='hit')frameCount+=Math.min(3,Math.max(0,size-1));
    if(a.hits===2)frameCount=Math.max(17,frameCount);
    const contact=a.hits===2?Math.round(frameCount*.30):id==='hit'?Math.round(frameCount*.47):meter.contact;
    const second=a.hits===2?Math.round(frameCount*.68):0;
    const hold=id==='hit'&&size>1?1:meter.hold;
    const variant=Array.from(id).reduce((sum,char)=>(sum*31+char.charCodeAt(0))>>>0,0);
    const elemental=elements[a.el]||'neutral';
    const sound=material==='blunt'&&/鉄|鎚|槌|鋏|金/.test(a.name)?'metal':material;
    return {id,name:a.name||id,kind:a.kind,action:a,all:!!a.all,size,style:material,
      group:elemental, tier:meter.tier, strength:level,material,motif,variant,sound,
      elementMaterial:/氷|霜/.test(a.name)||a.effect==='freeze'?'ice':elemental,
      mark:a.kind==='physical'&&!contactTypes.has(material)?physicalMark(a.name):null,
      channel:contactTypes.has(material)?'contact':'element',fps:meter.fps,frameCount,
      impact:contact/frameCount, followup:second?second/frameCount:undefined,hold,
      duration:Math.round(frameCount*1000/meter.fps)};
  }
  // Each impact has a held exposure. Event and audio clocks still advance in real time.
  function exposure(d,t) {
    const n=d.frameCount,k=Math.min(n-1,Math.floor(t*n));
    const strikes=[Math.round(d.impact*n)];
    if(d.followup)strikes.push(Math.round(d.followup*n));
    if(d.third)strikes.push(Math.round(d.third*n));
    let begin=0;
    for(const end of [...strikes,n]){
      if(k<end){
        const hold=begin?d.hold:0;
        const progress=Math.max(0,k-begin-hold)/Math.max(1,end-begin-hold);
        return (begin+(end-begin)*progress)/n;
      }
      begin=end;
    }
    return 1;
  }
  return Object.freeze({compose,exposure});
})();
