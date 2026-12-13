import { worlds, missions } from '../data/curriculum/index.js';
import { excerpts } from '../data/curriculum/excerpts.js';
import { vocabulary } from '../data/vocabulary/index.js';
import { exerciseSet, quickQuiz } from '../data/exercises/index.js';
import { byMediaId, media } from '../data/media/index.js';
import { createImmersion } from './immersion.js';
import { visibleMedia } from './immersion-progress.js';
import { modes, conversationTopics } from '../data/quests/index.js';
import * as p from './state.js';
import { getAudio, writeAudio, encodeAudio, decodeAudio } from './recordings.js';
import * as v from './views.js';

const view=document.querySelector('#view');
const dialog=document.querySelector('#dialog');
const announcements=document.querySelector('#announcements');
const icon=v.icon, btn=v.button, esc=v.escape;
let state=p.load();
let route, learnTab='lessons', selected;
let session, flash, currentQuest, recorder, recordingStream, walkingTimeout, toastTimer;
let audioURLs=[];
let displayedDay=p.dayKey();
const immersion=createImmersion({
  getState:()=>state, save, credit, notice, modal, dialog, view, render,
  getQuest:()=>currentQuest, completeDaily, openVocabulary:customCard,
});

function render({mapPosition}={}) {
  const validRoutes=v.navigation.map(([id])=>id);
  const target=location.hash.slice(1).split('/')[0];
  const next=validRoutes.includes(target)?target:'home';
  const position=mapPosition ?? (next===route?view.querySelector('.map-board')?.scrollTop:undefined);
  clearTimeout(walkingTimeout);
  route=next;
  document.documentElement.dataset.motion=state.settings.motion?'on':'off';
  const [nav, progress]=v.top(state,route);
  if (document.querySelector('#navigation').innerHTML!==nav) document.querySelector('#navigation').innerHTML=nav;
  document.querySelector('#top-progress').innerHTML=progress;
  const pages={home:()=>v.home(state),adventure:()=>v.adventure(state,selected),
    learn:()=>v.learn(state,learnTab),immersion:immersion.page,profile:()=>v.profile(state)};
  view.innerHTML=pages[route]();
  const map=view.querySelector('.map-board');
  if (map) {
    if (position!==undefined) map.scrollTop=position;
    else if (p.nextMission(state)?.world>0) {
      map.scrollTop=map.querySelector(`.region:nth-child(${p.nextMission(state).world+1})`).offsetTop-map.firstElementChild.offsetTop;
    }
  }
}

