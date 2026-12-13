import { worlds, missions, book } from '../data/curriculum/index.js';
import { excerpts } from '../data/curriculum/excerpts.js';
import { vocabulary } from '../data/vocabulary/index.js';
import { media } from '../data/media/index.js';
import { modes, dailyQuests } from '../data/quests/index.js';
import { achievements, equipment, done, count, dayKey, level, totalXP, streak, weeklyDays, weekKey as weekId,
  nextMission, nextBoss, unlockedMission, unlockedWorld, bossReady } from './state.js';

const asset = './assets/';
const visto = asset+'characters/visto/';
export const escape = value => String(value ?? '').replace(/[&<>"']/g,char=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;',
})[char]);
export const icon = name => `<img class="icon" src="${asset}icons/${name}.png" alt="">`;
export const portrait = (expression='neutral') => `<img class="portrait" src="${visto}portraits/${expression}.png" alt="">`;
export const button = (label, action, style='', attrs='') =>
  `<button type="button" class="btn ${style}" data-action="${action}" ${attrs}>${label}</button>`;
export const link = (label, href, style='', attrs='') =>
  `<a href="${href}" class="btn ${style}" ${attrs}>${label}</a>`;
const external = ' target="_blank" rel="noopener noreferrer"';
export const pdfLink = (n,label='Open source PDF') => link(label,`${book}${n ? '#page='+n : ''}`,'small',external);
export const dialogue = (text, expression='neutral') => `<div class="dialogue">${portrait(expression)}
  <div><span class="micro">Visto · Game guide</span><p>${text}</p></div></div>`;
export const heading = (title,intro,scenic=false) => `<header class="page-head${scenic?' scenic':''}"><h1>${title}</h1><p>${intro}</p></header>`;
const panelTitle = (title,symbol,more='')=>`<header class="section-head"><h2 class="section-title">${icon(symbol)}${title}</h2>${more}</header>`;
const segment = (names, current, action) => `<div class="segment" aria-label="${action==='mode'?'Adventure length':'View filters'}">
  ${names.map(([id,label])=>`<button type="button" data-action="${action}" data-id="${id}" aria-pressed="${id===current}">${label}</button>`).join('')}</div>`;
const meter = (value,max,label,css='track') => `<div class="${css}" role="progressbar" aria-label="${label}" aria-valuenow="${value}" aria-valuemax="${max}"><span style="width:${value/max*100}%"></span></div>`;

