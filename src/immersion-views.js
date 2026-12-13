import { byMediaId, collections, levels, locations, varieties } from '../data/media/index.js';
import {
  canChallenge, canComplete, canEmbed, canSession, challengeProgress, completed, entryProgress,
  filterMedia, immersionSteps, localVariety, readyStep, seriesProgress, statusOf, varietyOf, watchCount,
} from './immersion-progress.js';
import { button, dialogue, escape as esc, heading, icon, link } from './views.js';

const external = 'target="_blank" rel="noopener noreferrer"';
const markers = [[12,64],[31,42],[50,62],[68,35],[87,59]];
const labels = {
  search:'Search link · individual video unverified',
  linked:'YouTube link · playback unverified',
  'verified-video':'Publisher-linked YouTube video',
  external:'Official media page',
  'sign-in':'Full episode requires a Tambula sign-in',
  sample:'Verified sample · full series availability unknown',
  'verified-film':'Verified full-length player',
  'verified-episode':'Verified episode player',
  reading:'Illustrated text',
  'verified-audio':'Verified narration',
};

export function clock(seconds) {
  if (seconds===null||seconds===undefined) return 'Unknown';
  const padded=n=>String(n).padStart(2,'0');
  return seconds>=3600 ?
    `${Math.floor(seconds/3600)}:${padded(Math.floor(seconds/60)%60)}:${padded(seconds%60)}` :
    `${Math.floor(seconds/60)}:${padded(seconds%60)}`;
}

function options(values,value,allLabel) {
  return `<option value="All">${allLabel}</option>`+values.map(option=>{
    const [key,label]=Array.isArray(option)?option:[option,option];
    return `<option value="${esc(key)}" ${key===value?'selected':''}>${esc(label)}</option>`;
  }).join('');
}
function select(key,label,values,filters,allLabel) {
  return `<label class="field">${label}<select data-media-filter="${key}">${options(values,filters[key],allLabel)}</select></label>`;
}
const collectionFor = id => collections.find(group=>group.id===id);
const labelFor = item => locations.find(location=>location.category===item.category);
const openLink = (name,url,item) => link(name,url,'small',`${external} data-immersion-start="${item.id}"`);
const itemName = item => esc(item.title);

export function village(state,filters) {
  const active=locations.find(location=>location.category===filters.category);
  return heading('The Storytelling Village','Explore five places to watch, read and listen in Oshiwambo.')+`
    <div class="village-map" aria-label="Storytelling Village map">
      ${locations.map((location,i)=>{
        const [x,y]=markers[i];
        return `<button class="village-marker" style="--village-x:${x}%;--village-y:${y}%" type="button" data-action="media-location:${location.category}"
          aria-pressed="${filters.category===location.category}">${icon(location.icon)} <span>${location.name}</span></button>`;
      }).join('')}
      <img class="village-visto pixel" src="./assets/characters/visto/sprites/idle.png" alt="">
    </div>
    ${dialogue(active?.line??'Welcome to the village. Choose a place to explore, or search for a title in the catalog below.')}
    <div class="panel village-filters">
      <label class="field village-search">Search media<input type="search" data-media-filter="query" value="${esc(filters.query)}" placeholder="Title, creator, translator or notes"></label>
      ${select('category','Location',locations.map(l=>[l.category,`${l.name} · ${l.category}`]),filters,'All media')}
      ${select('variety','Language variety',varieties,filters,'All varieties')}
      ${select('difficulty','Difficulty',levels,filters,'All levels')}
      ${select('availability','Availability',[['subtitles','Subtitles available'],['audio','Audio available']],filters,'All availability')}
      ${select('status','Progress',['Not started','In progress','Completed','Favourites'],filters,'All progress')}
      <label class="setting village-setting"><input type="checkbox" id="hideReligious" ${state.settings.hideReligious?'checked':''}> Hide optional religious content</label>
      ${button('Reset filters','media-reset','quiet small')}
    </div>
    <div id="village-results">${villageResults(state,filters)}</div>`;
}

