import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CalendarDays, Users, LayoutDashboard, Plus, Search, MapPin, Clock3, RefreshCw, Pencil, Trash2, X, Check, UserRound, ChevronDown, CircleAlert, TicketCheck, DoorClosed } from 'lucide-react';
import './style.css';

const API = (import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '')).replace(/\/+$/, '');
const saved = JSON.parse(localStorage.getItem('cc-identities') || '{}');
const initialIdentity = { student: saved.student || '', organizer: saved.organizer || '' };

async function request(path, options = {}) {
  if (!API) throw new Error('VITE_API_URL is not configured for this deployment. Set it to the HTTPS URL of your Render API and redeploy.');
  if (window.location.protocol === 'https:' && new URL(API).protocol !== 'https:') {
    throw new Error('The API URL must use HTTPS when CampusConnect is served over HTTPS.');
  }
  const headers = new Headers(options.headers || {});
  headers.set('Accept', 'application/json');
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const response = await fetch(`${API}${path}`, { ...options, headers, credentials: 'omit' });
  const text = response.status === 204 ? '' : await response.text();
  let data = null;
  if (text) {
    try { data = JSON.parse(text); }
    catch { data = { error: text }; }
  }
  if (!response.ok) throw new Error(data?.error || `Request failed (${response.status})`);
  return data;
}
const val = (obj, ...keys) => keys.map(k => obj?.[k]).find(v => v !== undefined && v !== null && v !== '');
const eventTitle = e => val(e, 'title', 'name') || 'Untitled event';
const eventDate = e => val(e, 'date', 'event_date', 'starts_at') || '';
const eventPlace = e => val(e, 'venue', 'location') || 'Location to be announced';
const eventOwner = e => val(e, 'organizer_id', 'organizerId') || '';
const regEvent = r => val(r, 'event_id', 'eventId');
const regUser = r => val(r, 'user_id', 'userId');
const statusOf = e => String(val(e, 'status') || 'Open');
const fmtDate = value => { if (!value) return 'Date to be announced'; const d = new Date(value); return Number.isNaN(d.valueOf()) ? value : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); };

