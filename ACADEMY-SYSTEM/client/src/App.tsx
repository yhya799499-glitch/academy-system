import { useEffect, useState } from "react";
import { LayoutDashboard, Users, GraduationCap, ClipboardList, Award, FileText, Bell, Settings, Shield, Search, Menu, LogOut, Plus, ChevronLeft, Activity, UserCog } from "lucide-react";

const API = "http://localhost:4000";
type User = { id:string; username:string; discordId:string; avatar:string|null; role:string };
type Stats = { total:number; active:number; rejected:number; graduated:number; trainers:number; exams:number; pendingPromotions:number };
const nav = [
  ["لوحة التحكم", LayoutDashboard], ["المتدربون", Users], ["المدربون", UserCog],
  ["التدريب", GraduationCap], ["الاختبارات", ClipboardList], ["الترقيات", Award],
  ["التقارير", FileText], ["الإشعارات", Bell], ["سجل العمليات", Activity], ["الإعدادات", Settings]
] as const;
const rankNames:Record<string,string> = { CADET:"Cadet", SOLO_CADET:"Solo Cadet", OFFICER_I:"Officer I", OFFICER_II:"Officer II", OFFICER_III:"Officer III", SENIOR_OFFICER:"Senior Officer", SENIOR_LEAD_OFFICER:"Senior Lead Officer", SERGEANT:"Sergeant", FIRST_SERGEANT:"First Sergeant", STAFF_SERGEANT:"Staff Sergeant" };