function card(state,item) {
  const progress=entryProgress(state,item.id);
  const title=itemName(item);
  const current=statusOf(state,item.id);
  const challenge=challengeProgress(state,item.id);
  return `<article class="panel village-card">
    <div class="village-card-top"><span class="micro">${icon(labelFor(item).icon)} ${esc(item.kind)}${item.episode!==null?' · '+item.episode:''}</span>
      ${button(progress.favourite?'★':'☆',`media-favourite:${item.id}`,'small village-favourite',
        `aria-label="Favourite ${title}" aria-pressed="${Boolean(progress.favourite)}"`)}</div>
    <h3 lang="${item.variety==='Confirmed Oshikwanyama'&&item.category==='Stories'?'kj':'en'}">${title}</h3>
    <p class="muted">${esc(item.creator)}${item.duration===null?'':' · '+clock(item.duration)}${item.readingLevel?' · Level '+item.readingLevel:''}</p>
    <p class="story-label">${varietyOf(state,item)}${localVariety(state,item)?' · Partner confirmed':''}</p>
    <p class="media-status ${current==='Completed'?'done-text':'muted'}">${current} · ${labels[item.playback]}${item.religious?' · Optional religious content':''}</p>
    <div class="action-row">${button(progress.started&&current!=='Completed'?'Continue':'Open',`media-item:${item.id}`,'small')}
      ${item.xp!==null&&!completed(state,item.id)?`<span class="reward">+${item.xp} XP</span>`:''}
      ${challenge?`<span class="reward">Challenge ${challenge} / 5</span>`:''}</div>
  </article>`;
}
export function villageResults(state,filters) {
  const items=filterMedia(state,filters);
  if (!items.length) return '<p class="panel muted" role="status">No media matches these filters.</p>';
  const grid=entries=>`<div class="card-grid village-grid">${entries.map(entry=>card(state,entry)).join('')}</div>`;
  const displayed=locations.filter(location=>items.some(item=>item.category===location.category));
  return `<p class="village-count muted" role="status">${items.length} ${items.length===1?'entry':'entries'}</p>`+displayed.map(location=>{
    const inLocation=items.filter(item=>item.category===location.category);
    const groups=collections.filter(group=>inLocation.some(item=>item.seriesId===group.id));
    const standalone=inLocation.filter(item=>!item.seriesId);
    return `<section class="village-section" aria-label="${location.name}" data-media-region="${location.category}">
      <h2 class="section-title">${icon(location.icon)} ${location.name}</h2>
      ${standalone.length?grid(standalone):''}${groups.map(group=>{
        const progress=seriesProgress(state,group.id);
        return `<div class="village-collection"><header><h3>${group.title}</h3>
          ${progress.total?`<p class="muted">${progress.watched} / ${progress.total} verified episodes completed
            ${progress.complete?` · ${esc(group.reward)} collected`:''}</p>
          <progress aria-label="${group.title} episodes completed" value="${progress.watched}" max="${progress.total}"></progress>`:
          '<p class="muted">Individual episodes are unverified.</p>'}</header>
          ${grid(inLocation.filter(item=>item.seriesId===group.id))}</div>`;
      }).join('')}</section>`;
  }).join('');
}

function playLinks(item,state) {
  const progress=entryProgress(state,item.id);
  const repeat=completed(state,item.id);
  const action=item.category==='Music'?(repeat?'Listen again':'Listen'):
    item.playback==='reading'?(repeat?'Read again':'Read story'):repeat?'Watch again':'Watch';
  if (item.playback==='search') return openLink(progress.position?'Continue via YouTube search ↗':'Search YouTube ↗',item.fallbackUrl,item);
  if (item.playback==='sign-in') return openLink('Open episode on Tambula ↗',item.directUrl,item);
  if (item.playback==='sample') return openLink('Play official sample ↗',item.directUrl,item);
  if (item.playback==='verified-audio') return openLink('Open theatre recording ↗',item.sourceUrl,item)+
    openLink('YouTube video · unverified ↗',item.directUrl,item);
  const atPosition=progress.position&&item.playback==='verified-film'?`${item.directUrl}?t=${progress.position}`:null;
  const primaryUrl=atPosition && !repeat ? atPosition : item.directUrl;
  return (canEmbed(item)?button(action,`media-embed:${item.id}`,'primary small'):'')+
    (primaryUrl?openLink(canEmbed(item)?'Open YouTube ↗':atPosition&&!repeat?'Continue watching ↗':action+' ↗',primaryUrl,item):'')+
    (atPosition&&repeat?openLink('Continue watching ↗',atPosition,item):'')+
    (item.fallbackUrl?openLink('Open publisher page ↗',item.fallbackUrl,item):'');
}

