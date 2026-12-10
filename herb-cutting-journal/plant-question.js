import {topics, sources} from './plant-knowledge.js?v=20261210-answer-first';

const variations = [
  [/阡插|芊插|仟插|插枝|枝條繁殖/g,'扦插'],
  [/浸水|泡水|水培|插水/g,'水插'],
  [/換新水|換一次水|更換水/g,'換水'],
  [/水(?:要多久|多久要?)換/g,'多久換水'],
  [/淋水|澆灌|灌溉|浇水|(?:多久|幾天)澆一次水?|要不要澆(?=嗎?$)|要澆(?=嗎$)/g,'澆水'],
  [/蔫了|蔫掉|垂了|垂垂/g,'下垂'],
  [/黄叶|葉(?:片|子)?(?:開始|有點)?變?黃/g,'黃葉'],
  [/生根|長(?:出)?小根|長出根/g,'發根']
];

function normalize(input) {
  let text=input.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,'');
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
const shortFollowup = /^(那|所以|接下來|(?:還要|要)?等(?:多久|幾天|幾週)|多久|幾天|什麼時候|怎麼知道|然後)/;
const journalPlant = /^(?:我的|這盆|這株)?(?:薄荷|艾草|芳香萬壽菊|萬壽菊)的?/;
const germinationTime = /(?:發芽.*(?:幾天|多久|時間)|(?:幾天|多久).*發芽)/;

function result(topic, text, followup) {
  const useNext=followup || (topic.id==='seed' && germinationTime.test(text));
  const productNote=topic.productNote && text.includes('發芽藥') ? topic.productNote : '';
  return {
    id:topic.id,
    mimi:(useNext?topic.next:topic.mimi)+productNote,
    cream:topic.cream,
    suggestion:topic.suggestion,
    sources:topic.sources.map(key=>sources[key])
  };
}

function matchTopic(text) {
  const combined=combinedTopics.find(topic=>topic.match(text));
  if (combined) return combined;
  const shortText=text.replace(/^(?:那麼|那|請問)/,'').replace(/(?:怎麼辦|怎辦)$/,'').replace(/[了嗎呢吧啊呀]$/,'');
  const direct=shortTopics.get(text)??shortTopics.get(shortText)??shortTopics.get(shortText.replace(journalPlant,''));
  if (direct) return direct;

  const ranked=rank(text);
  const best=ranked.find(entry=>entry.hasFocus) ??
    ranked.find(entry=>entry.clues.length || (text.length>=4 && entry.similarity>=.36));
  return best?.topic;
}

export function answerQuestion(question, previousTopic='') {
  const fragments=question.trim().split(/[？?；;\n]+|以及|還想知道/).map(normalize).filter(Boolean);
  const answers=[];
  let previous=topics.find(topic=>topic.id===previousTopic);
  for(const text of fragments) {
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
    const topic=matchTopic(text);
    const followup=!topic && previous && text.length<=22 && shortFollowup.test(text);
    const answerTopic=topic || (followup ? previous : null);
    if (answerTopic) {
      if(!answers.some(answer=>answer.id===answerTopic.id)) answers.push(result(answerTopic,text,followup));
      previous=answerTopic;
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
