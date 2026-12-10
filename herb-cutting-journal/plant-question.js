import {topics, sources, rootingEstimates, seedReferences} from './plant-knowledge.js?v=20261210-followup-fixes';

const variations = [
  [/阡插|芊插|仟插|(?<![水土])插枝|枝條繁殖/g,'扦插'],
  [/浸水|泡水|水培|(?<![水土扦])插水/g,'水插'],
  [/換新水|換一次水|更換水/g,'換水'],
  [/水(?:要多久|多久要?)換/g,'多久換水'],
  [/淋水|澆灌|灌溉|浇水|(?:多久|幾天)澆一次水?|要不要澆(?=嗎?$)|要澆(?=嗎$)/g,'澆水'],
  [/禮拜|礼拜/g,'星期'],
  [/淘米水|洗米的水/g,'洗米水'],
  [/蔫了|蔫掉|垂了|垂垂/g,'下垂'],
  [/黄叶|葉(?:片|子)?(?:開始|有點)?變?黃/g,'黃葉'],
  [/生根|長(?:出)?小根|長出根|根(?:會)?長出來|冒出根/g,'發根']
];

function clean(input) {
  return input.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
}

function normalize(input) {
  let text=clean(input);
  for (const [variant, standard] of variations) text=text.replace(variant,standard);
  return text;
}

function ngrams(text) {
  const characters=Array.from(text);
  const terms=new Set();
  for(let i=0;i+1<characters.length;i++) {
    terms.add(characters.slice(i,i+2).join(''));
    if(i+2<characters.length) terms.add(characters.slice(i,i+3).join(''));
  }
  return terms;
}

const corpus=topics.map(topic=>({
  topic,
  cues:[...new Set(topic.cues.map(normalize))],
  examples:[topic.title,...topic.examples].map(text=>ngrams(normalize(text)))
}));
const shortTopics=new Map(corpus.flatMap(({topic,cues}) =>
  [...cues,...(topic.shortQueries??[]).map(normalize)].map(cue=>[cue,topic])
));
const combinedTopics=topics.filter(topic=>topic.match);
const topicsById=new Map(topics.map(topic=>[topic.id,topic]));
const backgroundCues=new Set(['扦插','土插','水插','枝條','枝節','插穗','種子','發芽','花盆','長根','發根']);
const ambiguousCues=new Set([
  '換水','水位','水變混濁','水變濁','水混濁','水都變濁',
  '倒下','沒精神','放哪裡','還濕','變黃','泛黃','發黃','黃了','小蟲','有蟲','白點','下垂','發芽'
]);
const plantContext = /植物|葉|枝|莖|根|芽|種子|幼苗|土|盆栽|扦插|水插|薄荷|艾草|萬壽菊/;

// Weight shared character sequences by how few topics use them.
const weights=new Map();
for(const entry of corpus) {
  for(const term of new Set(entry.examples.flatMap(example=>Array.from(example)))) {
    weights.set(term,(weights.get(term)??0)+1);
  }
}
for(const [term,count] of weights) weights.set(term,1+Math.log((corpus.length+1)/(count+1)));
const termWeight=term=>weights.get(term)??(1+Math.log(corpus.length+1));
const length=terms=>Math.sqrt(Array.from(terms).reduce((sum,term)=>sum+termWeight(term)**2,0));
for(const entry of corpus) entry.examples=entry.examples.map(terms=>({terms,length:length(terms)}));

function rank(text) {
  const question=ngrams(text);
  const questionLength=length(question);
  const mentionsPlant=plantContext.test(text);
  return corpus.map(entry=>{
    const clues=entry.cues.filter(cue=>text.includes(cue) && (mentionsPlant || !ambiguousCues.has(cue)));
    const similarity=questionLength ? Math.max(...entry.examples.map(example=>{
      let overlap=0;
      for(const term of question) if(example.terms.has(term)) overlap+=termWeight(term)**2;
      return overlap/(questionLength*example.length);
    })) : 0;
    const clueScore=Math.min(.48,clues.reduce((score,clue)=>score+.13+.025*Math.min(5,Array.from(clue).length),0));
    const hasFocus=clues.some(cue=>!backgroundCues.has(cue));
    return {topic:entry.topic,score:similarity+clueScore,clues,similarity,hasFocus};
  }).sort((a,b)=>b.score-a.score);
}