export default function App() {
  const [user,setUser] = useState<User|null>(null);
  const [stats,setStats] = useState<Stats|null>(null);
  const [trainees,setTrainees] = useState<any[]>([]);
  const [page,setPage] = useState("لوحة التحكم");
  const [query,setQuery] = useState("");
  const [loading,setLoading] = useState(true);
  const [mobile,setMobile] = useState(false);
  const [showAdd,setShowAdd] = useState(false);
  const [form,setForm] = useState({discordId:"",cityName:"",serviceNumber:""});
  const [error,setError] = useState("");

  async function request(path:string, options:RequestInit={}) {
    const r = await fetch(API+path,{...options,credentials:"include",headers:{"Content-Type":"application/json",...(options.headers||{})}});
    if(!r.ok) { const e=await r.json().catch(()=>({})); throw new Error(e.message||e.error||"حدث خطأ في الطلب"); }
    return r.json();
  }
  async function load() {
    try {
      const me=await request("/auth/me");
      if(!me.user){setUser(null);setLoading(false);return;}
      setUser(me.user);
      const [d,t]=await Promise.all([request("/api/dashboard"),request("/api/trainees")]);
      setStats(d.stats); setTrainees(t);
    } catch(e:any){setError(e.message);} finally {setLoading(false);}
  }
  useEffect(()=>{load();},[]);
  async function addTrainee(e:React.FormEvent){
    e.preventDefault(); setError("");
    try { await request("/api/trainees",{method:"POST",body:JSON.stringify(form)}); setShowAdd(false);setForm({discordId:"",cityName:"",serviceNumber:""});await load(); }
    catch(e:any){setError(e.message);}
  }
  async function logout(){await request("/auth/logout",{method:"POST"});setUser(null);}
  if(loading) return <div className="loading"><div className="crest">A</div><h2>ACADEMY SYSTEM</h2><span>جاري تجهيز مركز القيادة...</span></div>;
  if(!user) return <div className="login"><div className="login-card"><div className="crest large">A</div><p className="eyebrow">MILITARY TRAINING DIVISION</p><h1>ACADEMY <em>SYSTEM</em></h1><p className="muted">منصة إدارة أكاديمية الشرطة</p><div className="line"></div><p className="motto">DISCIPLINE • TRAINING • EXCELLENCE</p><a className="discord-btn" href={`${API}/auth/discord`}>تسجيل الدخول عبر Discord</a><small>يلزم أن تكون عضواً في السيرفر المعتمد</small></div></div>;

  const filtered=trainees.filter(t=>(t.cityName+" "+t.user?.username+" "+(t.serviceNumber||"")).toLowerCase().includes(query.toLowerCase()));
  const cards=[["إجمالي المتدربين",stats?.total??0,Users],["قيد التدريب",stats?.active??0,GraduationCap],["المرفوضون",stats?.rejected??0,Shield],["المتخرجون",stats?.graduated??0,Award],["المدربون",stats?.trainers??0,UserCog],["الاختبارات",stats?.exams??0,ClipboardList]];
  return <div className="shell">
    <aside className={`sidebar ${mobile?"open":""}`}>
      <div className="brand"><div className="brand-mark">A</div><div><b>ACADEMY</b><span>SYSTEM</span></div><button className="mobile-close" onClick={()=>setMobile(false)}>×</button></div>
      <div className="division">MILITARY TRAINING DIVISION</div>
      <div className="nav-label">القائمة الرئيسية</div>
      {nav.map(([label,Icon])=><button key={label} className={`nav-item ${page===label?"selected":""}`} onClick={()=>{setPage(label);setMobile(false);}}><Icon size={18}/><span>{label}</span>{page===label&&<ChevronLeft size={15}/>}</button>)}
      <div className="sidebar-bottom"><div className="status-dot"></div><span>النظام يعمل</span><small>VERSION 1.0.0</small></div>
    </aside>
    {mobile&&<div className="scrim" onClick={()=>setMobile(false)}></div>}
    <main className="main">
      <header className="topbar"><button className="menu-btn" onClick={()=>setMobile(true)}><Menu/></button><div><span className="crumb">الأكاديمية</span><b> / {page}</b></div><div className="top-actions"><button className="icon-btn" title="الإشعارات"><Bell size={18}/></button><div className="user-chip">{user.avatar?<img src={`https://cdn.discordapp.com/avatars/${user.discordId}/${user.avatar}.png`} />:<div className="avatar-fallback">{user.username[0]}</div>}<div><b>{user.username}</b><small>{user.role}</small></div></div><button className="icon-btn" onClick={logout} title="تسجيل الخروج"><LogOut size={18}/></button></div></header>
      <div className="content">
        <div className="page-heading"><div><p className="eyebrow">COMMAND CENTER / 01</p><h1>{page}</h1><p className="muted">مرحباً بك في مركز إدارة الأكاديمية، إليك ملخص الأداء الحالي.</p></div><div className="heading-actions"><span className="live"><i/> مباشر</span><button className="primary" onClick={()=>setShowAdd(true)}><Plus size={17}/> إضافة متدرب</button></div></div>
        {error&&<div className="error">{error}</div>}
        {page==="لوحة التحكم" ? <>
          <div className="welcome-banner"><div><span>ACADEMY OVERVIEW</span><h2>الانضباط يبدأ من التدريب.</h2><p>تابع جاهزية المتدربين، أداء المدربين، وسير العمليات الأكاديمية من مكان واحد.</p></div><div className="banner-seal"><Shield size={54}/><small>EST. RP DIVISION</small></div></div>
          <div className="section-title"><div><h3>مؤشرات الأكاديمية</h3><p>نظرة عامة على بيانات الأكاديمية</p></div><span>LIVE STATISTICS</span></div>
          <div className="stats-grid">{cards.map(([label,value,Icon]:any,i)=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={19}/></div></div><strong>{value}</strong><small>{i===0?"جميع السجلات المسجلة":"حسب قاعدة البيانات"}</small></div>)}</div>
          <div className="lower-grid"><section className="panel"><div className="panel-head"><div><h3>أحدث المتدربين</h3><p>آخر الملفات التي تمت إضافتها</p></div><button className="text-btn" onClick={()=>setPage("المتدربون")}>عرض الكل ←</button></div><TraineeTable rows={trainees.slice(0,5)}/></section><section className="panel quick"><div className="panel-head"><div><h3>مركز الإجراءات</h3><p>اختصارات الإدارة</p></div></div><button onClick={()=>setShowAdd(true)}><Users/> تسجيل متدرب جديد <ChevronLeft/></button><button onClick={()=>setPage("الترقيات")}><Award/> مراجعة طلبات الترقية <ChevronLeft/></button><button onClick={()=>setPage("الاختبارات")}><ClipboardList/> إدارة الاختبارات <ChevronLeft/></button><button onClick={()=>setPage("التقارير")}><FileText/> استخراج التقارير <ChevronLeft/></button></section></div>
        </> : page==="المتدربون" ? <section className="panel"><div className="panel-head"><div><h3>سجل المتدربين</h3><p>إدارة ملفات المنتسبين للأكاديمية</p></div><div className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث بالاسم أو الرقم..."/></div></div><TraineeTable rows={filtered}/></section> : <section className="panel empty"><div className="empty-icon"><Shield size={30}/></div><h3>{page}</h3><p>تم تجهيز القسم ضمن هيكل النظام، وسيتم ربط وظائفه التفصيلية في مراحل التطوير التالية.</p></section>}
      </div>
      <footer>ACADEMY SYSTEM <span>DISCIPLINE • TRAINING • EXCELLENCE</span><small>SECURE ADMINISTRATIVE ENVIRONMENT</small></footer>
    </main>
    {showAdd&&<div className="modal-backdrop" onClick={()=>setShowAdd(false)}><form className="modal" onSubmit={addTrainee} onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">NEW RECORD</span><h2>إضافة متدرب</h2></div><button type="button" onClick={()=>setShowAdd(false)}>×</button></div><label>Discord ID<input required minLength={5} value={form.discordId} onChange={e=>setForm({...form,discordId:e.target.value})} placeholder="أدخل Discord ID"/></label><label>الاسم داخل المدينة<input required value={form.cityName} onChange={e=>setForm({...form,cityName:e.target.value})} placeholder="اسم الشخصية"/></label><label>الرقم العسكري<input value={form.serviceNumber} onChange={e=>setForm({...form,serviceNumber:e.target.value})} placeholder="اختياري"/></label><p className="form-hint">يجب أن يكون المستخدم قد سجل الدخول عبر Discord مرة واحدة على الأقل.</p><button className="primary full" type="submit">حفظ بيانات المتدرب</button></form></div>}
  </div>;
}
function TraineeTable({rows}:{rows:any[]}) {
  if(!rows.length) return <div className="no-data">لا توجد سجلات لعرضها حالياً.</div>;
  const status:any={NEW:"جديد",IN_TRAINING:"قيد التدريب",AWAITING_TEST:"بانتظار الاختبار",PASSED:"ناجح",REJECTED:"مرفوض",GRADUATED:"متخرج"};
  return <div className="table-wrap"><table><thead><tr><th>المتدرب</th><th>الرقم العسكري</th><th>الرتبة</th><th>الحالة</th><th>تاريخ التسجيل</th></tr></thead><tbody>{rows.map(t=><tr key={t.id}><td><div className="person"><div className="person-avatar">{t.user?.username?.[0]||"?"}</div><div><b>{t.cityName}</b><small>{t.user?.username}</small></div></div></td><td>{t.serviceNumber||"—"}</td><td><span className="rank">{rankNames[t.rank]||"Cadet"}</span></td><td><span className="state">{status[t.status]||t.status}</span></td><td>{new Date(t.createdAt).toLocaleDateString("ar-SA")}</td></tr>)}</tbody></table></div>;
}
