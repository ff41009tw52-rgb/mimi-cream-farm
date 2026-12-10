import {answerQuestion} from './plant-question.js?v=20261210-question-details';

if (window.parent!==window && new URLSearchParams(location.search).get('dock')==='1') {
  document.documentElement.classList.add('in-plant-dock');
}

const form=document.querySelector('#plant-form');
const field=document.querySelector('#question');
const results=document.querySelector('#answers');
const status=document.querySelector('#status');
const clear=document.querySelector('#clear');
let previousContext=null;

const guides={
  mimi:{name:'橘咪咪',image:'mimi-avatar.jpg',label:'先試試看'},
  cream:{name:'白奶油',image:'cream-avatar.jpg',label:'觀察這裡'}
};

function element(tag, className, content) {
  const node=document.createElement(tag);
  if(className) node.className=className;
  if(content) node.textContent=content;
  return node;
}

function speech(key,text) {
  const guide=guides[key];
  const block=element('div','speech '+key);
  const image=element('img','avatar');
  image.src='../ai-assistant/assets/'+guide.image;
  image.alt='';
  image.width=36;
  image.height=36;
  const words=element('div','speech-copy');
  words.append(element('p','speaker',guide.name+'・'+guide.label),element('p','',text));
  block.append(image,words);
  return block;
}

function showAnswer(question, answers) {
  const card=element('article','answer-card');
  const heading=element('h3','question',question);
  heading.tabIndex=-1;
  card.append(heading);
  for(const answer of answers) {
    const exchange=element('div','exchange');
    exchange.append(speech('mimi',answer.mimi),speech('cream',answer.cream));
    if(answer.sources.length) {
      const details=element('details','sources');
      const list=element('ul');
      for(const source of answer.sources) {
        const item=element('li');
        const link=element('a','',source.name);
        link.href=source.url;
        link.target='_blank';
        link.rel='noopener noreferrer';
        item.append(link);
        list.append(item);
      }
      details.append(element('summary','','資料來源'),list);
      exchange.append(details);
    }
    if(answer.suggestion) {
      const button=element('button','button secondary suggestion',answer.suggestion);
      button.type='button';
      button.setAttribute('aria-label','接著問，'+answer.suggestion);
      button.addEventListener('click',()=>ask(answer.suggestion,answer.context));
      exchange.append(button);
    }
    card.append(exchange);
  }
  results.prepend(card);
  if(results.children.length>5) results.lastElementChild.remove();
  clear.hidden=false;
  heading.focus({preventScroll:true});
  card.scrollIntoView({block:'start'});
}

function ask(question, context=previousContext) {
  const trimmed=question.trim();
  if(!trimmed) return;
  const answers=answerQuestion(trimmed,context);
  if(!answers.length) {
    field.setCustomValidity('先寫下你的問題。');
    field.reportValidity();
    return;
  }
  previousContext=answers.filter(answer=>answer.context).at(-1)?.context??null;
  field.setCustomValidity('');
  field.value='';
  showAnswer(trimmed,answers);
  status.textContent='已回答「'+trimmed+'」，回覆在問答欄下面。';
}

form.addEventListener('submit',event=>{
  event.preventDefault();
  if(!field.value.trim()) {
    field.setCustomValidity('先寫下你的問題。');
    field.reportValidity();
    return;
  }
  ask(field.value);
});
field.addEventListener('input',()=>field.setCustomValidity(''));
for(const button of document.querySelectorAll('[data-question]')) {
  button.addEventListener('click',()=>ask(button.textContent));
}
clear.addEventListener('click',()=>{
  previousContext=null;
  results.replaceChildren();
  clear.hidden=true;
  status.textContent='已清除問答。';
  field.focus();
});
