export type AttributeKey = "strength" | "intelligence" | "discipline" | "wealth" | "focus";
export type Quest = { id:string; title:string; description:string; xp:number; gold:number; enabled:boolean; category:string };
export type SystemConfig = {
 schemaVersion:number; playerLabel:"PLAYER: MAROUANE"; theme:"abyss"|"hunter"; xpPerLevel:number;
 attributes:Record<AttributeKey,{label:string;value:number}>;
 sections:{id:string;title:string;enabled:boolean;order:number}[];
 quests:Quest[];
 rewards:{id:string;label:string;xp:number;gold:number;enabled:boolean}[];
 rules:{id:string;label:string;enabled:boolean;description:string}[];
};
export type ConfigDiff={path:string;before:unknown;after:unknown};
export const DEFAULT_CONFIG:SystemConfig={
 schemaVersion:1,playerLabel:"PLAYER: MAROUANE",theme:"abyss",xpPerLevel:100,
 attributes:{strength:{label:"القوة",value:10},intelligence:{label:"الذكاء",value:10},discipline:{label:"الانضباط",value:10},wealth:{label:"الثروة",value:10},focus:{label:"التركيز",value:10}},
 sections:[{id:"command",title:"مركز القيادة",enabled:true,order:0},{id:"quests",title:"المهام",enabled:true,order:1},{id:"character",title:"الشخصية",enabled:true,order:2},{id:"training",title:"التدريب",enabled:true,order:3},{id:"wealth",title:"الثروة",enabled:true,order:4},{id:"achievements",title:"الإنجازات",enabled:true,order:5},{id:"system",title:"التحكم بالنظام",enabled:true,order:6},
 {id:"ai-youtube-studio",title:"AI YOUTUBE STUDIO · فيديوهات يوتيوب",enabled:true,order:7},
 {id:"digital-product-studio",title:"DIGITAL PRODUCT STUDIO · المنتجات الرقمية",enabled:true,order:8},
 {id:"ecommerce-empire",title:"E-COMMERCE EMPIRE · التجارة الإلكترونية",enabled:true,order:9},
 {id:"inner-core",title:"INNER CORE · بناء الشخصية والوعي الذاتي",enabled:true,order:10},
 {id:"no-fap",title:"NO FP · إدارة العادات والطاقة",enabled:true,order:11},
 {id:"body-recovery",title:"VITALITY · الطاقة والتعافي",enabled:true,order:12},
 {id:"social-growth",title:"SOCIAL SKILLS · التواصل والعلاقات",enabled:true,order:13},
 {id:"wealth-engine",title:"WEALTH ENGINE · المال والتجارة",enabled:true,order:14},
 {id:"focus-system",title:"FOCUS LAB · مختبر التركيز العميق",enabled:true,order:15},{id:"sleep-intelligence",title:"SLEEP INTELLIGENCE · ذكاء النوم",enabled:true,order:16},{id:"mental-reset",title:"MENTAL RESET · تصفية الذهن",enabled:true,order:17},{id:"weekly-review",title:"WEEKLY REVIEW · مراجعة الأسبوع",enabled:true,order:18}],
 quests:[{id:"daily-focus",title:"جلسة تركيز عميق",description:"25 دقيقة دون مشتتات",xp:15,gold:3,enabled:true,category:"discipline"},{id:"daily-move",title:"تحريك الجسد",description:"جلسة حركة أو تدريب",xp:15,gold:3,enabled:true,category:"training"}],
 rewards:[{id:"small-reward",label:"مكافأة صغيرة",xp:0,gold:25,enabled:true},{id:"level-up",label:"ترقية المستوى",xp:100,gold:10,enabled:true}],
 rules:[{id:"single-completion",label:"منع تكرار الإنجاز",enabled:true,description:"لا تُمنح مكافأة المهمة نفسها أكثر من مرة في دورة واحدة."},{id:"preview-required",label:"المعاينة قبل التطبيق",enabled:true,description:"كل تغيير إداري يمر بمرحلة معاينة قبل اعتماده."},{id:"snapshot-before-write",label:"نسخة قبل التعديل",enabled:true,description:"حفظ الحالة السابقة في سجل الإصدارات قبل تطبيق التغيير."}]
};
const clone=<T,>(v:T):T=>JSON.parse(JSON.stringify(v)) as T;
export function validateConfig(v:unknown):v is SystemConfig {if(!v||typeof v!=="object")return false;const c=v as Partial<SystemConfig>;return c.schemaVersion===1&&c.playerLabel==="PLAYER: MAROUANE"&&typeof c.xpPerLevel==="number"&&c.xpPerLevel>0&&!!c.attributes&&Array.isArray(c.sections)&&Array.isArray(c.quests)&&Array.isArray(c.rewards)&&Array.isArray(c.rules);}
export function diffConfig(a:SystemConfig,b:SystemConfig):ConfigDiff[]{const out:ConfigDiff[]=[];const walk=(x:unknown,y:unknown,p:string)=>{if(JSON.stringify(x)===JSON.stringify(y))return;if(x&&y&&typeof x==="object"&&typeof y==="object"&&!Array.isArray(x)&&!Array.isArray(y)){const keys=new Set([...Object.keys(x),...Object.keys(y)]);keys.forEach(k=>walk((x as Record<string,unknown>)[k],(y as Record<string,unknown>)[k],p?p+"."+k:k));}else out.push({path:p,before:x,after:y});};walk(a,b,"");return out;}
export function parseImport(raw:string):SystemConfig{const v:unknown=JSON.parse(raw);const c=(v as {config?:unknown})?.config??v;if(!validateConfig(c))throw new Error("النسخة الاحتياطية غير متوافقة. لم يتم تغيير بياناتك.");return clone(c);}
