(function(root,make){
 if(typeof module==='object'&&module.exports)module.exports=make;
 else root.makeR46Bookshop=make;
})(globalThis,function(data,rules){
'use strict';
const id='town46_hunter',upper='db46_12';
const warning='同じ系統の勧誘効果は何体いても1体分。別系統とは併用できます。';
const stock=[];
function add(wins,gold,ids){for(const key of ids.split(' '))stock.push(Object.freeze({id:key,wins,gold}));}
add(0,1000,'ember tide leaf stone volt dawn');
add(1,1500,'fang aid');
add(1,3000,id);
add(2,1500,'bulwark grit');
add(3,2000,'rhythm mind');
add(4,2500,'venom ruse');
add(5,3000,'r7s01 r7s02');
add(6,3000,'r7s03 r7s04 r7s05 r7s06');
stock.push(Object.freeze({id:'shade',gold:1000,surface:true}));
Object.freeze(stock);
const t=(points,key,label)=>({points,id:'town46:'+key,label,kind:'book46',origin:'new'});
const a=(points,id)=>({points,id,kind:'action',origin:'new'});
const s=(points,key,label)=>({points,id:'boost:'+id+':'+points,kind:'stat',key,amount:4,label,origin:'new'});
const skill={name:'魔物ハンター',category:'勧誘',unique:false,hidden:false,max:100,legacyMax:0,tiers:[
 t(3,'cap','勧誘率上限＋5ポイント'),a(11,'claw'),
 t(21,'first','相手ごとに最初の肉だけ満腹確率を半減'),
 s(34,'hp','HP＋4'),a(55,'sweep'),s(76,'atk','攻撃力＋4'),t(100,'meat','肉の効果＋10％')
]};
function install(){
 if(Object.hasOwn(data.SKILLS,id))throw Error('R46 town skill collision');
 data.SKILLS[id]=skill;
}
function items(story,complete){
 const wins=story.arenaWins??0;
 return stock.filter(row=>row.surface?complete(story)===true:wins>=row.wins);
}
function snapshot(party){
 let lowerSP=0,upperSP=0;
 for(const m of party)if(m.hp>0)for(const row of m.skills){
   if(row.id===id)lowerSP=Math.max(lowerSP,row.points);
   if(row.id===upper)upperSP=Math.max(upperSP,row.points);
 }
 return {lowerSP,upperSP};
}
function odds(saved){
 return rules.huntRules(saved?.lowerSP??0,saved?.upperSP??0);
}
function throwFactors(saved,priorFeed,baseChance,meatValue){
 const x=odds(saved);
 return {cap:x.cap,increment:meatValue*x.meat,chance:baseChance*(priorFeed>0?x.later:x.first)};
}
const allowed=new Set([...stock.map(x=>x.id),...rules.all]);
function learnPlan(m,key,capacity){
 if(!m||!Number.isSafeInteger(capacity)||capacity<1||!allowed.has(key)||!Object.hasOwn(data.SKILLS,key))return null;
 if([...m.skills,...(m.reserveSkills??[])].some(s=>s.id===key))return null;
 return {field:m.skills.length<capacity?'skills':'reserveSkills',row:{id:key,points:0}};
}
return Object.freeze({stock,id,upper,warning,install,items,snapshot,odds,throwFactors,learnPlan});
});