function credits(item) {
  const rows=[
    ['Language',item.language],['Language evidence',item.verification],['Audio',item.audio],['Subtitles',item.subtitles],
    ['Difficulty',item.difficulty+(item.readingLevel?' · Storybooks level '+item.readingLevel:'')+(item.difficultyStatus==='Unknown'?'':' · '+item.difficultyStatus)],
    ['Duration',item.duration===null?'Unknown':clock(item.duration)+' · '+item.durationStatus],
    ['Written by',item.author],['Illustrated by',item.illustrator],['Translated by',item.translator],['Performed by',item.performer],
    ['Last checked',item.lastVerified],
  ];
  return `<details class="details"><summary>Source, availability and credits</summary>
    ${item.thumbnail?`<figure class="story-cover"><img src="${item.thumbnail}" alt="" loading="lazy" decoding="async">
      <figcaption>Illustrated by ${esc(item.illustrator)} · ${link(esc(item.license),item.licenseUrl,'quiet small',external)}</figcaption></figure>`:''}
    <dl class="media-metadata">${rows.filter(([,value])=>value).map(([label,value])=>`<dt>${label}</dt><dd>${esc(value)}</dd>`).join('')}</dl>
    <div class="action-row">
      ${item.sourceUrl?link('Original listing ↗',item.sourceUrl,'small',external):''}
      ${item.upstreamUrl?link('Original story ↗',item.upstreamUrl,'small',external):''}
      ${item.licenseUrl?link(esc(item.license)+' ↗',item.licenseUrl,'small',external):''}
    </div></details>`;
}