const chemicals = /農藥|除草劑|殺蟲劑|漂白水|消毒水|殺蟲藥/;
const eating = /可(?:不可以|以)吃|能(?:不能)?吃|誤食|中毒|可(?:不可以|以)泡茶/;
const aquarium = /魚缸|魚池|水族箱|水族缸|蝦缸|養魚|金魚|鬥魚/;
const plantCare = /澆|水插|土插|扦插|盆栽|植物|香草|薄荷|艾草|萬壽菊/;
const shortFollowup = /^(那|所以|接下來|(?:還要|要)?等(?:多久|幾天|幾週)|多久|幾天|什麼時候|怎麼知道|然後|還沒|它|這盆|這株|這樣)/;
const journalPlant = /^(?:我的|這盆|這株)?(?:薄荷|艾草|芳香萬壽菊|萬壽菊)的?/;
const plantName = /芳香萬壽菊|萬壽菊|薄荷|蘄艾|艾草/g;
const waterMethod = /水插|插在水|插進水|放在水|放進水/;
const soilMethod = /土插|插在土|插進土|插(?:在|進)培養土|培養土扦插/;
const rootWords = /發根|長根|有根|看到根|冒根/;
const rootBackground=new Set(['mint','mugwort','marigold','cuttings','water-rooting','roots']);
const elapsedTime = /[\d一二兩三四五六七八九十幾半]+(?:個)?(?:天|日|週|周|星期|月)/;
const stillWaiting = /還沒|仍沒|都沒|沒有呢|還看不到|一直沒|等不到|還是不/;
const contextSwitch = /^(?:那麼?)?(?:如果|要是)?(?:是|改成|換成)?(?:(?:薄荷|艾草|芳香萬壽菊|萬壽菊|蘄艾)的?)?(?:水插|土插)?(?:呢|嗎)?$/;
const trueLeavesPresent = /(?:有了?|長出|長了|冒出)(?:[\d一二兩三四五六七八九十幾]+(?:片|對|組))?真葉|真葉(?:已經?|都|也)?(?:長出來|長出|長了|有)/;
const trueLeavesPending = /(?:沒|未)(?:有|長出|長|看到)?(?:[\d一二兩三四五六七八九十幾]+(?:片|對|組))?真葉/;
const regularWatering = /(?:每天|天天)(?:都|要|都要)?(?:澆水|換水|施肥)|(?:要不要|需不需要|是否|要|需要)(?:天天|每天)/;

function questionIntent(text) {
  if (/怎(?:麼|樣)知道|如何知道|怎麼判斷|如何判斷|怎麼確認|怎麼看出/.test(text)) return 'check';
  if (/多少|多(?:深|高|長(?!時間))|幾(?:片|公分|毫升|cc|匙|節|杯)|用量|水位|水深/.test(text)) return 'amount';
  if (regularWatering.test(text) || /多久|多長時間|多快|幾(?:天|日|週|周|個?星期|個?月|小時|次)|什麼時候|何時|隔多久|間隔|頻率/.test(text)) return 'time';
  if (/為什麼|為何|怎麼會|怎麼突然|怎麼(?:變黃|變黑|黃葉)|什麼原因|原因|是不是缺/.test(text)) return 'cause';
  if (/怎麼辦|怎辦|怎麼救|怎麼處理|如何處理/.test(text)) return 'action';
  if (/可以|能不能|可不可以|要不要|需要|一定要|還要|能曬|要曬嗎|可以嗎/.test(text)) return 'decision';
  return '';
}

function questionDetails(text, raw) {
  const names=[...new Set((text.match(plantName)??[]).map(name=>({萬壽菊:'芳香萬壽菊',蘄艾:'艾草'}[name]??name)))];
  const plant=names.length===1 ? names[0] : '';
  const water=waterMethod.test(text);
  const soil=soilMethod.test(text);
  const method=water && soil ? 'both' : water ? 'water' : soil ? 'soil' : '';
  const stage=/已經長根|長根後|已長根|長好根|長根了|發根了|根已經長|換盆後|已經換盆|穩定生長/.test(text)
    ? 'rooted'
    : method || /扦插|還沒長根|未發根|插穗|剛插/.test(text)
      ? 'cutting'
      : trueLeavesPresent.test(text) && !trueLeavesPending.test(text) ? 'true-leaves'
        : /剛(?:發芽|冒芽|出芽)|幼苗|子葉|真葉/.test(text) ? 'seedling' : '';
  return {plant,method,stage,intent:questionIntent(raw)||questionIntent(text)};
}

