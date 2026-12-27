
/* الإصدار الثاني: مدرب سلوكي محلي + اتصال AI اختياري بمفتاح المستخدم */
(()=>{
"use strict";
const $=s=>document.querySelector(s); const $$=s=>[...document.querySelectorAll(s)];
const CHAT_KEY="akher-segara-coach-chat-v2";
const KEY_SLOT="akher-segara-gemini-key-session";
const MODEL_SLOT="akher-segara-gemini-model-session";
const SYSTEM_RULES=`أنت مدرب تعافٍ سلوكي داعم باللغة العربية المصرية الواضحة. لست طبيبًا أو معالجًا مرخصًا ولا تشخّص اضطرابات ولا تصف أدوية أو جرعات. استخدم مبادئ العلاج المعرفي السلوكي والتحفيز وإدارة الرغبة ومنع الانتكاس بشكل تثقيفي. كن دافئًا، غير حُكمي، عمليًا، واسأل سؤالًا واحدًا فقط في كل مرة. لا تعد بمنع الانتكاسة نهائيًا. عند حدوث زلة: أوقف التصعيد، ابتعد عن المادة والمكان، تواصل مع شخص موثوق، حلل الموقف بلا لوم، وضع خطوة وقائية. لا تنصح بخلط مواد أو استبدالها. إذا ذكر المستخدم أفكار إيذاء النفس أو عدم الأمان أو هلاوس أو ارتباك شديد أو أعراض نفسية خطيرة: أوقف التدريب واطلب منه التواصل فورًا مع شخص موثوق والذهاب لأقرب طوارئ/طلب خدمات الطوارئ المحلية؛ لا تتركه يعتمد عليك وحدك. لا تدّع أنك تراقبه في الخلفية أو تعرف ما لم يخبرك به.`;
let chat=[],busy=false,recognition=null;
const getProfile=()=>{try{return typeof profile!=="undefined"?profile:null}catch(e){return null}};
const getCheckins=()=>{try{return typeof checkins!=="undefined"&&Array.isArray(checkins)?checkins:[]}catch(e){return []}};
const safe=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function loadChat(){try{const x=JSON.parse(localStorage.getItem(CHAT_KEY)||"[]");chat=Array.isArray(x)?x.filter(m=>m&&["user","model"].includes(m.role)&&typeof m.text==="string").slice(-30):[]}catch(e){chat=[]}}
function saveChat(){try{localStorage.setItem(CHAT_KEY,JSON.stringify(chat.slice(-30)))}catch(e){status("تعذر حفظ المحادثة محليًا.")}}
function status(t){const el=$("#coachStatusText");if(el)el.textContent=t}
function drawChat(){const host=$("#coachChat");if(!host)return;host.innerHTML=chat.map(m=>'<div class="coach-msg '+(m.role==="user"?"user":"bot")+'">'+safe(m.text).replace(/\n/g,"<br>")+'</div>').join("");host.scrollTop=host.scrollHeight}
function add(role,text){chat.push({role,text,at:Date.now()});chat=chat.slice(-30);saveChat();drawChat()}
function localReply(input){
 const s=input.toLowerCase(),p=getProfile(),logs=getCheckins(),last=logs.at(-1);
 if(/انتحار|أنتحر|اذي نفسي|أؤذي نفسي|إيذاء نفسي|مش آمن|مش حاسس بالأمان|هلاوس|بشوف حاجات|بسمع أصوات/.test(s))return "أنا مهتم بسلامتك، وده أكبر من محادثة داخل التطبيق. من فضلك ما تفضلش لوحدك: كلم شخص تثق فيه الآن، واطلب مساعدة طارئة أو توجّه لأقرب قسم طوارئ، خصوصًا لو فيه خطر مباشر أو هلاوس أو ارتباك شديد. هل أنت في أمان الآن ومعاك شخص قريب؟";
 if(/انتكست|رجعت|دخنت|شربت|استخدمت|وقعت/.test(s))return "خلينا نتعامل مع اللي حصل من غير جلد ذات. الزلة مش معناها إن الرحلة انتهت. دلوقتي: 1) وقف الاستمرار وابعد عن المكان أو الشخص المحفّز. 2) تخلّص من المتبقي لو تقدر بأمان. 3) ابعت لشخص داعم إنك محتاجه. 4) اكتب إيه اللي سبق الاستخدام مباشرة. إيه كان المحفّز الأقوى قبلها: توتر، ملل، أصحاب، ولا رغبة مفاجئة؟";
 if(/رغبة|عايز|نفسي|مشتهي|اشتهاء|محتاج أدخن/.test(s))return "تمام، مش لازم تنفّذ الرغبة لمجرد إنها ظهرت. خلينا نكسب 10 دقايق: غيّر مكانك فورًا، ابعد عن أي أدوات أو مصدر، خد زفير هادي أطول من الشهيق، اشرب مية، واشغل إيدك. قيّم الرغبة من 0 لـ10 دلوقتي. كام؟";
 if(/نوم|مش بنام|أرق|كوابيس/.test(s))return "اضطراب النوم ممكن يحصل بعد التوقف، ومش معناه إنك فشلت. ثبّت ميعاد الاستيقاظ، قلل الكافيين خصوصًا بعد العصر، خفف الشاشة قبل النوم، واعمل نشاط هادي. لو الأرق شديد أو مستمر أو مصحوب بتدهور نفسي، اطلب تقييم مختص. نمت كام ساعة آخر ليلة؟";
 if(/أصحاب|صحابي|قهوة|شغل|مدخنين|بيعرضوا/.test(s))return "جهّز رد قصير قبل الموقف: «أنا موقف ومش عايز أرجع، خلينا نكمل كلامنا». اقف بعيد عن دائرة التدخين، وخلي عندك سبب خروج وبديل للاستراحة. مين أكتر شخص أو موقف بيضغط عليك؟";
 if(/توتر|قلق|مخنوق|زعلان|عصبي/.test(s))return "خلينا نفصل بين الشعور والتصرف. سمّي الإحساس بكلمة، قيّمه من 0 لـ10، وبعدها اختار فعل صغير آمن لمدة 5 دقايق: مشي، دش، مكالمة، أو ترتيب حاجة بسيطة. إيه اللي حصل قبل التوتر مباشرة؟";
 if(/خطة|النهارده|اليوم/.test(s))return todayPlan();
 if(last&&(+last.cannabisCraving>=7||+last.tobaccoCraving>=7))return "آخر تسجيل عندك أظهر رغبة مرتفعة. خلينا نراجع الموقف بدل ما نسيبه يتكرر: إيه اللي كان حاصل قبل الرغبة؟ وإيه تغيير واحد ممكن تعمله لو نفس الموقف اتكرر؟";
 if(p&&p.triggers?.length)return "أنا معاك خطوة بخطوة. من تقييمك، فيه محفزات محتاجة خطة واضحة. نختار موقف واحد ونبني له خطة «لو حصل كذا، هعمل كذا». إيه أصعب وقت عليك النهارده؟";
 return "أنا هنا أساعدك تفكر بهدوء ومن غير أحكام. احكيلي إيه أكتر حاجة صعبة عليك دلوقتي: الرغبة، التوتر، النوم، أصحاب بيدخنوا، ولا الخوف من الانتكاسة؟";
}
function todayPlan(){
 const p=getProfile(),logs=getCheckins(),triggers=p?.triggers||[],latest=logs.at(-1);
 const lines=["الصبح: ابدأ بمية وفطار بسيط، وحدد سبب واحد مهم للتوقف واقرأه بصوتك.","منتصف اليوم: غيّر روتين الاستراحة وابتعد عن أماكن التدخين قدر الإمكان.","وقت الرغبة: أجّل القرار 10 دقائق، غيّر المكان، واستخدم شخص الدعم.","بالليل: قلل الكافيين، جهز نشاطًا هادئًا، وسجل الرغبة والمزاج والنوم."];
 if(triggers.includes("friends"))lines[1]="منتصف اليوم: جهز رد الرفض للأصحاب، وخد استراحتك في مكان غير مدخن.";
 if(triggers.includes("stress"))lines[2]="وقت التوتر: خُد مهلة 5 دقائق، تنفس بهدوء، واتصل بشخص داعم بدل قرار فوري.";
 if(triggers.includes("night"))lines[3]="بالليل: متقعدش في روتين التدخين المعتاد؛ جهز مكان نوم هادي ونشاط بديل.";
 if(latest&&latest.used&&latest.used!=="no")lines.push("مراجعة بدون لوم: سجل ما سبق الاستخدام وحدد حاجزًا واحدًا للمرة القادمة.");
 return lines.map((x,i)=>(i+1)+". "+x).join("\n");
}
function renderInsights(){
 const host=$("#coachInsights");if(!host)return;
 const logs=getCheckins().slice(-14),n=logs.length;
 const avg=key=>n?Math.round(logs.reduce((a,x)=>a+(Number(x[key])||0),0)/n*10)/10:0;
 const slips=logs.filter(x=>x.used&&x.used!=="no"&&x.used!=="not-recorded").length;
 const noUse=logs.filter(x=>x.used==="no").length;
 const c=avg("cannabisCraving"),t=avg("tobaccoCraving");
 const challenges={};logs.forEach(x=>{const k=(x.challenge||"").trim();if(k)challenges[k]=(challenges[k]||0)+1});
 const top=Object.entries(challenges).sort((a,b)=>b[1]-a[1])[0];
 const cards=[["متوسط رغبة الحشيش",c+"/10"],["متوسط رغبة التبغ",t+"/10"],["أيام بلا استخدام",noUse],["تسجيلات فيها استخدام",slips]];
 host.innerHTML='<div class="coach-insight-grid">'+cards.map(x=>'<article class="glass-card coach-insight"><b>'+safe(x[1])+'</b><span>'+safe(x[0])+'</span></article>').join("")+'</div><div class="glass-card" style="margin-top:10px"><b>مؤشر الرغبة في آخر '+n+' تسجيل</b><div class="trend-bars">'+[['الحشيش',c],['التبغ',t]].map(x=>'<div class="trend-row"><span>'+x[0]+'</span><div class="trend-track"><div class="trend-fill" style="width:'+Math.max(0,Math.min(100,Number(x[1])*10))+'%"></div></div><b>'+x[1]+'</b></div>').join("")+'</div><p class="coach-footnote">'+(top?'الموقف الأكثر تكرارًا في وصفك: '+safe(top[0])+' ('+top[1]+' مرة).':'لسه مفيش وصف متكرر للمواقف؛ اكتب الموقف في التسجيل اليومي عشان نكتشف النمط.')+'</p><p class="coach-footnote">دي مؤشرات وصفية من التسجيلات اللي دخلتها، مش تشخيص ولا توقع لاحتمال الانتكاسة. '+(n<3?'زود التسجيلات قبل استنتاج اتجاه واضح.':'قارن المتوسطات بين الفترات بدل الحكم من يوم واحد.')+'</p></div>';
}
function renderPlan(){const host=$("#coachTodayPlan");if(host)host.innerHTML=todayPlan().split("\n").map(x=>'<article><b>'+safe(x.split(":")[0])+'</b><p>'+safe(x.slice(x.indexOf(":")+1))+'</p></article>').join("")}
function speak(text){if(!("speechSynthesis"in window)){status("الصوت غير مدعوم في المتصفح.");return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang="ar-EG";u.rate=.94;const voices=speechSynthesis.getVoices();const v=voices.find(x=>x.lang.toLowerCase()==="ar-eg")||voices.find(x=>x.lang.toLowerCase().startsWith("ar"));if(v)u.voice=v;speechSynthesis.speak(u)}
async function onlineReply(){
 const key=sessionStorage.getItem(KEY_SLOT)||"",model=sessionStorage.getItem(MODEL_SLOT)||"gemini-3.8-flash";
 if(!key)return null;
 const contents=chat.slice(-12).map(m=>({role:m.role==="model"?"model":"user",parts:[{text:m.text}]}));
 const res=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(model)+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM_RULES}]},contents,generationConfig:{temperature:.65,maxOutputTokens:650}})});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(data.error?.message||("HTTP "+res.status));
 const text=data.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();
 if(!text)throw new Error("لم يصل رد نصي من النموذج.");
 return text;
}
async function send(){
 if(busy)return;const input=$("#coachInput"),value=input.value.trim();if(!value)return;
 input.value="";add("user",value);
 if(/انتحار|أنتحر|اذي نفسي|أؤذي نفسي|إيذاء نفسي|مش آمن|مش حاسس بالأمان|هلاوس|بشوف حاجات|بسمع أصوات/.test(value.toLowerCase())){const urgent=localReply(value);add("model",urgent);speak(urgent);return}
 busy=true;$("#coachSend").disabled=true;status("المدرب بيراجع كلامك...");
 let answer;
 try{answer=await onlineReply();status("متصل بالذكاء الاصطناعي — الرد حسب الحصة المتاحة.");}
 catch(e){answer=localReply(value);status("تعذر الاتصال؛ استخدمت المساندة المحلية. "+String(e.message||"").slice(0,110));}
 if(!answer)answer=localReply(value);
 add("model",answer);if($("#coachVoice").checked)speak(answer);
 busy=false;$("#coachSend").disabled=false;
}
function startVoice(){
 const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR){status("الإملاء الصوتي غير متاح في هذا المتصفح؛ استخدم الكتابة. وقد تختلف إتاحته حسب الجهاز.");return}
 try{recognition=new SR();recognition.lang="ar-EG";recognition.interimResults=false;recognition.maxAlternatives=1;recognition.onstart=()=>status("سامعك... اتكلم دلوقتي.");recognition.onerror=e=>status("تعذر التقاط الصوت: "+e.error+". تقدر تكتب بدل الصوت.");recognition.onresult=e=>{$("#coachInput").value=e.results[0][0].transcript;status("الكلام اتحول لنص؛ راجعه واضغط إرسال.");};recognition.onend=()=>{recognition=null};recognition.start()}catch(e){status("المتصفح رفض تشغيل الميكروفون. راجع إذن الميكروفون أو اكتب رسالتك.")}}