export const navigation = [
  ['home','Home','home'],['adventure','Adventure','map'],['learn','Learn','book'],
  ['immersion','Immersion','music'],['profile','Profile','person'],
];
export function top(state, route) {
  const links = navigation.map(([id,label,symbol])=>`<a href="#${id}" ${id===route?'aria-current="page"':''}>${icon(symbol)}${label}</a>`);
  return [links.join(''),`<span class="streak-pill" title="Learning streak">${icon('flame')} ${streak(state)} day${streak(state)===1?'':'s'}</span>
    <span class="xp-pill" title="${totalXP(state)} total XP">${icon('star')} <strong>LVL ${level(totalXP(state))}</strong></span>`];
}
export function todaysMission(state) {
  return missions[state.plans[dayKey()]] ?? nextMission(state) ??
    missions.findLast(m=>done(state,`lesson:${m.id}`)) ?? missions[0];
}
export function questList(state) {
  const mode = modes[state.settings.mode];
  const mission = todaysMission(state);
  const completed = count(state,'lesson:');
  const mediaQuest = Number(dayKey().slice(-2))%2 ?
    {id:'listen',title:'Listen to Oshiwambo music',icon:'music',kind:'listen'} :
    {id:'story',title:'Read an Oshikwanyama story',icon:'scroll',kind:'story'};
  const order = mode.total===75 ? [dailyQuests[0],mediaQuest,dailyQuests[1],dailyQuests[2]] : dailyQuests;
  return order.map((quest,i)=>({
    ...quest, title:quest.id==='words' && completed>0 ? 'Review five words' : quest.title,
    minutes:mode.minutes[i],mission, key:`day:${dayKey()}:${quest.id}`,
  }));
}
function xpMeter(state) {
  const xp=totalXP(state);
  return `<div class="xp-line"><span>LEVEL ${level(xp)} · ${escape(state.settings.name.toUpperCase())}</span><span>${xp%150} / 150 XP</span></div>
    ${meter(xp%150,150,'XP toward the next level','xp-bar')}`;
}
export function home(state) {
  const countDone=count(state,'lesson:');
  const mission=nextMission(state);
  const boss=nextBoss(state);
  const activeMission=mission ?? todaysMission(state);
  const world=worlds[boss<0?activeMission.world:boss];
  const questItems=questList(state);
  const checked=questItems.filter(quest=>done(state,quest.key)).length;
  const adventureAction=mission ? button(icon('flag')+(countDone ? 'Continue Adventure':'Begin Adventure'),`lesson:${mission.id}`,'primary') :
    boss>=0 ? button(icon('flag')+'Face the Boss',`boss:${boss}`,'primary') : link(icon('map')+'Explore the Map','#adventure','primary');
  return `<section class="hero">
    <div class="hero-copy"><div class="eyebrow">${icon('compass')} ${world.name} · World ${String(worlds.indexOf(world)+1).padStart(2,'0')}</div>
    <h1>HAI TI!</h1><h2>The Oshikwanyama Adventure</h2>
    <p>Follow the trails of northern Namibia. Learn a little Oshikwanyama with every step.</p>
    <div class="hero-actions">${adventureAction}${link(icon('map')+'World Map','#adventure','secondary')}</div></div>
    <img class="hero-visto pixel" src="${visto}sprites/full.png" width="64" height="96" alt="Visto in her traditional striped dress">
    <span class="hero-location">${icon('flag').replace('class="icon"','class="icon" style="width:11px;height:11px"')} ${world.place}</span>
  </section>
  <section class="companion" aria-label="Message from Visto">${portrait('neutral')}
    <div><div class="micro">Visto <span class="footer-dot">·</span> Your guide</div>
    <blockquote lang="en">“${countDone===0?'<span lang="kj">Wa lele po?</span> That’s how we say good morning. Ready to take your first steps?':
      boss>=0?'You’ve reached the end of this region. Bring the phrases you’ve practiced into a real conversation.':
      mission?'Welcome back! Try today’s quests or pick up the trail at your next chapter.':'You’ve walked all five regions. Come back to practice a conversation or review your words.'}”</blockquote></div>
    ${button(icon('chat')+'Speak with Visto','partner','secondary small')}
  </section>
  <div class="home-grid"><div>
    <section class="panel">${panelTitle("Today's quests",'scroll',`<span class="micro">${checked} / ${questItems.length} complete</span>`)}
      ${segment(Object.entries(modes).map(([id,m])=>[id,`${m.name} <span>${m.total} min</span>`]),state.settings.mode,'mode')}
      <div class="quest-list">${questItems.map(quest=>`<div class="quest-row"><span class="tile">${icon(quest.icon)}</span>
        <div class="quest-copy"><strong>${quest.title}</strong><small>${quest.minutes} min · ${quest.kind==='speak'?'Conversation':quest.kind==='listen'?'Listening':quest.kind==='story'?'Reading':quest.kind==='words'?'Vocabulary':quest.mission.label}</small></div>
        <span class="reward">+20 XP</span>${done(state,quest.key)?'<span class="done-text">'+icon('check')+' <span class="micro">Done</span></span>':button('Start',`quest:${quest.id}`,'small')}</div>`).join('')}</div>
    </section>
    <section class="panel">${panelTitle('Weekly challenge','trophy')}<p>Complete a daily quest on three different days this week.</p>
      <div class="action-row"><span class="reward">${Math.min(weeklyDays(state),3)} / 3 days · +100 XP</span>
      ${done(state,`weekly:${weekId()}`)?'<span class="done-text">Claimed</span>':button('Claim reward','weekly','small',weeklyDays(state)<3?'disabled':'')}</div></section>
  </div>
  <aside><section class="panel journey">${panelTitle('Journey log','compass',`<span class="micro">${countDone} / 12 missions</span>`)}
    <div class="scene" ${activeMission.world>0?`style="background-image:url('${terrain(activeMission.world)}');image-rendering:pixelated"`:''}><span>${world.name}</span></div>
    <div class="micro">${mission?`Next mission · ${String(mission.id+1).padStart(2,'0')}`:boss>=0?'Conversation boss':'All regions cleared'}</div>
    <h3>${mission?mission.label:boss>=0?world.place:'New Horizons'}</h3>
    <p class="muted" lang="${mission?'kj':'en'}">${mission?mission.title:world.months}</p>
    ${xpMeter(state)}
    ${mission?button('Start lesson '+icon('arrow'),`lesson:${mission.id}`,'primary small'):boss>=0?button('Start conversation '+icon('arrow'),`boss:${boss}`,'primary small'):link('Review vocabulary','#learn','small')}
  </section>
  <section class="panel">${panelTitle('Gathering Place errand','music')}
  <p>Complete a story or song to earn a Storyteller’s Token.</p><div class="action-row">
  ${done(state,'side:gathering')?'<span class="done-text">'+icon('check')+' Token collected</span>':count(state,'media:')>0?
  button('Claim token','side','small'):link('Visit Immersion','#immersion','small')}</div></section>
  </aside></div>`;
}