function rootReply(text, context) {
  const {plant,method,intent}=context;
  const subject=(plant||'枝條')+(method==='water'?'水插':method==='soil'?'土插':'');
  const observeWater='從容器外看枝節附近有沒有新長出的細根。把看到根的日期記在日記裡。';
  const observeSoil='先別拔枝條。每天比一比葉子和新芽的樣子，等老師一起確認有沒有根。';
  const cream=method==='water' ? observeWater : method==='soil' ? observeSoil : '水插時看看枝節附近有沒有小根。土插先別拔枝條，記下葉子和新芽的變化。';
  if (stillWaiting.test(text) && (rootWords.test(text) || elapsedTime.test(text) || context.followup)) {
    const waterCheck='先看枝節有沒有碰到清水，再看枝條是不是還硬挺。水變混濁就換水。';
    const soilCheck='先摸摸介質，讓它保持微濕，再看看盆底有沒有積水。枝條先留在介質裡。';
    return {
      mimi:subject+'還沒看到根，可以先檢查照顧條件。'+(method==='water'?waterCheck:method==='soil'?soilCheck:'水插就看枝節有沒有碰到清水，土插就摸摸介質是否微濕。')+'如果枝條變黑、變軟或有臭味，拍照請老師看看。',
      cream,
      suggestion:'怎麼知道枝條已經長根了？'
    };
  }
  if (/新芽|新葉|長出葉/.test(text) && /有根|長根|發根/.test(text)) return {
    mimi:'新芽或新葉可以當成觀察線索。水插時，可以從外面找枝節旁新長出的細根，再記下發根日期。土插先別拔枝條，可以等老師一起確認。',
    cream,
    suggestion:'怎麼知道枝條已經長根了？'
  };
  if (intent==='check') return {
    mimi:method==='water'
      ? '從容器外看下方枝節附近，有沒有長出白色或淺色的細根。'
      : method==='soil'
        ? '土插的根藏在介質裡，先別拔起枝條。新芽和挺立的葉子是觀察線索，可以等老師一起確認有沒有長根。'
        : '水插可以從外面看枝節附近有沒有細根。土插先別拔起枝條，可以觀察新芽，再請老師一起確認。',
    cream,
    suggestion:method==='soil'?'土插多久澆一次水？':'水插的根要多長才可以換盆？'
  };
  if (intent==='action' && /(?:發根|長根|有根)了/.test(text)) return {
    mimi:method==='water'
      ? '水插看到小根後，先讓根繼續留在清水裡。等根長得更明顯，再請老師一起看看能不能換到土盆。'
      : method==='soil'
        ? '土插已確認有根時，可以讓枝條留在原盆繼續生長。土變乾再補水，等生長穩定後再考慮換盆。'
        : '水插看到小根後，先讓根留在清水裡，等根長得更明顯再考慮換盆。土插已確認有根時，可以讓枝條留在原盆繼續生長。',
    cream,
    suggestion:method==='soil'?'土插多久澆一次水？':'水插的根要多長才可以換盆？'
  };
  if (intent!=='time') return;
  const estimates=rootingEstimates[plant];
  const estimate=estimates?.[method]??estimates?.general??(method==='water'
    ? {mimi:'水插可以先在第 1～2 週拍照比較，看看水裡的枝節有沒有長出小根。時間會隨植物種類和溫度改變。',sources:['rooting']}
    : {mimi:'常見草本香草可以先抓約 2～3 週觀察根系。農業部的資料中，草本香草在土插後約 15～21 天根系較完整，天氣和植物種類都會影響時間。',sources:['cuttings']});
  return {...estimate,cream,suggestion:'怎麼知道枝條已經長根了？'};
}

function result(topic, text, context) {
  const {intent,plant,followup}=context;
  const seed=seedReferences[plant];
  const variant=topic.id==='roots' ? rootReply(text,context)
    : topic.id==='seed' && intent==='time' ? seed?.time??{mimi:topic.next}
    : topic.id==='seed' && intent==='amount' && /埋|深|蓋|覆|幾公分/.test(text) ? seed?.depth??topic.replies.amount
    : topic.stageReplies?.[context.stage]??topic.replies?.[intent];
  const detail=variant?.when && !variant.when(context,text) ? undefined : variant;
  const opening=detail?.mimi??(followup?topic.next:topic.mimi);
  const productNote=topic.productNote && text.includes('發芽藥') ? topic.productNote : '';
  return {
    id:topic.id,
    mimi:(typeof opening==='function' ? opening(context,text) : opening)+productNote,
    cream:detail?.cream??topic.cream,
    suggestion:detail?.suggestion??topic.suggestion,
    sources:(detail?.sources??topic.sources).map(key=>sources[key]),
    context
  };
}