function init(){
 const section=$("#coach");if(!section)return;
 loadChat();if(!chat.length)chat=[{role:"model",text:"أهلًا بيك. أنا مدربك السلوكي داخل التطبيق. مش هحكم عليك، وهنشتغل على خطوة واحدة في كل مرة. إيه أكتر حاجة محتاج مساعدة فيها دلوقتي؟"}];
 drawChat();renderInsights();renderPlan();
 $("#coachForm").addEventListener("submit",e=>{e.preventDefault();send()});
 $("#coachMic").addEventListener("click",startVoice);
 $("#coachRefresh").addEventListener("click",()=>{renderInsights();renderPlan();status("تم تحديث المؤشرات من تسجيلاتك المحلية.")});
 $("#coachClear").addEventListener("click",()=>{if(confirm("تمسح سجل محادثة المدرب من هذا الجهاز؟")){chat=[];saveChat();drawChat();status("اتمسح سجل المحادثة.")}});
 $("#coachSaveKey").addEventListener("click",()=>{const key=$("#coachApiKey").value.trim();if(key){sessionStorage.setItem(KEY_SLOT,key);sessionStorage.setItem(MODEL_SLOT,$("#coachModel").value.trim()||"gemini-3.8-flash");$("#coachApiKey").value="";status("اتحفظ المفتاح في جلسة المتصفح الحالية فقط، ولم يُرسل إلى GitHub.")}else{sessionStorage.removeItem(KEY_SLOT);status("تم تعطيل الاتصال الخارجي؛ المساندة المحلية ما زالت متاحة.")}});
 $("#coachRemoveKey").addEventListener("click",()=>{sessionStorage.removeItem(KEY_SLOT);sessionStorage.removeItem(MODEL_SLOT);status("تم حذف مفتاح الجلسة.")});
 $("#coachSpeakWelcome").addEventListener("click",()=>speak("أهلا بيك. أنا هنا أساعدك خطوة بخطوة، ومن غير أحكام."));
 $$(".coach-shortcuts button").forEach(b=>b.addEventListener("click",()=>{$("#coachInput").value=b.dataset.prompt;send()}));
 if(!sessionStorage.getItem(KEY_SLOT))status("وضع محلي خاص — لا تُرسل محادثتك لأي خدمة خارجية.");
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
window.addEventListener("beforeunload",()=>{if(recognition)try{recognition.stop()}catch(e){}});
})();
