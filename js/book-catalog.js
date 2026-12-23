(function(root,make){
 if(typeof module==='object'&&module.exports)module.exports=make;
 else root.makeR46DungeonBooks=make;
})(globalThis,function(data){
'use strict';
const skills={},actions={},notes={},bands={};
const book=n=>'db46_'+String(n).padStart(2,'0'), move=n=>book(n)+'_end';
const names={hp:'HP',mp:'MP',atk:'攻撃力',def:'守備力',wis:'賢さ',spd:'素早さ'};
const ward={weak:'守備低下',paralysis:'麻痺',poison:'毒',stun:'ひるみ',freeze:'凍結'};
const stats=(key,amount)=>({key,amount,kind:'stat',label:names[key]+'＋'+amount});
const resist=key=>({id:'statusWard:'+key,kind:'status_resist',key,amount:.85,label:ward[key]+'への備え'});
const passive=(id,label)=>({id:'book46:'+id,kind:'book46',label});
const hit=(name,kind,mp,power,desc,more)=>({name,kind,mp,power,desc,expanded:true,...more});
const cond=(when,power)=>({conditional:{when,power}});
const early=[3,10,20,32,45,62,80,100],mid=[4,13,26,42,59,77,96,120,150],late=[5,15,28,44,62,84,107,134,165,200];
function tree(n,name,flavour,steps,items,last){
 const id=book(n),end=move(n);
 if(steps.length!==items.length+1)throw Error(id);
 notes[id]=flavour;actions[end]=last;bands[id]=steps.at(-1);
 const tiers=items.concat(end).map((entry,i)=>{
   const t=typeof entry==='string'?{kind:'action',id:entry}:{...entry};
   const points=steps[i];
   if(!t.id)t.id='boost:'+id+':'+points;
   return {...t,points,origin:'new'};
 });
 skills[id]={name,category:'探索の書',unique:false,hidden:false,max:steps.at(-1),legacyMax:0,tiers};
}
tree(1,'荷車の用心棒','商いは、無事に帰ってこそ。',early,
 ['shield',stats('def',4),'r7nmRiposte','r7nmBanner',passive('money','路銀の勘定　通常の野生戦の獲得G＋12％。重複不可。'),stats('hp',8),'nx_bellow_anchor'],
 hit('荷台返し','physical',14,1.3,'敵単体に岩の物理攻撃。自分に結界があると威力が上がり、与ダメージの15％を吸収する。',{el:'stone',drain:.15,...cond('actor:shield',1.86)}));
tree(2,'火守の夜番','消えかけた熾火ほど、手のひらに熱い。',early,
 ['r7nmCandle','r7nmLeaf',stats('wis',4),'r7nmDew',resist('freeze'),stats('mp',5),'nx_clean_thread'],
 hit('種火を分けて','heal',14,1.04,'味方単体の凍結を解き、HPを回復。残りHPが3分の1以下なら回復量が増す。',{partial:['freeze'],priority:16,...cond('target:hp<=1/3',1.94)}));
tree(3,'雨燕の教え','一羽が水面をかすめると、遅れて雷鳴が届く。',early,
 ['r7nmFin','paralyze',stats('spd',4),'r7nmBolt',resist('paralysis'),stats('atk',4),'nx_trail_step'],
 hit('雨つぶ返し','physical',16,.74,'敵単体に水の物理攻撃を2回。敵が麻痺中なら一撃ごとの威力が上がる。',{hits:2,el:'tide',...cond('target:paralysis',1.03)}));
tree(4,'旅の写本師','負けた日の頁にも、次の一手が残る。',mid,
 ['r7nmPebble','nx_march',stats('mp',5),'r7nmQuartz',resist('weak'),passive('study','旅の記録　通常の野生戦の獲得EXP＋10％。重複不可。'),stats('wis',6),'nx_moon_chase'],
 hit('朱筆の一線','magic',19,1.37,'敵単体に火の魔法攻撃。守備低下中なら威力が増す。守備を20％無視。',{el:'ember',pierce:.20,...cond('target:weak',2.01)}));
tree(5,'砕けた軍旗','旗竿は折れても、まだ足は動く。',mid,
 ['might','r7nmPounce',stats('atk',4),'nx_bellow_anchor',resist('stun'),stats('hp',10),'r7nmChime','nx_last_stand'],
 hit('残旗の突撃','physical',19,.97,'敵全体に無属性物理攻撃。自分のHPが半分以下なら威力が増す。',{all:true,...cond('actor:hp<=1/2',1.48)}));
tree(6,'月下の糸繰り','月を横切る細い糸。結び目はいつも二つ。',mid,
 ['r7nmShade','sap',stats('spd',5),'r7nmThorn',resist('poison'),'nx_night_screen',stats('wis',6),'nx_thorn_bed'],
 hit('二重結び','magic',19,1.41,'敵単体に影の魔法攻撃。守備低下・状態異常の合計が2種類以上なら威力が増す。与ダメージの20％を吸収。',{el:'shade',drain:.2,...cond('target:harmful>=2',2.18)}));
tree(7,'霜渡りの舟歌','薄氷が鳴るたびに、舟歌の声が一つ増える。',mid,
 ['r7nmFlake','freeze',stats('def',4),'nx_rill',resist('freeze'),'r7nmWings',stats('mp',6),'nx_ice_seam'],
 hit('氷の水鏡','magic',22,1.02,'敵全体に水の魔法攻撃。凍結中の相手には威力が上がる。強化は解除しない。',{all:true,el:'tide',...cond('target:freeze',1.61)}));
tree(8,'灯のない灯台','霧の向こうで、帰りを待つ人の声がした。',late,
 ['heal','r7nmBanner',stats('mp',6),'nx_still_breath','nx_ward_thread',resist('stun'),stats('wis',6),'r7nmWings','r7nmPulse'],
 hit('帰港の鐘','heal',30,.77,'味方全体の毒と麻痺を解き、HPを回復。結界に守られている味方は回復量が増す。',{partial:['poison','paralysis'],all:true,...cond('target:shield',1.19)}));
tree(9,'断崖の鐘撞き','鐘をひとつ。岩をふたつ。谷が三度、鳴り返す。',late,
 ['r7nmCrag','sap',stats('atk',6),'nx_notch',resist('weak'),'r7nmRiposte',stats('hp',10),'r7nmLandslip','r7nmBanner'],
 hit('岩壁三響','physical',27,.50,'敵単体に岩の物理攻撃を3回。自分に結界があると各打の威力が上がる。',{hits:3,el:'stone',...cond('actor:shield',.73)}));
tree(10,'白夜の星測り','眩しすぎる空から、星を一つだけ探し出す。',late,
 ['r7nmRay','r7nmSanctum',stats('wis',6),'r7nmDispel',resist('paralysis'),'nx_lens_sweep',stats('spd',6),'nx_dawn_focus','nx_break_pattern'],
 hit('極星を射る','magic',27,1.56,'敵単体の強化を解除して光の魔法攻撃。解除前に強化があれば威力が上がる。',{purge:true,el:'dawn',...cond('target:helpful>=1',2.12)}));
tree(11,'根の国の薬師','匙を返せば毒に、伏せれば薬になる。',late,
 ['r7nmBud','r7nmLeaf',stats('hp',8),'r7nmThorn','nx_clean_thread',resist('poison'),stats('atk',6),'nx_green_reap','r7nmRemedy'],
 hit('苦い実り','physical',25,1.52,'敵単体に葉の物理攻撃。毒状態なら威力が上がり、与ダメージの35％を吸収。',{el:'leaf',drainPoison35:true,...cond('target:poison',1.99)}));
tree(12,'トレジャーハンター','獲物を追うなら、まずその好物を知れ。',[3,11,21,32,44,56,78,100,150,200],
 [passive('cap1','勧誘率上限＋5ポイント'),passive('first','敵ごとに初回の満腹確率を半減'),'poison',stats('atk',8),stats('hp',8),passive('cap2','勧誘率上限＋5ポイント'),'nx_break_pattern',passive('meat','肉の効果＋20％'),passive('all','全ての肉の満腹確率を15％軽減')],
 hit('麻毒の一撃','physical',24,1.88,'命中時に敵単体の強化を解除してから無属性物理攻撃。麻痺と毒を基本30％ずつ独立判定。',{purge:true,book46Dual:true}));
function install(){
 for(const [store,rows] of [[data.SKILLS,skills],[data.ACTIONS,actions]]){
  if(!Object.isExtensible(store)||Object.keys(rows).some(k=>Object.hasOwn(store,k)))throw Error('R46 catalog conflict');
 }
 Object.assign(data.SKILLS,skills);Object.assign(data.ACTIONS,actions);
}
return {install,skills,actions,notes,bands};
});
