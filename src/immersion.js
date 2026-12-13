import { byMediaId, locations, varieties, xpType } from '../data/media/index.js';
import {
  canChallenge, canComplete, canEmbed, canSession, completed, defaultFilters, entryProgress,
  readyStep, seriesRewards, statusOf, stepId, visibleMedia, watchCount,
} from './immersion-progress.js';
import * as p from './state.js';
import * as ui from './immersion-views.js';
import { button, dialogue, escape as esc } from './views.js';

export function parsePosition(text) {
  const clean=String(text ?? '').trim();
  if (/^\d{1,5}$/.test(clean)) return Number(clean);
  if (!/^\d{1,2}(?::[0-5]\d){1,2}$/.test(clean)) return NaN;
  return clean.split(':').reduce((seconds,part)=>seconds*60+Number(part),0);
}

export function createImmersion({getState,save,credit,notice,modal,dialog,view,render,getQuest,completeDaily,openVocabulary}) {
  let filters=defaultFilters();
  function itemFor(id) {
    const item=byMediaId.get(id);
    return item&&visibleMedia(getState(),item)?item:undefined;
  }
  function edit(id) {
    return getState().immersion.items[id] ??= {};
  }
  function refreshResults() {
    const results=view.querySelector('#village-results');
    if (results) results.innerHTML=ui.villageResults(getState(),filters);
  }
  function markStarted(id) {
    if (!itemFor(id)||entryProgress(getState(),id).started) return;
    edit(id).started=true;
    save();
    const status=dialog.querySelector(`[data-media-status="${id}"]`);
    if (status) status.textContent=statusOf(getState(),id);
    refreshResults();
  }
  function showItem(item,embed=false) {
    const quest=getQuest();
    const back=quest?.mediaId===item.id?
      `<div class="action-row">${button('Back to daily quest',`media-back-quest:${item.id}`,'small')}</div>`:'';
    modal(esc(item.title),`<div data-media-detail="${item.id}">${ui.detail(getState(),item,embed)}${back}</div>`);
  }
  function showFilm(item) {
    modal('Film sessions · '+esc(item.title),ui.film(getState(),item));
  }
  function showChallenge(item) {
    modal('Five-day immersion challenge',ui.challenge(getState(),item,p.dayKey()));
  }
  function showQuest(quest) {
    modal(quest.title,ui.dailyMedia(quest,getState()));
  }
  function finishMedia(item) {
    if (!canComplete(item)) return;
    const state=getState();
    const previous=watchCount(state,item.id);
    const before=seriesRewards(state).length;
    Object.assign(edit(item.id),{started:true,watches:Math.min(previous+1,10000)});
    if (!credit('media:'+item.id,xpType[item.category])) {
      save();
      notice('Another completion logged.');
    } else {
      const rewards=seriesRewards(state);
      if (rewards.length>before) notice(`+${item.xp} XP · Collectible unlocked: ${rewards.at(-1).reward}`,true);
    }
    refreshResults();
  }
  function notesForm(item) {
    modal('Personal notes · '+esc(item.title),`<form data-form="media-notes" data-media-id="${item.id}">
      <label class="field">What did you notice?<textarea name="notes" maxlength="2500">${esc(entryProgress(getState(),item.id).notes)}</textarea></label>
      <button class="btn primary">Save notes</button></form>
      <div class="action-row">${button('Back to media',`media-item:${item.id}`,'small')}</div>`);
  }
  function completionForm(item) {
    const action=item.category==='Stories'?'finished reading or listening to':
      item.category==='Music'?'finished listening to':'finished watching';
    modal('Confirm completion',`<form data-form="media-finish" data-media-id="${item.id}">
      <p>${esc(item.title)}</p>
      <label class="setting"><input type="checkbox" name="confirm" required> I ${action} this item.</label>
      <button class="btn primary">Log completion</button></form>
      <div class="action-row">${button('Back to media',`media-item:${item.id}`,'small')}</div>`);
  }
  function action(name,id) {
    if (!name.startsWith('media-')) return false;
    if (name==='media-location'||name==='media-reset') {
      if (name==='media-reset') filters=defaultFilters();
      else if (locations.some(location=>location.category===id)) {
        const previous=filters.category;
        filters.category=previous===id?'All':id;
      }
      render();
      if (name==='media-reset') view.querySelector('[data-media-filter="query"]')?.focus({preventScroll:true});
      else view.querySelector(`[data-action="media-location:${id}"]`)?.focus({preventScroll:true});
      return true;
    }
    const item=itemFor(id);
    if (!item) return true;
    const state=getState();
    switch(name) {
      case 'media-item': showItem(item); break;
      case 'media-embed': if (canEmbed(item)) {markStarted(id);showItem(item,true);} break;
      case 'media-favourite': {
        const inDialog=dialog.open&&Boolean(dialog.querySelector('[data-media-detail]'));
        edit(id).favourite=!entryProgress(state,id).favourite;
        save();refreshResults();
        if (inDialog) showItem(item);
        else view.querySelector(`[data-action="media-favourite:${id}"]`)?.focus({preventScroll:true});
        break;
      }
      case 'media-complete': if (canComplete(item)) completionForm(item); break;
      case 'media-notes': notesForm(item); break;
      case 'media-word': openVocabulary(false,id); break;
      case 'media-session': if (canSession(item)) showFilm(item); break;
      case 'media-reading': if (item.category==='Stories') modal('Read with Visto',ui.reading(item)); break;
      case 'media-challenge': if (canChallenge(item)) showChallenge(item); break;
      case 'media-start-challenge':
        if (canChallenge(item)&&!state.immersion.challenges[id]) {
          state.immersion.challenges[id]={started:true,notes:Array(5).fill('')};
          markStarted(id);
          save();
          showChallenge(item);
        }
        break;
      case 'media-back-quest': if (getQuest()?.mediaId===id) showQuest(getQuest()); break;
    }
    return true;
  }
  function submit(form,fields) {
    const kind=form.dataset.form;
    if (!kind.startsWith('media-')) return false;
    const item=itemFor(form.dataset.mediaId);
    if (!item) return true;
    const state=getState(), id=item.id;
    switch(kind) {
      case 'media-finish':
        if (!fields.has('confirm')||!canComplete(item)) break;
        finishMedia(item);
        showItem(item);
        break;
      case 'media-notes':
        edit(id).notes=fields.get('notes').trim().slice(0,2500);
        save();showItem(item);notice('Notes saved.');
        break;
      case 'media-variety': {
        if (!fields.has('confirm')||item.verification!=='Unverified') break;
        const value=fields.get('variety');
        edit(id).variety=varieties.slice(0,3).includes(value)?value:undefined;
        save();refreshResults();showItem(item);notice('Local variety setting saved.');
        break;
      }
      case 'media-step': {
        const challenge=state.immersion.challenges[id];
        const index=Number(form.dataset.step);
        if (!challenge||!fields.has('confirm')||index!==readyStep(state,id,p.dayKey())) break;
        challenge.notes[index]=fields.get('notes').trim().slice(0,800);
        credit(stepId(id,index),'daily');
        refreshResults();showChallenge(item);
        break;
      }
      case 'media-position': {
        if (!canSession(item)) break;
        const position=parsePosition(fields.get('position'));
        if (!(position>=0&&position<=item.duration)) {notice('Enter a playback position within the film’s runtime.');break;}
        Object.assign(edit(id),{position,started:true});
        save();refreshResults();showFilm(item);notice('Playback position saved.');
        break;
      }
      case 'media-session': {
        if (!canSession(item)) break;
        const start=parsePosition(fields.get('start')),end=parsePosition(fields.get('end'));
        if (!(start>=0&&end>start&&end<=item.duration)) {notice('Enter a start and end within the film, with the end after the start.');break;}
        const progress=edit(id);
        const sessions=progress.sessions ??= [];
        if (sessions.some(session=>session.start===start&&session.end===end)) {notice('That session is already logged.');break;}
        if (sessions.length>=500) {notice('This film’s session log is full.');break;}
        const assessment=fields.get('assessment');
        if (!['Needs review','Partly understood','Understood'].includes(assessment)) break;
        sessions.push({start,end,assessment,partner:fields.has('partner'),notes:fields.get('notes').trim().slice(0,800)});
        Object.assign(progress,{position:end,started:true});
        save();refreshResults();showFilm(item);notice('Film session saved.');
        break;
      }
      case 'media-quest': {
        const quest=getQuest();
        if (quest?.mediaId!==id||!fields.has('confirm')||p.done(state,quest.key)) break;
        if (!quest.key.startsWith(`day:${p.dayKey()}:`)) {notice('Open today’s quest to earn its reward.');break;}
        const text=fields.get('notes').trim().slice(0,800);
        const progress=edit(id);
        progress.started=true;
        if (text) progress.notes=[progress.notes,text].filter(Boolean).join('\n').slice(-2500);
        modal('Immersion quest complete',dialogue('Good work. Bring one of those expressions back to a later conversation.','happy')+
          button('Done','close','primary'));
        if (quest.logCompletion&&!completed(state,id)) finishMedia(item);
        completeDaily(quest);
        break;
      }
    }
    return true;
  }
  function filter(key,value) {
    if (!Object.hasOwn(filters,key)) return;
    filters[key]=value;
    if (key==='category') {
      render();
      view.querySelector('[data-media-filter="category"]')?.focus({preventScroll:true});
    } else refreshResults();
  }
  return {page:()=>ui.village(getState(),filters),action,submit,filter,markStarted,showQuest,refreshResults};
}
