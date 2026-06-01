'use strict';

// ─── Aliases ──────────────────────────────────────────────────────────────────
const { useState, useMemo, useEffect, createElement: h } = React;

// ─── Theme ────────────────────────────────────────────────────────────────────
function getTimeOfDay() {
  const hr = new Date().getHours();
  if (hr >= 6  && hr < 10) return 'dawn';
  if (hr >= 10 && hr < 18) return 'day';
  if (hr >= 18 && hr < 21) return 'dusk';
  return 'night';
}

const THEMES = {
  dawn: {
    bg:           'linear-gradient(160deg,#F2D6C8 0%,#EEC4B8 40%,#E8B5B0 100%)',
    card:         'rgba(255,240,235,0.60)',
    cardBorder:   'rgba(205,155,140,0.25)',
    text:         '#4A2820',
    textMid:      '#8A5A50',
    textFaint:    '#C49888',
    navBorder:    'rgba(210,160,148,0.35)',
    ringBg:       'rgba(210,160,148,0.20)',
    tabActive:    '#B05040',
    tabInactive:  '#C49888',
    inputBg:      'rgba(255,240,235,0.5)',
    barBg:        'rgba(210,160,148,0.25)',
    surface:      'rgba(255,235,228,0.55)',
    label:        'dawn',
  },
  day: {
    bg:           'linear-gradient(160deg,#F5D8CC 0%,#F0C8BC 35%,#EAB8B4 70%,#E8C0BE 100%)',
    card:         'rgba(255,244,240,0.65)',
    cardBorder:   'rgba(210,160,145,0.22)',
    text:         '#3D1E16',
    textMid:      '#7A4A3E',
    textFaint:    '#B89088',
    navBorder:    'rgba(215,165,152,0.38)',
    ringBg:       'rgba(215,165,152,0.22)',
    tabActive:    '#A84838',
    tabInactive:  '#B89088',
    inputBg:      'rgba(255,244,240,0.55)',
    barBg:        'rgba(215,165,152,0.22)',
    surface:      'rgba(255,238,232,0.60)',
    label:        'day',
  },
  dusk: {
    bg:           'linear-gradient(160deg,#2A1E28 0%,#1E1820 50%,#181420 100%)',
    card:         'rgba(38,25,34,0.75)',
    cardBorder:   'rgba(110,70,90,0.18)',
    text:         '#E8D8E0',
    textMid:      '#9A7A8A',
    textFaint:    '#5A3E4A',
    navBorder:    'rgba(120,80,100,0.25)',
    ringBg:       'rgba(80,50,65,0.30)',
    tabActive:    '#C08898',
    tabInactive:  '#5A3E4A',
    inputBg:      'rgba(38,25,34,0.65)',
    barBg:        'rgba(80,50,65,0.25)',
    surface:      'rgba(45,30,40,0.70)',
    label:        'dusk',
  },
  night: {
    bg:           'linear-gradient(160deg,#0E1210 0%,#101814 60%,#0C1410 100%)',
    card:         'rgba(17,26,20,0.85)',
    cardBorder:   'rgba(40,70,50,0.18)',
    text:         '#D8E4DF',
    textMid:      '#5A7060',
    textFaint:    '#2E4038',
    navBorder:    'rgba(26,36,32,0.9)',
    ringBg:       'rgba(20,40,28,0.50)',
    tabActive:    '#7BAE9E',
    tabInactive:  '#2E4038',
    inputBg:      'rgba(17,26,20,0.80)',
    barBg:        'rgba(20,40,28,0.40)',
    surface:      'rgba(20,30,24,0.80)',
    label:        'night',
  },
};

