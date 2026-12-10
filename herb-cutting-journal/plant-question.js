import {topics, sources} from './plant-knowledge.js?v=20261210-short-questions';

const variations = [
  [/阡插|芊插|仟插|插枝|枝條繁殖/g,'扦插'],
  [/浸水|泡水|水培|插水/g,'水插'],
  [/換新水|換一次水|更換水/g,'換水'],
  [/水(?:要多久|多久要?)換/g,'多久換水'],
  [/淋水|澆灌|灌溉|浇水|(?:多久|幾天)澆一次水?|要不要澆(?=嗎?$)|要澆(?=嗎$)/g,'澆水'],
  [/蔫了|蔫掉|垂了|垂垂/g,'下垂'],
  [/黄叶|葉(?:片|子)(?:開始)?變?黃/g,'黃葉'],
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
  return corpus.map(entry=>{
    const clues=entry.cues.filter(cue=>text.includes(cue));
    const similarity=questionLength ? Math.max(...entry.examples.map(example=>{
      let overlap=0;
      for(const term of question) if(example.terms.has(term)) overlap+=termWeight(term)**2;
      return overlap/(questionLength*example.length);
    })) : 0;
    const clueScore=Math.min(.48,clues.reduce((score,clue)=>score+.13+.025*Math.min(5,Array.from(clue).length),0));
    return {topic:entry.topic,score:similarity+clueScore,clues,similarity};
  }).sort((a,b)=>b.score-a.score)[0];
}

const referToTeacher = /農藥|除草劑|殺蟲劑|漂白水|消毒水|殺蟲藥|可以吃|能吃嗎|能不能吃|誤食|中毒|可以泡茶/;
const shortFollowup = /^(那|所以|接下來|(?:還要|要)?等(?:多久|幾天|幾週)|多久|幾天|什麼時候|怎麼知道|然後)/;
const journalPlant = /^(?:我的|這盆|這株)?(?:薄荷|艾草|芳香萬壽菊|萬壽菊)的?/;

function result(topic, followup=false) {
  return {
    id:topic.id,
    mimi:followup?topic.next:topic.mimi,
    cream:topic.cream,
    sources:topic.sources.map(key=>sources[key])
  };
}

export function answerQuestion(question, previousTopic='') {
  const fragments=question.trim().split(/[？?；;\n]+|以及|還想知道/).map(normalize).filter(Boolean).slice(0,3);
  const answers=[];
  const previous=topics.find(topic=>topic.id===previousTopic);
  let unmatched=false;
  for(const text of fragments) {
    if(referToTeacher.test(text)) {
      if(!answers.some(answer=>answer.id==='teacher')) answers.push({
        id:'teacher',
        mimi:'這個問題請先問老師或家長。還沒確認植物種類或用品之前，先別試吃，也不要自己把藥劑加到植物上。',
        cream:'可以把植物的名稱、看到的狀況和你想做的事寫下來，讓大人陪你一起確認。',
        sources:[]
      });
      continue;
    }
    const shortText=text.replace(/^(?:那麼|那|請問)/,'').replace(/(?:怎麼辦|怎辦|[了嗎呢吧啊呀])$/,'');
    const shortTopic=shortTopics.get(text)??shortTopics.get(shortText)??shortTopics.get(shortText.replace(journalPlant,''));
    if (shortTopic) {
      if(!answers.some(answer=>answer.id===shortTopic.id)) answers.push(result(shortTopic));
      continue;
    }
    const best=rank(text);
    if (previous && text.length<=22 && shortFollowup.test(text) && best.clues.length===0) {
      if(!answers.some(answer=>answer.id===previous.id)) answers.push(result(previous,true));
      continue;
    }
    if(best.score>=.32&&(best.clues.length||(text.length>=4&&best.similarity>=.36))) {
      if(!answers.some(answer=>answer.id===best.topic.id)) answers.push(result(best.topic));
    } else {
      unmatched=true;
    }
  }
  if(unmatched||!answers.length) answers.push({
    id:'clarify',
    mimi:answers.length?'有一個部分我還沒讀懂，你可以再單獨問一次。':'我還抓不到你想問的重點。你想問澆水、扦插，還是種植時遇到的變化？',
    cream:'只要寫一個重點就可以，例如「葉子黃了」或「多久換水」。',
    sources:[]
  });
  return answers;
}