export function detail(state,item,embed=false) {
  const progress=entryProgress(state,item.id);
  const repeat=completed(state,item.id);
  const group=collectionFor(item.seriesId);
  const mediaCards=state.cards.filter(card=>card.mediaId===item.id);
  const video=embed&&canEmbed(item)?new URL(item.directUrl).searchParams.get('v'):null;
  const xp=item.xp!==null ? ` · ${repeat?'XP already awarded or recorded in earlier progress':'+'+item.xp+' XP on completion'}`:'';
  const explanation=item.playback==='search'?'Use the search link to find the matching title on the NamToons channel.':
    item.playback==='sample'?'MegaVoice provides a playable sample. Full episodes and completion rewards are unavailable here.':
    item.playback==='sign-in'?'Tambula lists the episode and asks viewers to sign in for the full video.':
    item.playback==='verified-audio'?'The National Theatre’s verified narration is available below.':
    item.playback==='reading'?'Open the illustrated story. Ask your real-life partner to read with you or record a personal reading.':
    'Use the publisher’s player and confirm completion here when you finish.';
  return `<div class="micro">${esc(item.kind)}${group?' · '+group.title:''}${item.episode!==null?' · Episode '+item.episode:''}
    ${item.religious?' · Optional religious content':''}</div>
    <p>${esc(item.creator)}${item.performer?' · '+esc(item.performer):''}</p>
    <p class="story-label">${varietyOf(state,item)}${localVariety(state,item)?' · Confirmed by your partner on this device':''}</p>
    ${dialogue(explanation)}
    ${video?`<iframe class="media-embed" src="https://www.youtube-nocookie.com/embed/${video}${progress.position?'?start='+progress.position:''}"
      title="${itemName(item)} on YouTube" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
      <p class="muted">If the player is unavailable, open the external link below.</p>`:''}
    ${item.preview?`<audio controls preload="none" data-immersion-start="${item.id}" src="${item.preview}"></audio>`:''}
    <div class="action-row">${playLinks(item,state)}</div>
    <p class="media-status"><span data-media-status="${item.id}">${statusOf(state,item.id)}</span> · ${watchCount(state,item.id)} logged ${item.category==='Stories'?'reads or listens':item.category==='Music'?'listens':'watches'}${xp}</p>
    <div class="action-row">
      ${canComplete(item)?button(repeat?'Log another completion':item.category==='Stories'?'Mark story complete':item.category==='Music'?'Mark as listened':'Mark as watched',`media-complete:${item.id}`,'primary small'):''}
      ${button(progress.favourite?'Remove favourite':'Add to favourites',`media-favourite:${item.id}`,'small','aria-pressed="'+Boolean(progress.favourite)+'"')}
      ${button('Add vocabulary',`media-word:${item.id}`,'small')}
      ${button('Add notes',`media-notes:${item.id}`,'small')}
      ${canSession(item)?button(progress.position?'Resume film sessions':'Plan film sessions',`media-session:${item.id}`,'small'):''}
      ${item.category==='Stories'?button('Read with Visto',`media-reading:${item.id}`,'small'):''}
      ${canChallenge(item)?button(state.immersion.challenges[item.id]?'Continue five-day challenge':'Five-day challenge',`media-challenge:${item.id}`,'small'):''}
    </div>
    ${progress.position?`<p class="media-status">Saved playback position · ${clock(progress.position)}</p>`:''}
    ${progress.notes?`<div class="feedback"><strong>Personal notes</strong><p class="saved-media-note">${esc(progress.notes)}</p></div>`:''}
    ${mediaCards.length?`<details class="details"><summary>${mediaCards.length} saved expression${mediaCards.length===1?'':'s'}</summary>
      ${mediaCards.map(card=>`<p><strong lang="kj">${esc(card.term)}</strong> · ${esc(card.gloss)}<br>
      <small>${card.partner?'Partner confirmed':'Unverified'}${card.timestamp?' · '+esc(card.timestamp):''}</small> ${button('Open card',`voice:${card.id}`,'small')}</p>`).join('')}</details>`:''}
    ${item.verification==='Unverified'?`<details class="details"><summary>Confirm variety with your partner</summary>
      <form data-form="media-variety" data-media-id="${item.id}">
        <label class="field">Locally confirmed variety<select name="variety">${options(varieties.slice(0,3),progress.variety,'Unverified')}</select></label>
        <label class="setting"><input type="checkbox" name="confirm" required> I’m the real-life partner and I confirm this selection.</label>
        <button class="btn small">Save variety</button></form></details>`:''}
    ${credits(item)}`;
}
export function reading(item) {
  const text=item.playback==='reading'?'Look at the illustrations first. Take turns reading each page aloud. Ask your partner about one phrase and retell what happened.':
    'Listen to the narration together. Pause after a scene, say a line aloud and compare how you both understood it.';
  return dialogue(text)+`<div class="action-row">
    ${openLink(item.playback==='reading'?'Open story ↗':'Open theatre recording ↗',item.sourceUrl,item)}
    ${button('Record or attach personal audio',`voice:media-${item.id}`,'small')}${button('Back to media',`media-item:${item.id}`,'small')}
    </div>`;
}

