// Romaji -> kana conversion + typed-answer checking, inspired by
// WanaKana (WaniKani/WanaKana, MIT — see ATTRIBUTION.md). Original
// compact implementation: greedy longest-match Hepburn table, sokuon
// (double consonant -> っ), syllabic n, long-vowel mark for katakana.
// Engine-agnostic, no DOM.
const TABLE={
 a:'あ',i:'い',u:'う',e:'え',o:'お',
 ka:'か',ki:'き',ku:'く',ke:'け',ko:'こ',kya:'きゃ',kyu:'きゅ',kyo:'きょ',
 ga:'が',gi:'ぎ',gu:'ぐ',ge:'げ',go:'ご',gya:'ぎゃ',gyu:'ぎゅ',gyo:'ぎょ',
 sa:'さ',shi:'し',si:'し',su:'す',se:'せ',so:'そ',sha:'しゃ',shu:'しゅ',sho:'しょ',
 za:'ざ',ji:'じ',zi:'じ',zu:'ず',ze:'ぜ',zo:'ぞ',ja:'じゃ',ju:'じゅ',jo:'じょ',jya:'じゃ',jyu:'じゅ',jyo:'じょ',
 ta:'た',chi:'ち',ti:'ち',tsu:'つ',tu:'つ',te:'て',to:'と',cha:'ちゃ',chu:'ちゅ',cho:'ちょ',tya:'ちゃ',tyu:'ちゅ',tyo:'ちょ',
 da:'だ',di:'ぢ',du:'づ',de:'で',do:'ど',dya:'ぢゃ',dyu:'ぢゅ',dyo:'ぢょ',
 na:'な',ni:'に',nu:'ぬ',ne:'ね',no:'の',nya:'にゃ',nyu:'にゅ',nyo:'にょ',
 ha:'は',hi:'ひ',fu:'ふ',hu:'ふ',he:'へ',ho:'ほ',hya:'ひゃ',hyu:'ひゅ',hyo:'ひょ',
 ba:'ば',bi:'び',bu:'ぶ',be:'べ',bo:'ぼ',bya:'びゃ',byu:'びゅ',byo:'びょ',
 pa:'ぱ',pi:'ぴ',pu:'ぷ',pe:'ぺ',po:'ぽ',pya:'ぴゃ',pyu:'ぴゅ',pyo:'ぴょ',
 ma:'ま',mi:'み',mu:'む',me:'め',mo:'も',mya:'みゃ',myu:'みゅ',myo:'みょ',
 ya:'や',yu:'ゆ',yo:'よ',ra:'ら',ri:'り',ru:'る',re:'れ',ro:'ろ',
 rya:'りゃ',ryu:'りゅ',ryo:'りょ',wa:'わ',wi:'ゐ',we:'ゑ',wo:'を',n:'ん',nn:'ん',
 fa:'ふぁ',fi:'ふぃ',fe:'ふぇ',fo:'ふぉ',va:'ゔぁ',vi:'ゔぃ',vu:'ゔ',ve:'ゔぇ',vo:'ゔぉ',
 xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',xtsu:'っ',xtu:'っ',
};
const isKanaChar=c=>/[\u3040-\u30ff]/.test(c);
export function toKana(input,{katakana=false}={}){
  let s=String(input??'').toLowerCase(), out='', i=0;
  while(i<s.length){
    const c=s[i];
    if(isKanaChar(c)||/\s/.test(c)){ out+=c; i++; continue; }
    if(c==='-'){ out+='ー'; i++; continue; }
    // sokuon: doubled consonant (not n) or t before ch
    if(/[bcdfghjkmpqrstvwz]/.test(c)&&s[i+1]===c&&c!=='n'){ out+='っ'; i++; continue; }
    if(c==='t'&&s.startsWith('ch',i+1)){ out+='っ'; i++; continue; }
    // syllabic n before consonant / end / apostrophe
    if(c==='n'&&!/^[aiueoy]/.test(s.slice(i+1,i+2))){ out+='ん'; i+=(s[i+1]==="'")?2:1; continue; }
    let matched=false;
    for(let len=Math.min(4,s.length-i);len>=1;len--){
      const k=s.slice(i,i+len);
      if(TABLE[k]){ out+=TABLE[k]; i+=len; matched=true; break; }
    }
    if(!matched){ out+=c; i++; }
  }
  if(katakana) out=out.replace(/[\u3041-\u3096]/g,
    ch=>String.fromCharCode(ch.charCodeAt(0)+0x60));
  return out;
}
export const isKana=s=>/^[\u3040-\u30ff\s]+$/.test(String(s??'').trim())&&String(s).trim().length>0;
// Katakana -> hiragana, strip punctuation/spaces for comparison.
export function normalizeKana(s){
  return String(s??'')
    .replace(/[\u30a1-\u30f6]/g,ch=>String.fromCharCode(ch.charCodeAt(0)-0x60))
    .replace(/[。、！？!?・…\s]/g,'');
}
// Reading overrides for kanji compounds used in tavern dialogue, so a
// typed kana answer can match a kanji-written correct reply. Longest
// match wins; single-kanji map below covers the rest of the phrase set.
const COMPOUNDS={'明日':'あした','大丈夫':'だいじょうぶ','日本語':'にほんご',
 'お母さん':'おかあさん','美味しい':'おいしい','上手':'じょうず','一緒に':'いっしょに',
 '何と言いますか':'なんといいますか','何か':'なにか','趣味':'しゅみ','素敵':'すてき',
 '勉強':'べんきょう','頑張':'がんば','乾杯':'かんぱい','十分':'じゅうぶん',
 '天気':'てんき','元気':'げんき','邪魔':'じゃま','洗い物':'あらいもの',
 'お手伝い':'おてつだい','お荷物':'おにもつ','作り方':'つくりかた','お腹':'おなか',
 '可愛い':'かわいい','綺麗':'きれい','好き':'すき','私':'わたし','昔':'むかし'};