const terrain = index => `${asset}environments/world-${String(index+1).padStart(2,'0')}/trail.png`;
const coordinates = [[66,153],[46,104],[113,76]];
export function adventure(state, selected) {
  const shown=missions[selected] ?? nextMission(state) ?? todaysMission(state);
  const bossIndex=nextBoss(state);
  const current=nextMission(state);
  return heading('Adventure Map','Follow the trail from the savanna homestead to Sunset Ridge. Each region opens after a conversation with Visto.')+`
  <div class="map-shell"><div class="map-board" tabindex="0" aria-label="Scrollable world map">
    ${worlds.map((w,index)=>{
      const open=unlockedWorld(state,index), inRegion=missions.filter(m=>m.world===index);
      const points=inRegion.length===1?[coordinates[1]]:coordinates;
      return `<section class="region" aria-label="${w.name}" aria-disabled="${!open}" style="background-image:url('${terrain(index)}')">
        <div class="map-banner">World ${String(index+1).padStart(2,'0')} · ${w.name}<br>${w.months}</div>
        ${inRegion.map((m,i)=>{
          const [x,y]=points[i], finished=done(state,`lesson:${m.id}`);
          return `<button type="button" class="marker ${m.id===shown.id?'current':''} ${finished?'cleared':''}"
            style="left:${x/1.6}%;top:${y/1.8}%" data-action="map:${m.id}" data-x="${x/1.6}" data-y="${y/1.8}"
            aria-label="Mission ${m.id+1}, ${m.label}${finished?', completed':''}" title="${m.label}" ${unlockedMission(state,m)?'':'disabled'}>
            ${finished?icon('check'):unlockedMission(state,m)?m.id+1:icon('lock')}</button>`;
        }).join('')}
        ${shown.world===index?(()=>{const [x,y]=points[inRegion.indexOf(shown)];
          return `<img class="traveller pixel" src="${visto}sprites/idle.png" alt="" style="left:${x/1.6}%;top:${y/1.8}%">`;
        })():''}
        <button type="button" class="marker" style="left:55%;top:13.33%" aria-label="${w.name} boss battle" title="Conversation boss" data-action="boss:${index}" ${bossReady(state,index)?'':'disabled'}>${icon(done(state,`boss:${index}`)?'check':bossReady(state,index)?'flag':'lock')}</button>
        <button type="button" class="marker" style="left:73%;top:31%" aria-label="${w.name} treasure" title="Treasure chest" data-action="chest:${index}" ${done(state,`boss:${index}`)?'':'disabled'}>${icon(done(state,`chest:${index}`)?'check':'chest')}</button>
      </section>`;
    }).join('')}
  </div><aside class="panel map-info">${mapDetails(state,shown)}
    <div class="legend"><span>${icon('check')} Complete</span><span>${icon('lock')} Locked</span><span>${icon('flag')} Boss</span><span>${icon('chest')} Cache</span></div>
    ${bossIndex>=0?`<div class="action-row">${button('Next boss',`boss:${bossIndex}`,'small')}</div>`:''}
    ${current && current.id!==shown.id?`<div class="action-row">${button('Find current mission',`map:${current.id}`,'small')}</div>`:''}
  </aside></div>`;
}
export function mapDetails(state, mission) {
  const w=worlds[mission.world];
  return `<div class="map-preview" style="background-image:url('${terrain(mission.world)}');image-rendering:pixelated"><span>${w.place}</span></div>
    <div class="micro">Mission ${mission.id+1} · ${w.months}</div><h2>${mission.label}</h2>
    <p lang="kj">${mission.title}</p><p class="muted">${w.focus}</p>
    ${dialogue(done(state,`lesson:${mission.id}`)?'Come back anytime to practice this chapter.':'We’ll use the words from this chapter out on the trail.')}
    ${button(done(state,`lesson:${mission.id}`)?'Replay lesson':'Start lesson',`lesson:${mission.id}`,'primary')}
    <div class="action-row">${button('Practice with Visto',`partner:${mission.id}`,'small')}</div>`;
}

