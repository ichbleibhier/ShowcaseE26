/* THE REVIEW QUEUE. One entry per decision, in the order they are best taken.
   kind: "implemented" (built, needs an OK), "question" (owner's call between options),
   "concept" (direction for work not built yet). Pictures are real captures of the app
   at 393x852 with the same 74-session fixture on both sides of every comparison, unless
   a caption says otherwise. */
window.E26_REVIEWS = [
{
  id:"R01", num:"01", area:"Settings", kind:"implemented", beginner:"medium",
  title:"One way back on every Settings page",
  what:"The header at the top of each Settings page — the title and the way back.",
  problem:"Settings had two different designs for the same job. The main Settings page and Rest timer had a small <b>‹</b> beside a lowercase title. Every other page had a big bold title and a separate grey <b>“‹ Settings”</b> pill under it. Switching between them felt like two different apps. Several tiles also shared the same icon (three bar-charts, three discs), so the icons didn't help you find anything.",
  shots:[
    {label:"Before", src:"shots/R01-before-hub.webp", caption:"Settings — repeated icons"},
    {label:"After", src:"shots/R01-after-hub.webp", caption:"Settings — one icon per meaning"},
    {label:"Before", src:"shots/R01-before-page.webp", caption:"A settings page — big title + pill"},
    {label:"After", src:"shots/R01-after-page.webp", caption:"Same page — same header as everywhere else"}
  ],
  recommendation:"Approve. This is what iOS does (back chevron before the title), it matches the rest of Element 26, and nothing was removed."
},
{
  id:"R02", num:"02", area:"Workout", kind:"implemented", beginner:"high",
  title:"Name the workout tools, and explain the effort target",
  what:"The row of small buttons near the top of a live workout, and the chip that said “rpe 7 target”.",
  problem:"The four buttons were just icons (a target, a clock, a pin, a microphone). Their names only appeared as desktop hover tooltips, which never show on a phone — so a new user had to tap each one to find out. “rpe 7 target” is gym jargon with no explanation on the screen people see first.",
  shots:[
    {label:"Before", src:"shots/R02-before.webp", caption:"Unlabelled icons; “rpe 7 target”"},
    {label:"After", src:"shots/R02-after.webp", caption:"Gym mode · Less time · Other gym · Voice; “aim RPE 7” — tap it for what RPE means"}
  ],
  recommendation:"Approve. It costs 12px of height and removes the guesswork. Experienced lifters lose nothing — the buttons are in the same place and are now bigger targets."
},
{
  id:"R03", num:"03", area:"Body", kind:"implemented", beginner:"high",
  title:"Make the Body headline agree with its colour",
  what:"The one-line verdict at the top of the Body tab.",
  problem:"It said <b>“Doing fine”</b> next to an <b>amber</b> (caution) dot. People read colour faster than words, so the screen said two things at once. Amber here actually means “a normal day — don't chase a personal best”.",
  shots:[
    {label:"Before", src:"shots/R03-before.webp", caption:"“Doing fine” + amber dot"},
    {label:"After", src:"shots/R03-after.webp", caption:"“Train as normal” + amber dot"}
  ],
  options:[
    {key:"A", title:"“Train as normal” (built)", desc:"Headlines become instructions: Ease off / Train as normal / Doing well.", pros:["Tells a beginner what to do","Matches the amber colour"], cons:["Green state still reads as a status, not an instruction"]},
    {key:"B", title:"“Doing fine” with a green dot", desc:"Keep the old words, change the colour.", pros:["Feels more reassuring"], cons:["Hides that today is not a day to push hard"]},
    {key:"C", title:"Instructions for all three", desc:"Ease off / Train as normal / Good day to push.", pros:["Fully consistent"], cons:["Loses the friendly “Doing well”"]}
  ],
  recommend:"A",
  recommendation:"A now; C is a good follow-up if you like the instruction style."
},
{
  id:"R04", num:"04", area:"Everywhere", kind:"implemented", beginner:"medium",
  title:"Slightly larger explanatory text",
  what:"The small grey sentences that explain settings, Body notes and plan notes.",
  problem:"Most explanations were 13px — small for reading on a phone resting on a bench. The text-size system also had three almost identical sizes (13, 13 and 13.5px), which is the kind of drift that makes an app feel slightly “off”. They are 14px now. Headings, numbers and the tab bar are unchanged.",
  shots:[
    {label:"Before", src:"shots/R04-before.webp", caption:"In the gym — 13px explanations"},
    {label:"After", src:"shots/R04-after.webp", caption:"Same page — 14px"}
  ],
  recommendation:"Approve. If anything now feels crowded, click on it in the picture and say so — I'll tighten that spot rather than shrink everything back."
},
{
  id:"R05", num:"05", area:"Settings · In the gym", kind:"question", beginner:"low",
  title:"What should switching pounds ↔ kilos do to your history?",
  what:"The Pounds / Kilos switch, once you already have workouts logged.",
  problem:"Your logged weights are stored as plain numbers with no unit. Switching does <b>not</b> convert them — a 100 lb set becomes “100 kg”. The page used to claim the opposite. I've made it honest: it now asks first and explains exactly what will happen (picture). The open question is whether it should <b>really convert</b>.",
  shots:[
    {label:"Now (built)", src:"shots/R05-after-dialog.webp", caption:"The question you now get before switching"}
  ],
  options:[
    {key:"A", title:"Keep it as built: relabel, with a clear warning", pros:["Safe — never rewrites data","Right for someone who picked the wrong unit at setup"], cons:["Someone who really changes units sees wrong numbers"]},
    {key:"B", title:"Convert properly", desc:"Each workout remembers the unit it was logged in; everything shows in your current unit.", pros:["Always correct","Needed for the iPhone app anyway"], cons:["Bigger change: touches stored data (with a backup and undo)","A day or two of careful work and testing"]},
    {key:"C", title:"Offer both in the dialog", desc:"“My numbers were really kilos” vs “Convert my history”.", pros:["Covers both situations"], cons:["One more decision for the user"]}
  ],
  recommend:"B",
  recommendation:"B, done carefully (automatic backup first, undo available). It's the correct behaviour and the native app will need it. A is a safe place to stay until then."
},
{
  id:"R06", num:"06", area:"Today", kind:"question", beginner:"medium",
  title:"The day's name is hidden behind the glass shape",
  what:"The giant word on Today (“push a.”) and the 3D glass shape on top of it.",
  problem:"The word is painted into the hero video, and the glass shape sits across it — so it reads “pu… a.”. It looks striking, but you can't read which day it is at a glance. Your brief says shapes should not obstruct text. Because the word is part of the artwork, the code can't move it — but the app already has a version that writes the word as live text (used for days without artwork).",
  shots:[
    {label:"A — now", src:"shots/R06-A-art.webp", caption:"Word baked into the art, crossed by the shape"},
    {label:"B — live word (working, real app)", src:"shots/R06-B-live.webp", caption:"Same day, same session, using the app's live-text hero — note: no glass shape at all"}
  ],
  options:[
    {key:"A", title:"Keep the artwork as it is", pros:["Most dramatic, editorial look"], cons:["Day name hard to read","Breaks the 'no text under glass' rule"]},
    {key:"B", title:"Use the live-text hero for every day", pros:["Always readable","Works for any day name, any split","Smaller download"], cons:["Removes the glass shape from the Today hero entirely (see picture) — the screen loses its signature look"]},
    {key:"C", title:"Re-render the artwork with the word clear of the shape", pros:["Keeps the look and fixes reading"], cons:["Needs the 3D render pipeline (tools/glass) — art work, not code"]}
  ],
  recommend:"C",
  recommendation:"C. Captured side by side, B is readable but has no glass at all, which breaks the identity you asked me to keep — so I would not ship B on its own. Until the art is re-rendered, A is the lesser evil."
},
{
  id:"R07", num:"07", area:"Speed", kind:"question", beginner:"low",
  title:"Make the app open about a third faster?",
  what:"How the app's file is published to phones.",
  problem:"The app sends its full source code — including thousands of developer comments — to every phone. Measured: <b>1.48 MB</b> compressed download and <b>1.29 s</b> to be ready on a mid-range phone. A “minified” copy (comments and spacing removed automatically when publishing) measured <b>0.77 MB</b> and <b>0.89 s</b>. Your source files stay exactly as they are; only the published copy is compacted.",
  options:[
    {key:"A", title:"Yes — add a publish step", pros:["~31% faster start, ~0.7 MB less to download","No visible change"], cons:["Publishing becomes 'run build, then publish' instead of 'push the file'"]},
    {key:"B", title:"Not now", pros:["Nothing about publishing changes"], cons:["Slower first open, especially on mobile data"]}
  ],
  recommend:"A",
  recommendation:"A. It's the single largest speed gain available and it doesn't change how the app looks or works. I won't change how the site is published without your yes."
},
{
  id:"R08", num:"08", area:"Body", kind:"concept", beginner:"high",
  title:"Direction for the Body screen",
  what:"The whole Body tab, which is the longest screen in the app (about nine phone-screens of scrolling).",
  problem:"Body answers many questions at once — how tired each muscle is, weekly sets, strength trends, weak points, imbalances, weigh-ins — mostly as cards with long paragraphs. A beginner opening it sees a wall. Nothing here is wrong; it is simply too much at one level. This is the biggest remaining redesign, so I'd like your direction before building it.",
  shots:[
    {label:"Now", src:"shots/R08-now-0.webp", caption:"Top of Body"},
    {label:"Now", src:"shots/R08-now-1.webp", caption:"One scroll down"},
    {label:"Now", src:"shots/R08-now-2.webp", caption:"Two scrolls down"}
  ],
  options:[
    {key:"A", title:"Summary first", desc:"The verdict, the muscle map and at most three 'things to know' cards; everything else behind 'See all details'.", pros:["Clear for beginners in one screen","Experts are one tap from everything"], cons:["Details are one tap further away"]},
    {key:"B", title:"Sections with a switcher", desc:"Recovery · Volume · Strength · Body weight, like History's Sessions | Records.", pros:["Each part gets a focused screen","Easy to scan"], cons:["You have to know which section to look in"]},
    {key:"C", title:"Keep the long page, shorten the writing", desc:"Same structure; every card trimmed to two sentences with 'More'.", pros:["Least disruptive"], cons:["Still long"]}
  ],
  recommend:"A",
  recommendation:"A — it works for a first-week user and loses nothing for a data-focused one. I'd build it as a working prototype for you to compare against the current screen before replacing anything."
},
{
  id:"R09", num:"09", area:"Plan", kind:"implemented", beginner:"medium",
  title:"Plain label for 'too many sets in one day'",
  what:"The red labelled rows under the plan's volume bars.",
  problem:"A row read <b>“session — Chest gets 13 sets in one session on Push A, past 10.”</b> The red word “session” didn't say what was wrong. It now reads <b>“Packed day”</b>, and the sentence says why it matters.",
  shots:[
    {label:"Before", src:"shots/R09-before.webp", caption:"“session”"},
    {label:"After", src:"shots/R09-after.webp", caption:"“Packed day”"}
  ],
  recommendation:"Approve."
},
{
  id:"R10", num:"10", area:"Whole app", kind:"question", beginner:"high",
  title:"Choose the creative direction for the redesign",
  what:"Three complete, working prototypes of a new Element 26 — not tweaks of the current screens. Each one redraws Today, the live Workout, Progress (Record Book) and Settings. All three use the same 74-session test data, the same phone size and the app's own calculations, so only the design differs. <b>These are concepts in a separate folder — nothing in the real app has changed.</b>",
  problem:"Most of what has changed in the app so far was <b>refinement</b> — better labels, one back button, glass returned to every tab — not a redesign. The screens are still stacks of boxes, and a first-week user still meets words like RPE, volume and deload before being told what to do. You asked for a clean-slate redesign that keeps the liquid glass. These are three genuinely different answers.",
  shots:[
    {label:"Today", src:"shots/R10-today.webp", caption:"A Gallery · B Liquid · C Coach", wide:true},
    {label:"Workout", src:"shots/R10-workout.webp", caption:"Logging set 2 of the second exercise", wide:true},
    {label:"Progress", src:"shots/R10-records.webp", caption:"The Record Book", wide:true},
    {label:"Settings", src:"shots/R10-settings.webp", caption:"The secondary page", wide:true}
  ],
  links:[
    {label:"Open A — Gallery", href:"../design/directions/a.html"},
    {label:"Open B — Liquid", href:"../design/directions/b.html"},
    {label:"Open C — Coach", href:"../design/directions/c.html"}
  ],
  options:[
    {key:"A", title:"Gallery — editorial", desc:"Huge type, no cards, thin lines. One rendered glass piece per screen, shown like an object in a museum. Glass also forms the floating navigation.", pros:["Calmest and most premium; the glass gets room to be striking","Dense data still reads well (the workout 'score sheet')","Cheapest to run — no live 3D"], cons:["Least hand-holding for a beginner","Big type pushes content down"]},
    {key:"B", title:"Liquid — the glass is the interface", desc:"A live, real-time 3D liquid sculpture (your cycle, one drop per day), round 'pebble' stats, a drop that fills as you log sets, a navigation bar that melts.", pros:["The most original and memorable; nothing else looks like it","The art carries meaning (the cycle, your progress through a workout)"], cons:["Heaviest on battery and older phones (live WebGL)","Round shapes fit less text; easiest to become 'decoration'","Most work to build and keep accessible"]},
    {key:"C", title:"Coach — one thing at a time", desc:"The app talks in plain sentences ('Today is Push A'), shows one set at a time with huge buttons, asks effort as 'how many more could you have done?', and tells progress as a story. Three tabs. One glass companion that belongs to the day.", pros:["By far the easiest for a beginner — every screen says what, why and what next","Big, thumb-friendly controls mid-workout","Jargon is translated, not removed — experts keep it one tap down"], cons:["Less glass on screen than A or B","Experienced lifters may find one-set-at-a-time slower (a 'show all sets' switch fixes this)"]},
    {key:"A+C", title:"Combine: Coach's structure, Gallery's look", desc:"C's plain sentences, three tabs and one-set-at-a-time workout, drawn in A's editorial style with its larger glass pieces and glass navigation. B's live liquid used once, for the finish-workout moment.", pros:["Beginner clarity of C with the visual ambition of A","Keeps the live 3D where it matters and saves battery everywhere else"], cons:["Needs one more prototype round before building"]}
  ],
  recommend:"A+C",
  recommendation:"<b>A+C.</b> C is the only direction that really fixes the beginner problem, and that's the biggest weakness of the current app. On its own it's the least striking, though, and you've been clear the shapes have to look stunning. A's layout gives the glass room to be the star without boxes. B is the most original, but live 3D on every screen costs battery and accessibility for not much clarity — better kept for one moment, like finishing a workout. If you pick this, I'll prototype the combined version on the same four screens before touching the real app."
},
{
  id:"R11", num:"11", area:"Whole app", kind:"concept", beginner:"high",
  title:"The combined direction (A+C), next to the app as it is now",
  what:"The direction you chose in review 10, built as a working prototype: Today, the live Workout, a new <b>'workout done'</b> moment, Progress and You. Each picture puts the app as it is now on the left and the concept on the right, with the same 74-session test data at the same phone size. <b>It's a concept in a separate folder. Nothing in the real app has changed yet.</b>",
  problem:"What changes for someone using it:<br>• <b>Five tabs become three</b>: Today, Progress, You. History, the Record Book and Body all answer 'how am I doing?', so they become one Progress story. Plan is one tap from Today ('See the whole plan'). Research moves under You.<br>• <b>Every screen says what, why and what next in a sentence</b> ('Today is Push A. Chest, shoulders and triceps.').<br>• <b>The workout shows one set at a time</b> with big buttons, says what you did last time and what to aim for, and asks effort as 'how many more could you have done?' (still saved as RPE). 'Show all sets at once' keeps the full table for experienced lifters.<br>• <b>Jargon is underlined</b>: tap 'Push A', 'personal bests' or 'Why we ask' for a short explanation.<br>• <b>Fewer boxes</b>: thin lines and large type instead of cards. Glass is the big hero on each tab, plus the floating nav, sheets and rest timer.<br>• <b>The live liquid sculpture appears once</b>, when you finish: each set is a drop flowing into one shape.<br><br>Note: these pictures use still renders of the glass. The real build would keep the app's live glass that turns and bends the type behind it. The left-hand workout picture is a just-started Pull B, because that's what the test data opens. Same app, different moment.",
  shots:[
    {label:"Today", src:"shots/R11-today.webp", caption:"Now (left) · A+C (right)", wide:true},
    {label:"Workout", src:"shots/R11-workout.webp", caption:"Now (left) · A+C (right)", wide:true},
    {label:"Progress", src:"shots/R11-records.webp", caption:"Record Book now (left) · Progress in A+C (right)", wide:true},
    {label:"You", src:"shots/R11-settings.webp", caption:"Settings now (left) · You in A+C (right)", wide:true},
    {label:"New", src:"shots/R11-done.webp", caption:"Workout done: the one live-liquid moment (concept only)"}
  ],
  links:[
    {label:"Open A+C — Today", href:"../design/directions/ac.html?s=today"},
    {label:"Workout (tap Done)", href:"../design/directions/ac.html?s=workout"},
    {label:"Workout done", href:"../design/directions/ac.html?s=done"},
    {label:"Progress", href:"../design/directions/ac.html?s=records"},
    {label:"You", href:"../design/directions/ac.html?s=settings"}
  ],
  recommendation:"Approve, and I'll build it into the app one screen at a time, starting with Today. Each screen keeps every calculation and all your data. Each one comes back here as a before/after before the next starts, and the old screen stays one switch away until you approve the new one. The move to three tabs is the biggest change; if you'd rather keep five tabs, say so in the box below."
},
{
  id:"R12", num:"12", area:"Whole app", kind:"visual", beginner:"low",
  title:"The glass shapes, brought up to the original X",
  what:"Your note on review 11: <b>'the shapes have to be very high quality and satisfying looking like the original X in the Today tab, also bring back the original X in the Today tab'</b>.<br>• <b>Today has the original X back</b> (and the rest day its original art), on every phone.<br>• <b>The other tabs keep live glass</b> you can drag and spin, but the lighting is redone to look like the X's studio: grey studio walls, a big window light with glazing bars reflected in the glass, a broad white band along the top, a wider rainbow split at the edges and a stronger rainbow rim.",
  problem:"The first picture shows Today with the original X and the five other screens with the new glass. The second shows the glass before (left) and after (right) on Body and Plan.<br><br>Honest limits: the X is a pre-rendered film made with a full ray tracer, so a live shape that turns in your hand will never match it pixel for pixel. These pictures come from a software renderer, not a phone.",
  shots:[
    {label:"All tabs", src:"shots/R12-tabs.webp", caption:"Today (original X), Body, History · Plan, Research, Settings (new live glass)", wide:true},
    {label:"Before / after", src:"shots/R12-before-after.webp", caption:"Live glass before (left) and after (right)", wide:true}
  ],
  links:[{label:"Shape lab: drag the shapes yourself", href:"../design/shapes/index.html"}],
  options:[
    {key:"A", title:"Good: keep live glass on the other tabs", desc:"The original X on Today, live shapes with the new lighting everywhere else.", pros:["Shapes you can play with", "Each tab has its own object"], cons:["Still not quite the X's film quality"]},
    {key:"B", title:"Use pre-rendered film for every tab, like the X", desc:"Each tab gets a pre-rendered clip made the same way as the X. Highest quality, but the shapes stop reacting to your finger.", pros:["Same quality as the X everywhere"], cons:["No drag or spin", "New renders needed, and bigger downloads"]},
    {key:"C", title:"Keep tuning the live glass", desc:"Say in the box what still looks wrong (shape, colour, shine, size).", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>, if the second picture now looks good enough to you. The live shapes are the part people play with. If only film quality will do, B is the honest way to get it."
},
{
  id:"R13", num:"13", area:"Body", kind:"layout", beginner:"high",
  title:"Body, summary first (your choice in review 8)",
  what:"You chose <b>A — Summary first</b> for the Body tab. It's built: the page now opens on <b>the verdict, the muscle map and at most three 'things to know'</b>, then one <b>See all details</b> button with everything else, in the same order as before. Nothing is removed.",
  problem:"• The page is about <b>2,500px tall instead of 8,500px</b> (first picture: before on the left, after on the right, same scale).<br>• <b>Things to know</b> picks, in this order: an open niggle (it changes today's training), reminders waiting (weigh-in due, sore muscles, today's notes), this cycle's working sets, your trend, where you are in the cycle. At most three.<br>• Tapping one opens the details and jumps to that part.<br>• The old full page stays one switch away until you approve this one.",
  shots:[
    {label:"Length", src:"shots/R13-length.webp", caption:"Before (left) · after (right), the whole page at the same scale", wide:true},
    {label:"After", src:"shots/R13-after.webp", caption:"The new Body tab"}
  ],
  options:[
    {key:"A", title:"Approve", desc:"Keep summary first; the old full page is removed later.", pros:["Clear in one screen for beginners", "Everything is one tap away"], cons:[]},
    {key:"B", title:"Change the three things to know", desc:"Say in the box which three you'd rather see first.", pros:[], cons:[]},
    {key:"C", title:"Go back to the full page", desc:"", pros:["Everything visible without a tap"], cons:["Long for a beginner"]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. It's what you asked for in review 8, and nothing is lost behind the button."
},
{
  id:"R14", num:"14", area:"Glass", kind:"visual", beginner:"low",
  title:"Pick the glass look",
  what:"You asked to see many versions of the glass so you can pick. These are <b>12 looks</b> from the live engine, each on the same three shapes over the same word. Card <b>0</b> is the <b>original pre-rendered X</b> from Today, the quality to match.",
  problem:"<b>Open 'Try them live' to drag and spin every one</b>. The picture is from a software renderer, and a phone draws them sharper and smoother.<br>Closest to the X: <b>10 Black glass</b> and <b>11 Grey smoke</b>. Brightest: <b>3 Clear crystal</b> and <b>5 Liquid chrome</b>. Most colourful: <b>4 Prism</b>, <b>6 Pearl</b> and <b>12 Noir, neon rim</b>.<br>You can also mix them (for example 'the shine of 5 with the colour of 9'). Write the number, or the mix, in the box.",
  shots:[{label:"All looks", src:"shots/R14-looks.webp", caption:"0 = original X · 1 = the app now · 2-12 = alternatives", wide:true}],
  links:[{label:"Try them live (drag the shapes)", href:"../design/shapes/looks.html"}],
  options:[
    {key:"1", title:"1 Studio (as now)", desc:"", pros:[], cons:[]},
    {key:"10", title:"10 Black glass (X match)", desc:"", pros:[], cons:[]},
    {key:"11", title:"11 Grey smoke", desc:"", pros:[], cons:[]},
    {key:"other", title:"Another number, or a mix", desc:"Write it in the box: 2 Smoked obsidian, 3 Clear crystal, 4 Prism, 5 Liquid chrome, 6 Iridescent pearl, 7 Frosted, 8 Warm amber, 9 Ice blue, 12 Noir neon rim.", pros:[], cons:[]}
  ],
  recommend:"10",
  recommendation:"<b>10</b> is the closest to the X you liked: black, glossy, with white window reflections and a rainbow edge. The chosen look goes on every live shape in the app."
},
{
  id:"R15", num:"15", area:"Words (Today, Workout, first run, move notice)", kind:"implemented", beginner:"high",
  title:"Text that doesn't sound AI-written, part 1",
  what:"The first screen-by-screen pass you asked for, using the checklist from the <b>humanizer</b> skill (based on Wikipedia's 'Signs of AI writing'). Every fact, number and date is unchanged. Left column: where. Middle: before. Right: after.",
  problem:`<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Workout · Beat tip</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Last time's best was 110 lb × 16 — one more rep at the same load clears it — 110 lb × 17</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Last time's best was 110 lb × 16. One more rep at the same load clears it: 110 lb × 17</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Workout · Beat tip</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">…that is the top of your rep range, so the next move is heavier — the smallest step your gear has. Tell the app what you can load in Settings and it will name it.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">…That is the top of your rep range, so go up by the smallest step your gear allows. Add your plates and dumbbells in Settings and the app will name the weight.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Move announcement</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">This web version, hosted on GitHub, is being switched off — after that it will no longer open.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">This web version, hosted on GitHub, is being switched off. After that it won't open.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Move announcement</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Save it somewhere you won’t lose it — Files, Google Drive, or email it to yourself.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Keep it somewhere safe, like Files or Google Drive, or email it to yourself.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Move announcement</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">A report is filed against your account — that is how a reply reaches you, and it is what stops the inbox being an open text box on the internet.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Messages are sent from your account, so we can reply to you and the inbox isn't open to anyone on the internet.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">First run · Bring in your plan</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Element 26 runs the plan you already have — a coach's PDF, a spreadsheet, a photo of the sheet in your gym bag. Hand it over and we'll take care of the setup. If you haven't got one, it'll write you one.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Element 26 runs the plan you already have: a coach's PDF, a spreadsheet, or a photo of the sheet in your gym bag. Add it and we'll do the setup. No plan yet? It can write you one.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">First run · Your plan</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Read off what you gave us. Check it over — every exercise, set count and rep range below is editable in the Plan tab once you're in.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">This is what we read from your file. Check it over. You can change any exercise, set count or rep range later in the Plan tab.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">First run · Bodyweight</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">…read it alongside your training — five pounds of muscle and five pounds of nothing look identical on a barbell, and the scale is what tells them apart.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">…read it next to your training. Five pounds of muscle and five pounds of water look the same on a barbell. The scale tells them apart.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">First run · Done</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%"><b>Your plan is yours.</b> Everything the import read is editable in the Plan tab, and nothing you log is ever changed by it.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">You can edit anything the import read in the Plan tab. Editing the plan never changes what you've logged.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Today · screen reader</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Pull A, not yet — the rotation is on Push A</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Pull A, not yet. The rotation is on Push A</td></tr></table>`,
  shots:[],
  options:[
    {key:"A", title:"Approve", desc:"Keep these. The next pass is History, Plan and Body, in the same style.", pros:["Shorter sentences, no dash joints", "Same meaning"], cons:[]},
    {key:"B", title:"Change some lines", desc:"Write which lines, and how you'd say them, in the box.", pros:[], cons:[]},
    {key:"C", title:"Different voice", desc:"Describe the voice you want (for example 'more casual' or 'more like a coach'), or paste a sample of your own writing.", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. A test now fails if any of these screens gets an AI-style sentence again, on the web app and the native app."
},
{
  id:"R16", num:"16", area:"Words (History, Plan, Body, Research, Settings)", kind:"implemented", beginner:"high",
  title:"Text that doesn't sound AI-written, part 2",
  what:"The main screen of every other tab, in the voice you approved in review 15. Every fact and number is unchanged. Left: where. Middle: before. Right: after. Settings had nothing to change.",
  problem:`<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">History · missed days</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">They cost you no rest day and hold no place in the cycle — the workout is still waiting.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">They don't use up a rest day or a place in the cycle. The workout is still waiting.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Plan · a look at your plan</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Past about 10 in one go, extra sets add little — spread them over another day.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Past about 10 in one go, extra sets add little. Spread them over another day.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Plan · finisher</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">nothing — tap to add one</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">none yet. Tap to add one</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Body · grade</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Incline Dumbbell Bench Press — Most things moved, but…</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Incline Dumbbell Bench Press: Most things moved, but…</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Body · auto weights</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">…already works out the next load — and then waits for you to press Apply…</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">…already works out the next load, then waits for you to press Apply…</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Body · the weight, not the reps</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">If a load were wrong for the effort it wants — your reps inside the range but the RPE well outside it — it would say so here, with the change in a tap.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">If a load were wrong for its target effort (reps inside the range but RPE well outside it), this would say so and offer the change in one tap.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Body · bodyweight</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Not enough weigh-ins yet to average a week against the week before — two or three a week is plenty.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Not enough weigh-ins yet to compare this week with last. Two or three a week is plenty.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Body · notes</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Read as context, never as an instruction. A note explains a number — it does not change your loads on its own.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Notes are read as context, not instructions. A note can explain a number, but it never changes your loads on its own.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Body · what moves your numbers</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Associations in your own log, not causes — you are one person, not a study. Anything with too little behind it says so rather than guessing.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Patterns in your own log. They show what goes together for you, not what causes what. Where there isn't enough data, it says so instead of guessing.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Body · can't say yet</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Sleep — No difference worth reporting across 37 sessions — your scores are much the same either way.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Sleep: no real difference across 37 sessions. Your scores are about the same either way.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Research · offline</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">Nothing is wrong with your data — this screen is the only thing affected.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">Your data is fine. Only this screen is affected.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#9b9892;width:22%">Research · service error</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:39%">That's at its end, not yours — your training data isn't involved.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:39%">The problem is on the service's side, and your training data isn't involved.</td></tr></table>`,
  shots:[],
  options:[
    {key:"A", title:"Approve", desc:"Keep these.", pros:[], cons:[]},
    {key:"B", title:"Change some lines", desc:"Write which lines, and how you'd say them, in the box.", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. Same voice as review 15, and the test now covers all 13 main screens."
},
{
  id:"R17", num:"17", area:"Words (everything else)", kind:"implemented", beginner:"medium",
  title:"Text that doesn't sound AI-written, part 3: the whole app",
  what:"252 more lines in the voice you approved: the plan importer and builder, the glossary, exercise cues, sheets, notifications, error messages and Settings pages. A sample is below. <b>Open 'Every line' to read all of them.</b>",
  problem:`<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">The practical read: it&#x27;s not how much you do, it&#x27;s how fast you &lt;em&gt;changed&lt;/em&gt; how much you do.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">In practice, what matters is how fast you &lt;em&gt;changed&lt;/em&gt; how much you do, more than the amount itself.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">10 — not &quot;it got hard&quot;, but a rep you attempted and could not finish.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">10: a rep you attempted and could not finish, not just a rep that got hard.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Two is the limit — a plan that pushes everything pushes nothing</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Two is the limit. Pushing everything at once means nothing gets extra</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">That did not work out, sorry — the plan is unchanged</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">That didn&#x27;t work, sorry. The plan is unchanged</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Important — save this ID.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Important: save this ID.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Pop a name in — it&#x27;s only used to label your log.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Add a name. It&#x27;s only used to label your log.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Servers are busy — attempt</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Servers are busy. Attempt</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">for this copy of the app — no key reached our servers. That&#x27;s ours to fix, not yours.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">for this copy of the app, because no key reached our servers. We need to fix that on our side.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Read from your plan, word for word — change anything and it becomes yours.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Read from your plan, word for word. Change anything you like.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Rest is the one to try first — it keeps the load and buys the reps back.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Try rest first. It keeps the load and buys the reps back.</td></tr></table>`,
  shots:[],
  links:[{label:"Every line, before and after", href:"copy-pass3.html"}],
  options:[
    {key:"A", title:"Approve", desc:"Keep these.", pros:[], cons:[]},
    {key:"B", title:"Change some lines", desc:"Write which lines, and how you'd say them, in the box.", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. A new test reads all 5,349 strings in the app, and it fails if any AI-style line comes back."
},
{
  id:"R18", num:"18", area:"Phone app: workout", kind:"implemented", beginner:"high",
  title:"The phone's workout cards now give the web app's advice",
  what:"Each exercise on the phone now shows what the web app shows: the <b>Beat</b> line (last time's best and the move that beats it), the <b>warm-up</b> ramp to tick off, a <b>PR</b> badge on a record set, and after a tick a <b>rest clock</b> with the window for that movement. All of it is worked out by the web app's own code, not rewritten.",
  problem:"Before this, the phone showed only the boxes to type into. A test now has the web app start the same three workouts, log the same sets and record every card; the phone must say the same thing on every card, word for word. It does, on all 19.",
  shots:[
    {label:"Starting Push A", src:"shots/R18-workout.webp", caption:"BROWSER PREVIEW of the phone code, not an iPhone screenshot"},
    {label:"After a 200 lb set", src:"shots/R18-workout-logged.webp", caption:"BROWSER PREVIEW. The first warm-up rung is ticked, the set is a weight PR and the rest clock is running. The yellow banner covers the rest bar's second line, which reads: this movement is prescribed 3:00–4:00 of rest."}
  ],
  links:[],
  options:[
    {key:"A", title:"Keep this layout", desc:"Beat line under the name, warm-ups above the sets, PR under its row, rest clock pinned to the bottom.", pros:["Same order as the web card"], cons:[]},
    {key:"B", title:"Change the layout", desc:"Say what to move or drop in the box.", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. It follows the web card, so nothing new to learn. The look gets its own pass in the design step (N5)."
},
{
  id:"R19", num:"19", area:"Phone app: liquid glass", kind:"implemented", beginner:"high",
  title:"The phone's glass shapes are now live, drawn by the phone's graphics chip",
  what:"On <b>History</b> and <b>Workout</b> (the ring) and <b>Settings</b> (the rounded box) the glass is no longer a video. It is the web app's own glass, drawn fresh every frame on the phone's graphics chip: drag it to turn it, flick it and it spins down, tap it and it wobbles. It bends the word behind it. It runs at the screen's rate: 60 frames a second, and up to 120 on a ProMotion iPhone once the app has its own build (Expo Go sets its own limit).<br><br><b>Why it should not lag:</b> each frame is worked out on the phone's display thread, not the app's main thread, so a sync or a long list cannot make it stutter. Only the shape's own area costs anything. If a phone cannot keep up, it quietly draws the glass with fewer pixels, then fewer frames, then stops the slow idle turn, so you see a calmer shape rather than a jerky one. It stops completely when you leave the screen or turn on Reduce Motion (then it only moves under your finger).<br><br><b>Today, rest day and Plan</b> keep the original pre-rendered glass (D-020). I checked those clips: they are already true 60-frame, iPhone-resolution renders, not slowed or blended, so re-rendering them would not make them smoother.<br><br><b>The heroes now follow the web's layout:</b> History's hero is your session count, huge, with the ring crossing only the corner of the last digit, and Workout's hero is the session's running clock, as on the web (the glass positions were designed around those numbers). A small row above names the screen. Settings keeps its word. One difference on purpose: on the web the Workout ring floats over the first card; on the phone a layer there would block taps on that card, so the ring stays in its band.<br><br><b>The shading now is the original X's (your note: \"the shading is off, look at the original X\").</b> The original X was drawn by our own renderer in <code>tools/glass</code>. Its shading is now copied into the live glass formula by formula, with the same numbers: the smoky grey body, the pale rim, the thin rainbow fringe only at the very edge, the bright crescent, the window seen again off the inside of the back wall, the soft words seen through, and the same nearly straight-on camera. The old live look came from tuning knobs that flooded flat faces with colour (the purple box). The Settings box also now rests at the original Settings hero's tilt. This changes the web app's live shapes too, since the phone's glass is made from the web's.",
  problem:"<b>Checked here:</b> against the original renderer, the live glass is now about half as far off as before (ring 34 vs 66, capsule 24 vs 46, box 46 vs 65, out of 255), as colourful and as bright as the original; a new required test holds it there and fails the old look. The phone's shader draws every one of the seven shapes identically to the web's, pixel for pixel (bottom picture: web left, phone right); the layered way the phone draws it gives the same picture; drag, flick, tap-wobble and the slow-down steps have their own tests (121 phone tests pass). In a browser running Skia (the same drawing engine), dragging the ring turns it and it stays still when untouched.<br><b>Not checked yet, needs your iPhone:</b> real smoothness and heat on the phone, and that a swipe starting beside the shape still scrolls History. The Skia, Reanimated and gesture versions match what Expo Go ships, so it should run in Expo Go as before.",
  shots:[
    {label:"Settings", src:"shots/R19-settings.webp", caption:"BROWSER PREVIEW of the phone code (Skia in the browser), not an iPhone screenshot"},
    {label:"History", src:"shots/R19-history.webp", caption:"BROWSER PREVIEW. The count is the hero; the ring crosses only the corner of the 4, as on the web"},
    {label:"Workout", src:"shots/R19-workout.webp", caption:"BROWSER PREVIEW. The clock counts up every second; the ring sits low and right"},
    {label:"History, after a drag", src:"shots/R19-history-dragged.webp", caption:"BROWSER PREVIEW. The same ring after a short drag across it"},
    {label:"The box, fixed", src:"shots/R19-box-fix.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Left: before, each flat face washed purple or olive. Right: now, faces clear and smoky, the rainbow film only on the rounded edges"},
    {label:"Shading: original against live", src:"shots/R19-shading.webp", caption:"Left: the original renderer (the one that drew the X). Middle: the live glass before. Right: the live glass now. Same shape, size, tilt and word in each row"},
    {label:"Web against phone shader", src:"shots/R19-web-vs-phone.webp", caption:"Left: the web app's glass (WebGL). Right: the phone's shader (Skia). Test image, not a screen"}
  ],
  links:[],
  options:[
    {key:"A", title:"Keep it", desc:"Live glass on History, Workout and Settings, over the web's count and clock; clips stay on Today, rest day and Plan.", pros:["Follows D-020", "Interactive, sharp at any size"], cons:["Uses the graphics chip while on screen"]},
    {key:"B", title:"Change something", desc:"Say what in the box (size, place, which screens).", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>, then try it on your iPhone in Expo Go: drag the ring on History, flick it, tap it, scroll the list from beside it, and start a workout to see the clock under the ring."
}
,{
  id:"R20", num:"20", area:"Phone app: grade, Record Book, cycle, settings", kind:"implemented", beginner:"high",
  title:"The phone now grades a workout, has a Record Book, and shows your cycle",
  what:"Five things were added to the phone app since the glass work. Each picture below is a browser preview of the phone's own code, run on a test copy of data (the 17 Nov 2026 fixture), never your real data.<br><br><b>1. The grade after Finish.</b> Tap Finish and a card opens with the grade in big type (an F in the picture, because only one set was logged), the points out of the total, the one thing that cost the most points, the grade part by part, any records you set, and what to do next time on each lift. The numbers come from the web app's own scoring code, so the phone and the web give the same grade for the same workout.<br><br><b>2. The Record Book.</b> On History, the Records button opens your best set on every lift, with a search box. At the top is a short list of lifts you are close to beating next session.<br><br><b>3. The cycle strip on Today.</b> A row of days (P1, B1, L1, Rest, P2 and so on) with a tick on each one done, and a line under it that says how far through the cycle you are.<br><br><b>4. The units line in Settings.</b> It says what the app shows now and what one real number would read after a switch (the heaviest set, 195 lb, would read 88.5 kg).<br><br><b>5. Report a problem.</b> A card in Settings with one button. History now also shows \"Graded\" and the letter on each finished workout.",
  problem:"<b>Looks wrong or unfinished in the browser, so you know:</b><br>• The History picture shows \"1 sets\" for the workout I just finished. The word needs a singular. That is a bug to fix, not a browser quirk.<br>• In the Today picture the strip is cut off at the right edge. It scrolls sideways on the phone; the browser just shows where it stops. The big glass letter behind the card is the Today clip and sits partly under the cards.<br>• The units line still says \"Change units in the web app for now\". That is correct today. It goes when units switching on the phone is built.<br>• The Report a problem picture shows the closed card. Sending was not tried here, because it needs an account and a network.<br>• The grade is an F in the picture only because I logged one set. The fixture's older workouts show real grades (a B on 16 Nov).<br>• The browser logs one harmless error about a video being removed when a screen changes. It does not happen on the phone.<br><b>Not checked, needs your iPhone:</b> fonts, spacing, scrolling feel and the glass. Every picture here is drawn by the browser, not iOS.",
  shots:[
    {label:"Grade after Finish", src:"shots/R20-finished.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. One set logged, so the grade is an F."},
    {label:"Grade card, lower half", src:"shots/R20-finished-more.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Scrolled down: records today, next time, and the Done button."},
    {label:"Record Book", src:"shots/R20-records.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Reached from History. Lifts in reach next session are on top."},
    {label:"Today, cycle strip", src:"shots/R20-today-cycle.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The strip scrolls sideways on the phone."},
    {label:"Settings, units line", src:"shots/R20-settings-units.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot."},
    {label:"Settings, Report a problem", src:"shots/R20-settings-report.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The card is closed here."},
    {label:"History, Graded lines", src:"shots/R20-history-graded.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The top workout is the one just finished: note \"1 sets\", a wording bug."}
  ],
  links:[],
  options:[
    {key:"A", title:"Keep these screens", desc:"Look is judged properly in the design step (N5).", pros:["Same facts as the web app"], cons:[]},
    {key:"B", title:"Change something", desc:"Say which screen and what to change in the box.", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. Try Finish on your iPhone and tell me if the grade card reads clearly. Fix \"1 sets\" first."
},
{
  id:"R22", num:"22", area:"Words (phone app)", kind:"implemented", beginner:"high",
  title:"The phone's words, read for AI-sounding text",
  what:"Every piece of text in the phone app was read against the same checklist as the web app: screens, buttons, sheets, alerts, VoiceOver labels and hints, error messages, the first-run questions and the store listing. Almost all of it is the web app's own wording, already in your approved voice, so it was left as it is. <b>3 lines changed</b>: two dashes in the cycle review and one apology on the plan builder. 'Every line' shows them.",
  problem:`<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">That didn&#x27;t work, sorry. The plan is unchanged</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top">That did not work. The plan is unchanged</td></tr></table>`,
  shots:[],
  links:[{label:"Every line, before and after", href:"copy-native.html"}],
  options:[
    {key:"A", title:"Approve", desc:"Keep these.", pros:[], cons:[]},
    {key:"B", title:"Change some lines", desc:"Write which lines, and how you'd say them, in the box.", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. A new phone test reads every string in the app's code with a real parser, and fails if a dash or stock AI phrase comes back. The page also lists web lines that still read a little machine-like, for the web app to decide."
},
{
  id:"R21", num:"21", area:"Phone app: every screen since R20", kind:"implemented", beginner:"high",
  title:"Every new phone screen, as a browser preview",
  what:"Every screen added since R20 is below. <b>Each picture is a browser preview of the phone's own code (react-native-web), on the 17 Nov 2026 test data. It is not an iPhone screenshot.</b> It shows what is on each screen, not how it feels or looks on the phone.<br><br><b>Finish:</b> the celebration, the cycle review (slides, and the plain version with Reduce Motion), the finished card.<br><b>Research tab:</b> feed, a paper, saved. <b>Units:</b> the switch and its undo.<br><b>History:</b> a session in full, and the filter.<br><b>Today:</b> the Settings gear, energy and rest, a rest day, the morning and night sheets.<br><b>Plan:</b> split picker, your own split, the day editor, the exercise form, what changed.<br><b>Workout:</b> a left/right pair, a superset, switch exercise, a note, the rest controls.<br><b>Body:</b> verdict, muscles, facts, one muscle, weigh-in.<br><b>Settings pages:</b> Training, Rest timer, Gyms, Licensing, Help.<br><b>First run:</b> account made, units, the first question, the plan preview.",
  problem:"<b>Not shot, so you know:</b><br>\u2022 The odd-load question after Finish never appeared in the browser (a heavy set and a light set both went straight to the grade card). Not seen here; check it on the phone.<br>\u2022 Alerts (the confirm before a unit switch or a rest day, the plan-switch confirm) are iPhone alerts and do not draw in the browser. Those screens are shown after the answer.<br>\u2022 Take rest, sleep and energy are shown as states, not as taps.<br><b>Looks wrong or odd in the browser (not yet judged on a phone):</b><br>\u2022 Starting <b>Pull B</b> left the workout screen blank in the browser (Pull A and Legs B start fine). It may be a real bug in that day's plan data; worth a try on the phone.<br>\u2022 On the Body picture the two tiles for the 7-day average and the bench max show only a comma where a number should be.<br>\u2022 The celebration pictures are caught mid-animation and use browser fonts. Their timing in the browser is not the phone's.<br>\u2022 The browser logs a harmless error about a video being removed when a screen changes.<br><b>Not checked, needs your iPhone:</b> fonts, spacing, scrolling feel, haptics, the glass.",
  shots:[
    {label:"Celebration after a workout", src:"shots/R21-finish-celebration.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The quiet one. Browser fonts stand in for the phone's; it is caught while the score counts up."},
    {label:"Celebration after a cycle", src:"shots/R21-cycle-celebration.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Caught while the confetti falls and the screen fades. The plate and the words are timed too fast for the browser to catch."},
    {label:"Finished card after a cycle", src:"shots/R21-cycle-finished-card.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Grade card at the end of a full cycle. Plain, because the celebration has been tapped away."},
    {label:"Cycle review, first slide", src:"shots/R21-review-slide-1.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Slides are the web's Wrapped. Dots at the top are the slides."},
    {label:"Cycle review, a middle slide", src:"shots/R21-review-slide-3.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Who showed up, by workout."},
    {label:"Cycle review, lifts that climbed", src:"shots/R21-review-slide-6.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Made-up cycle on the test data."},
    {label:"Cycle review, last slide", src:"shots/R21-review-last.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The last slide: Let's go."},
    {label:"Cycle review with Reduce Motion", src:"shots/R21-review-plain.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The plain review the web shows when motion is off."},
    {label:"Research feed", src:"shots/R21-research-feed.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The papers are made up for this picture. The live research service was not called."},
    {label:"Research paper", src:"shots/R21-research-paper.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Made-up text; the Original paper button opens the publisher."},
    {label:"Saved research", src:"shots/R21-research-saved.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Two papers starred."},
    {label:"Units, before a switch", src:"shots/R21-units-before.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The units choice in Settings, Pounds."},
    {label:"Units, after a switch", src:"shots/R21-units-after.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. State after the switch, made with the app's own conversion, with its Undo button. The confirm question is an iPhone alert and does not draw in the browser."},
    {label:"History, session detail", src:"shots/R21-history-session.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Tap a workout in History to open it."},
    {label:"History, session detail, lower half", src:"shots/R21-history-session-more.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Left/right sets, records set that day."},
    {label:"History, filter", src:"shots/R21-history-filter.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Chips by workout, plus search."},
    {label:"Today, energy and rest", src:"shots/R21-today-energy-rest.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The energy question and the Take today as a rest day button, above the cycle strip."},
    {label:"Today, a rest day", src:"shots/R21-today-rest-day.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. State after taking a rest day (the confirm is an iPhone alert and does not draw here)."},
    {label:"Today, morning sheet", src:"shots/R21-today-morning.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Shown before noon."},
    {label:"Today, turning in", src:"shots/R21-today-sleep.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Shown at night."},
    {label:"Today, clock running", src:"shots/R21-today-sleeping.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. After Good night: the Asleep dot is at the right of the screen."},
    {label:"Today, the Settings gear", src:"shots/R21-today-gear.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The gear at the top right opens Settings."},
    {label:"Plan, split picker", src:"shots/R21-plan-split-picker.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Change your schedule."},
    {label:"Plan, build your own split", src:"shots/R21-plan-custom-split.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Steppers for days and rests, names for each day."},
    {label:"Plan, day editor", src:"shots/R21-plan-day-editor.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Edit, up and down on every exercise."},
    {label:"Plan, exercise form", src:"shots/R21-plan-exercise-form.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Sets, rep range, RPE, weight, rest."},
    {label:"Plan, what changed", src:"shots/R21-plan-history.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Every plan edit, with Put back."},
    {label:"Workout, left/right pair", src:"shots/R21-workout-pair.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Left first, then right. The tick waits for both sides."},
    {label:"Workout, superset card", src:"shots/R21-workout-superset.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Rounds with A1 and A2, rest after each round."},
    {label:"Workout, switch exercise", src:"shots/R21-workout-switch.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The sheet that swaps a movement for today only."},
    {label:"Workout, note", src:"shots/R21-workout-note.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. A note on the exercise or on one set."},
    {label:"Workout, rest controls", src:"shots/R21-workout-rest-controls.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The rest bar: -30s, +30s, I'm ready."},
    {label:"Body, verdict and facts", src:"shots/R21-body.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Shown on 17 Nov, the day of the test data."},
    {label:"Body, muscles", src:"shots/R21-body-muscles.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Weekly sets against your own range."},
    {label:"Body, all the facts", src:"shots/R21-body-facts.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The See all details list."},
    {label:"Body, a muscle", src:"shots/R21-body-muscle-sheet.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Tap a muscle."},
    {label:"Body, weigh-in", src:"shots/R21-body-weigh-in.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Log a weigh-in and tape."},
    {label:"Settings, Training preferences", src:"shots/R21-settings-training.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Lower part of the page."},
    {label:"Settings, Rest timer", src:"shots/R21-settings-rest.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Lower part of the page."},
    {label:"Settings, Gyms and equipment", src:"shots/R21-settings-gyms.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Plates and kit per gym."},
    {label:"Settings, Licensing", src:"shots/R21-settings-licence.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. What the app is built on."},
    {label:"Settings, Help", src:"shots/R21-settings-help.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Version and contact support."},
    {label:"Welcome, account made", src:"shots/R21-welcome-made.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Test ID and key, made up here; no account service was called."},
    {label:"Onboarding, units", src:"shots/R21-onboard-units.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. First step after an account is made."},
    {label:"Onboarding, first question", src:"shots/R21-onboard-questions.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. Question 1 of 8."},
    {label:"Onboarding, plan preview", src:"shots/R21-onboard-plan.webp", caption:"BROWSER PREVIEW, not an iPhone screenshot. The plan built from the default answers. Nothing is saved until you say so."}
  ],
  links:[],
  options:[
    {key:"A", title:"Keep these screens", desc:"Look is judged properly in the design step.", pros:["Same facts as the web app"], cons:[]},
    {key:"B", title:"Change something", desc:"Say which screen and what to change in the box.", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. Look at the pictures for wording and layout. <b>Check on your iPhone</b> (numbers are in docs/native/DEVICE-CHECKS.md): celebration, odd-load question, cycle review L5-a, L5-b, L5-c; new account L5-d; session cards 16; Records 18, 19; Settings units 28, 29, 30, 31; pair, superset, rest controls, switch, note A-a to A-g; Today rest days and check-ins (the bullets under B); Plan editing C-a to C-f; Body numbers E0b-a to E0b-c; buzz H-1, H-2; Settings from the gear N-1."
}

,{
  id:"R23", num:"23", area:"Words (everything the check missed)", kind:"implemented", beginner:"medium",
  title:"Text that doesn't sound AI-written, part 4: the lines the check could not see",
  what:"The copy check read the app with a scanner that missed a lot: it never decoded dashes written as escape codes, skipped every string inside a ${...}, and lost its place after some code patterns. It was reading about 5,300 strings when the app has about 11,700. With that fixed, <b>792 lines</b> changed in the voice you approved: colons, full stops, commas or brackets instead of dashes, and one stock word (\u201cunlocks\u201d). About 340 are the <b>What changed</b> release notes. The rest are toasts, sheets and explanations across the app. A sample is below. <b>Open 'Every line' to read all of them</b>, grouped by screen.",
  problem:`<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Partials set added — [where]</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Partials set added: [where]</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Undo — [the notice]</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Undo: [the notice]</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Nothing has been decided yet, so this costs nothing — no lighter week, no waiting period</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Nothing has been decided yet, so this costs nothing: no lighter week, no waiting period</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">…as going backwards at [x]% — anything between those is inside your own noise</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">…as going backwards at [x]%. Anything between those is inside your own noise</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Five pounds of muscle and five pounds of nothing look identical on a barbell — the scale is the only thing that tells them apart.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Five pounds of muscle and five pounds of nothing look identical on a barbell. The scale is the only thing that tells them apart.</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Rest is done — tap ■ to stop the clock and log this</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Rest is done. Tap ■ to stop the clock and log this</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">[gym name] — [what you said]</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">[gym name]: [what you said]</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">Anywhere small — the browser tab, the favicon — is the plain number</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">Anywhere small (the browser tab, the favicon) is the plain number</td></tr><tr><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;color:#c98;width:50%">That is usually accumulated fatigue rather than effort, and a lighter week often unlocks the next jump.</td><td style="padding:8px 6px;border-top:1px solid #333;vertical-align:top;width:50%">That is usually accumulated fatigue rather than effort, and a lighter week often makes room for the next jump.</td></tr></table>`,
  shots:[],
  links:[{label:"Every line, before and after", href:"copy-escapes.html"}],
  options:[
    {key:"A", title:"Approve", desc:"Keep these.", pros:[], cons:[]},
    {key:"B", title:"Change some lines", desc:"Write which lines, and how you'd say them, in the box.", pros:[], cons:[]}
  ],
  recommend:"A",
  recommendation:"<b>A</b>. The check now reads all 11,700 strings, decodes every escape, and also catches a dash at the edge of a string that the app finishes at runtime. It fails if any of these come back. Facts and numbers did not change."
}

];
