const namToons = 'https://www.youtube.com/@namtoonscomedy';
const tambula = 'https://tv.tambula.com.na/video-category/entertainment/';
const folktaleSource = 'https://www.ntn.org.na/folklores-recorded-for-heritage-week/';
const jesusSource = 'https://megavoice.com/media-cloud/m012573-the-jesus-film-kua-oshiwambo-kwanyama-video-bible/';
const walkingSource = 'https://megavoice.com/media-cloud/m035938-walking-with-jesus-kua-oshiwambo-kwanyama-video-bible/';

const namToonsEntry = ([id,title,duration],category,kind,query=title) => ({
  id:'namtoons-'+id,title,duration,category,kind,creator:'NamToons Comedy',
  language:'Oshiwambo',sourceUrl:namToons,
  fallbackUrl:'https://www.youtube.com/results?search_query='+encodeURIComponent('NamToons '+query),
  playback:'search',durationStatus:'Supplied listing',audience:'Unknown',
});

export const additions = [
  ...[
    ['oshilulu','Oshilulu',271], ['omupanu','Omupanu',301], ['otombo','Otombo',305],
    ['eeshau','Eeshau',359], ['stolen-taxi','Stolen Taxi',472], ['robbery','Robbery',544],
    ['endoli-takoshwa','Endoli Takoshwa',562], ['okavilo','Okavilo',602],
    ['atuli-oshimaliwa-shavakwa','Atuli Oshimaliwa Shavakwa',398], ['omakoko','Omakoko',305],
    ['va-flopa','Va Flopa',297], ['eeshuta','Eeshuta',321],
    ['omweengeli-wa-zaha','Omweengeli Wa Zaha',343], ['awa-kom-lunga','Awa Kom’Lunga',257],
    ['zaha-eshimana','Zaha Eshimana',291], ['tavake-osuuka','Tavake Osuuka',256], ['om-nhu','Om’nhu',198],
  ].map(item=>namToonsEntry(item,'Cartoons','Cartoon')),
  namToonsEntry(['meumbo-la-tate-shikukutu','Meumbo La Tate Shikukutu',4000],
    'Films','Animated feature film','Meumbo La Tate Shikukutu full movie'),
  namToonsEntry(['aveshe-2','Aveshe Full Movie 2',4771],'Films','Animated feature film'),
  namToonsEntry(['okatoo','Okatoo Full Video',1442],'Films','Animated film'),
  ...[
    ['Hamwamwa Returns Part 1',224,'hamwamwa-returns-part-1','tzouVYYuAPI'],
    ['Hamwamwa Returns Part 2',128,'hamwamwa-returns-part-2','SzMiwURFaus'],
    ['Hamwamwa Returns Part 3',130,'hamwamwa-returns-part-3','tTv3jsB0Suo'],
    ['Hamwamwa (Omkwanyama Otati) Part 4',239,'hamwamwa-omkwanyama-otati-part-4',null],
  ].map(([title,duration,slug,videoId],index)=>{
    const episodePage='https://tv.tambula.com.na/video/'+slug+'/';
    return {
      id:'hamwamwa-'+(index+1),title,category:'Series',seriesId:'hamwamwa',episode:index+1,
      creator:'Tambula TV (platform)',kind:'Series episode',duration,durationStatus:'Platform listing',
      language:'Oshiwambo',sourceUrl:tambula,
      directUrl:videoId?'https://www.youtube.com/watch?v='+videoId:episodePage,
      fallbackUrl:videoId?episodePage:null,playback:videoId?'verified-video':'sign-in',
      episodeVerified:true,
    };
  }),
  {
    id:'cru-jesus-film',title:'The Jesus Film',creator:'CRU',creatorRole:'Publisher',
    category:'Films',kind:'Live-action religious film',duration:7674,durationStatus:'Publisher runtime',
    language:'Oshiwambo',variety:'Confirmed Oshikwanyama',verification:'Publisher identifies Kwanyama',
    religious:true,sourceUrl:jesusSource,directUrl:'https://www.jesusfilm.org/watch/jesus.html/kwanyama.html',
    playback:'verified-film',audio:'Available',
  },
  ...[
    ['assurance-of-salvation','Assurance Of Salvation',1466],
    ['fellowship-of-believers','Fellowship Of Believers',1536],
    ['the-holy-spirit','The Holy Spirit',982],
    ['walking-in-the-spirit','Walking In The Spirit',1466],
    ['growing-in-christ','Growing In Christ',1757],
  ].map(([slug,title,duration],index)=>({
    id:'cru-walking-'+slug,title,creator:'CRU',creatorRole:'Publisher',episode:index+1,episodeVerified:true,
    category:'Series',kind:'Live-action religious episode',seriesId:'walking-with-jesus',
    language:'Oshiwambo',variety:'Confirmed Oshikwanyama',verification:'Publisher identifies Kwanyama',
    duration,durationStatus:'Publisher runtime',religious:true,sourceUrl:walkingSource,
    directUrl:'https://www.jesusfilm.org/watch/walking-with-jesus-africa.html/'+slug+'/kwanyama.html',
    playback:'verified-episode',audio:'Available',
  })),
  {
    id:'ntn-shiludede-shohamba',title:'Shiludede Shohamba',creator:'National Theatre of Namibia',
    performer:'Armas Shivute',category:'Stories',kind:'Traditional narrated folktale',
    language:'Oshiwambo',variety:'Confirmed Oshikwanyama',verification:'National Theatre of Namibia reference',
    sourceUrl:folktaleSource,directUrl:'https://www.youtube.com/watch?v=xyitem7hrks',playback:'verified-audio',
    preview:'https://ntn.org.na/wp-content/uploads/2020/09/NTN_Oshiwambo-1.mp3',audio:'Available',
    difficulty:'Intermediate',difficultyStatus:'Suggested for narrated folktales',
  },
];

export const collections = [
  {id:'hamwamwa',title:'Hamwamwa',reward:'Hamwamwa Film Reel'},
  {id:'walking-with-jesus',title:'Walking with Jesus',reward:'Walking with Jesus Film Reel'},
];