const KANJI_READING={'会':'あ','楽':'たの','手':'て','大':'だい','無':'む','理':'り',
 '行':'い','邪':'じゃ','魔':'ま','作':'つく','方':'かた','教':'おし','少':'すこ',
 '腹':'はら','洗':'あら','物':'もの','何':'なに','荷':'に','持':'も','座':'すわ',
 '母':'かあ','元':'げん','気':'き','日':'ひ','言':'い','見':'み','水':'みず',
 '飲':'の','寝':'ね','駅':'えき','近':'ちか','町':'まち','撮':'と','話':'はなし',
 '聞':'き','来':'く','美':'おい','味':'あじ','十':'じゅう','分':'ぶん','天':'てん',
 '左':'ひだり','右':'みぎ','上':'うえ','下':'した','猫':'ねこ','魚':'さかな',
 '酒':'さけ','店':'みせ','肉':'にく','飯':'めし','金':'かね','地':'ち'};
export function phraseToKana(text){
  let s=String(text??''), out='', i=0;
  const keys=Object.keys(COMPOUNDS).sort((a,b)=>b.length-a.length);
  while(i<s.length){
    const hit=keys.find(k=>s.startsWith(k,i));
    if(hit){ out+=COMPOUNDS[hit]; i+=hit.length; continue; }
    out+=KANJI_READING[s[i]]||s[i]; i++;
  }
  return out;
}
// Check a typed reply (romaji or kana or kanji) against the correct
// reply and the wrong-register reply. Returns 'good' | 'bonk' | 'wrong'.
export function checkTypedAnswer(typed,correct,bonk=null){
  const t=normalizeKana(toKana(String(typed??'').trim()));
  if(!t) return 'wrong';
  const forms=s=>[normalizeKana(s),normalizeKana(phraseToKana(s))];
  if(forms(correct).includes(t)) return 'good';
  if(bonk&&forms(bonk).includes(t)) return 'bonk';
  return 'wrong';
}