// ─── Phase data ───────────────────────────────────────────────────────────────
const PHASES = {
  menstrual:  { label:'Menstrual',  color:'#C0574A', glow:'rgba(192,87,74,0.35)',   bg:'rgba(192,87,74,0.10)',   icon:'🌑', energy:30, work:35,  workTip:'Ideal for solo deep-work, writing, reviewing strategy. Avoid high-stakes presentations.', energyTip:"Your body is working hard. Honour fatigue — it's not laziness.",                                  days:'Days 1–5'  },
  follicular: { label:'Follicular', color:'#E8A85A', glow:'rgba(232,168,90,0.35)',  bg:'rgba(232,168,90,0.10)',  icon:'🌒', energy:72, work:78,  workTip:'Best phase for brainstorming, new projects, pitching ideas. Start things now.',             energyTip:'Estrogen is rising — lean into it with new challenges and social energy.',            days:'Days 6–13' },
  ovulation:  { label:'Ovulation',  color:'#7BAE9E', glow:'rgba(123,174,158,0.40)', bg:'rgba(123,174,158,0.10)', icon:'🌕', energy:95, work:92,  workTip:'Schedule your most important meetings, pitches, and negotiations. You\'re at your sharpest.', energyTip:'Testosterone and estrogen peak together. You feel magnetic — use it.',                  days:'Days 14–16'},
  luteal:     { label:'Luteal',     color:'#8B7FA6', glow:'rgba(139,127,166,0.35)', bg:'rgba(139,127,166,0.10)', icon:'🌖', energy:55, work:50,  workTip:'Great for editing, completing tasks, critical analysis. Avoid starting new things.',        energyTip:'Progesterone rises — you may feel inward and sensitive. That\'s data, not failure.',  days:'Days 17–28'},
};

const FLOW     = ['Spotting','Light','Medium','Heavy'];
const MOODS    = ['😊','😌','😔','😤','😴','🤒','💪','🌀'];
const SYMPTOMS = ['Cramps','Bloating','Headache','Fatigue','Back pain','Mood swings','Breast tenderness','Nausea','Cravings','Spotting'];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function dateKey(y,m,d){ return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`; }
function daysInMonth(y,m){ return new Date(y,m+1,0).getDate(); }
function firstDay(y,m){ return new Date(y,m,1).getDay(); }
function monthName(y,m){ return new Date(y,m).toLocaleString('en-US',{month:'long'}); }

function loadLogs(){
  try { return JSON.parse(localStorage.getItem('cycle_logs')||'{}'); }
  catch(e){ return {}; }
}
function saveLogs(logs){
  try { localStorage.setItem('cycle_logs', JSON.stringify(logs)); }
  catch(e){}
}

function predictCycle(logs){
  const starts = Object.entries(logs)
    .filter(([,v])=>v.phase==='menstrual')
    .map(([k])=>{ const [y,mo,d]=k.split('-').map(Number); return new Date(y,mo-1,d); })
    .sort((a,b)=>a-b);
  if(starts.length<2) return null;
  const cycles=[];
  for(let i=1;i<starts.length;i++){
    const diff=(starts[i]-starts[i-1])/86400000;
    if(diff>15&&diff<45) cycles.push(diff);
  }
  if(!cycles.length) return null;
  const avg=Math.round(cycles.reduce((a,b)=>a+b,0)/cycles.length);
  const next=new Date(starts[starts.length-1]);
  next.setDate(next.getDate()+avg);
  return {date:next,avg};
}

function todayPhase(logs){
  const t=new Date();
  return logs[dateKey(t.getFullYear(),t.getMonth(),t.getDate())]?.phase||null;
}

function describeArc(cx,cy,r,s0,e0){
  const rad=d=>((d-90)*Math.PI/180);
  const s={x:cx+r*Math.cos(rad(s0)),y:cy+r*Math.sin(rad(s0))};
  const e={x:cx+r*Math.cos(rad(e0)),y:cy+r*Math.sin(rad(e0))};
  return `M ${s.x} ${s.y} A ${r} ${r} 0 ${e0-s0>180?1:0} 1 ${e.x} ${e.y}`;
}

// ─── CycleWheel ───────────────────────────────────────────────────────────────
function CycleWheel({currentPhase,onSelect,theme}){
  const segs=[
    {key:'menstrual', s:0,  e:64 },
    {key:'follicular',s:66, e:166},
    {key:'ovulation', s:168,e:210},
    {key:'luteal',    s:212,e:358},
  ];
  const [hov,setHov]=useState(null);
  const active=hov||currentPhase;

  return h('div',{style:{position:'relative',width:260,height:260,margin:'0 auto'}},
    h('svg',{width:260,height:260,style:{position:'absolute',top:0,left:0}},
      h('defs',null,
        Object.entries(PHASES).map(([k])=>
          h('filter',{key:k,id:`glow-${k}`,x:'-50%',y:'-50%',width:'200%',height:'200%'},
            h('feGaussianBlur',{stdDeviation:6,result:'blur'}),
            h('feMerge',null,h('feMergeNode',{in:'blur'}),h('feMergeNode',{in:'SourceGraphic'}))
          )
        )
      ),
      h('circle',{cx:130,cy:130,r:100,fill:'none',stroke:theme.ringBg,strokeWidth:28}),
      ...segs.map(({key,s,e})=>{
        const p=PHASES[key], isA=active===key, r=isA?103:100;
        return h('path',{
          key,d:describeArc(130,130,r,s,e),
          fill:'none',stroke:p.color,
          strokeWidth:isA?34:26,strokeLinecap:'round',
          opacity:active&&!isA?0.22:1,
          filter:isA?`url(#glow-${key})`:undefined,
          style:{cursor:'pointer',transition:'all 0.3s ease'},
          onMouseEnter:()=>setHov(key),
          onMouseLeave:()=>setHov(null),
          onClick:()=>onSelect(key),
        });
      }),
      ...segs.map(({key,s,e})=>{
        const mid=(s+e)/2, rad=((mid-90)*Math.PI/180);
        return h('text',{
          key:`icon-${key}`,
          x:130+100*Math.cos(rad),y:130+100*Math.sin(rad),
          textAnchor:'middle',dominantBaseline:'middle',
          fontSize:14,style:{pointerEvents:'none'},
        }, PHASES[key].icon);
      })
    ),
    h('div',{style:{position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',textAlign:'center',width:130,transition:'all 0.3s ease'}},
      active
        ? h('div',null,
            h('div',{style:{fontSize:22,marginBottom:4}}, PHASES[active].icon),
            h('div',{style:{fontSize:13,fontFamily:"'Cormorant Garamond',serif",color:PHASES[active].color,fontWeight:600,letterSpacing:0.5}}, PHASES[active].label),
            h('div',{style:{fontSize:10,fontFamily:"'DM Mono',monospace",color:theme.textFaint,marginTop:2,letterSpacing:1}}, PHASES[active].days)
          )
        : h('div',null,
            h('div',{style:{fontSize:11,fontFamily:"'DM Mono',monospace",color:theme.textFaint,letterSpacing:2,textTransform:'uppercase'}},'your'),
            h('div',{style:{fontSize:16,fontFamily:"'Cormorant Garamond',serif",color:theme.textMid,marginTop:2}},'cycle')
          )
    )
  );
}

