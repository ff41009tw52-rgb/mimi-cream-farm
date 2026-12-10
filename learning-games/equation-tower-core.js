const makeMove=(from,take,to,flip=false)=>({from,take,to,flip});
const labelTile=tile=>tile.replace("+","＋");
const isNumber=tile=>/^\d+$/.test(tile);
const tileKind=tile=>isNumber(tile)?"number":tile.startsWith("×")?"multiply":tile.startsWith("−")?"subtract":"plus";
const goalIndex=piles=>piles.length-1;
const stackName=(index,piles)=>index===goalIndex(piles)?"出貨塔":"ABC"[index];
const copyPiles=piles=>piles.map(stack=>stack.slice());
const stateKey=piles=>piles.map(stack=>stack.join(",")).join("|");
const canGroup=rule=>rule==="bundle"||rule==="flip";
const sameMove=(a,b)=>a.from===b.from&&a.take===b.take&&a.to===b.to&&a.flip===b.flip;
function valueOf(pile){
  if(!pile.length||!isNumber(pile[0])) return null;
  let total=0,term=Number(pile[0]);
  for(const card of pile.slice(1)){
    const op=card[0];
    const n=Number(card.slice(1));
    if(op==="×") term*=n;
    else if(op==="+"||op==="−"){total+=term;term=op==="+"?n:-n;}
    else return null;
  }
  return total+term;
}
function countMultiplications(pile){
  return pile.filter(tile=>tile.startsWith("×")).length;
}
function isGoal(piles,level){
  const output=piles.at(-1);
  return (level.multiplications===undefined||countMultiplications(output)===level.multiplications)
    && valueOf(output)===level.target;
}
function replay(piles,level,moves){
  for(const move of moves){
    piles=shifted(piles,level.rule,move);
    if(!piles) return null;
  }
  return piles;
}
function shifted(piles,rule,move){
  const {from,take,to,flip}=move;
  if(!piles[from]||!piles[to]||!Number.isInteger(take)||take<1||take>piles[from].length) return null;
  if((take>1&&!canGroup(rule))||(flip&&(rule!=="flip"||take<2))||(from===to&&!flip)) return null;
  const picked=piles[from].slice(0,take);
  if(flip) picked.reverse();
  const updated=piles.slice();
  updated[from]=piles[from].slice(take);
  updated[to]=picked.concat(updated[to]);
  if(from===to&&stateKey(updated)===stateKey(piles)) return null;
  return updated;
}
function shortest(start,level,maxDepth=Infinity,budget=null){
  if(isGoal(start,level)) return {moves:[],board:start};
  const queue=[{board:start,prev:-1,move:null,depth:0}];
  const seen=new Set([stateKey(start)]);
  const output=goalIndex(start);
  for(let cursor=0;cursor<queue.length;cursor++){
    const node=queue[cursor], board=node.board;
    if(node.depth>=maxDepth) continue;
    if(budget&&budget.remaining--<=0) return null;
    const atLimit=node.depth+1===maxDepth;
    for(let from=0;from<board.length;from++){
      const count=canGroup(level.rule)?board[from].length:Math.min(1,board[from].length);
      for(let take=1;take<=count;take++) for(let to=0;to<board.length;to++){
        const testsGoal=from===output||to===output;
        if(atLimit&&!testsGoal) continue;
        const variants=level.rule==="flip"&&take>1?[false,true]:[false];
        for(const flip of variants){
          if(from===to&&!flip) continue;
          const move=makeMove(from,take,to,flip);
          const result=shifted(board,level.rule,move);
          if(!result) continue;
          if(testsGoal&&isGoal(result,level)){
            const moves=[move];
            let step=node;
            while(step.prev>=0){moves.push(step.move);step=queue[step.prev];}
            return {moves:moves.reverse(),board:result};
          }
          if(atLimit) continue;
          const key=stateKey(result);
          if(seen.has(key)) continue;
          seen.add(key);
          queue.push({board:result,prev:cursor,move,depth:node.depth+1});
        }
      }
    }
  }
  return null;
}
function shuffle(items,rng){
  const copy=items.slice();
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

// Native click synthesis can omit the second finger. Physical taps are
// dispatched on pointerup for every contact; click handles keyboard/AT.
function bindTowerTaps(root, selector, activate, dragHandlers) {
  const contacts = new Map();
  const controlAt = target => {
    const control = target?.closest?.(selector);
    return control && !control.disabled && root.contains(control) ? control : null;
  };
  const withinTap = (press, event) => Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 12;
  function finish(pointerId, event = null) {
    const press = contacts.get(pointerId);
    contacts.delete(pointerId);
    if (!press) return;
    if (press.drag) {
      if (root.hasPointerCapture?.(pointerId)) root.releasePointerCapture(pointerId);
      dragHandlers.end(press.drag, event);
    } else if (event && withinTap(press, event) &&
        controlAt(document.elementFromPoint(event.clientX, event.clientY)) === press.control) {
      activate(press.control, false);
    }
  }
  function cancelAll() {
    for (const pointerId of contacts.keys()) finish(pointerId);
  }
  root.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    const control = controlAt(event.target);
    if (control) contacts.set(event.pointerId, {control, x: event.clientX, y: event.clientY});
  });
  window.addEventListener("pointermove", event => {
    const press = contacts.get(event.pointerId);
    if (!press) return;
    if (!press.drag) {
      if (withinTap(press, event)) return;
      press.drag = dragHandlers?.start(press.control, press);
      if (!press.drag) {
        contacts.delete(event.pointerId);
        return;
      }
      root.setPointerCapture?.(event.pointerId);
    }
    dragHandlers.move(press.drag, event);
  });
  window.addEventListener("pointercancel", event => finish(event.pointerId));
  window.addEventListener("pointerup", event => finish(event.pointerId, event));
  root.addEventListener("lostpointercapture", event => {
    if (event.target === root) finish(event.pointerId);
  });
  window.addEventListener("blur", cancelAll);
  root.addEventListener("click", event => {
    if (typeof window.PointerEvent === "function" && (event.detail !== 0 || event.pointerType)) return;
    const control = controlAt(event.target);
    if (control) activate(control, event.detail === 0);
  });
  return cancelAll;
}
