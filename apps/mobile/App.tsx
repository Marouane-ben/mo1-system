import React, { useEffect, useMemo, useState } from "react";
import { Alert, SafeAreaView, ScrollView, StatusBar, Text, TextInput, TouchableOpacity, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { DEFAULT_CONFIG, diffConfig, parseImport, type SystemConfig } from "./src/core/system-control";
import { applyConfig, exportBackup, getChangeHistory, getConfig, getLifeProgress, importBackup, initializeDatabase, listTemplates, saveLifeProgress, saveTemplate, undoLastChange } from "./src/db/database";

const C = { bg:"#070B14", panel:"#101A2B", panel2:"#15243A", line:"#29415F", cyan:"#61E6FF", gold:"#F3C969", text:"#F2F6FF", muted:"#91A4C2", green:"#64E3AE", red:"#FF8296" };
type HistoryRow = { id:string; created_at:string; title:string };
type TemplateRow = { id:string; name:string; description:string; config_json:string };
const btn = { padding:14, borderRadius:13, borderWidth:1, borderColor:C.line, backgroundColor:C.panel, marginTop:8 } as const;
const LIFE_MODULES:Record<string,{heading:string;intro:string;items:{id:string;label:string}[];note:string}>={
 "no-fap":{heading:"NO FAP · ضبط العادات والرغبات",intro:"مساحة شخصية بلا أحكام لمراقبة المحفزات وبناء اختيارات واعية. اختر حدودك بنفسك؛ لا تجعل السلسلة أو الانتكاسة مقياسًا لقيمتك.",items:[{id:"trigger","label":"سجّل محفزًا واحدًا لاحظته اليوم (ملل، توتر، وحدة، سهر)."},{"id":"pause","label":"عند ظهور الرغبة، أوقف الاندفاع 10 دقائق وغيّر المكان."},{"id":"replace","label":"استبدل السلوك التلقائي بنشاط قصير: مشي، استحمام، قراءة أو اتصال."},{"id":"screen","label":"ضع حدًا عمليًا للمحتوى أو الهاتف الذي يثير السلوك الذي تريد تغييره."},{"id":"reflect","label":"راجع يومك بلا جلد للذات، وحدد ما ستجربه غدًا."}],note:"الامتناع ليس علاجًا مثبتًا لرفع التستوستيرون أو استعادة الطاقة الجنسية بحد ذاته. ركّز على التحكم والراحة والنوم والعادات. إذا استمرت مشكلة جنسية أو جسدية مزعجة، فالتقييم الطبي أفضل من التخمين."},
 "body-recovery":{heading:"VITALITY · الطاقة والتعافي",intro:"ابنِ طاقة مستقرة عبر أساسيات قابلة للقياس، لا عبر حلول سحرية.",items:[{id:"sleep","label":"حافظ على وقت نوم واستيقاظ منتظم قدر الإمكان."},{"id":"move","label":"قم بحركة يومية أو تمرين منزلي يناسب مستواك."},{"id":"food","label":"تناول وجبات متوازنة واشرب الماء بانتظام."},{"id":"rest","label":"خصص وقتًا للتعافي وخفف التدريب عند الإرهاق."},{"id":"check","label":"لاحظ مستوى الطاقة والمزاج دون مبالغة في مراقبة الأرقام."}],note:"لا تشخّص التعب بنفسك. إذا كان مستمرًا أو شديدًا، استشر مختصًا صحيًا."},
 "social-growth":{heading:"SOCIAL SKILLS · العلاقات والتواصل",intro:"لا نحتاج إلى تحويل الانطواء إلى انبساط؛ نريد تواصلًا اختياريًا وواضحًا وعلاقات ذات جودة.",items:[{id:"reach","label":"ابدأ تواصلًا قصيرًا مع شخص تثق به."},{"id":"ask","label":"اسأل شخصًا سؤالًا مفتوحًا واستمع لإجابته."},{"id":"express","label":"عبّر عن رأيك أو احتياجك باحترام ووضوح."},{"id":"boundary","label":"ضع حدًا صحيًا واحدًا دون عدوانية أو شعور بالذنب."},{"id":"connect","label":"خصص وقتًا أسبوعيًا لعلاقة مهمة."}],note:"قِس التقدم بجودة التواصل والراحة والاحترام، لا بعدد الأصدقاء أو المحادثات."},
 "wealth-engine":{heading:"WEALTH ENGINE · المال والتجارة",intro:"حوّل هدف الدخل الإضافي إلى تجارب صغيرة وقرارات مبنية على أرقام.",items:[{id:"offer","label":"طوّر عرضًا أو منتجًا رقميًا واحدًا واضح القيمة."},{"id":"market","label":"تحقق من حاجة العملاء قبل إنفاق المال على المخزون أو الإعلانات."},{"id":"sales","label":"سجّل المبيعات والإيرادات والمصاريف وصافي الربح."},{"id":"learn","label":"خصص جلسة لتطوير مهارة تجارية أو تسويقية."},{"id":"review","label":"راجع أسبوعيًا تقدمك نحو هدف 300–500 دولار شهريًا."}],note:"افصل بين الإيرادات والربح، وابدأ بتجارب منخفضة التكلفة تناسب حساسية السوق للسعر. لا تخاطر بمال لا تستطيع تحمل خسارته."},
 "focus-system":{heading:"FOCUS LAB · مختبر التركيز العميق",intro:"بروتوكول عملي لتدريب الانتباه وتقليل تبديل المهام. ابدأ بمهمة واحدة، وارفَع مدة التركيز تدريجيًا بدل إجبار نفسك على جلسات طويلة.",items:[{id:"one-task","label":"اكتب نتيجة واحدة واضحة تريد إنهاءها في جلسة العمل."},{id:"define","label":"حوّلها إلى خطوة تالية صغيرة يمكن البدء بها فورًا."},{id:"environment","label":"أغلق الإشعارات وأبعد الهاتف والتبويبات غير الضرورية."},{id:"sprint25","label":"نفّذ جلسة تركيز 25 دقيقة دون تبديل المهام."},{id:"break5","label":"خذ استراحة 5 دقائق بعيدًا عن الشاشة."},{id:"capture","label":"دوّن المشتتات في ورقة وعد إلى المهمة بدل اتباعها."},{id:"second-sprint","label":"إذا كانت طاقتك تسمح، نفّذ جلسة ثانية بعد الاستراحة."},{id:"recall","label":"في نهاية الجلسة، اكتب ما أنجزته وأول خطوة تالية."}],note:"ابدأ بـ 15–25 دقيقة حسب قدرتك، ثم زد المدة تدريجيًا. إذا تكرر ضعف التركيز وأثر في حياتك، فلا تفترض أن السبب هو ضعف الإرادة فقط؛ راجع النوم والضغط والعوامل الصحية واطلب تقييمًا مختصًا عند الحاجة."},
 "sleep-intelligence":{heading:"SLEEP INTELLIGENCE · ذكاء النوم",intro:"النوم أساس التركيز والتعافي وتنظيم المزاج.",items:[{id:"schedule","label":"حافظ على وقت استيقاظ ثابت قدر الإمكان."},{id:"winddown","label":"خفف الإضاءة والشاشات قبل النوم."},{id:"caffeine","label":"تجنب الكافيين المتأخر إذا كان يؤثر في نومك."},{id:"room","label":"اجعل غرفة النوم هادئة ومظلمة ومريحة."},{id:"log","label":"سجّل وقت النوم والاستيقاظ وملاحظة قصيرة عن الجودة."}],note:"لا تجعل تتبع النوم مصدر قلق. إذا استمرت صعوبات النوم وأثرت في يومك، اطلب تقييمًا صحيًا."},
 "mental-reset":{heading:"MENTAL RESET · تصفية الذهن",intro:"تفريغ ذهني قصير يساعدك على استعادة الهدوء والوضوح.",items:[{id:"brain-dump","label":"اكتب كل ما يشغل بالك لمدة 5 دقائق."},{id:"sort","label":"صنّف ما كتبته: أتحكم به الآن / لاحقًا / خارج سيطرتي."},{id:"next","label":"اختر خطوة صغيرة واحدة مما يمكنك التحكم به."},{id:"breathing","label":"خذ دقيقتين من التنفس الهادئ دون إجبار أو مبالغة."},{id:"close","label":"أغلق المهمة ذهنيًا وحدد موعد العودة إليها."}],note:"هذا تمرين تنظيم ذاتي وليس علاجًا نفسيًا. إذا كان الضيق شديدًا أو مستمرًا، فالدعم المهني مهم."},
 "weekly-review":{heading:"WEEKLY REVIEW · مراجعة الأسبوع",intro:"حوّل التجربة إلى تعلم وتعديل بدل الاعتماد على الحماس.",items:[{id:"wins","label":"اكتب ثلاثة أشياء أنجزتها هذا الأسبوع."},{id:"blockers","label":"حدد أكبر عائق واجهك دون لوم الذات."},{id:"health","label":"راجع النوم والحركة والطاقة بشكل عام."},{id:"money","label":"راجع الدخل والمصاريف وصافي الربح."},{id:"priority","label":"اختر هدفًا رئيسيًا واحدًا للأسبوع القادم."}],note:"اجعل المراجعة قصيرة وواقعية. غيّر النظام تدريجيًا ولا تضف أهدافًا أكثر مما تستطيع تنفيذه."}
};
export default function App() {
 const [config,setConfig]=useState<SystemConfig>(DEFAULT_CONFIG);
 const [draft,setDraft]=useState<SystemConfig>(DEFAULT_CONFIG);
 const [history,setHistory]=useState<HistoryRow[]>([]);
 const [templates,setTemplates]=useState<TemplateRow[]>([]);
 const [tab,setTab]=useState<"command"|"control">("command");
 const [section,setSection]=useState<"overview"|"sections"|"quests"|"rewards"|"rules"|"templates"|"backup">("overview");
 const [message,setMessage]=useState("Booting system core...");
 const [questTitle,setQuestTitle]=useState("");
 const [questDescription,setQuestDescription]=useState("");
 const [questXP,setQuestXP]=useState("15");
 const [questGold,setQuestGold]=useState("3");
 const [rewardLabel,setRewardLabel]=useState("");
 const [rewardGold,setRewardGold]=useState("25");
 const [ruleLabel,setRuleLabel]=useState("");
 const [ruleDescription,setRuleDescription]=useState("");
 const [previewOpen,setPreviewOpen]=useState(false);
 const [innerCoreOpen,setInnerCoreOpen]=useState(false);
 const [innerCoreDone,setInnerCoreDone]=useState<string[]>([]);
 const [activeLifeModule,setActiveLifeModule]=useState<string|null>(null);
 const [lifeDone,setLifeDone]=useState<Record<string,string[]>>({});
 const changes=useMemo(()=>diffConfig(config,draft),[config,draft]);
 const refresh=async()=>{const c=await getConfig();setConfig(c);setDraft(c);setHistory(await getChangeHistory());setTemplates(await listTemplates());setLifeDone(await getLifeProgress());};
 const toggleLifeItem=async(moduleId:string,itemId:string)=>{const next={...lifeDone,[moduleId]:(lifeDone[moduleId]||[]).includes(itemId)?(lifeDone[moduleId]||[]).filter(x=>x!==itemId):[...(lifeDone[moduleId]||[]),itemId]};setLifeDone(next);try{await saveLifeProgress(moduleId,next[moduleId]);}catch(e){setLifeDone(lifeDone);Alert.alert("تعذر حفظ التقدم",String(e));}};
 useEffect(()=>{initializeDatabase().then(refresh).then(()=>setMessage("SYSTEM READY · LOCAL VAULT SECURED")).catch(e=>setMessage(String(e)));},[]);
 const patchDraft=(patch:Partial<SystemConfig>)=>setDraft(d=>({...d,...patch}));
 const preview=()=>{if(!changes.length){Alert.alert("لا توجد تغييرات","الإعدادات مطابقة للحالة الحالية.");return;}setPreviewOpen(true);};
 const apply=async()=>{try{await applyConfig(draft,"اعتماد تعديلات مركز التحكم");setPreviewOpen(false);await refresh();setMessage("تم اعتماد التغييرات وحفظ نقطة استعادة.");}catch(e){Alert.alert("تعذر التطبيق",String(e));}};
 const undo=async()=>{try{const ok=await undoLastChange();await refresh();setMessage(ok?"تم التراجع مع الاحتفاظ بسجل العملية.":"لا توجد تغييرات للتراجع.");}catch(e){Alert.alert("خطأ",String(e));}};
 const addQuest=()=>{const title=questTitle.trim();if(!title)return Alert.alert("بيانات ناقصة","اكتب اسم المهمة أولاً.");const q={id:"quest-"+Date.now(),title,description:questDescription.trim(),xp:Math.max(0,Number(questXP)||0),gold:Math.max(0,Number(questGold)||0),enabled:true,category:"custom"};patchDraft({quests:[...draft.quests,q]});setQuestTitle("");setQuestDescription("");};
 const addReward=()=>{if(!rewardLabel.trim())return Alert.alert("بيانات ناقصة","اكتب اسم المكافأة.");patchDraft({rewards:[...draft.rewards,{id:"reward-"+Date.now(),label:rewardLabel.trim(),xp:0,gold:Math.max(0,Number(rewardGold)||0),enabled:true}]});setRewardLabel("");};
 const addRule=()=>{if(!ruleLabel.trim())return Alert.alert("بيانات ناقصة","اكتب اسم القاعدة.");patchDraft({rules:[...draft.rules,{id:"rule-"+Date.now(),label:ruleLabel.trim(),description:ruleDescription.trim(),enabled:true}]});setRuleLabel("");setRuleDescription("");};
 const exportFile=async()=>{try{const raw=await exportBackup();const uri=FileSystem.cacheDirectory+"MO1-SYSTEM-backup.json";await FileSystem.writeAsStringAsync(uri,raw);if(await Sharing.isAvailableAsync())await Sharing.shareAsync(uri,{mimeType:"application/json",dialogTitle:"تصدير نسخة MO1 SYSTEM"});else Alert.alert("تم تجهيز النسخة",uri);}catch(e){Alert.alert("فشل التصدير",String(e));}};
 const importFile=async()=>{try{const picked=await DocumentPicker.getDocumentAsync({type:["application/json","text/json"],copyToCacheDirectory:true});if(picked.canceled)return;const raw=await FileSystem.readAsStringAsync(picked.assets[0].uri);parseImport(raw);Alert.alert("معاينة الاستيراد","تم التحقق من الملف. هل تريد اعتماد إعداداته؟",[{text:"إلغاء",style:"cancel"},{text:"استيراد",onPress:()=>{void importBackup(raw).then(refresh).then(()=>setMessage("تم استيراد الإعدادات بنجاح.")).catch(e=>Alert.alert("تعذر الاستيراد",String(e)));}}]);}catch(e){Alert.alert("ملف غير صالح",String(e));}};
 const saveCurrentTemplate=async()=>{const name="قالب مخصص "+new Date().toLocaleDateString("ar-MA");await saveTemplate("custom-"+Date.now(),name,"نسخة من إعدادات النظام الحالية",config);await refresh();Alert.alert("تم الحفظ","أضيف القالب إلى مكتبتك.");};
 const applyTemplate=(t:TemplateRow)=>{try{const parsed=JSON.parse(t.config_json) as SystemConfig;setDraft(parsed);setSection("overview");setPreviewOpen(true);setMessage("القالب جاهز للمعاينة قبل التطبيق.");}catch(e){Alert.alert("قالب غير صالح",String(e));}};
 const title=(s:string)=><Text style={{color:C.text,fontSize:17,fontWeight:"900",textAlign:"right",marginTop:8}}>{s}</Text>;
 const action=(label:string,onPress:()=>void,accent=C.cyan)=><TouchableOpacity onPress={onPress} style={btn}><Text style={{color:accent,textAlign:"right",fontWeight:"800"}}>{label}</Text></TouchableOpacity>;
 const field=(value:string,onChangeText:(v:string)=>void,placeholder:string,keyboardType:"default"|"numeric"="default")=><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#71839F" keyboardType={keyboardType} style={{backgroundColor:"#08111F",borderWidth:1,borderColor:C.line,borderRadius:10,padding:12,color:C.text,textAlign:"right",marginTop:7}} />;
 const toggle=(label:string,on:boolean,fn:()=>void,detail?:string)=><TouchableOpacity onPress={fn} style={{padding:13,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:12,marginTop:7}}><Text style={{color:on?C.green:C.muted,textAlign:"right",fontWeight:"800"}}>{on?"● ":"○ "}{label}</Text>{!!detail&&<Text style={{color:C.muted,textAlign:"right",fontSize:11,marginTop:5}}>{detail}</Text>}</TouchableOpacity>;
 const applyToggle=(fn:()=>void)=>()=>{fn();};
 return <SafeAreaView style={{flex:1,backgroundColor:C.bg}}><StatusBar barStyle="light-content" backgroundColor={C.bg}/>
 <ScrollView contentContainerStyle={{padding:17,paddingBottom:45,gap:13}}>
  <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center"}}><Text style={{color:C.cyan,fontSize:19,fontWeight:"900",letterSpacing:2}}>MO1 SYSTEM</Text><Text style={{color:C.green,fontSize:10}}>● SYSTEM ONLINE</Text></View>
  <View style={{backgroundColor:"#132640",borderColor:"#355B82",borderWidth:1,borderRadius:23,padding:20,gap:9}}>
   <Text style={{color:C.cyan,fontSize:10,letterSpacing:2}}>HUNTER PROFILE / 001</Text><Text style={{color:C.text,fontSize:23,fontWeight:"900",textAlign:"right"}}>PLAYER: MAROUANE</Text>
   <View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"flex-end"}}><View><Text style={{color:C.gold,fontWeight:"900"}}>RANK E · AWAKENED</Text><Text style={{color:C.muted,fontSize:11,marginTop:5}}>THE AWAKENING PROTOCOL</Text></View><Text style={{color:C.text,fontSize:49,fontWeight:"900"}}>01</Text></View>
   <View style={{height:7,backgroundColor:"#07101D",borderRadius:8,overflow:"hidden"}}><View style={{height:7,width:"12%",backgroundColor:C.cyan}}/></View><Text style={{color:C.muted,textAlign:"right",fontSize:10}}>12 / 100 XP · {config.theme.toUpperCase()} MODE</Text>
  </View>
  <View style={{flexDirection:"row",gap:8}}>{[["SYSTEM MODULES",String(config.sections.filter(s=>s.enabled).length)],["QUESTS",String(config.quests.length)],["REVISIONS",String(history.length)]].map(([k,v])=><View key={k} style={{flex:1,backgroundColor:C.panel,borderRadius:12,borderWidth:1,borderColor:C.line,padding:10}}><Text style={{color:C.muted,fontSize:9,textAlign:"right"}}>{k}</Text><Text style={{color:C.cyan,fontWeight:"900",fontSize:20,textAlign:"right",marginTop:4}}>{v}</Text></View>)}</View>
  <View style={{flexDirection:"row",gap:7}}>{(["command","control"] as const).map(t=><TouchableOpacity key={t} onPress={()=>setTab(t)} style={{flex:1,padding:12,borderRadius:11,backgroundColor:tab===t?C.panel2:C.panel,borderWidth:1,borderColor:tab===t?C.cyan:C.line}}><Text style={{color:tab===t?C.cyan:C.muted,textAlign:"center",fontWeight:"900"}}>{t==="command"?"◈ مركز القيادة":"⚙ SYSTEM CONTROL"}</Text></TouchableOpacity>)}</View>
  {tab==="command"?<>
   {title("بوابة الصياد")}
   {config.sections.filter(s=>s.enabled).sort((a,b)=>a.order-b.order).map(s=><TouchableOpacity key={s.id} activeOpacity={s.id==="inner-core"?0.75:1} onPress={()=>s.id==="inner-core"&&setInnerCoreOpen(v=>!v)} style={{backgroundColor:C.panel,borderWidth:1,borderColor:s.id==="inner-core"?C.gold:C.line,borderRadius:13,padding:15}}><Text style={{color:C.text,textAlign:"right",fontWeight:"800"}}>{s.title}</Text><Text style={{color:C.muted,textAlign:"right",fontSize:10,marginTop:4}}>{s.id.toUpperCase()} MODULE · ACTIVE</Text>{s.id==="inner-core"&&<Text style={{color:C.gold,textAlign:"right",fontSize:10,marginTop:6}}>اضغط لفتح بروتوكول الوعي الذاتي</Text>}</TouchableOpacity>)}
   {config.sections.filter(s=>LIFE_MODULES[s.id]&&s.enabled).map(s=><View key={s.id} style={{backgroundColor:C.panel,borderWidth:1,borderColor:s.id==="no-fap"?C.gold:C.line,borderRadius:13,padding:13}}><TouchableOpacity onPress={()=>setActiveLifeModule(v=>v===s.id?null:s.id)}><Text style={{color:C.text,textAlign:"right",fontWeight:"900"}}>{s.title}</Text><Text style={{color:C.muted,textAlign:"right",fontSize:10,marginTop:4}}>{s.id.toUpperCase()} · {lifeDone[s.id]?.length||0}/{LIFE_MODULES[s.id].items.length} مهام</Text></TouchableOpacity>{activeLifeModule===s.id&&<View style={{marginTop:10,gap:8}}><Text style={{color:C.gold,textAlign:"right",fontWeight:"800"}}>{LIFE_MODULES[s.id].heading}</Text><Text style={{color:C.muted,textAlign:"right",fontSize:11,lineHeight:19}}>{LIFE_MODULES[s.id].intro}</Text>{LIFE_MODULES[s.id].items.map(item=><TouchableOpacity key={item.id} onPress={()=>{void toggleLifeItem(s.id,item.id);}} style={{padding:10,borderRadius:10,backgroundColor:C.bg,borderWidth:1,borderColor:C.line}}><Text style={{color:(lifeDone[s.id]||[]).includes(item.id)?C.green:C.text,textAlign:"right",fontSize:11}}>{(lifeDone[s.id]||[]).includes(item.id)?"✓ ":"○ "}{item.label}</Text></TouchableOpacity>)}<Text style={{color:C.muted,textAlign:"right",fontSize:10,lineHeight:18}}>{LIFE_MODULES[s.id].note}</Text></View>}</View>)}
   {innerCoreOpen&&<View style={{backgroundColor:"#171F30",borderWidth:1,borderColor:C.gold,borderRadius:15,padding:15,gap:9}}><Text style={{color:C.gold,textAlign:"right",fontWeight:"900",fontSize:17}}>INNER CORE</Text><Text style={{color:C.text,textAlign:"right",fontWeight:"800"}}>بناء الشخصية والوعي الذاتي</Text><Text style={{color:C.muted,textAlign:"right",fontSize:12,lineHeight:21}}>الهدف ليس تغيير شخصيتك أو إجبارك على أن تكون اجتماعيًا؛ الهدف أن تحافظ على استقلالك مع فهم الآخرين واحترامهم.</Text><Text style={{color:C.cyan,textAlign:"right",fontWeight:"800",marginTop:5}}>مسار 1 · التعاطف والانتباه</Text>{[["notice","لاحظ شعور شخص واحد اليوم دون إصدار حكم."],["listen","استمع لشخص لمدة دقيقتين دون مقاطعته أو تحويل الحديث إلى نفسك."],["impact","قبل ردّك، اسأل نفسك: كيف قد يؤثر كلامي عليه؟"]].map(([id,label])=><TouchableOpacity key={id} onPress={()=>setInnerCoreDone(d=>d.includes(id)?d.filter(x=>x!==id):[...d,id])} style={{padding:11,borderRadius:10,backgroundColor:C.panel,borderWidth:1,borderColor:C.line}}><Text style={{color:innerCoreDone.includes(id)?C.green:C.text,textAlign:"right",fontSize:12}}>{innerCoreDone.includes(id)?"✓ ":"○ "}{label}</Text></TouchableOpacity>)}<Text style={{color:C.cyan,textAlign:"right",fontWeight:"800",marginTop:5}}>مسار 2 · التواضع والثقة المتوازنة</Text>{[["strength","اذكر ميزة واحدة لديك دون مقارنتها بالآخرين."],["learn","عندما تختلف مع شخص، حاول فهم نقطة واحدة قد يكون محقًا فيها."],["credit","اعترف بجهد أو نجاح شخص آخر بصدق."]].map(([id,label])=><TouchableOpacity key={id} onPress={()=>setInnerCoreDone(d=>d.includes(id)?d.filter(x=>x!==id):[...d,id])} style={{padding:11,borderRadius:10,backgroundColor:C.panel,borderWidth:1,borderColor:C.line}}><Text style={{color:innerCoreDone.includes(id)?C.green:C.text,textAlign:"right",fontSize:12}}>{innerCoreDone.includes(id)?"✓ ":"○ "}{label}</Text></TouchableOpacity>)}<Text style={{color:C.gold,textAlign:"right",fontWeight:"900",marginTop:5}}>التقدم: {innerCoreDone.length} / 6</Text><Text style={{color:C.muted,textAlign:"right",fontSize:10,lineHeight:18}}>هذه علامات متابعة داخل الجلسة الحالية وليست تقييمًا نفسيًا أو تشخيصًا. اختر تمرينًا واحدًا يوميًا وراجع ما تعلمته دون جلد الذات.</Text></View>}
   {title("نواة النظام")}{action("فتح مركز التحكم الكامل",()=>setTab("control"))}
  </>:<>
   {title("SYSTEM CONTROL CENTER")}
   <Text style={{color:C.muted,textAlign:"right",fontSize:12,lineHeight:20}}>تحكم في بنية تجربتك. كل تعديل يبقى مسودة حتى تراجعه وتضغط اعتماد.</Text>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:7,paddingVertical:3}}>{(["overview","sections","quests","rewards","rules","templates","backup"] as const).map(s=><TouchableOpacity key={s} onPress={()=>{setSection(s);setPreviewOpen(false);}} style={{paddingVertical:10,paddingHorizontal:12,borderRadius:10,backgroundColor:section===s?C.panel2:C.panel,borderWidth:1,borderColor:section===s?C.cyan:C.line}}><Text style={{color:section===s?C.cyan:C.muted,fontSize:11,fontWeight:"800"}}>{{overview:"نظرة عامة",sections:"الأقسام",quests:"المهام",rewards:"المكافآت",rules:"القواعد",templates:"القوالب",backup:"النسخ الاحتياطي"}[s]}</Text></TouchableOpacity>)}</ScrollView>
   {section==="overview"&&<>
    {title("إعدادات النواة")}
    <Text style={{color:C.muted,textAlign:"right",fontSize:11}}>XP المطلوب لكل مستوى</Text>
    {field(String(draft.xpPerLevel),v=>patchDraft({xpPerLevel:Math.max(1,Number(v)||1)}),"XP","numeric")}
    {toggle("Abyss Theme",draft.theme==="abyss",()=>patchDraft({theme:draft.theme==="abyss"?"hunter":"abyss"}),"تبديل الهوية البصرية بين Abyss وHunter")}
    {title("مقارنة التغييرات")}
    <Text style={{color:C.cyan,textAlign:"right"}}>{changes.length} تعديل بانتظار المراجعة</Text>
    {action("◉ معاينة قبل التطبيق",preview)}
    {action("اعتماد التغييرات",apply,C.green)}
    {action("↶ تراجع عن آخر تغيير",undo,C.red)}
   </>}
   {section==="sections"&&<>
    {title("محرر الأقسام")}
    {draft.sections.map((s,i)=>toggle(s.title,s.enabled,()=>patchDraft({sections:draft.sections.map(x=>x.id===s.id?{...x,enabled:!x.enabled}:x)}),"ترتيب العرض: "+(i+1)))}
   </>}
   {section==="quests"&&<>
    {title("محرر المهام")}
    {draft.quests.map(q=><View key={q.id} style={{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:12,padding:12,marginTop:7,gap:6}}><Text style={{color:C.text,textAlign:"right",fontWeight:"800"}}>{q.title}</Text><Text style={{color:C.muted,textAlign:"right",fontSize:11}}>{q.description} · {q.xp} XP · {q.gold} G</Text>{toggle("تفعيل المهمة",q.enabled,()=>patchDraft({quests:draft.quests.map(x=>x.id===q.id?{...x,enabled:!x.enabled}:x)}))}{action("حذف من المسودة",()=>patchDraft({quests:draft.quests.filter(x=>x.id!==q.id)}),C.red)}</View>)}
    {title("إنشاء مهمة")}{field(questTitle,setQuestTitle,"اسم المهمة")}{field(questDescription,setQuestDescription,"وصف المهمة") }<View style={{flexDirection:"row",gap:8}}><View style={{flex:1}}>{field(questXP,setQuestXP,"XP","numeric")}</View><View style={{flex:1}}>{field(questGold,setQuestGold,"Gold","numeric")}</View></View>{action("＋ إضافة إلى المسودة",addQuest)}
   </>}
   {section==="rewards"&&<>
    {title("محرر المكافآت")}
    {draft.rewards.map(r=><View key={r.id} style={{backgroundColor:C.panel,borderRadius:12,padding:12,marginTop:7,borderWidth:1,borderColor:C.line}}><Text style={{color:C.text,textAlign:"right",fontWeight:"800"}}>{r.label} · {r.gold} G</Text>{toggle("مفعّلة",r.enabled,()=>patchDraft({rewards:draft.rewards.map(x=>x.id===r.id?{...x,enabled:!x.enabled}:x)}))}{action("حذف من المسودة",()=>patchDraft({rewards:draft.rewards.filter(x=>x.id!==r.id)}),C.red)}</View>)}
    {title("إضافة مكافأة")}{field(rewardLabel,setRewardLabel,"اسم المكافأة")}{field(rewardGold,setRewardGold,"قيمة الذهب","numeric")}{action("＋ إضافة مكافأة",addReward)}
   </>}
   {section==="rules"&&<>
    {title("Rules Engine")}
    {draft.rules.map(r=><View key={r.id} style={{backgroundColor:C.panel,borderRadius:12,padding:12,marginTop:7,borderWidth:1,borderColor:C.line}}>{toggle(r.label,r.enabled,()=>patchDraft({rules:draft.rules.map(x=>x.id===r.id?{...x,enabled:!x.enabled}:x)}),r.description)}{action("حذف القاعدة من المسودة",()=>patchDraft({rules:draft.rules.filter(x=>x.id!==r.id)}),C.red)}</View>)}
    {title("إضافة قاعدة")}{field(ruleLabel,setRuleLabel,"اسم القاعدة")}{field(ruleDescription,setRuleDescription,"وصف القاعدة")}{action("＋ إضافة قاعدة",addRule)}
   </>}
   {section==="templates"&&<>
    {title("Template Armory")}
    {templates.map(t=><View key={t.id} style={{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:13,padding:13,marginTop:8}}><Text style={{color:C.text,textAlign:"right",fontWeight:"900"}}>{t.name}</Text><Text style={{color:C.muted,textAlign:"right",fontSize:11,marginTop:5}}>{t.description}</Text>{action("تحميل القالب إلى المعاينة",()=>applyTemplate(t))}</View>)}
    {action("＋ حفظ الإعدادات الحالية كقالب",saveCurrentTemplate,C.gold)}
   </>}
   {section==="backup"&&<>
    {title("Data Vault")}
    <Text style={{color:C.muted,textAlign:"right",fontSize:12,lineHeight:21}}>صدّر إعداداتك إلى ملف JSON أو استورد نسخة متوافقة. يتم التحقق من النسخة قبل تغيير قاعدة البيانات.</Text>
    {action("⇩ تصدير نسخة احتياطية",exportFile,C.green)}
    {action("⇧ استيراد نسخة احتياطية",importFile,C.gold)}
    {action("↶ استعادة آخر إعدادات سابقة",undo,C.red)}
   </>}
   {previewOpen&&<View style={{backgroundColor:"#13283A",borderWidth:1,borderColor:C.cyan,borderRadius:15,padding:14,marginTop:10,gap:8}}>
    <Text style={{color:C.cyan,textAlign:"right",fontWeight:"900"}}>CHANGE PREVIEW · {changes.length} DIFF</Text>
    {changes.slice(0,30).map((d,i)=><View key={d.path+"-"+i} style={{borderBottomWidth:1,borderBottomColor:C.line,paddingVertical:7}}><Text style={{color:C.gold,textAlign:"right",fontSize:10}}>{d.path}</Text><Text style={{color:C.muted,textAlign:"right",fontSize:11}}>قبل: {JSON.stringify(d.before)}</Text><Text style={{color:C.green,textAlign:"right",fontSize:11}}>بعد: {JSON.stringify(d.after)}</Text></View>)}
    {action("تأكيد واعتماد هذه التغييرات",apply,C.green)}
    {action("إغلاق المعاينة",()=>setPreviewOpen(false))}
   </View>}
   {title("Revision History · "+history.length)}
   {history.slice(0,8).map(h=><View key={h.id} style={{backgroundColor:C.panel,borderRadius:10,padding:11,marginTop:6}}><Text style={{color:C.text,textAlign:"right",fontWeight:"700"}}>{h.title}</Text><Text style={{color:C.muted,textAlign:"right",fontSize:10,marginTop:4}}>{new Date(h.created_at).toLocaleString("ar-MA")}</Text></View>)}
  </>}
  <Text style={{color:C.muted,textAlign:"center",fontSize:10,marginTop:8}}>{message}</Text>
 </ScrollView></SafeAreaView>;
}