export function challenge(state,item,today) {
  const progress=challengeProgress(state,item.id);
  const started=state.immersion.challenges[item.id];
  const ready=readyStep(state,item.id,today);
  return `<p class="micro">${itemName(item)} · ${progress} / 5 days · ${progress*20} / 100 XP</p>
    ${dialogue('Come back on five local calendar days. Try a new way to understand the same story each time.')}
    ${progress===5?'<p class="done-text">Challenge complete.</p>':''}
    ${started&&progress<5&&ready<0?`<p class="muted">The next step opens tomorrow.</p>
      ${button('Check next step',`media-challenge:${item.id}`,'small')}`:''}
    <ol class="challenge-steps">${immersionSteps.map((step,i)=>`<li><strong>${step.name}</strong> · ${i<progress?'Complete':'+20 XP'}
      <p>${step.text}</p>
      ${started?.notes?.[i]?`<p class="saved-media-note muted">${esc(started.notes[i])}</p>`:''}</li>`).join('')}</ol>
    ${!started?`<div class="action-row">${button('Start five-day challenge',`media-start-challenge:${item.id}`,'primary')}</div>`:ready>=0?`
      <div class="action-row">${playLinks(item,state)}${button('Save an expression',`media-word:${item.id}`,'small')}
      ${ready===3?button('Record shadowing',`voice:media-${item.id}`,'small'):''}</div>
      <form data-form="media-step" data-media-id="${item.id}" data-step="${ready}">
        <label class="field">Day ${ready+1} notes<textarea name="notes" maxlength="800"></textarea></label>
        <label class="setting"><input type="checkbox" name="confirm" required> I completed today’s ${immersionSteps[ready].name.toLowerCase()} activity.</label>
        <button class="btn primary">Complete day ${ready+1}</button></form>`:''}
    <div class="action-row">${button('Back to media',`media-item:${item.id}`,'small')}</div>`;
}

export function film(state,item) {
  const progress=entryProgress(state,item.id);
  const position=progress.position??0;
  return `${dialogue('Try a 10–15 minute session. Keep the player open in another tab and enter the time where you stopped.')}
    <div class="action-row">${playLinks(item,state)}${button('Add vocabulary',`media-word:${item.id}`,'small')}</div>
    <form data-form="media-position" data-media-id="${item.id}">
      <label class="field">Saved playback position <input name="position" maxlength="12" value="${clock(position)}" placeholder="MM:SS or H:MM:SS" required></label>
      <button class="btn small">Save position</button></form>
    <form class="film-session-form" data-form="media-session" data-media-id="${item.id}">
      <div class="split"><label class="field">Session start <input name="start" maxlength="12" value="${clock(position)}" required></label>
        <label class="field">Session end <input name="end" maxlength="12" value="${clock(Math.min(position+900,item.duration))}" required></label></div>
      <label class="field">Comprehension <select name="assessment"><option>Needs review</option><option>Partly understood</option><option>Understood</option></select></label>
      <label class="field">Session notes or partner translation<textarea name="notes" maxlength="800"></textarea></label>
      <label class="setting"><input type="checkbox" name="partner"> Visto helped me translate this session.</label>
      <button class="btn primary">Save completed session</button></form>
    ${progress.sessions?.length?`<h3 class="media-status">Session history</h3><ul class="challenge-steps">
      ${progress.sessions.map(session=>`<li>${clock(session.start)}–${clock(session.end)} · ${session.assessment}${session.partner?' · Partner assisted':''}
      ${session.notes?`<p class="saved-media-note">${esc(session.notes)}</p>`:''}</li>`).join('')}</ul>`:''}
    <div class="action-row">${button('Back to film',`media-item:${item.id}`,'small')}</div>`;
}

export function dailyMedia(quest,state) {
  const item=byMediaId.get(quest.mediaId);
  return dialogue(quest.instructions)+`<p><strong>${itemName(item)}</strong> · ${varietyOf(state,item)}</p>
    <div class="action-row">${playLinks(item,state)}${button('Open media details',`media-item:${item.id}`,'small')}${button('Add vocabulary',`media-word:${item.id}`,'small')}</div>
    <form data-form="media-quest" data-media-id="${item.id}">
    <label class="field">Practice notes<textarea name="notes" maxlength="800"></textarea></label>
    <label class="setting"><input type="checkbox" name="confirm" required> I completed today’s immersion task.</label>
    <button class="btn primary">Finish daily quest</button></form>`;
}
