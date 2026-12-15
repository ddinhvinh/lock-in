import './styles.css';
import {invoke} from '@tauri-apps/api/core';
import {listen} from '@tauri-apps/api/event';

import {load,save} from './store';
import {type Data,type Day,minutes} from './model';
import {dayFor,dateKey,due,nextWake,plan,rest,start,swap} from './state';
import {header,esc,shortTime} from './ui';
import {welcome} from './screens/welcome';
import {planner,total} from './screens/plan';

const app=document.querySelector<HTMLDivElement>('#app')!;
let data:Data;
let selected=0, settings=false, compact=false, busy=false, saving:ReturnType<typeof setTimeout>|undefined;
let key='';
const day=():Day=>data.days[key];
function notice(message:unknown){
 const box=document.createElement('button');
 box.className='notice';box.textContent=String(message);
 box.onclick=()=>box.remove();app.querySelector('.notice')?.remove();app.append(box);
 setTimeout(()=>box.remove(),5500);
}
function persist(){
 clearTimeout(saving);
 return save(data);
}
function edited(){
 clearTimeout(saving);
 saving=setTimeout(()=>persist().catch(notice),250);
}
async function updateTray(){
 const d=day();
 await invoke('tray_state',{title:d?.status==='in_progress'?d.tasks[d.active!]?.title:null,canRest:!d||d.status==='planned'});
}
async function hide(){
 await persist();await updateTray();
 await invoke('park',{wakeAt:nextWake(data,Date.now())});
}
async function present(){
 const {x,y}=data.settings.windowPosition;
 await invoke('present',{compact,top:data.settings.alwaysOnTop,x,y});
}
function focusSlot(i:number){
 selected=i;
 document.querySelector<HTMLInputElement>('#task'+i)?.focus();
}
async function render(show=false){
 const d=day(),now=Date.now(),wasCompact=compact;
 compact=false;
 let body=welcome(data,now);
 if(d?.planning)body=planner(data,d,now,selected);
 if(d?.status==='in_progress')body=`<main><h1>${esc(d.tasks[d.active!].title)}</h1></main>`;
 app.innerHTML=header(!!d?.planning||settings,settings)+body;
 if(d?.planning&&!settings)focusSlot(selected);
 if(show||compact!==wasCompact)await present();
 await updateTray();
}
async function commit(show=false){await persist();await render(show)}
function refreshPlan(){
 const d=day();
 document.querySelector('#total')!.textContent=total(d);
 app.querySelector<HTMLButtonElement>('[data-action=start]')!.disabled=!d.tasks[0].title.trim()||!!app.querySelector(':invalid');
}
async function action(type:string,button?:HTMLElement) {
 const now=Date.now(),d=day();
 if(type==='hide')return hide();
 if(type==='settings'){notice('Cài đặt');return}
 if(type==='back'){if(settings)settings=false;else if(d)d.planning=false;return commit()}
 if(type==='plan'){plan(data,now);selected=0;return commit()}
 if(type==='rest'){if(d&&d.status!=='planned')return;rest(data,now);return hide()}
 if(!d)return;
 if(type==='up'||type==='down'){
  const i=Number(button?.closest<HTMLElement>('[data-index]')?.dataset.index);
  const j=i+(type==='up'?-1:1);swap(d,i,j);selected=j;return commit();
 }
 if(type==='suggest'&&button?.dataset.title){
  d.tasks[selected].title=button.dataset.title;
  const empty=d.tasks.findIndex(t=>!t.title.trim());if(empty>=0)selected=empty;
  return commit();
 }
 if(type==='start'){start(d,now);return commit()}
}
function run(work:()=>Promise<void>){
 if(busy)return;busy=true;
 work().catch(notice).finally(()=>busy=false);
}
app.addEventListener('focusin',event=>{
 const row=(event.target as HTMLElement).closest<HTMLElement>('[data-index]');
 if(row){selected=Number(row.dataset.index);app.querySelectorAll('.row').forEach(r=>r.classList.toggle('chosen',r===row))}
});
app.addEventListener('input',event=>{
 const input=event.target as HTMLInputElement;
 if(input.dataset.task!==undefined)day().tasks[Number(input.dataset.task)].title=input.value;
 else if(input.dataset.length!==undefined){
   const result=minutes.safeParse(input.valueAsNumber);
   if(result.success)day().tasks[Number(input.dataset.length)].plannedMinutes=result.data;
 }else return;
 refreshPlan();edited();
});
app.addEventListener('keydown',e=>{
 const el=e.target as HTMLInputElement;
 if(e.key==='Enter'&&!e.isComposing&&el.dataset.task!==undefined){
  if(selected<2)focusSlot(selected+1);else app.querySelector<HTMLButtonElement>('[data-action=start]')?.focus();
 }
});
app.addEventListener('click',event=>{
 const button=(event.target as Element).closest<HTMLButtonElement>('[data-action]');
 if(button&&!button.disabled)run(()=>action(button.dataset.action!,button));
});
async function init(){
 const loaded=await load();data=loaded.data;
 await listen<string>('desktop',e=>run(()=>e.payload==='show'?render(true):action(e.payload)));
 const mode=await invoke<string>('ready');
 const now=Date.now();key=dateKey(now);
 const prompt=due(data,now);
 if(prompt)dayFor(data,now).promptedAt=now;
 let message=loaded.notice;
 try{await invoke('autostart',{enabled:data.settings.autostart})}catch{message='Chưa cập nhật được khởi động cùng Windows.'}
 if(mode==='rest')return action(mode);
 if(mode==='auto'&&!prompt&&!message)return hide();
 await commit(true);
 if(message)notice(message);
 setInterval(()=>{
 const time=app.querySelector('[data-time]');if(time)time.textContent=shortTime(Date.now());
 },1000);
}
init().catch(async e=>{
 app.innerHTML=`<main style="padding-top:42px"><h1>Lock In</h1><p>${esc(String(e))}</p><button class="secondary" id="reload">Thử lại</button><button id="close" class="ghost">Thu xuống khay</button></main>`;
 document.querySelector('#reload')!.addEventListener('click',()=>location.reload());
 document.querySelector('#close')!.addEventListener('click',()=>invoke('park',{wakeAt:null}));
 await presentError();
});
async function presentError(){await invoke('present',{compact:false,top:false,x:null,y:null})}
