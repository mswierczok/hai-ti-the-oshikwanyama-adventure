import { byMediaId, collections, media, varieties } from '../data/media/index.js';

const empty = Object.freeze({});
export const entryProgress = (state,id) => state.immersion?.items[id] ?? empty;
export const hasCredit = (state,id) => Object.hasOwn(state.ledger,id);
export const completed = (state,id) => hasCredit(state,'media:'+id);
export const localVariety = (state,item) => item.verification==='Unverified' ? entryProgress(state,item.id).variety : undefined;
export const varietyOf = (state,item) => localVariety(state,item) ?? item.variety;
export function statusOf(state,id) {
  if (completed(state,id)) return 'Completed';
  return entryProgress(state,id).started ? 'In progress' : 'Not started';
}
export const watchCount = (state,id) => Math.max(completed(state,id)?1:0,entryProgress(state,id).watches ?? 0);
export const visibleMedia = (state,item) => !item.religious || !state.settings.hideReligious;
export const canComplete = item => item.xp!==null;
export const canChallenge = item => item.category==='Stories' || (item.category==='Cartoons' && item.duration<=15*60);
export const canSession = item => item.category==='Films' && item.duration>15*60 && canComplete(item);
export const canEmbed = item => ['linked','verified-video'].includes(item.playback) && /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(item.directUrl ?? '');

export const immersionSteps = [
  {name:'Discovery', text:'Watch or read once for the characters, actions and setting. Write down what you think is happening.'},
  {name:'Recognition', text:'Go through the story again. Look or listen for familiar words and note where they appear.'},
  {name:'Understanding', text:'Ask your real-life partner Visto to explain five useful expressions from the story.'},
  {name:'Shadowing', text:'Repeat a few selected sentences out loud. Use a source or partner model, then record yourself if you want to compare.'},
  {name:'Mastery', text:'Return to the story, then explain what happened in your own words.'},
];
export const stepId = (id,index) => `immersion:${id}:${index+1}`;
export function challengeProgress(state,id) {
  return immersionSteps.filter((_,index)=>hasCredit(state,stepId(id,index))).length;
}
export function readyStep(state,id,today) {
  const index=challengeProgress(state,id);
  if (index>=immersionSteps.length) return -1;
  if (index>0 && state.ledger[stepId(id,index-1)]?.date >= today) return -1;
  return index;
}
export function seriesProgress(state,id) {
  const episodes=media.filter(item=>item.seriesId===id && item.episodeVerified);
  const watched=episodes.filter(item=>completed(state,item.id)).length;
  return {watched,total:episodes.length,complete:episodes.length>0&&watched===episodes.length};
}
export function seriesRewards(state) {
  return collections.filter(({id,reward})=>reward && seriesProgress(state,id).complete);
}

export const immersionAchievements = [
  ['first-cartoon','First Cartoon','Complete your first cartoon.','chat',state=>completedCount(state,'Cartoons')>=1],
  ['story-explorer','Story Explorer','Complete five stories.','book',state=>completedCount(state,'Stories')>=5],
  ['cartoon-collector','Cartoon Collector','Complete ten different cartoons.','star',state=>completedCount(state,'Cartoons')>=10],
  ['cinema-adventurer','Cinema Adventurer','Complete three films.','flag',state=>completedCount(state,'Films')>=3],
  ['series-master','Series Master','Complete an entire verified series.','trophy',state=>seriesRewards(state).length>0],
  ['language-detective','Language Detective','Save 25 distinct expressions from media.','scroll',state=>
    new Set(state.cards.filter(card=>card.mediaId).map(card=>card.term.trim().toLowerCase())).size>=25],
  ['shadowing-hero','Shadowing Hero','Complete five immersion shadowing steps.','spark',state=>
    media.filter(item=>hasCredit(state,stepId(item.id,3))).length>=5],
  ['kwanyama-explorer','Kwanyama Explorer','Complete ten confirmed Oshikwanyama resources.','compass',state=>
    media.filter(item=>completed(state,item.id)&&varietyOf(state,item)==='Confirmed Oshikwanyama').length>=10],
  ['immersion-master','Immersion Master','Finish 30 five-day challenges.','chest',state=>
    media.filter(item=>challengeProgress(state,item.id)===5).length>=30],
];
function completedCount(state,category) {
  return media.filter(item=>item.category===category&&completed(state,item.id)).length;
}
export const defaultFilters = () => ({category:'All',variety:'All',difficulty:'All',availability:'All',status:'All',query:''});
export function filterMedia(state,filters) {
  const query=filters.query.trim().toLocaleLowerCase();
  return media.filter(item=>{
    const progress=entryProgress(state,item.id);
    return visibleMedia(state,item) &&
      (filters.category==='All'||item.category===filters.category) &&
      (filters.variety==='All'||varietyOf(state,item)===filters.variety) &&
      (filters.difficulty==='All'||item.difficulty===filters.difficulty) &&
      (filters.availability==='All'||(filters.availability==='subtitles'?item.subtitles==='Available':
        ['Available','Preview available'].includes(item.audio)||
        ['practice','reference'].some(slot=>state.audioIds.includes(`media-${item.id}:${slot}`)))) &&
      (filters.status==='All'||(filters.status==='Favourites'?progress.favourite:statusOf(state,item.id)===filters.status)) &&
      (!query||[item.title,item.creator,item.author,item.translator,item.performer,item.seriesId,progress.notes]
        .filter(Boolean).join(' ').toLocaleLowerCase().includes(query));
  });
}

export function sanitizeImmersion(input) {
  const result={items:{},challenges:{}};
  for (const [id,value] of Object.entries(input?.items ?? {})) {
    const item=byMediaId.get(id);
    if (!item || !value || typeof value!=='object') continue;
    const clamp=(n,max)=>Number.isInteger(n) && n>=0 ? Math.min(n,max) : 0;
    result.items[id]={
      started:value.started===true,favourite:value.favourite===true,
      watches:clamp(value.watches,10000),position:clamp(value.position,item.duration??86400),
      notes:typeof value.notes==='string'?value.notes.slice(0,2500):'',
      variety:varieties.includes(value.variety) && value.variety!=='Variety not verified' ? value.variety : undefined,
      sessions:Array.isArray(value.sessions)?value.sessions.slice(0,500).filter(session=>
        session && Number.isInteger(session.start) && Number.isInteger(session.end) &&
        session.start>=0 && session.end>session.start && session.end<=(item.duration??86400) &&
        ['Needs review','Partly understood','Understood'].includes(session.assessment)).map(session=>({
          start:session.start,end:session.end,assessment:session.assessment,
          partner:session.partner===true,notes:typeof session.notes==='string'?session.notes.slice(0,800):'',
        })):[],
    };
  }
  for (const [id,challenge] of Object.entries(input?.challenges ?? {})) {
    const item=byMediaId.get(id);
    if (!item || !canChallenge(item) || !challenge || typeof challenge!=='object') continue;
    result.challenges[id]={started:true, notes:Array.from({length:5},(_,i)=>
      typeof challenge.notes?.[i]==='string'?challenge.notes[i].slice(0,800):'')};
  }
  return result;
}