function App() {
  const [role, setRole] = useState(localStorage.getItem('cc-role') || 'student');
  const [ids, setIds] = useState(initialIdentity);
  const [page, setPage] = useState('events');
  const [events, setEvents] = useState([]); const [mine, setMine] = useState([]); const [roster, setRoster] = useState([]); const [counts, setCounts] = useState({});
  const [selected, setSelected] = useState(''); const [query, setQuery] = useState(''); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [notice, setNotice] = useState('');
  const [form, setForm] = useState(null); const [edit, setEdit] = useState(null);
  const userId = ids[role];
  const refresh = async (quiet = false) => {
    if (!quiet) setLoading(true); setError('');
    try {
      const data = await request('/api/events'); setEvents(Array.isArray(data) ? data : []); setCounts(await request('/api/events/registration-counts'));
      if (role === 'student' && userId) setMine(await request(`/api/me/registrations?user_id=${encodeURIComponent(userId)}`));
      else setMine([]);
      if (role === 'organizer' && selected) setRoster(await request(`/api/events/${selected}/registrations`));
      else if (page !== 'participants') setRoster([]);
    } catch (e) { setError(e.message); } finally { if (!quiet) setLoading(false); }
  };
  useEffect(() => { refresh(); const timer = setInterval(() => refresh(true), 12000); return () => clearInterval(timer); }, [role, userId, selected, page]);
  useEffect(() => { localStorage.setItem('cc-identities', JSON.stringify(ids)); }, [ids]);
  useEffect(() => { localStorage.setItem('cc-role', role); }, [role]);
  useEffect(() => { if (notice) { const t = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(t); } }, [notice]);
  const registrationsByEvent = useMemo(() => { const m = new Map(); roster.forEach(r => m.set(regEvent(r), (m.get(regEvent(r)) || 0) + 1)); return m; }, [roster]);
  const myEventIds = new Set(mine.map(regEvent));
  const visibleEvents = events.filter(e => (role !== 'organizer' || !userId || eventOwner(e) === userId) && `${eventTitle(e)} ${eventPlace(e)} ${val(e, 'category') || ''}`.toLowerCase().includes(query.toLowerCase()));

  const switchRole = next => { setRole(next); setPage(next === 'student' ? 'events' : 'manage'); setSelected(''); };
  const wrap = async action => { setBusy(true); setError(''); try { await action(); await refresh(true); } catch (e) { setError(e.message); } finally { setBusy(false); } };
  const registration = e => wrap(async () => {
    if (!userId) throw new Error('Enter a student UUID using the profile switcher first.');
    if (myEventIds.has(e.id)) await request('/api/registrations', { method: 'DELETE', body: JSON.stringify({ user_id: userId, event_id: e.id }) });
    else await request('/api/registrations', { method: 'POST', body: JSON.stringify({ user_id: userId, event_id: e.id }) });
    setNotice(myEventIds.has(e.id) ? 'Registration cancelled.' : 'You are registered.');
  });
  const saveEvent = data => wrap(async () => {
    if (!userId) throw new Error('Enter an organizer UUID using the profile switcher first.');
    const payload = { title: data.title.trim(), capacity: Number(data.capacity), status: data.status, organizer_id: userId };
    if (!payload.title || !payload.capacity) throw new Error('Enter an event title and capacity.');
    if (edit) await request(`/api/events/${edit.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    else await request('/api/events', { method: 'POST', body: JSON.stringify(payload) });
    setForm(null); setEdit(null); setNotice(edit ? 'Event updated.' : 'Event created.');
  });
  const deleteEvent = e => { if (!confirm(`Delete “${eventTitle(e)}”? Its registrations will also be removed.`)) return; wrap(async () => { await request(`/api/events/${e.id}`, { method: 'DELETE' }); setNotice('Event deleted.'); if (selected === e.id) setSelected(''); }); };

  const current = events.find(e => e.id === selected);
  const getCount = e => Number(counts[e.id] ?? val(e, 'registration_count', 'registrations_count') ?? (selected === e.id ? roster.length : 0));
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">C</span><div><b>CampusConnect</b><small>Campus events</small></div></div>
      <div className="role-control"><label>Workspace</label><select value={role} onChange={e => switchRole(e.target.value)}><option value="student">Student</option><option value="organizer">Organizer</option></select><ChevronDown size={14}/></div>
      <div className="nav-label">MENU</div>
      {(role === 'student' ? [['events','Explore events',CalendarDays],['registrations','My registrations',TicketCheck]] : [['manage','Manage events',LayoutDashboard],['participants','Participants',Users]]).map(([id,label,Icon]) => <button key={id} className={`nav-item ${page===id?'active':''}`} onClick={() => setPage(id)}><Icon size={18}/>{label}</button>)}
      <div className="sidebar-foot"><div className="identity-icon"><UserRound size={18}/></div><div className="identity-copy"><b>{userId ? `${role === 'student' ? 'Student' : 'Organizer'} profile` : 'Set your profile'}</b><small>{userId ? `${userId.slice(0,8)}…` : 'UUID required'}</small></div><button className="icon-btn" aria-label="Edit profile" onClick={() => setForm({ type:'identity' })}><Pencil size={15}/></button></div>
    </aside>
    <main className="main"><header className="topbar"><div className="crumb">Campus <span>/</span> {role === 'student' ? 'Student' : 'Organizer'} <span>/</span> {page === 'events' ? 'Explore events' : page === 'registrations' ? 'My registrations' : page === 'participants' ? 'Participants' : 'Manage events'}</div><button className="refresh" onClick={() => refresh()}><RefreshCw size={15}/> Refresh</button></header>
      <section className="content"><div className="heading-row"><div><div className="eyebrow">{role === 'student' ? 'YOUR CAMPUS, YOUR CALENDAR' : 'ORGANIZER WORKSPACE'}</div><h1>{page === 'events' ? 'Explore campus events' : page === 'registrations' ? 'My registrations' : page === 'participants' ? 'Registered students' : 'Manage events'}</h1><p>{page === 'events' ? 'Find something worth showing up for.' : page === 'registrations' ? 'Your upcoming campus experiences in one place.' : page === 'participants' ? 'Live roster and registration details for your event.' : 'Create events and keep track of registrations.'}</p></div>{role === 'organizer' && page === 'manage' && <button className="primary" onClick={() => { setEdit(null); setForm({ type:'event' }); }}><Plus size={17}/> Create event</button>}</div>
        {error && <div className="alert"><CircleAlert size={17}/><span>{error}</span><button onClick={() => setError('')}><X size={16}/></button></div>}{notice && <div className="notice"><Check size={17}/>{notice}</div>}
        {page !== 'participants' && <div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Search events, venues, categories..." value={query} onChange={e=>setQuery(e.target.value)}/></div><span className="result-count">{visibleEvents.length} event{visibleEvents.length===1?'':'s'}</span></div>}
        {loading ? <div className="loading"><span className="spinner"/>Loading live event data…</div> : page === 'participants' ? <>
          <div className="participant-select"><label htmlFor="event-select">Choose an event</label><select id="event-select" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select an event…</option>{events.filter(e=>!userId||eventOwner(e)===userId).map(e=><option key={e.id} value={e.id}>{eventTitle(e)}</option>)}</select></div>
          {current && <><div className="metric-row"><div className="metric"><small>Registered students</small><b>{roster.length}</b></div><div className="metric"><small>Available seats</small><b>{val(current,'capacity') == null ? 'Unlimited' : Math.max(0, Number(val(current,'capacity'))-roster.length)}</b></div><div className="metric"><small>Event status</small><b>{statusOf(current)}</b></div></div><div className="table-card"><div className="table-title"><div><h2>{eventTitle(current)}</h2><span>{roster.length} applicant{roster.length===1?'':'s'}</span></div><button className="soft" onClick={()=>request(`/api/events/${current.id}/registrations`).then(setRoster).catch(e=>setError(e.message))}>Refresh roster</button></div>{roster.length ? <div className="table-scroll"><table><thead><tr><th>Student UUID</th><th>Registration date</th></tr></thead><tbody>{roster.map(r=><tr key={r.id}><td className="mono">{regUser(r)}</td><td>{fmtDate(val(r,'created_at','registered_at'))}</td></tr>)}</tbody></table></div> : <Empty title="No registrations yet" copy="Registered students will appear here."/>}</div></>}
        </> : <div className="event-grid">{visibleEvents.filter(e=>page!=='registrations'||myEventIds.has(e.id)).map(e=>{const registered=myEventIds.has(e.id);const count=getCount(e);const capacity=val(e,'capacity');const closed=['closed','completed','cancelled'].includes(statusOf(e).toLowerCase());const full=capacity!=null&&count>=Number(capacity);return <article className="event-card" key={e.id}><div className="event-top"><span className="category">{val(e,'category')||'Campus'}</span><span className={`status ${closed?'closed':full?'full':'open'}`}>{closed?'Closed':full?'Full':statusOf(e)}</span></div><h2>{eventTitle(e)}</h2><p className="description">{val(e,'description')||'Join your campus community for this event.'}</p><div className="event-meta"><span><CalendarDays size={15}/>{fmtDate(eventDate(e))}</span><span><MapPin size={15}/>{eventPlace(e)}</span></div>{val(e,'start_time','startTime')&&<div className="event-meta"><span><Clock3 size={15}/>{val(e,'start_time','startTime')}{val(e,'end_time','endTime')?` – ${val(e,'end_time','endTime')}`:''}</span></div>}<div className="card-foot"><span className="capacity"><Users size={15}/>{capacity==null?`${count} registered`:`${count} / ${capacity} seats`}</span>{role==='student'?<button className={registered?'secondary':'primary'} disabled={busy||(!registered&&(closed||full))} onClick={()=>registration(e)}>{registered?'Deregister':closed?'Closed':full?'Full':'Register'}</button>:<div className="actions"><button title="Participants" className="icon-btn" onClick={()=>{setSelected(e.id);setPage('participants')}}><Users size={16}/></button><button title="Edit event" className="icon-btn" onClick={()=>{setEdit(e);setForm({type:'event'})}}><Pencil size={16}/></button><button title="Delete event" className="icon-btn danger" onClick={()=>deleteEvent(e)}><Trash2 size={16}/></button></div>}</div></article>})}{visibleEvents.filter(e=>page!=='registrations'||myEventIds.has(e.id)).length===0&&!loading&&<Empty title={page==='registrations'?'No registrations yet':'No events found'} copy={page==='registrations'?'Browse events to reserve a place.':'Try another search, or create your first event.'}/>}</div>}
        <div className="live-note"><span className="live-dot"/>Automatically refreshing from your Supabase-backed API every 12 seconds</div>
      </section>
    </main>
    {form?.type==='event'&&<EventDialog event={edit} onClose={()=>{setForm(null);setEdit(null)}} onSave={saveEvent} busy={busy}/>}
    {form?.type==='identity'&&<IdentityDialog role={role} initial={ids[role]} onClose={()=>setForm(null)} onSave={value=>{setIds({...ids,[role]:value.trim()});setForm(null);setNotice('Profile UUID saved.')}}/>}
  </div>;
}

function Empty({title,copy}) { return <div className="empty"><div className="empty-icon"><CalendarDays size={21}/></div><h3>{title}</h3><p>{copy}</p></div>; }
function IdentityDialog({role,initial,onClose,onSave}) { const [value,setValue]=useState(initial);return <div className="backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><form className="dialog small-dialog" onSubmit={e=>{e.preventDefault();onSave(value)}}><div className="dialog-head"><div><h2>Set {role} profile</h2><p>Authentication is disabled. Use an existing UUID from your database.</p></div><button type="button" className="icon-btn" onClick={onClose}><X size={18}/></button></div><label className="field">{role==='student'?'Student':'Organizer'} UUID<input required value={value} onChange={e=>setValue(e.target.value)} placeholder="00000000-0000-0000-0000-000000000000"/></label><div className="dialog-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save profile</button></div></form></div>; }
function EventDialog({event,onClose,onSave,busy}) { const [data,setData]=useState({title:val(event,'title')||'',capacity:val(event,'capacity')??60,status:statusOf(event||{})});const set=(k,v)=>setData({...data,[k]:v});return <div className="backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}><form className="dialog small-dialog" onSubmit={e=>{e.preventDefault();onSave(data)}}><div className="dialog-head"><div><h2>{event?'Edit event':'Create an event'}</h2><p>Manage the fields available in your current events table.</p></div><button type="button" className="icon-btn" onClick={onClose}><X size={18}/></button></div><div className="form-grid"><label className="field wide">Event title<input required value={data.title} onChange={e=>set('title',e.target.value)}/></label><label className="field">Capacity<input required min="1" type="number" value={data.capacity} onChange={e=>set('capacity',e.target.value)}/></label><label className="field">Status<select value={data.status} onChange={e=>set('status',e.target.value)}><option>Open</option><option>Upcoming</option><option>Closed</option><option>Completed</option></select></label></div><div className="dialog-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button disabled={busy} className="primary">{busy?'Saving…':event?'Save changes':'Create event'}</button></div></form></div>; }

createRoot(document.getElementById('root')).render(<App/>);
