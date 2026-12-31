/* Campaign totals: change these three lines and the whole page updates. */
const CAMPAIGN = {
  raised: 8813427,
  goal: 9436350,
  asOf: 'December 31, 2026',
};
{
const usd=n=>'$'+Math.round(n).toLocaleString('en-US'),{raised,goal,asOf}=CAMPAIGN,left=Math.max(0,goal-raised),k=Math.min(1,raised/goal);
const val={raised:usd(raised),goal:usd(goal),left:usd(left),leftShort:left>=1e6?`$${(left/1e6).toFixed(1).replace(/\.0$/,'')} million`:usd(left>=1e5?Math.round(left/1e4)*1e4:left),pct:Math.floor(k*100)+'%',asOf};
document.querySelectorAll('[data-c]').forEach(e=>e.textContent=val[e.dataset.c]);

/* court: the ball travels from the left baseline to the right hoop */
const x=30+1140*k,L='fill="none" stroke="#fff" stroke-width="5"';
document.getElementById('court').innerHTML=`<rect width="1200" height="250" fill="#dda85c"/><rect x="30" y="20" width="${x-30}" height="210" fill="#c63d17"/>
<g ${L}><rect x="30" y="20" width="1140" height="210"/><path d="M600 20V230"/><circle cx="600" cy="125" r="42"/><path d="M30 85H190V165H30M1170 85H1010V165H1170M190 85a40 40 0 0 1 0 80M1010 85a40 40 0 0 0 0 80M30 32H100a130 93 0 0 1 0 186H30M1170 32H1100a130 93 0 0 0 0 186H1170"/><circle cx="66" cy="125" r="11"/><circle cx="1134" cy="125" r="11"/></g>
<g transform="translate(${x} 125)"><circle r="33" fill="#f08a34" stroke="#17202c" stroke-width="4"/><path d="M-33 0H33M0-33V33M-23-23a33 33 0 0 1 0 46M23-23a33 33 0 0 0 0 46" fill="none" stroke="#17202c" stroke-width="3.5"/></g>`;

/* simplified floor plans, in feet; left is north */
const room=([n,x,y,w,h,c='#fff',t])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#17202c" stroke-width=".7"/>`+(n?n.split('|').map((s,i,a)=>`<text x="${x+w/2}" y="${y+h/2+1.5+(i-(a.length-1)/2)*4.9}"${t?` transform="rotate(-90 ${x+w/2} ${y+h/2})"`:''}>${s}</text>`).join(''):'');
const g='#d5dbe2',b='#bcd6f0',o='#f7c9a8',m='#f2cf95';
const line='fill="none" stroke="#c63d17" stroke-width=".6"';
document.getElementById('p1').innerHTML=[['',0,0,77.3,101.3,m],['',77.3,41,34.2,21,'#fff'],['',77.3,31,38.7,10,'#fff'],['Community|space',96.7,62,19.3,41.3,o,1],['Kitchen',96.7,8.5,19.3,22.5,b],['Rest-|rooms',77.3,0,19.4,31,g],['',96.7,0,19.3,8.5,g],['Office',86,62,10.7,31,b,1],['Storage',77.3,71,8.7,20,g,1],['Elev.',77.3,62,8.7,9,g],['',77.3,91,19.4,12.3,g]].map(room).join('')
 +`<g ${line}><rect x="9.8" y="8.5" width="50.5" height="84.5"/><path d="M9.8 50.7H60.3M25.5 8.5V28H44.5V8.5M25.5 93V73.5H44.5V93M15.5 8.5V17a19.6 17 0 0 0 39 0V8.5M15.5 93V84.5a19.6 17 0 0 1 39 0V93"/><circle cx="35" cy="50.7" r="6"/></g><rect x="26" y="37" width="18" height="6.4" fill="${m}"/><text x="35" y="41.7">Gym</text><path d="M111.5 45v13" stroke="#c63d17" stroke-width="2"/><text x="87" y="53">Lobby</text><text x="104.5" y="52.8" style="font-size:3.4px;fill:#c63d17">Entry</text>`;
document.getElementById('p2').innerHTML=[['Open to gym below',0,0,69.5,101.3,'#faf1e0'],['',69.5,0,42,103.3,'#fff'],['Classroom',96.7,0,19.3,42,o,1],['Classroom',96.7,60,19.3,43.3,o,1],['Tech',69.5,8.5,17.5,23.5,b],['Games',87,0,9.7,24.5,b,1],['',87,24.5,9.7,8,g],['',69.5,0,17.5,8.5,g],['Stairs',77.3,32.5,12,8.5,g],['Elev.',77.3,62,8.7,9,g],['Office',86,60,10.7,17.5,b,1],['',77.3,71,8.7,15,g],['',86,77.5,10.7,8.5,g],['',77.3,86,19.4,17.3,g]].map(room).join('')
 +`<text x="92" y="52">Games lounge</text><text x="73.4" y="80" transform="rotate(-90 73.4 78.5)" style="font-size:3.4px">Gym overlook</text>`;

/* gifts needed to close the gap */
const G=[100,250,1000,5000,10000,50000],mx=Math.log(left/G[0]+1);
document.getElementById('gaps').innerHTML=G.map(a=>{const n=Math.ceil(left/a);return `<li><b>${usd(a)}</b><span><i style="width:${Math.max(1,60*n/Math.ceil(left/G[0]))}%"></i>${n.toLocaleString('en-US')} gifts</span></li>`}).join('');

/* share, and a year-end note that shows only on December 29 to 31, 2026 */
const sh=document.getElementById('share');
sh.onclick=async()=>{const url=location.href.split('#')[0];try{if(navigator.share)await navigator.share({title:document.title,url});else{await navigator.clipboard.writeText(url);sh.textContent='Link copied'}}catch(e){if(e.name!=='AbortError')sh.textContent=url}};
const now=new Date();document.getElementById('yearend').hidden=!(now.getFullYear()===2026&&now.getMonth()===11&&now.getDate()>=29);

/* load the 3D model only when someone scrolls near it */
const wait=document.getElementById('wait'),add=s=>new Promise((y,n)=>{const e=document.createElement('script');e.src=s;e.onload=y;e.onerror=n;document.body.append(e)});
const load=()=>{wait.textContent='Loading the 3D model…';add('lib/three.min.js').then(()=>add('lib/OrbitControls.js')).then(()=>add('model.js')).catch(()=>{wait.textContent='The 3D model could not load. Try reloading the page.'})};
if('IntersectionObserver' in self){const io=new IntersectionObserver(e=>{if(e.some(q=>q.isIntersecting)){io.disconnect();load()}},{rootMargin:'500px'});io.observe(document.getElementById('stage'))}else load();
}