function matchTopic(text, details) {
  const combined=combinedTopics.find(topic=>topic.match(text));
  if (combined) return combined;
  const shortText=text.replace(/^(?:那麼|那|請問)/,'').replace(/(?:怎麼辦|怎辦)$/,'').replace(/[了嗎呢吧啊呀]$/,'');
  const direct=shortTopics.get(text)??shortTopics.get(shortText)??shortTopics.get(shortText.replace(journalPlant,''));
  if (direct) return direct;

  const ranked=rank(text);
  const best=ranked.find(entry=>entry.hasFocus) ??
    ranked.find(entry=>entry.clues.length || (text.length>=4 && entry.similarity>=.36));
  if (details.method!=='water' && regularWatering.test(text) && /澆水/.test(text) &&
    (!best || rootBackground.has(best.topic.id))) return topicsById.get('watering');
  if ((!best || rootBackground.has(best.topic.id)) && rootWords.test(text) &&
    !/換水|水位|水深|水裝多少/.test(text) &&
    (['time','check','action'].includes(details.intent) || stillWaiting.test(text))) {
    return topicsById.get('roots');
  }
  return best?.topic;
}

export function answerQuestion(question, previousContext=null) {
  const fragments=question.trim().split(/[？?；;\n]+|以及|還想知道/).map(clean).filter(Boolean);
  const answers=[];
  let previous=typeof previousContext==='string' ? {topic:previousContext} : previousContext;
  for(const raw of fragments) {
    const text=normalize(raw);
    if(chemicals.test(text) || eating.test(text)) {
      if(!answers.some(answer=>answer.id==='teacher')) answers.push({
        id:'teacher',
        mimi:chemicals.test(text)
          ? '先不要自己加藥劑。請老師或家長一起確認產品標籤和植物的狀況，再決定怎麼處理。'
          : '先不要試吃或泡茶。請老師或家長確認植物的種類和是否適合食用。',
        cream:'記下植物的名稱和看到的狀況。也可以把用品的包裝帶給大人一起看。',
        sources:[]
      });
      continue;
    }
    if (aquarium.test(text) && !plantCare.test(text)) {
      if(!answers.some(answer=>answer.id==='observe')) answers.push({
        id:'observe',
        mimi:'魚缸換水要看魚種、魚缸大小和水質。可以先找你養的魚的飼養說明，或拿著魚缸的紀錄去問老師。',
        cream:'記下魚的名字、魚缸大小和過濾器的種類，查資料時會更容易找到適合的做法。',
        sources:[]
      });
      previous=null;
      continue;
    }
    const details=questionDetails(text,raw);
    const comparesMethods=details.method==='both' && /比較|比.*快|哪個/.test(text) &&
      /快|多久|發根|長根/.test(text) && !/換水|澆水/.test(text);
    const elliptical=!!previous && (contextSwitch.test(text) || shortFollowup.test(text) ||
      (elapsedTime.test(text) && stillWaiting.test(text)));
    const matched=comparesMethods ? topicsById.get('roots') : matchTopic(text,details);
    const switching=elliptical && previous.topic==='roots' && previous.intent &&
      (details.plant || details.method) && contextSwitch.test(text);
    const continuesSeedling=elliptical && ['seedling','true-leaves'].includes(previous.stage) && !details.stage &&
      matched?.id==='fertilizer' && (!details.plant || details.plant===previous.plant);
    const topic=switching ? topicsById.get(previous.topic)
      : continuesSeedling ? topicsById.get('seed-fertilizer') : matched;
    const followup=elliptical && (!matched || matched.id===previous.topic);
    const answerTopic=topic || (followup ? topicsById.get(previous.topic) : null);
    if (answerTopic) {
      const retain=elliptical && (!details.plant || details.plant===previous.plant);
      const context={
        topic:answerTopic.id,
        plant:details.plant||(retain?previous.plant:''),
        method:details.method||(retain?previous.method:''),
        stage:details.stage||(retain?previous.stage:''),
        intent:comparesMethods?'time':details.intent||((switching||followup)?previous.intent:''),
        followup
      };
      if(!answers.some(answer=>answer.id===answerTopic.id && answer.context.intent===context.intent &&
        answer.context.plant===context.plant && answer.context.method===context.method)){
        answers.push(result(answerTopic,text,context));
      }
      previous=context;
      continue;
    }
    if (!answers.some(answer=>answer.id==='observe')) answers.push({
      id:'observe',
      mimi:'如果是在看香草的變化，可以先看葉子有沒有變色或下垂。土插就摸摸土的乾濕，水插就看看水有沒有混濁。發現變化時，可以先拍一張照片，再決定要怎麼照顧。',
      cream:'先記下一個變化。你是先注意到葉子、枝條，還是根？',
      suggestion:'怎麼知道枝條有沒有長根？',
      sources:[sources.rooting,sources.symptoms]
    });
  }
  return answers;
}
