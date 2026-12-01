const dock=document.querySelector('#plant-dock');
const launch=document.querySelector('#plant-dock-launch');
const panel=document.querySelector('#plant-dock-panel');
const close=document.querySelector('#plant-dock-close');
const frame=document.querySelector('#plant-dock-frame');

function setOpen(open) {
  panel.hidden=!open;
  launch.setAttribute('aria-expanded',String(open));
  if (open && !frame.hasAttribute('src')) frame.src='./plant-helper.html?dock=1';
  (open?close:launch).focus({preventScroll:true});
}

function closeOnEscape(event) {
  if (event.key!=='Escape' || event.defaultPrevented || panel.hidden) return;
  event.preventDefault();
  setOpen(false);
}

launch.addEventListener('click',()=>setOpen(panel.hidden));
close.addEventListener('click',()=>setOpen(false));
dock.addEventListener('keydown',closeOnEscape);
frame.addEventListener('load',()=>frame.contentDocument?.addEventListener('keydown',closeOnEscape));