// ─── EnergyBar ────────────────────────────────────────────────────────────────
function EnergyBar({label,value,color,glow,tip,theme}){
  return h('div',{style:{marginBottom:14}},
    h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'baseline',marginBottom:6}},
      h('span',{style:{fontSize:10,fontFamily:"'DM Mono',monospace",color:theme.textMid,letterSpacing:2,textTransform:'uppercase'}},label),
      h('span',{style:{fontSize:18,fontFamily:"'Cormorant Garamond',serif",color,fontWeight:600}},`${value}%`)
    ),
    h('div',{style:{height:6,background:theme.barBg,borderRadius:3,overflow:'hidden'}},
      h('div',{style:{height:'100%',width:`${value}%`,background:`linear-gradient(90deg,${color}88,${color})`,borderRadius:3,boxShadow:`0 0 10px ${glow}`,transition:'width 0.8s cubic-bezier(.4,0,.2,1)'}})
    ),
    h('div',{style:{fontSize:10,fontFamily:"'DM Mono',monospace",color:theme.textFaint,marginTop:5,lineHeight:1.5}},tip)
  );
}

// ─── DayCell ──────────────────────────────────────────────────────────────────
function DayCell({day,log,isToday,isPredicted,onClick,theme}){
  const phase=log?.phase, color=phase?PHASES[phase].color:null;
  const [hov,setHov]=useState(false);
  return h('div',{
    onClick,
    onMouseEnter:()=>setHov(true),
    onMouseLeave:()=>setHov(false),
    onTouchStart:()=>setHov(true),
    onTouchEnd:()=>setHov(false),
    style:{
      aspectRatio:'1',borderRadius:8,display:'flex',flexDirection:'column',
      alignItems:'center',justifyContent:'center',cursor:'pointer',
      background:phase?PHASES[phase].bg:'transparent',
      border:isToday?`1.5px solid ${color||theme.tabActive}`:isPredicted?'1px dashed rgba(192,87,74,0.3)':'1px solid transparent',
      transform:hov?'scale(1.08)':'scale(1)',
      transition:'transform 0.15s ease',
      gap:2,WebkitTapHighlightColor:'transparent',
    }},
    h('span',{style:{fontSize:12,fontFamily:"'DM Mono',monospace",color:isToday?(color||theme.tabActive):phase?color:theme.textFaint,fontWeight:isToday?500:300}},day),
    phase&&h('div',{style:{width:4,height:4,borderRadius:'50%',background:color,boxShadow:`0 0 6px ${PHASES[phase].glow}`}}),
    log?.mood&&h('div',{style:{fontSize:7}},log.mood)
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
function App(){
  const today=new Date();
  const todayStr=dateKey(today.getFullYear(),today.getMonth(),today.getDate());

  const [tod,setTod]=useState(getTimeOfDay());
  useEffect(()=>{
    const id=setInterval(()=>setTod(getTimeOfDay()),60000);
    return ()=>clearInterval(id);
  },[]);
  const theme=THEMES[tod];
  const isLight=tod==='day'||tod==='dawn';

  const [year,setYear]   =useState(today.getFullYear());
  const [month,setMonth] =useState(today.getMonth());
  const [logs,setLogs]   =useState(loadLogs);
  const [view,setView]   =useState('home');
  const [selected,setSelected]=useState(null);
  const [editLog,setEditLog]  =useState({phase:null,flow:null,symptoms:[],mood:null,note:''});
  const [wheelPhase,setWheelPhase]=useState(null);

  // Persist logs to localStorage on every change
  useEffect(()=>{ saveLogs(logs); },[logs]);

  const prediction=useMemo(()=>predictCycle(logs),[logs]);
  const activePhase=todayPhase(logs);
  const phaseData=activePhase?PHASES[activePhase]:null;

  const days=daysInMonth(year,month);
  const first=firstDay(year,month);

  function openDay(day){
    const key=dateKey(year,month,day);
    setSelected(key);
    const ex=logs[key]||{};
    setEditLog({phase:ex.phase||null,flow:ex.flow||null,symptoms:ex.symptoms||[],mood:ex.mood||null,note:ex.note||''});
    setView('log');
  }
  function save(){ setLogs(p=>({...p,[selected]:{...editLog}})); setView('calendar'); }
  function clear(){ setLogs(p=>{const c={...p};delete c[selected];return c;}); setView('calendar'); }
  function toggleSym(s){ setEditLog(p=>({...p,symptoms:p.symptoms.includes(s)?p.symptoms.filter(x=>x!==s):[...p.symptoms,s]})); }
  const prevM=()=>{ if(month===0){setMonth(11);setYear(y=>y-1);}else setMonth(m=>m-1); };
  const nextM=()=>{ if(month===11){setMonth(0);setYear(y=>y+1);}else setMonth(m=>m+1); };

  const loggedDays=Object.keys(logs).length;
  const periodDays=Object.values(logs).filter(v=>v.phase==='menstrual').length;
  const symCount={};
  Object.values(logs).forEach(v=>(v.symptoms||[]).forEach(s=>{symCount[s]=(symCount[s]||0)+1;}));
  const topSym=Object.entries(symCount).sort((a,b)=>b[1]-a[1]).slice(0,3);

  const card=(extra={})=>({background:theme.card,border:`1px solid ${theme.cardBorder}`,borderRadius:12,backdropFilter:'blur(12px)',WebkitBackdropFilter:'blur(12px)',...extra});
  const mono={fontFamily:"'DM Mono',monospace"};
  const serif={fontFamily:"'Cormorant Garamond',serif"};

  const TOD_ICONS={dawn:'🌅',day:'☀️',dusk:'🌆',night:'🌙'};

  // ── Render ──
  return h('div',{style:{minHeight:'100vh',background:theme.bg,color:theme.text,...serif,transition:'background 2s ease,color 0.6s ease'}},

    // NAV
    h('nav',{style:{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'20px 24px 16px',borderBottom:`1px solid ${theme.navBorder}`,maxWidth:520,margin:'0 auto'}},
      h('div',null,
        h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:3,textTransform:'uppercase',marginBottom:2}},'Private'),
        h('div',{style:{fontSize:22,fontWeight:300,letterSpacing:0.5,color:theme.text}},'Cycle Journal')
      ),
      h('div',{style:{textAlign:'right',display:'flex',flexDirection:'column',alignItems:'flex-end',gap:4}},
        h('span',{style:{fontSize:13,opacity:0.6}},TOD_ICONS[tod]),
        h('div',{style:{fontSize:10,...mono,color:theme.textFaint,lineHeight:1.8}},
          today.toLocaleDateString('en-US',{weekday:'short',day:'numeric',month:'short'})
        ),
        activePhase&&h('div',{style:{fontSize:11,...mono,color:phaseData.color}},phaseData.label)
      )
    ),

    // TABS
    h('div',{style:{display:'flex',borderBottom:`1px solid ${theme.navBorder}`,maxWidth:520,margin:'0 auto'}},
      [['home','Today'],['calendar','Calendar'],['insights','Insights']].map(([t,l])=>
        h('button',{key:t,className:'tab-btn',onClick:()=>setView(t),style:{
          flex:1,background:'none',border:'none',padding:'11px 0',
          fontSize:11,...mono,letterSpacing:2,textTransform:'uppercase',
          color:view===t?theme.tabActive:theme.tabInactive,
          borderBottom:view===t?`2px solid ${theme.tabActive}`:'2px solid transparent',
          marginBottom:-1,
        }},l)
      )
    ),

    h('div',{style:{maxWidth:520,margin:'0 auto',padding:'24px 20px 60px'}},

      // ── HOME ──
      view==='home'&&h('div',{className:'fade-up'},
        h('div',{style:{textAlign:'center',marginBottom:8}},
          h('div',{style:{fontSize:11,...mono,color:theme.textFaint,letterSpacing:3,marginBottom:20,textTransform:'uppercase'}},
            activePhase?'you are here':'tap a phase to explore'
          ),
          h(CycleWheel,{currentPhase:activePhase||wheelPhase,onSelect:k=>setWheelPhase(k===wheelPhase?null:k),theme})
        ),

        (activePhase||wheelPhase)&&(()=>{
          const pk=activePhase||wheelPhase, pd=PHASES[pk];
          return h('div',{style:{...card(),margin:'20px 0 0',padding:'16px 18px',
            background:`linear-gradient(135deg,${pd.color}15,${theme.card})`,
            border:`1px solid ${pd.color}40`,transition:'all 0.3s ease',
          }},
            h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:12}},
              h('div',null,
                h('div',{style:{fontSize:11,...mono,color:pd.color,letterSpacing:2,textTransform:'uppercase',marginBottom:3}},
                  `${activePhase?'current phase':'phase info'} · ${pd.days}`
                ),
                h('div',{style:{fontSize:22,fontWeight:300,color:theme.text}},pd.label)
              ),
              h('div',{style:{fontSize:28}},pd.icon)
            ),
            h(EnergyBar,{label:'Energy level',   value:pd.energy,color:pd.color,glow:pd.glow,tip:pd.energyTip,theme}),
            h(EnergyBar,{label:'Work performance',value:pd.work,  color:pd.color,glow:pd.glow,tip:pd.workTip,  theme})
          );
        })(),

        prediction&&h('div',{style:{...card({padding:'16px 18px',marginTop:16})}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:8}},'Next period'),
          h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center'}},
            h('div',{style:{fontSize:18,fontWeight:300,color:'#C0574A'}},
              prediction.date.toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long'})
            ),
            h('div',{style:{fontSize:10,...mono,color:theme.textFaint,textAlign:'right'}},`avg\n${prediction.avg}d`)
          ),
          (()=>{const diff=Math.round((prediction.date-today)/86400000);return diff>0&&h('div',{style:{fontSize:11,...mono,color:theme.textFaint,marginTop:6}},`in ${diff} day${diff!==1?'s':''}`);})()
        ),

        !activePhase&&!wheelPhase&&!prediction&&h('div',{style:{textAlign:'center',padding:'32px 0 0',color:theme.textFaint,fontSize:13,...mono,lineHeight:1.8}},
          'Log your first day on the Calendar\nto see your cycle here.'
        )
      ),

      // ── CALENDAR ──
      view==='calendar'&&h('div',{className:'fade-up'},
        h('div',{style:{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:18}},
          h('button',{onClick:prevM,style:{background:'none',border:`1px solid ${theme.navBorder}`,color:theme.textMid,borderRadius:6,padding:'6px 13px',fontSize:14,cursor:'pointer'}},'←'),
          h('span',{style:{fontSize:18,fontWeight:300}},`${monthName(year,month)} ${year}`),
          h('button',{onClick:nextM,style:{background:'none',border:`1px solid ${theme.navBorder}`,color:theme.textMid,borderRadius:6,padding:'6px 13px',fontSize:14,cursor:'pointer'}},'→')
        ),
        h('div',{style:{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:4,marginBottom:6}},
          ['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>h('div',{key:d,style:{textAlign:'center',fontSize:9,...mono,color:theme.textFaint,letterSpacing:1}},d))
        ),
        h('div',{style:{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:4}},
          [...Array(first)].map((_,i)=>h('div',{key:`e${i}`})),
          [...Array(days)].map((_,i)=>{
            const d=i+1,key=dateKey(year,month,d),log=logs[key],isToday=key===todayStr;
            const isPredicted=prediction&&(()=>{const p=prediction.date;return p.getFullYear()===year&&p.getMonth()===month&&p.getDate()===d;})();
            return h(DayCell,{key:d,day:d,log,isToday,isPredicted,onClick:()=>openDay(d),theme});
          })
        ),
        h('div',{style:{display:'flex',flexWrap:'wrap',gap:10,marginTop:18}},
          Object.entries(PHASES).map(([k,p])=>
            h('div',{key:k,style:{display:'flex',alignItems:'center',gap:5}},
              h('div',{style:{width:7,height:7,borderRadius:'50%',background:p.color,boxShadow:`0 0 5px ${p.glow}`}}),
              h('span',{style:{fontSize:10,...mono,color:theme.textFaint}},p.label)
            )
          )
        )
      ),

      // ── LOG ──
      view==='log'&&selected&&h('div',{className:'fade-up'},
        h('div',{style:{display:'flex',alignItems:'center',gap:12,marginBottom:24}},
          h('button',{onClick:()=>{setView('calendar');setSelected(null);},style:{background:'none',border:'none',color:theme.tabActive,...mono,fontSize:12,cursor:'pointer',padding:0}},'← back'),
          h('span',{style:{fontSize:13,...mono,color:theme.textFaint}},selected)
        ),

        // Phase picker
        h('div',{style:{marginBottom:22}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:10}},'Phase'),
          h('div',{style:{display:'flex',flexWrap:'wrap',gap:8}},
            Object.entries(PHASES).map(([k,p])=>
              h('button',{key:k,className:'pill-btn',onClick:()=>setEditLog(prev=>({...prev,phase:prev.phase===k?null:k})),style:{
                background:editLog.phase===k?p.bg:'transparent',
                border:`1px solid ${editLog.phase===k?p.color:theme.navBorder}`,
                color:editLog.phase===k?p.color:theme.textMid,
                borderRadius:20,padding:'7px 15px',fontSize:12,
                display:'flex',alignItems:'center',gap:6,
              }},h('span',null,p.icon),p.label)
            )
          )
        ),

        // Energy preview
        editLog.phase&&h('div',{style:{...card({padding:'14px 16px',marginBottom:22}),
          background:`linear-gradient(135deg,${PHASES[editLog.phase].color}12,${theme.card})`,
          border:`1px solid ${PHASES[editLog.phase].color}35`,
        }},
          h('div',{style:{fontSize:10,...mono,color:PHASES[editLog.phase].color,letterSpacing:2,textTransform:'uppercase',marginBottom:8}},'Expected today'),
          h('div',{style:{display:'flex',gap:20}},
            h('div',null,h('div',{style:{fontSize:22,fontWeight:300,color:PHASES[editLog.phase].color}},`${PHASES[editLog.phase].energy}%`),h('div',{style:{fontSize:9,...mono,color:theme.textFaint,letterSpacing:1}},'ENERGY')),
            h('div',null,h('div',{style:{fontSize:22,fontWeight:300,color:PHASES[editLog.phase].color}},`${PHASES[editLog.phase].work}%`),h('div',{style:{fontSize:9,...mono,color:theme.textFaint,letterSpacing:1}},'WORK')),
            h('div',{style:{flex:1,alignSelf:'center'}},h('div',{style:{fontSize:11,...mono,color:theme.textMid,lineHeight:1.5}},PHASES[editLog.phase].workTip.split('.')[0]+'.'))
          )
        ),

        // Flow
        editLog.phase==='menstrual'&&h('div',{style:{marginBottom:22}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:10}},'Flow'),
          h('div',{style:{display:'flex',gap:8}},
            FLOW.map(f=>h('button',{key:f,className:'pill-btn',onClick:()=>setEditLog(p=>({...p,flow:p.flow===f?null:f})),style:{
              background:editLog.flow===f?'rgba(192,87,74,0.12)':'transparent',
              border:`1px solid ${editLog.flow===f?'#C0574A':theme.navBorder}`,
              color:editLog.flow===f?'#C0574A':theme.textMid,
              borderRadius:20,padding:'6px 12px',fontSize:11,
            }},f))
          )
        ),

        // Mood
        h('div',{style:{marginBottom:22}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:10}},'Mood'),
          h('div',{style:{display:'flex',gap:8,flexWrap:'wrap'}},
            MOODS.map(m=>h('button',{key:m,onClick:()=>setEditLog(p=>({...p,mood:p.mood===m?null:m})),style:{
              background:editLog.mood===m?theme.surface:'transparent',
              border:`1px solid ${editLog.mood===m?theme.tabActive:theme.navBorder}`,
              borderRadius:8,padding:'7px 10px',fontSize:18,cursor:'pointer',
              transform:editLog.mood===m?'scale(1.15)':'scale(1)',
              transition:'transform 0.15s ease',
              WebkitTapHighlightColor:'transparent',
            }},m))
          )
        ),

        // Symptoms
        h('div',{style:{marginBottom:22}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:10}},'Symptoms'),
          h('div',{style:{display:'flex',flexWrap:'wrap',gap:7}},
            SYMPTOMS.map(s=>h('button',{key:s,className:'pill-btn',onClick:()=>toggleSym(s),style:{
              background:editLog.symptoms.includes(s)?'rgba(139,127,166,0.12)':'transparent',
              border:`1px solid ${editLog.symptoms.includes(s)?'#8B7FA6':theme.navBorder}`,
              color:editLog.symptoms.includes(s)?'#8B7FA6':theme.textMid,
              borderRadius:20,padding:'6px 12px',fontSize:11,
            }},s))
          )
        ),

        // Note
        h('div',{style:{marginBottom:26}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:8}},'Note'),
          h('textarea',{value:editLog.note,onChange:e=>setEditLog(p=>({...p,note:e.target.value})),
            placeholder:'anything else on your mind...',rows:3,
            style:{width:'100%',background:theme.inputBg,border:`1px solid ${theme.navBorder}`,
              color:theme.text,...mono,fontSize:12,padding:'10px 12px',resize:'none',lineHeight:1.6,
            }
          })
        ),

        h('div',{style:{display:'flex',gap:10}},
          h('button',{onClick:save,style:{flex:1,background:theme.tabActive,color:isLight?'#fff':'#0D1511',border:'none',borderRadius:8,padding:'13px',fontSize:12,...mono,letterSpacing:1,cursor:'pointer'}},'Save day'),
          h('button',{onClick:clear,style:{background:'transparent',color:theme.textMid,border:`1px solid ${theme.navBorder}`,borderRadius:8,padding:'13px 16px',fontSize:11,...mono,cursor:'pointer'}},'Clear')
        )
      ),

      // ── INSIGHTS ──
      view==='insights'&&h('div',{className:'fade-up'},
        h('div',{style:{fontSize:22,fontWeight:300,color:theme.text,marginBottom:20}},'Patterns'),

        h('div',{style:{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:10,marginBottom:16}},
          [{label:'Days logged',value:loggedDays},{label:'Period days',value:periodDays},{label:'Avg cycle',value:prediction?`${prediction.avg}d`:'—'}].map(s=>
            h('div',{key:s.label,style:{...card({padding:'14px 12px',textAlign:'center'})}},
              h('div',{style:{fontSize:24,fontWeight:300,color:theme.tabActive,marginBottom:4}},s.value),
              h('div',{style:{fontSize:9,...mono,color:theme.textFaint,letterSpacing:1}},s.label)
            )
          )
        ),

        loggedDays>0&&h('div',{style:{...card({padding:'16px',marginBottom:14})}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:14}},'Phase breakdown'),
          Object.entries(PHASES).map(([k,p])=>{
            const count=Object.values(logs).filter(v=>v.phase===k).length;
            if(!count) return null;
            return h('div',{key:k,style:{marginBottom:12}},
              h('div',{style:{display:'flex',justifyContent:'space-between',marginBottom:5}},
                h('span',{style:{fontSize:12,...mono,color:p.color}},p.label),
                h('span',{style:{fontSize:12,...mono,color:theme.textFaint}},`${count}d · energy ${p.energy}%`)
              ),
              h('div',{style:{height:4,background:theme.barBg,borderRadius:2,overflow:'hidden'}},
                h('div',{style:{height:'100%',width:`${(count/loggedDays)*100}%`,background:p.color,borderRadius:2,boxShadow:`0 0 8px ${p.glow}`}})
              )
            );
          })
        ),

        h('div',{style:{...card({padding:'16px',marginBottom:14})}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:14}},'Energy & work guide'),
          Object.entries(PHASES).map(([k,p],i,arr)=>
            h('div',{key:k,style:{marginBottom:16,paddingBottom:16,borderBottom:i<arr.length-1?`1px solid ${theme.navBorder}`:'none'}},
              h('div',{style:{display:'flex',alignItems:'center',gap:8,marginBottom:8}},
                h('span',{style:{fontSize:16}},p.icon),
                h('span',{style:{fontSize:13,color:p.color,fontWeight:300}},p.label),
                h('span',{style:{fontSize:9,...mono,color:theme.textFaint,marginLeft:'auto'}},p.days)
              ),
              h('div',{style:{display:'flex',gap:12,marginBottom:8}},
                [['ENERGY',p.energy],['WORK',p.work]].map(([lbl,val])=>
                  h('div',{key:lbl,style:{flex:1}},
                    h('div',{style:{fontSize:9,...mono,color:theme.textFaint,letterSpacing:1,marginBottom:3}},lbl),
                    h('div',{style:{height:3,background:theme.barBg,borderRadius:2}},
                      h('div',{style:{height:'100%',width:`${val}%`,background:p.color,borderRadius:2}})
                    )
                  )
                )
              ),
              h('div',{style:{fontSize:11,...mono,color:theme.textMid,lineHeight:1.6}},p.workTip)
            )
          )
        ),

        topSym.length>0&&h('div',{style:{...card({padding:'16px'})}},
          h('div',{style:{fontSize:10,...mono,color:theme.textFaint,letterSpacing:2,textTransform:'uppercase',marginBottom:12}},'Top symptoms'),
          topSym.map(([s,n])=>
            h('div',{key:s,style:{display:'flex',justifyContent:'space-between',marginBottom:8}},
              h('span',{style:{fontSize:13,fontWeight:300,color:theme.textMid}},s),
              h('span',{style:{fontSize:11,...mono,color:theme.textFaint}},`×${n}`)
            )
          )
        ),

        loggedDays===0&&h('div',{style:{textAlign:'center',padding:40,color:theme.textFaint,...mono,fontSize:12,lineHeight:1.8}},
          'Log some days first. Patterns will appear here.'
        )
      )
    )
  );
}

// ─── Mount ────────────────────────────────────────────────────────────────────
const root = ReactDOM.createRoot(document.getElementById('app'));
root.render(h(App));
