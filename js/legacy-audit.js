// Called only for the explicit, unprotected JSON import. Never rerun on a
// vault read, a protected archive, or a recovery point. No changes to data.
window.LegacyAudit=(()=>{
  'use strict';
  const labels=Object.freeze({
    funds:'所持金', medals:'メダル', receipts:'報酬の受取履歴', gear:'限定装備',
    progress:'冒険の進行', collection:'図鑑報酬', joining:'加入経路', growth:'レベルと経験値',
    stats:'能力値', lineage:'親子の記録', bonus:'配合の＋値', transfer:'配合時の継承内容',
    skill:'SPの合計', common:'従来の確認項目'
  });
  // The history contains a bounded set of category IDs, never arbitrary
  // strings from a file, stat snapshots or a new copy of the campaign.
  function read(a){
    if(a?.v!==1 || !Array.isArray(a.codes) || a.codes.length>Object.keys(labels).length ||
       !a.codes.every(code=>typeof code==='string' && Object.hasOwn(labels,code)) ||
       new Set(a.codes).size!==a.codes.length || a.result!==(a.codes.length?'review':'clear'))return null;
    return {v:1,result:a.result,codes:[...a.codes]};
  }
  const description=a=>a.codes.length?'要確認　'+a.codes.map(id=>labels[id]).join('・'):'検査範囲で矛盾なし';
  // A matching root can be re-imported. Never erase an earlier warning.
  function combine(prior,check){
    const a=read(check);
    if(!a)return prior;
    if(!prior?.codes.length)return a;
    return {v:1,result:'review',codes:[...new Set([...prior.codes,...a.codes])]};
  }
  const fmt=n=>n.toLocaleString('ja-JP');
  // Supplemental evidence only. Old records may have no quote, or may use
  // another version of the workshop. Neither absence nor a mismatch is proof.
  function quote(row){
    const request=row?.skillTransfer?.request;
    if(typeof request!=='string')return null;
    try{
      const args=JSON.parse(request);
      if(!Array.isArray(args)||typeof args[8]!=='string')return null;
      const q=JSON.parse(args[8]);
      // Early quotes have no party snapshot and only store each parent's
      // identifier and SP. The quote shape changed separately from the skill version.
      if(Array.isArray(q) && q.length===9 && Array.isArray(q[5]) &&
         q[5].length===2 && q[5].every(p=>Array.isArray(p) && p.length===2)){
        q[5]=q[5].map(p=>[p[0]]);
        q.splice(5,0,null);
      }
      if(Array.isArray(q) && q.length>=10 && Array.isArray(q[2]) && q[2].length===6 &&
        Array.isArray(q[6]) && q[6].length===2 && q[6].every(Array.isArray) &&
        Array.isArray(q[7]) && q[7].every(r=>Array.isArray(r) && Number.isSafeInteger(r[1]) && r[1]>=0) &&
        Number.isSafeInteger(q[8]) && q[8]>=0)return q;
    }catch{}
    return null;
  }
  // Compare the normalized playable state. Slot metadata, timers and the
  // archive wrapper do not participate. Ignore only the top-level story
  // balance in the special comparison, never other amounts or array order.
  function sameAdventure(a,b,ignoreGold=false){
    const state=({version,world,story,mine,battle})=>({
      version,world,story:ignoreGold?{...story,gold:0}:story,mine:mine??null,battle:battle??null
    });
    const left=state(a),right=state(b);
    if(JSON.stringify(left)===JSON.stringify(right))return true;
    const byKey=(_,v)=>v && typeof v==='object' && !Array.isArray(v)?
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v;
    return JSON.stringify(left,byKey)===JSON.stringify(right,byKey);
  }
  // The two normalized campaigns inside the submitted JSON are also
  // comparable with each other, independently of any device or history.
  // A mismatch is a property of the pair. Never infer which slot was edited.
  function conflictingBalances({campaign:auto,manualCampaign}){
    const manual=manualCampaign?.data;
    if(!auto || !manual || auto.story.gold===manual.story.gold)return null;
    if(!sameAdventure(auto,manual,true))return null;
    return {auto:auto.story.gold,manual:manual.story.gold};
  }
  function inspect(value,raw,clock,issues,prior=null){
    const s=value.story, findings=new Map();
    function add(code,message,block=false){
      const before=findings.get(code);
      if(!before || (block && !before.block))findings.set(code,{code,message,block});
    }
    if(BattleData.Signatures.companionData(value))
      add('transfer','旧JSONの書き出し終了後に追加された固有データが含まれています。',true);
    // Import policy for plain JSON only. A missing device slot is not a
    // zero balance. The existing high-balance threshold also applies on
    // a fresh device. Neither decision is a claim about player intent.
    const hours=clock && !clock.legacyTime && clock.playMs>0?Math.ceil(clock.playMs/3600000):null;
    const clears=s.dungeonClears??[];
    const goldHint=hours===null?5000000:500000+hours*150000+clears.length*50000+s.arenaWins*50000;
    if(prior && prior.story.gold!==s.gold && sameAdventure(prior,value,true))
      add('funds','端末の同じ枠と所持金だけが異なります。端末 '+fmt(prior.story.gold)+' G → ファイル '+fmt(s.gold)+' G',true);
    else if(s.gold>=Math.min(9000000,goldHint))
      add('funds','所持金が旧JSONの取り込み基準に達しています（'+fmt(s.gold)+' G）。',true);
    const w=s.streak;
    if(w){
      const first=StreakRewards.records(s).reduce((n,r)=>n+(r.achieved?r.medals:0),0);
      const estimate=w.serial*Streak.medals(w.best)+first;
      const other=hours===null?1000:Math.max(250,50*hours);
      if(w.medals>estimate+other || w.medals>=100000)
        add('medals','メダルが非常に多く、勝ち抜き以外の獲得数を確認できません（'+fmt(w.medals)+'枚）。');
      if((w.best>0 && !w.serial) || Object.keys(w.purchased).length>w.transactions)
        add('receipts','勝ち抜きの最高記録や交換履歴と回数が合いません。');
    }
    for(const [item,received] of [['slayer',w?.first[50]?.slayer],['champion',w?.first[80]?.champion],
          ['omniscient',w?.first[100]?.omniscient],['nebula',w?.purchased.nebula]]){
      if(s.weapons[item] && (s.weapons[item]>1 || !received))
        add('gear','限定装備の数と受取記録が合いません。');
    }
    const owned=Observation.progress(s).owned;
    if((s.observationClaims??[]).some(step=>step>owned))
      add('collection','図鑑の登録数に対して受取済みの報酬が先に進んでいます。');
    if((raw.dungeonClears??[]).some(id=>!clears.includes(id)) ||
       ['surfaceCleared','reverseStarted','reverseCleared','royalWon'].some(key=>raw[key]===true && !s[key]) ||
       ['surface','reverse'].some(id=>raw.endingViews?.[id]>0 && !s.endingViews?.[id]))
      add('progress','踏破・解放の記録の一部を現在の進行条件で復元できません。');
    const living=new Set(s.roster.map(m=>m.uid));
    const children=new Map(s.breedingHistory.map(r=>[r.child.uid,r]));
    const used=new Map(),identities=new Map();
    function link(id,parents){
      if(parents.length!==2 || parents[0]===parents[1] || parents.some(p=>p>=id)){
        add('lineage','親が重複しているか、親子の番号が成立しません。',true);
        return;
      }
      for(const p of parents){
        if(used.has(p) && used.get(p)!==id)add('lineage','同じ親が別の配合にも使われています。',true);
        if(living.has(p))add('lineage','配合に使われた親が仲間にも残っています。',true);
        used.set(p,id);
      }
    }
    function identity(mon){
      const prior=identities.get(mon.uid);
      if(prior && prior.species!==mon.species)add('lineage','同じ個体番号に異なる種族が記録されています。',true);
      if(prior && prior.plus!==mon.plus)add('bonus','同じ個体の＋値が配合記録と一致しません。',true);
      identities.set(mon.uid,mon);
    }
    const original=raw.breedingHistory;
    if(original!=null && (!Array.isArray(original) || original.length!==children.size)){
      add('lineage','読み込み時に復元できない配合履歴があります。');
      // Normalization can drop a repeated parent or a cyclic edge. Check
      // explicit identifiers before such a row disappears from consideration.
      if(Array.isArray(original))for(const r of original){
        if(Number.isSafeInteger(r?.child?.uid) && r.child.uid>0 && Array.isArray(r.parents) &&
           r.parents.length===2 && r.parents.every(p=>Number.isSafeInteger(p?.uid) && p.uid>0))
          link(r.child.uid,r.parents.map(p=>p.uid));
      }
    }
    for(const row of s.breedingHistory){
      const {child,parents}=row;
      link(child.uid,parents.map(p=>p.uid));
      identity(child);parents.forEach(identity);
      const change=child.plus-Math.max(...parents.map(p=>p.plus));
      if(change<1 || change>6)add('bonus','親から子への＋値の増え方を確認できません。');
    }
    const origins=['audience','scout','lighthouse','egg','observation','streak'];
    const guests=new Set();
    if(w?.first[70]?.guest1)guests.add(1102);
    if(w?.first[100]?.guest2)guests.add(1103);
    const rules=Breeding.SP_RULES, carry=rules.freeCap+rules.unselectedCap;
    for(const m of s.roster){
      const row=children.get(m.uid),bred=m.origin==='breed'||m.parents.length>0||!!row;
      const who='仲間 No.'+m.uid+'　';
      identity(m);
      if(m.parents.length)link(m.uid,m.parents);
      if(row && m.parents.length && row.parents.some(p=>!m.parents.includes(p.uid)))
        add('lineage',who+'親の番号が配合履歴と一致しません。',true);
      else if(row && m.parents.length && row.parents[0].uid!==m.parents[0])
        add('lineage',who+'親の順番が配合履歴と異なります。');
      // Recruitment creates a +0 companion. Breeding always creates a
      // new individual with origin 'breed', even if it keeps the species.
      if(m.origin==='scout' && m.plus>0)
        add('joining',who+'スカウトで加入した仲間に＋'+fmt(m.plus)+'が付いています。',true);
      else if((bred && (m.origin!=='breed'||m.parents.length!==2 || !m.birth || !m.plus)) ||
         (!bred && (m.plus || m.birth || (m.origin!=null&&!origins.includes(m.origin)))) ||
         (m.origin==='streak' && !guests.delete(m.species)) ||
         (m.origin==='observation' && !s.observationClaims?.length))
        add('joining',who+'加入経路と配合・報酬の記録が合いません。');
      if(m.lv>=Companions.levelCap(m)?m.xp!==0:m.xp>=Companions.xpRequired(m))
        add('growth',who+'レベルに対して経験値が多すぎます。');
      if(m.seedStats?.some(n=>n===1 || n>=5000) || m.birth?.some(n=>n>=10000))
        add('stats',who+'種や配合で引き継いだ能力値を確認できません。');
      const q=quote(row);
      if(row?.skillTransfer?.request && !q)add('transfer',who+'配合時の詳しい記録を確認できません。');
      if(q && (q[0]!==m.species || q[1]!==m.plus || q[2].some((x,i)=>x!==m.birth?.[i]) ||
           q[6].some(([id,species,lv,plus],i)=>{
             const p=row.parents[i];
             return id!==p.uid || (q[5]!==null && (species!==p.species || lv!==p.lv || plus!==p.plus));
           })))add('transfer',who+'配合時の記録と親・子の情報が合いません。');
      const trees=[...m.skills,...(m.reserveSkills??[])];
      const allocated=trees.reduce((n,r)=>n+r.points,0);
      const growth=Companions.cumulativeSP(m);
      // Allow even a fully inherited set of trees and both carry caps.
      // Minor differences and old SP migrations trigger review only.
      const ceiling=growth+carry+trees.reduce((n,r)=>n+BattleData.SKILLS[r.id].max,0);
      const total=m.sp+allocated;
      const expected=q?growth-rules.initial+q[8]+q[7].reduce((n,r)=>n+r[1],0):
        !bred && origins.includes(m.origin)?growth+(m.origin==='audience'?7:3):null;
      if(total>ceiling || m.sp>growth+carry || (expected!==null && total!==expected))
        add('skill',who+'未使用 '+fmt(m.sp)+' SP と割り振り済み '+fmt(allocated)+' SP の合計が成長・継承記録と合いません。',total>ceiling);
    }
    const other=issues.filter(msg=>!findings.has('skill') || msg!=='現在の成長・継承分を超える未使用SP');
    if(other.length)add('common',other.join('、'));
    const reasons=[...findings.values()].sort((a,b)=>Number(b.block)-Number(a.block));
    const result=reasons.some(x=>x.block)?'block':reasons.length?'review':'clear';
    return {result,reasons,audit:result==='block'?null:{v:1,result,codes:reasons.map(x=>x.code)}};
  }
  return Object.freeze({inspect,read,description,combine,sameAdventure,conflictingBalances});
})();