export function allCards(state) {
  return [...vocabulary.filter(c=>unlockedMission(state,missions[c.mission])),...state.cards];
}
export function dueCards(state) {
  return allCards(state).filter(c=>!state.reviews[c.id] || state.reviews[c.id].due<=dayKey());
}
export function learn(state,tab) {
  const tabs=[['lessons','Lessons'],['vocabulary','Vocabulary'],['review','Review'],['grammar','Grammar'],['practice','Practice']];
  const due=dueCards(state);
  let body='';
  if (tab==='lessons') body=`<div class="card-grid">${missions.map(mission=>{
    const open=unlockedMission(state,mission);
    return `<article class="panel learn-card"><div class="micro">Chapter ${mission.id+1} · pp. ${mission.first}–${mission.last}</div>
      <h3>${mission.label}</h3><p lang="kj">${mission.title}</p>${open?button(done(state,`lesson:${mission.id}`)?'Review lesson':'Open lesson',`lesson:${mission.id}`,'small'):icon('lock')+' <span class="muted">Locked</span>'}</article>`;
  }).join('')}</div>`;
  if (tab==='vocabulary') body=`<div class="filter-bar">${button('Add a word','custom','primary small')}
    ${button('Partner contribution','custom:partner','small')}<label>Find a word <input id="word-filter" type="search" autocomplete="off"></label></div>
    <div class="card-grid" id="word-list">${allCards(state).map(card=>`<article class="panel" data-word="${escape((card.term+' '+card.gloss).toLowerCase())}">
    <div class="micro">${card.page?`Hai ti! · p. ${card.page}`:card.partner?'Partner contribution':'Personal vocabulary'}</div><h3 lang="kj">${escape(card.term)}</h3><p>${escape(card.gloss)}</p>
    ${button('Pronunciation',`voice:${card.id}`,'small')}</article>`).join('')}</div>`;
  if (tab==='review') body=`<section class="panel">${panelTitle('Review queue','cards')}
    <p>${due.length} card${due.length===1?'':'s'} due. Remembered cards return at increasing intervals. Forgotten cards come back tomorrow.</p>
    <div class="action-row">${button('Start flashcards','review','primary',due.length?'':'disabled')}${button('Practice any cards','flash','small')}</div></section>`;
  if (tab==='grammar') body=`<section class="panel">${panelTitle('Grammar corners','book')}
    <p class="muted">Selections from <cite>Hai ti! – A Beginner’s Guide to Oshikwanyama</cite>.</p>
    ${excerpts.flat().filter(page=>page.text.startsWith('Grammar Corner')).map(page=>`<details class="details"><summary>${escape(page.text.split('\n')[0])} · p. ${page.page}</summary>${sourcePage(page)}</details>`).join('')}</section>`;
  if (tab==='practice') body=`<div class="card-grid">
    <article class="panel"><h3>Vocabulary quiz</h3><p>Answer five questions from your current chapter.</p>${button('Start quiz','quick-quiz','small')}</article>
    <article class="panel"><h3>Pronunciation</h3><p>Record a phrase, listen back, and attach Visto’s example.</p>${button('Record a phrase',`voice:${vocabulary.find(c=>c.mission===todaysMission(state).id).id}`,'small')}</article>
    <article class="panel"><h3>Listening comprehension</h3><p>Guess the meaning from a saved reference recording.</p>${button('Start listening','listening','small')}</article>
    <article class="panel"><h3>Speak with Visto</h3><p>Take today’s prompt to your real-life partner.</p>${button('Conversation','partner','small')}</article></div>`;
  return heading('Field Notebook','Open a chapter, practice a phrase, or return to the words you’ve learned.')+
    '<div class="tabs">'+segment(tabs,tab,'learn-tab')+'</div>'+body;
}
export function sourcePage(page) {
  return `<div class="readout"><em>Printed p. ${page.page}</em><pre>${escape(page.text)}</pre>
    <div class="action-row">${pdfLink(page.pdfPage,'View this page in the PDF')}</div></div>`;
}
export function immersion(state,filter,variety) {
  const categories=[['All','All'],['Music','Music'],['Stories','Stories'],['Cartoons','Cartoons'],['Films','Films'],['TV','TV']];
  const items=media.filter(m=>(filter==='All'||m.category===filter)&&(variety==='All'||m.variety===variety));
  return heading('The Gathering Place','Read, listen, and hear how the voices of Namibia sound beyond the trail.',true)+
    `<div class="filter-bar">${segment(categories,filter,'media-filter')}
    <label>Language variety <select id="variety-filter">${['All','Confirmed Oshikwanyama','Oshindonga','Other Oshiwambo variety','Variety not verified'].map(v=>`<option value="${v}" ${v===variety?'selected':''}>${v==='All'?'All varieties':v}</option>`).join('')}</select></label></div>
    <div class="card-grid">${items.map(m=>`<article class="panel">${icon(m.category==='Music'?'music':'book')} <span class="micro">${m.category}</span>
      <h3>${escape(m.title)}</h3><p>${escape(m.creator)}</p>
      <p class="story-label">${m.variety}</p><p class="muted">${m.subtitles} · ${m.difficulty}</p>
      <div class="action-row">${link(m.category==='Music'?'Open track ↗':m.category==='Stories'?'Read story ↗':'Watch ↗',m.url,'small',external)}
      ${done(state,`media:${m.id}`)?'<span class="done-text">Completed</span>':button('Mark complete',`media:${m.id}`,'small')}
      ${m.xp?`<span class="reward">+${m.xp} XP</span>`:''}
      </div>
      ${m.preview?`<details class="details"><summary>Free preview</summary><audio controls preload="none" src="${m.preview}"></audio></details>`:''}
    </article>`).join('') || '<p class="muted">There are no verified entries for these filters.</p>'}</div>`;
}
export function profile(state) {
  const gear=equipment.find(item=>item.id===state.settings.avatar) ?? equipment[0];
  return heading('Adventurer Profile','Your progress, discoveries, and settings.')+`<div class="split">
    <div>
      <section class="panel">${panelTitle('Your adventurer','person')}
        <div class="avatar"><div class="avatar-preview" style="--avatar:${state.settings.color}">${icon(gear.icon)}</div>
          <div><h2>${escape(state.settings.name)}</h2><p class="muted">${totalXP(state)} total XP · ${streak(state)} day streak</p></div></div>
        ${xpMeter(state)}<div class="action-row">${button('Customize avatar','avatar','small')}</div>
      </section>
      <section class="panel">${panelTitle('Inventory','chest')}<div class="achievement-grid">${equipment.filter(item=>item.world<0||done(state,`chest:${item.world}`)).map(item=>`<div class="achievement">${icon(item.icon)}<strong>${item.name}</strong></div>`).join('')}
        ${done(state,'side:gathering')?`<div class="achievement">${icon('music')}<strong>Storyteller’s Token</strong></div>`:''}</div></section>
      <section class="panel">${panelTitle('Statistics','scroll')}<p>${count(state,'lesson:')} / 12 missions · ${count(state,'boss:')} / 5 bosses</p>
        <p>${count(state,'day:')} daily quests · ${count(state,'media:')} immersion resources · ${Object.keys(state.reviews).length} cards studied</p></section>
    </div><div>
      <section class="panel">${panelTitle('Achievements','trophy')}<div class="achievement-grid">${achievements.map(([,title,requirement,unlocked])=>
        `<div class="achievement ${unlocked(state)?'':'locked'}">${icon(unlocked(state)?'trophy':'lock')}<strong>${title}</strong><small>${requirement}</small></div>`).join('')}</div></section>
      <section class="panel">${panelTitle('Settings','compass')}
        <label class="setting"><input id="sound" type="checkbox" ${state.settings.sound?'checked':''}> Retro reward sounds</label>
        <label class="setting"><input id="motion" type="checkbox" ${state.settings.motion?'checked':''}> Character and reward animations</label>
        <div class="action-row">${button('Export progress','export','small')}${button('Import progress','import','small')}</div>
        <p class="muted">Backups include local pronunciation recordings.</p>
      </section></div>
  </div>`;
}