function save() {
  try {
    p.save(state);
    return true;
  } catch {
    notice('Changes could not be saved to this browser.');
    return false;
  }
}
function notice(message, animate=false) {
  const target=dialog.open?dialog.querySelector('.dialog-toast'):announcements;
  if (!target) return;
  target.innerHTML=`<div class="toast ${animate?'pop':''}" role="status">${icon(animate?'spark':'scroll')}${esc(message)}</div>`;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{
    const visibleTarget=target===announcements?target:dialog.querySelector('.dialog-toast');
    visibleTarget?.replaceChildren();
  },3400);
}
function credit(id,type) {
  const before=p.totalXP(state);
  const locked=p.achievements.filter(([, , ,check])=>!check(state));
  if (!p.award(state,id,type)) return false;
  save();
  const xp=p.totalXP(state)-before;
  const newLevel=p.level(before+xp);
  const unlocked=locked.filter(([, , ,check])=>check(state)).map(([,name])=>name);
  const outcomes=[xp?`+${xp} XP`:'Completed'];
  if (newLevel>p.level(before)) outcomes.push(`Level ${newLevel}!`);
  if (unlocked.length) outcomes.push(unlocked.join(', '));
  notice(outcomes.join(' · '),true);
  if (xp && state.settings.sound) new Audio('./assets/audio/reward.wav').play().catch(()=>{});
  return true;
}
function releaseAudio() {
  audioURLs.forEach(url=>URL.revokeObjectURL(url));
  audioURLs=[];
}
function modal(title,content) {
  stopRecording(false);
  releaseAudio();
  const existingToast=dialog.querySelector('.dialog-toast')?.innerHTML ?? '';
  dialog.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${title}</h2><button class="close" type="button" aria-label="Close dialog" data-action="close">×</button></div>
    ${content}<div class="dialog-toast">${existingToast}</div>`;
  dialog.scrollTop=0;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector('.close').focus({preventScroll:true});
}
dialog.addEventListener('close',()=>{
  releaseAudio();
  currentQuest=undefined;
  session=undefined;
  flash=undefined;
  stopRecording(false);
  render();
});
window.addEventListener('hashchange',()=>{
  if (dialog.open) dialog.close();
  render();
  window.scrollTo(0,0);
  view.focus({preventScroll:true});
});

function openLesson(id, quest) {
  const mission=missions[id];
  if (!mission || !p.unlockedMission(state,mission)) return;
  const words=vocabulary.filter(card=>card.mission===id).slice(0,5);
  const world=worlds[mission.world];
  const firstInWorld=missions.find(m=>m.world===mission.world).id===id;
  currentQuest=quest;
  modal(mission.label,`<div class="micro">Chapter ${id+1} · Printed pp. ${mission.first}–${mission.last}</div>
    <h3 lang="kj">${mission.title}</h3>
    ${v.dialogue(firstInWorld?`Welcome to ${world.place}. Let’s start with words you can use here.`:'Try saying these words out loud before you practice.',firstInWorld&&mission.world>0?'surprised':'neutral')}
    <div class="quest-list">${words.map(card=>`<div class="quest-row"><div class="quest-copy"><strong lang="kj">${esc(card.term)}</strong><small>${esc(card.gloss)}</small></div></div>`).join('')}</div>
    <details class="details"><summary>Read the chapter and its original exercises</summary>
      ${excerpts[id].map(page=>`<details class="details"><summary>Printed page ${page.page}</summary>${v.sourcePage(page)}</details>`).join('')}</details>
    <div class="action-row">${btn('Start exercises',`exercise:${id}`,'primary')}${v.pdfLink(mission.pdfPage)}</div>`);
}
function normalized(answer) {
  return String(answer).normalize('NFC').trim().toLowerCase().replace(/[.?!,‘’“”]/g,'').replace(/\s+/g,' ');
}
function shuffleWords(text) {
  const words=text.split(' ');
  return words.length>1?[...words.slice(1),words[0]]:words;
}
function startExercises(exercises,mission=null,label='Practice') {
  session={exercises,mission,label,index:0,input:[],feedback:null};
  showExercise();
}
function showExercise() {
  const item=session.exercises[session.index];
  const feedback=session.feedback;
  let input;
  if (item.type==='choice'||item.type==='listening') {
    input=`<div class="choice-grid">${item.options.map((option,i)=>
      btn(esc(option),`answer:${i}`,option===item.answer&&feedback?.good?'primary':'',feedback?.good?'disabled':'')).join('')}</div>`;
  }
  if (item.type==='translate'||item.type==='blank') {
    input=`<form data-form="answer"><label class="field">${item.stem?esc(item.stem):'Your answer'}
      <input name="answer" required maxlength="250" autocapitalize="off" autocomplete="off" spellcheck="false" ${feedback?.good?'disabled':''}></label>
      <button class="btn" ${feedback?.good?'disabled':''}>Check answer</button></form>`;
  }
  if (item.type==='match') {
    const choices=item.pairs.map(card=>card.gloss).sort();
    input=`<form data-form="match">${item.pairs.map((card,i)=>`<label class="field"><span lang="kj">${esc(card.term)}</span>
      <select name="pair-${i}" required ${feedback?.good?'disabled':''}><option value="">Choose meaning</option>
      ${choices.map(ch=>`<option value="${esc(ch)}" ${session.input[i]===ch?'selected':''}>${esc(ch)}</option>`).join('')}</select></label>`).join('')}
      <button class="btn" ${feedback?.good?'disabled':''}>Check matches</button></form>`;
  }
  if (item.type==='build') {
    const words=shuffleWords(item.answer);
    input=`<p class="feedback" lang="kj" aria-live="polite">${session.input.map(i=>esc(words[i])).join(' ')||'Tap the words below.'}</p>
      <div class="action-row">${words.map((word,i)=>btn(esc(word),`token:${i}`,'small',
        session.input.includes(i)||feedback?.good?'disabled':'')).join('')}</div>
      <div class="action-row">${btn('Clear','clear-tokens','small',feedback?.good?'disabled':'')}
      ${btn('Check sentence','check-tokens','small',session.input.length!==words.length||feedback?.good?'disabled':'')}</div>`;
  }
  modal(session.label,`<div class="micro">Exercise ${session.index+1} / ${session.exercises.length} · ${esc(item.source)}</div>
    <p class="exercise-prompt">${esc(item.prompt)}</p>
    ${item.hint?`<p class="muted">${esc(item.hint)}</p>`:''}
    ${item.type==='listening'?'<audio id="listening-audio" controls></audio>':''}${input}
    ${feedback?`<div aria-live="polite">${v.dialogue(feedback.text,feedback.good?'happy':'thinking')}</div>`:''}
    ${feedback?.good?`<div class="action-row">${btn(session.index+1===session.exercises.length?'Finish practice':'Next exercise','advance','primary')}</div>`:''}`);
  if (item.type==='listening') attachPlayer(item.audioId,dialog.querySelector('#listening-audio'));
  if (feedback?.good) dialog.querySelector('[data-action="advance"]').focus({preventScroll:true});
  if (item.type==='build'&&!feedback) dialog.querySelector('.action-row .btn:not(:disabled)')?.focus({preventScroll:true});
}
function grade(answer) {
  const item=session.exercises[session.index];
  if (!item || session.feedback?.good) return;
  let good;
  if (item.type==='match') {
    session.input=answer;
    good=item.pairs.every((pair,i)=>pair.gloss===answer[i]);
  } else good=normalized(answer)===normalized(item.answer);
  const solution=item.type==='match'?item.pairs.map(pair=>`${pair.term} → ${pair.gloss}`).join(' · '):item.answer;
  session.feedback={good,text:good?'Well done! '+esc(solution):'Try again. Compare your answer with '+esc(solution)+'.'};
  showExercise();
  if (good) credit(`answer:${item.id}`,'answer');
}
function advance() {
  if (!session?.feedback?.good) return;
  if (++session.index<session.exercises.length) {
    session.input=[];
    session.feedback=null;
    showExercise();
    return;
  }
  const mission=session.mission;
  const quest=currentQuest;
  const isLesson=Number.isInteger(mission);
  modal(isLesson?'Lesson complete':'Practice complete',v.dialogue(isLesson?
    'You’ve learned another stretch of the trail. Keep using these words in conversation.':'You finished the set. Try a word out loud before you go.','celebration')+
    `<div class="action-row">${btn('Return to the trail','close','primary')}</div>`);
  if (isLesson) credit(`lesson:${mission}`,'lesson');
  if (quest) completeDaily(quest);
}
function flashcards(cards,quest) {
  if (!cards.length) {
    modal('Flashcards',v.dialogue('You’re caught up. New cards will appear as you explore.'));
    return;
  }
  flash={cards,quest,index:0,revealed:false};
  showFlash();
}
function showFlash() {
  const card=flash.cards[flash.index];
  modal('Flashcards',`<div class="micro">Card ${flash.index+1} / ${flash.cards.length}</div>
    <div class="flashcard"><h3 lang="kj">${esc(card.term)}</h3>
    ${flash.revealed?`<p>${esc(card.gloss)}</p>`:'<p class="muted">Recall the meaning before turning the card.</p>'}</div>
    <div class="action-row">${flash.revealed?btn('Review tomorrow','mark-flash:no')+btn('Remembered','mark-flash:yes','primary'):btn('Turn card','flip','primary')}</div>`);
  dialog.querySelector('.action-row button').focus({preventScroll:true});
}
function markFlash(known) {
  if (!flash?.revealed) return;
  p.review(state,flash.cards[flash.index].id,known);
  save();
  if (++flash.index<flash.cards.length) {
    flash.revealed=false;
    showFlash();
    return;
  }
  modal('Flashcards complete',v.dialogue('Your next review dates are saved.','happy')+
    `<div class="action-row">${btn('Done','close','primary')}</div>`);
  if (flash.quest) completeDaily(flash.quest);
}

function completeDaily(quest) {
  if (quest.key.startsWith(`day:${p.dayKey()}:`)) {
    credit(quest.key,'daily');
  } else notice('The local day changed. Open today’s quest to earn its reward.');
}
function startQuest(id) {
  const quest=v.questList(state).find(item=>item.id===id);
  if (!quest||p.done(state,quest.key)) return;
  state.plans[p.dayKey()]=quest.mission.id;
  save();
  currentQuest=quest;
  if (quest.kind==='study') return showTimerQuest(quest);
  if (quest.kind==='speak') return showPartner({quest});
  if (quest.kind==='immersion') return immersion.showQuest(quest);
  if (quest.kind==='listen'||quest.kind==='story') return showTimerQuest(quest);
  const local=vocabulary.filter(card=>card.mission===quest.mission.id);
  const pool=quest.mission.id===0?local:[...v.dueCards(state),...local];
  const chosen=[...new Map(pool.slice().reverse().map(card=>[card.id,card])).values()].reverse().slice(0,5);
  flashcards(chosen,quest);
}
function timerKey(quest) {
  return `${quest.key}:${state.settings.mode}`;
}
function secondsLeft(quest) {
  const entry=state.timers[timerKey(quest)];
  const elapsed=(entry?.elapsed??0)+(entry?.start?Math.max(0,Date.now()-entry.start):0);
  return Math.max(0,quest.minutes*60-Math.floor(elapsed/1000));
}
function updateTimer() {
  const timer=dialog.querySelector('[data-timer]');
  if (!timer||!currentQuest) return;
  const remaining=secondsLeft(currentQuest);
  timer.textContent=`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`;
  dialog.querySelector('[data-action="claim-timer"]').disabled=remaining>0;
}
function showTimerQuest(quest) {
  const activity=quest.kind==='listen'?'play some music and pick out familiar sounds':
    quest.kind==='story'?'read a story and retell what happened':'read a dialogue and say the phrases aloud';
  const alternatives=quest.kind==='study'?v.pdfLink(quest.mission.pdfPage)+btn('Do the chapter exercises',`study-lesson:${quest.mission.id}`,'small'):
    media.filter(m=>m.directUrl&&visibleMedia(state,m)&&m.category===(quest.kind==='listen'?'Music':'Stories')).slice(0,4)
      .map(m=>v.link(esc(m.title)+' ↗',m.directUrl,'small','target="_blank" rel="noopener noreferrer"')).join('');
  const running=state.timers[timerKey(quest)]?.start;
  modal(quest.title,`${v.dialogue(`For this quest, ${activity}.`)}
    <div class="action-row">${alternatives}</div>
    <div class="timer" data-timer aria-label="Time remaining"></div>
    <div class="action-row">${btn(running?'Pause timer':'Start timer','toggle-timer')}
    ${btn('Finish quest','claim-timer','primary','disabled')}</div>`);
  updateTimer();
}
function toggleTimer() {
  if (!currentQuest||!secondsLeft(currentQuest)) return;
  const key=timerKey(currentQuest);
  const entry=state.timers[key] ?? {elapsed:0,start:null};
  const now=Date.now();
  state.timers[key]=entry.start?{elapsed:entry.elapsed+Math.max(0,now-entry.start),start:null}:{elapsed:entry.elapsed,start:now};
  save();
  showTimerQuest(currentQuest);
}
function showPartner({quest, mission, boss}={}) {
  if (Number.isInteger(boss)&&!p.bossReady(state,boss)) return;
  const target=missions[mission]??quest?.mission??v.todaysMission(state);
  const key=Number.isInteger(boss)?`boss:${boss}`:quest?.key??`speak:${p.dayKey()}${mission===undefined?'':':'+mission}`;
  const title=Number.isInteger(boss)?`${worlds[boss].name} · Boss`:'Speak with Visto';
  const prompt=Number.isInteger(boss)?worlds[boss].boss:
    (quest||Number.isInteger(mission))?target.partner:conversationTopics[Number(p.dayKey().slice(-2))%conversationTopics.length];
  const registered=p.done(state,key);
  modal(title,`${v.dialogue('Take this challenge to your partner. Read the prompt together, then put the device down and talk.','happy')}
    <p>${esc(prompt)}</p><p class="muted">${quest?.minutes??10} minutes suggested ${Number.isInteger(boss)?'· 250 XP':''}</p>
    <div class="action-row">${btn('Record practice',`voice:${vocabulary.find(card=>card.mission===target.id).id}`,'small')}${btn('Add partner vocabulary','custom:partner','small')}</div>
    ${registered?`<div class="feedback good"><strong>Confirmed by your real-life partner</strong>
      ${state.partner[key]?`<p>${esc(state.partner[key])}</p>`:''}</div>`:`<form data-form="partner" data-key="${key}">
      <label class="field">Feedback from your real-life partner <textarea maxlength="600" name="feedback" placeholder="Optional notes from Visto"></textarea></label>
      <label class="setting"><input type="checkbox" required> I’m the real-life partner and I confirm we completed this conversation.</label>
      <div class="action-row"><button class="btn primary">Confirm conversation</button></div></form>`}`);
}
function customCard(partner,mediaId) {
  const item=byMediaId.get(mediaId);
  modal(partner?'Partner vocabulary':item?'Save an expression':'Add vocabulary',`<form data-form="custom" data-partner="${partner}" ${item?`data-source="${item.id}"`:''}>
    ${item?`<p class="muted">From ${esc(item.title)}</p>`:''}
    <label class="field">Oshikwanyama word or phrase<input name="term" maxlength="180" required></label>
    <label class="field">${item?'Meaning in English or German':'Meaning'}<input name="gloss" maxlength="240" required></label>
    ${item?`<label class="field">Timestamp (optional)<input name="timestamp" maxlength="20" placeholder="e.g. 3:12"></label>
      <label class="field">Personal notes<textarea name="notes" maxlength="1000"></textarea></label>
      <label class="setting"><input type="checkbox" name="confirm"> I’m the real-life partner and I confirm this translation.</label>`:''}
    <div class="action-row"><button class="btn primary">Save word</button></div></form>`);
}
function showAvatar() {
  modal('Customize avatar',`<form data-form="avatar">
    <label class="field">Adventurer name<input name="name" maxlength="36" required value="${esc(state.settings.name)}"></label>
    <label class="field">Equipment<select name="gear">${p.equipment.filter(item=>item.world<0||p.done(state,`chest:${item.world}`)).map(item=>
      `<option value="${item.id}" ${item.id===state.settings.avatar?'selected':''}>${item.name}</option>`).join('')}</select></label>
    <label class="field">Avatar background<select name="color">
      ${[['#4b512b','Olive'],['#594039','Clay'],['#66512d','Ochre'],['#4b3b58','Plum']].map(([color,label])=>
        `<option value="${color}" ${color===state.settings.color?'selected':''}>${label}</option>`).join('')}</select></label>
    <div class="action-row"><button class="btn primary">Save avatar</button></div></form>`);
}

async function attachPlayer(id,element) {
  if (!element) return;
  try {
    const blob=await getAudio(id);
    if (!element.isConnected || !blob) return;
    const url=URL.createObjectURL(blob);
    audioURLs.push(url);
    element.src=url;
  } catch {
    notice('Could not read the recording from this browser.');
  }
}
function voice(id) {
  const card=[...vocabulary,...state.cards].find(item=>item.id===id);
  const clip=id.startsWith('media-')?byMediaId.get(id.slice(6)):undefined;
  const source=clip??byMediaId.get(card?.mediaId);
  if (!card&&!clip) return;
  const slot = type => `<div class="panel"><h3>${type==='reference'?'Partner model':'Your practice'}</h3>
    ${state.audioIds.includes(id+':'+type)?`<audio controls class="voice-${type}"></audio>`:'<p class="muted">No recording yet.</p>'}
    <div class="action-row">${btn('Record',`record:${id}:${type}`,'small')}
      <label class="field">Attach audio<input type="file" accept="audio/*" data-audio="${id}:${type}"></label></div></div>`;
  modal('Pronunciation',`<h3 lang="kj">${esc(card?.term??clip.title)}</h3>
    ${card?`<p>${esc(card.gloss)}</p>`:''}
    ${source?`<p class="muted">${esc(source.title)}${card?.timestamp?' · '+esc(card.timestamp):''}
      ${card?' · '+(card.partner?'Partner confirmed':'Unverified'):''}</p>`:''}
    ${card?.notes?`<p class="saved-media-note">${esc(card.notes)}</p>`:''}
    ${card?.mediaId?`<p class="muted">${state.reviews[id]?`Next flashcard review · ${state.reviews[id].due}`:'New flashcard · Ready to review'}</p>`:''}
    ${card?.mediaId&&!card.partner?`<details class="details"><summary>Confirm translation with your partner</summary>
      <form data-form="confirm-card" data-card="${id}"><label class="setting"><input type="checkbox" name="confirm" required>
        I’m the real-life partner and I confirm this translation.</label><button class="btn small">Confirm translation</button></form></details>`:''}
    <p class="muted">Ask your partner to model the phrase. Record yourself and compare the two clips.</p>
    ${slot('reference')}${slot('practice')}
    <div id="record-control" class="action-row"></div>
    ${currentQuest?.kind==='speak'?`<div class="action-row">${btn('Back to conversation','return-partner','small')}</div>`:''}
    ${source?`<div class="action-row">${btn('Back to media',`media-item:${source.id}`,'small')}
      ${state.immersion.challenges[source.id]?btn('Back to challenge',`media-challenge:${source.id}`,'small'):''}</div>`:''}`);
  for (const type of ['reference','practice']) attachPlayer(id+':'+type,dialog.querySelector('.voice-'+type));
}
async function storeClip(id,blob) {
  if (!blob.size||blob.size>15*1024*1024) throw new Error('Choose an audio file below 15 MB.');
  if (blob.type && !blob.type.startsWith('audio/')) throw new Error('Choose an audio recording.');
  await writeAudio([[id,blob]]);
  if (!state.audioIds.includes(id)) state.audioIds.push(id);
  save();
}
function stopRecording(keep) {
  if (!recorder) return;
  recorder.keep=keep;
  if (recorder.state!=='inactive') recorder.stop();
  recordingStream.getTracks().forEach(track=>track.stop());
  recorder=undefined;
  recordingStream=undefined;
}
async function record(id,type) {
  if (recorder) return notice('Stop the current recording first.');
  if (!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder) return notice('Recording requires microphone access on HTTPS. You can attach a clip instead.');
  try {
    const form=dialog.querySelector('#record-control');
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if (!form?.isConnected || !dialog.open || recorder) {
      stream.getTracks().forEach(track=>track.stop());
      return;
    }
    recordingStream=stream;
    const recording=new MediaRecorder(stream);
    recorder=recording;
    const chunks=[];
    const timeout=setTimeout(()=>{if(recorder===recording)stopRecording(true);},90000);
    recording.ondataavailable=event=>chunks.push(event.data);
    recording.onstop=async()=>{
      clearTimeout(timeout);
      if (!recording.keep) return;
      try {
        await storeClip(`${id}:${type}`,new Blob(chunks,{type:recording.mimeType||'audio/webm'}));
        if (form.isConnected) voice(id);
        notice('Recording saved.');
      } catch (error) {
        notice(error.message);
      }
    };
    recording.start();
    form.innerHTML=btn('Stop and save','stop-recording','primary')+'<span class="muted">Recording… up to 90 seconds</span>';
    form.querySelector('button').focus();
  } catch {
    stopRecording(false);
    notice('Microphone access is unavailable. You can attach an audio file.');
  }
}
function listening() {
  const cards=v.allCards(state);
  const recorded=cards.filter(card=>state.audioIds.includes(card.id+':reference'));
  const questions=recorded.map(card=>({
    type:'listening',id:'listen-'+card.id,prompt:'Play the recording, then choose the meaning.',
    answer:card.gloss, options:[...new Set([card.gloss,...cards.filter(other=>other.gloss!==card.gloss).map(other=>other.gloss)])].slice(0,3).sort(),
    source:'Partner reference recording',audioId:card.id+':reference',
  }));
  if (questions.length) return startExercises(questions,null,'Listening practice');
  const first=cards[0];
  modal('Listening practice',v.dialogue('Ask your partner to record a model phrase first. Then return here to identify its meaning.')+
    `<div class="action-row">${btn('Add a reference recording',`voice:${first.id}`,'primary')}</div>`);
}

async function exportProgress() {
  try {
    const packageData={state,recordings:await encodeAudio(state.audioIds)};
    const file=new Blob([JSON.stringify(packageData,null,2)],{type:'application/json'});
    const url=URL.createObjectURL(file);
    const anchor=document.createElement('a');
    anchor.href=url;
    anchor.download=`hai-ti-${p.dayKey()}.json`;
    anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  } catch {
    notice('The backup could not be exported.');
  }
}
function importPicker() {
  modal('Import progress',`<p>This replaces progress on this device with the selected backup.</p>
    <form data-form="import"><label class="field">HAI TI! JSON backup<input type="file" name="backup" accept=".json,application/json" required></label>
    <button class="btn primary">Replace with backup</button></form>`);
}
async function importProgress(file) {
  try {
    if (file.size>150*1024*1024) throw new Error('This backup is too large to import.');
    const data=JSON.parse(await file.text());
    const loaded=p.validateState(data.state);
    const entries=decodeAudio(data.recordings,loaded.audioIds);
    loaded.audioIds=entries.map(([id])=>id);
    await writeAudio(entries);
    p.save(loaded);
    state=loaded;
    dialog.close();
    render();
    notice('Progress imported.');
  } catch (error) {
    notice(error.message);
  }
}
function move(id,button) {
  const mission=missions[id];
  if (!mission||!p.unlockedMission(state,mission)) return;
  const region=button.closest('.region');
  const traveller=region?.querySelector('.traveller');
  selected=id;
  clearTimeout(walkingTimeout);
  if (!traveller||!state.settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches) {
    render();
    view.querySelector(`[data-action="map:${id}"]`)?.focus({preventScroll:true});
    return;
  }
  const dx=Number(button.dataset.x)-parseFloat(traveller.style.left);
  const dy=Number(button.dataset.y)-parseFloat(traveller.style.top);
  const direction=Math.abs(dx)>Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north');
  const frames=`./assets/characters/visto/animations/${direction}-`;
  traveller.src=frames+'1.png';
  traveller.style.left=button.dataset.x+'%';
  traveller.style.top=button.dataset.y+'%';
  walkingTimeout=setTimeout(()=>{
    traveller.src=frames+'2.png';
    walkingTimeout=setTimeout(()=>{
      render();
      view.querySelector(`[data-action="map:${id}"]`)?.focus({preventScroll:true});
    },240);
  },190);
}
function openChest(index) {
  if (!p.done(state,`boss:${index}`)) return;
  const item=p.equipment.find(gear=>gear.world===index);
  modal(item.name,`<div class="treasure-reveal"><div class="avatar-preview">${icon(item.icon)}</div>
    <img class="pixel celebrate-sprite" src="./assets/characters/visto/animations/celebrate.png" alt="" width="64" height="96"></div>${v.dialogue('A keepsake from this region. You can equip it from your profile.','celebration')}
    <div class="action-row">${btn('Done','close','primary')}</div>`);
  credit(`chest:${index}`);
}

document.addEventListener('click',event=>{
  const mediaLink=event.target.closest('a[data-immersion-start]');
  if (mediaLink) immersion.markStarted(mediaLink.dataset.immersionStart);
  const button=event.target.closest('button[data-action]');
  if (!button||button.disabled) return;
  const [action,id,extra]=button.dataset.action.split(':');
  const value=id??button.dataset.id;
  if (immersion.action(action,value)) return;
  switch (action) {
    case 'close': dialog.close(); break;
    case 'mode': if (modes[value]) {state.settings.mode=value;save();render();view.querySelector(`[data-id="${value}"]`)?.focus();} break;
    case 'lesson': openLesson(Number(value)); break;
    case 'study-lesson': openLesson(Number(value),currentQuest); break;
    case 'map': move(Number(value),button); break;
    case 'boss': showPartner({boss:Number(value)}); break;
    case 'chest': openChest(Number(value)); break;
    case 'partner': showPartner({mission:value===undefined?undefined:Number(value)}); break;
    case 'return-partner': showPartner({quest:currentQuest}); break;
    case 'quest': startQuest(value); break;
    case 'toggle-timer': toggleTimer(); break;
    case 'claim-timer':
      if (currentQuest && !secondsLeft(currentQuest)) {
        const quest=currentQuest;
        modal('Quest complete',v.dialogue('Good work. Your daily practice is saved.','happy')+btn('Done','close','primary'));
        completeDaily(quest);
      }
      break;
    case 'side': if (p.count(state,'media:')) {
      modal('Storyteller’s Token',v.dialogue('A keepsake from the Storytelling Village. You can find it in your inventory.','celebration')+
        `<div class="action-row">${btn('Done','close','primary')}</div>`);
      credit('side:gathering');
    } break;
    case 'weekly': if (p.weeklyDays(state)>=3) {credit(`weekly:${p.weekKey()}`,'weekly');render();} break;
    case 'exercise': startExercises(exerciseSet(missions[Number(value)]),Number(value),missions[Number(value)].label); break;
    case 'quick-quiz': startExercises(quickQuiz(vocabulary.filter(c=>c.mission===v.todaysMission(state).id)),null,'Vocabulary quiz'); break;
    case 'answer': if(session) grade(session.exercises[session.index].options[Number(value)]); break;
    case 'advance': advance(); break;
    case 'token': session.input.push(Number(value));showExercise(); break;
    case 'clear-tokens': session.input=[];session.feedback=null;showExercise(); break;
    case 'check-tokens': {
      const words=shuffleWords(session.exercises[session.index].answer);
      grade(session.input.map(i=>words[i]).join(' '));
      break;
    }
    case 'learn-tab': learnTab=value;render();view.querySelector(`[data-id="${value}"]`)?.focus();break;
    case 'review': flashcards(v.dueCards(state).slice(0,20));break;
    case 'flash': flashcards(v.allCards(state).slice(0,20));break;
    case 'flip': flash.revealed=true;showFlash();break;
    case 'mark-flash': markFlash(value==='yes');break;
    case 'custom': customCard(value==='partner');break;
    case 'voice': voice(value);break;
    case 'record': record(value,extra);break;
    case 'stop-recording': stopRecording(true);break;
    case 'listening': listening();break;
    case 'avatar': showAvatar();break;
    case 'export': exportProgress();break;
    case 'import': importPicker();break;
  }
});
document.addEventListener('submit',async event=>{
  const form=event.target;
  const kind=form.dataset.form;
  if (!kind) return;
  event.preventDefault();
  const fields=new FormData(form);
  if (immersion.submit(form,fields)) return;
  if (kind==='answer') return grade(fields.get('answer'));
  if (kind==='match') return grade([...fields.values()]);
  if (kind==='partner') {
    const key=form.dataset.key;
    if (p.done(state,key)||!form.querySelector('input').checked) return;
    const quest=key.startsWith('day:')?currentQuest:undefined;
    if (quest&&!key.startsWith(`day:${p.dayKey()}:`)) return notice('Open today’s quest to confirm your conversation.');
    state.partner[key]=fields.get('feedback').trim();
    modal('Conversation confirmed',v.dialogue(key.startsWith('boss:')?'You’ve cleared the region! Look for your treasure chest on the map.':'Your partner confirmed the conversation.','celebration')+
      (state.partner[key]?`<div class="feedback good"><strong>From your real-life partner</strong><p>${esc(state.partner[key])}</p></div>`:'')+
      `<div class="action-row">${btn('Done','close','primary')}</div>`);
    if (quest) completeDaily(quest);
    else credit(key,key.startsWith('boss:')?'boss':undefined);
    return;
  }
  if (kind==='custom') {
    const term=fields.get('term').trim(),gloss=fields.get('gloss').trim();
    if (!term||!gloss) return notice('Enter a word and its meaning.');
    const id='custom-'+crypto.randomUUID();
    const item=byMediaId.get(form.dataset.source);
    const unlockedBefore=p.achievements.find(([id])=>id==='language-detective')[3](state);
    state.cards.push({
      id,term,gloss,partner:form.dataset.partner==='true'||(Boolean(item)&&fields.has('confirm')),
      ...(item?{mediaId:item.id,timestamp:fields.get('timestamp').trim().slice(0,20),notes:fields.get('notes').trim().slice(0,1000)}:{}),
    });
    save();
    voice(id);
    const unlockedAfter=p.achievements.find(([id])=>id==='language-detective')[3](state);
    notice(!unlockedBefore&&unlockedAfter?'Word added · Language Detective unlocked':'Word added to vocabulary.');
    return;
  }
  if (kind==='confirm-card') {
    const card=state.cards.find(item=>item.id===form.dataset.card&&item.mediaId);
    if (!card||!fields.has('confirm')) return;
    card.partner=true;
    save();voice(card.id);notice('Partner confirmation saved.');
    return;
  }
  if (kind==='avatar') {
    const name=fields.get('name').trim();
    if (!name) return notice('Enter an adventurer name.');
    Object.assign(state.settings,{name,avatar:fields.get('gear'),color:fields.get('color')});
    save();
    dialog.close();
    return;
  }
  if (kind==='import') {
    form.querySelector('button').disabled=true;
    await importProgress(fields.get('backup'));
    if (form.isConnected) form.querySelector('button').disabled=false;
  }
});
document.addEventListener('change',async event=>{
  const input=event.target;
  if (input.id==='sound'||input.id==='motion') {
    state.settings[input.id]=input.checked;
    save();
    document.documentElement.dataset.motion=state.settings.motion?'on':'off';
  }
  if (input.id==='hideReligious') {
    state.settings.hideReligious=input.checked;
    save();immersion.refreshResults();
  }
  if (input.matches('select[data-media-filter]')) immersion.filter(input.dataset.mediaFilter,input.value);
  if (input.dataset.audio && input.files[0]) {
    const [id,type]=input.dataset.audio.split(':');
    try {
      await storeClip(`${id}:${type}`,input.files[0]);
      if (input.isConnected) voice(id);
      notice('Recording saved.');
    } catch (error) {
      notice(error.message);
    }
  }
});
document.addEventListener('play',event=>{
  if (event.target.matches('audio[data-immersion-start]')) immersion.markStarted(event.target.dataset.immersionStart);
},true);
document.addEventListener('input',event=>{
  if (event.target.dataset.mediaFilter==='query') immersion.filter('query',event.target.value);
  if (event.target.id==='word-filter') {
    const term=event.target.value.trim().toLowerCase();
    view.querySelectorAll('[data-word]').forEach(card=>{card.hidden=!card.dataset.word.includes(term);});
  }
});
function updateDate() {
  const changed=displayedDay!==p.dayKey();
  displayedDay=p.dayKey();
  if (changed) render();
  updateTimer();
}
document.addEventListener('visibilitychange',updateDate);
setInterval(updateDate,1000);
render();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Offline cache unavailable:',error.message));
}
