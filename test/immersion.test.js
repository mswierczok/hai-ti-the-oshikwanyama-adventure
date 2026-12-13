import test from 'node:test';
import assert from 'node:assert/strict';
import {byMediaId,media,xpType} from '../data/media/index.js';
import {immersionQuest} from '../data/quests/index.js';
import {initialState,totalXP,award,validateState} from '../src/state.js';
import {
  completed, defaultFilters, filterMedia, readyStep, seriesProgress, seriesRewards, stepId,
  challengeProgress, statusOf, watchCount,
} from '../src/immersion-progress.js';
import {parsePosition} from '../src/immersion.js';

test('catalog has unique stable IDs, licensed sources, all five levels, and honest fallback links',()=>{
  assert.equal(new Set(media.map(item=>item.id)).size,media.length);
  const counts=Object.fromEntries(['Cartoons','Films','Series','Stories','Music'].map(category=>[category,media.filter(m=>m.category===category).length]));
  assert.deepEqual(counts,{Cartoons:17,Films:4,Series:9,Stories:47,Music:14});
  const books=media.filter(item=>item.readingLevel);
  assert.deepEqual([...new Set(books.map(item=>item.readingLevel))].sort(),[1,2,3,4,5]);
  assert.ok(books.every(item=>item.author&&item.illustrator&&item.translator&&item.licenseUrl&&item.directUrl&&item.audio==='Unavailable'));
  assert.ok(media.filter(item=>item.playback==='search').every(item=>
    item.directUrl===null && item.fallbackUrl.startsWith('https://www.youtube.com/results?')));
  assert.equal(media.filter(item=>item.variety==='Confirmed Oshikwanyama').length,53);
});

test('legacy saved music, stories, state, and audio IDs are preserved',()=>{
  const backup={version:2,ledger:{'media:story-0008':{xp:0,date:'2026-07-14'},'lesson:0':{xp:50,date:'2026-07-14'}},
    audioIds:['custom-existing:practice'],cards:[{id:'custom-existing',term:'Test',gloss:'Example',partner:true}],settings:{mode:'full'}};
  const state=validateState(backup);
  assert.equal(statusOf(state,'story-0008'),'Completed');
  assert.equal(watchCount(state,'story-0008'),1);
  assert.equal(award(state,'media:story-0008','story'),false);
  assert.equal(totalXP(state),50);
  assert.equal(state.settings.mode,'full');
  assert.deepEqual(state.audioIds,backup.audioIds);
  assert.deepEqual(state.cards,backup.cards);
});

test('manual watch XP is counted once for each title and series earns the reel on its last verified episode',()=>{
  const state=initialState();
  const episodes=media.filter(item=>item.seriesId==='hamwamwa');
  assert.deepEqual(seriesProgress(state,'hamwamwa'),{watched:0,total:4,complete:false});
  for (const [i,item] of episodes.entries()) {
    assert.equal(award(state,'media:'+item.id,xpType[item.category]),true);
    assert.equal(award(state,'media:'+item.id,xpType[item.category]),false);
    assert.equal(seriesProgress(state,'hamwamwa').watched,i+1);
  }
  assert.equal(totalXP(state),100);
  assert.equal(seriesRewards(state)[0].reward,'Hamwamwa Film Reel');
});

test('five sequential challenge steps pay 100 XP across five local days',()=>{
  const state=initialState(),id='story-0008';
  for(let i=0;i<5;i++){
    const day=`2026-12-${10+i}`;
    assert.equal(readyStep(state,id,day),i);
    assert.equal(award(state,stepId(id,i),'daily',new Date(day+'T11:00')),true);
    assert.equal(readyStep(state,id,day),-1);
    assert.equal(award(state,stepId(id,i),'daily',new Date(day+'T11:00')),false);
  }
  assert.equal(totalXP(state),100);
  assert.equal(challengeProgress(state,id),5);
});

test('filters compose, respect local confirmation, and hide optional religious resources',()=>{
  const state=initialState(), filters=defaultFilters();
  state.immersion.items['hamwamwa-1']={started:true,favourite:true,variety:'Confirmed Oshikwanyama'};
  assert.deepEqual(filterMedia(state,{...filters,query:'returns part 1',status:'Favourites',variety:'Confirmed Oshikwanyama'}).map(item=>item.id),['hamwamwa-1']);
  state.settings.hideReligious=true;
  assert.equal(filterMedia(state,{...filters,query:'The Jesus Film'}).length,0);
  assert.equal(filterMedia(state,{...filters,category:'Music'}).length,14);
  assert.ok(filterMedia(state,{...filters,category:'Stories',difficulty:'Advanced'}).length>0);
});

test('film timecodes and restored media notes, session and vocabulary preserve their sources',()=>{
  assert.equal(parsePosition('1:02:09'),3729);
  assert.equal(parsePosition('12:43'),763);
  assert.ok(Number.isNaN(parsePosition('1:60')));
  const state=initialState();
  state.immersion.items['cru-jesus-film']={started:true,watches:0,favourite:true,position:900,notes:'Compare two scenes',sessions:[
    {start:0,end:900,notes:'A scene with Visto',partner:true,assessment:'Understood'},
  ]};
  state.cards.push({id:'custom-123',term:'Test',gloss:'Example',partner:true,
    mediaId:'cru-jesus-film',notes:'Personal note',timestamp:'4:15'});
  const restored=validateState(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored.cards,state.cards);
  assert.deepEqual(restored.immersion.items['cru-jesus-film'].sessions,state.immersion.items['cru-jesus-film'].sessions);
  assert.equal(restored.immersion.items['cru-jesus-film'].position,900);
  assert.equal(completed(restored,'cru-jesus-film'),false);
});

test('daily media activities always resolve to the catalog and prioritise beginner stories',()=>{
  const state=initialState();
  const quests=Array.from({length:16},(_,i)=>immersionQuest(state,`2026-12-${10+i}`,media));
  assert.ok(quests.every(quest=>byMediaId.has(quest.mediaId)&&!byMediaId.get(quest.mediaId).religious));
  assert.ok(quests.filter(quest=>byMediaId.get(quest.mediaId).readingLevel===1).length>8);
});
