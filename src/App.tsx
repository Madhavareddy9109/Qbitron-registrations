import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, CircuitBoard, MapPin, Users } from "lucide-react";

type EventItem = {
  id: number;
  slug: string;
  name: string;
  summary: string;
  venue: string;
  startsAt: string;
  capacity: number;
  teamSize: number;
  fee: number;
  seatsLeft: number;
};

type Registration = {
  id: number;
  ticketCode: string;
  leaderName: string;
  event: EventItem;
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Request failed");
  return data;
}

function App() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [ticket, setTicket] = useState<Registration | null>(null);

  useEffect(() => { request<EventItem[]>("/events").then(setEvents); }, []);

  return (
    <main>
      <nav><div className="logo"><CircuitBoard /> QBITRON <span>2026</span></div><a href="#events">Events</a><a href="#about">About</a><button onClick={() => events[0] && setSelected(events[0])}>Register</button></nav>
      <section className="hero">
        <div className="orb one" /><div className="orb two" />
        <div className="hero-copy">
          <p className="kicker">NXTronix Club · SRM University AP</p>
          <h1>Build. Debug.<br /><em>Break through.</em></h1>
          <p className="intro">QBITRON brings builders, circuit thinkers and ambitious technologists together for a high-energy technical fest.</p>
          <div className="hero-actions"><button onClick={() => document.getElementById("events")?.scrollIntoView({ behavior: "smooth" })}>Explore events <ArrowRight /></button><span><CalendarDays /> September 18, 2026</span></div>
        </div>
        <div className="signal-card">
          <div className="signal-lines">{Array.from({ length: 9 }).map((_, i) => <i key={i} />)}</div>
          <CircuitBoard size={110} />
          <strong>5 events</strong><span>One technical arena</span>
        </div>
      </section>
      <section className="event-section" id="events">
        <p className="kicker">Choose your challenge</p><h2>Events designed for people who make things work.</h2>
        <div className="event-grid">
          {events.map((event, index) => (
            <article key={event.id} className="event-card">
              <span className="event-number">0{index + 1}</span>
              <h3>{event.name}</h3><p>{event.summary}</p>
              <div className="meta"><span><MapPin /> {event.venue}</span><span><Users /> Up to {event.teamSize}</span></div>
              <div className="capacity"><i style={{ width: `${((event.capacity - event.seatsLeft) / event.capacity) * 100}%` }} /></div>
              <small>{event.seatsLeft} spots remaining · ₹{event.fee}</small>
              <button disabled={event.seatsLeft === 0} onClick={() => setSelected(event)}>Register <ArrowRight /></button>
            </article>
          ))}
        </div>
      </section>
      <section className="about" id="about">
        <p className="kicker">Why QBITRON</p>
        <div><h2>Technical work becomes memorable when the room is alive.</h2><p>Built by the NXTronix technical team, the portal enforces event capacity, team size, duplicate registration checks and exportable organizer records.</p></div>
      </section>
      <footer><div className="logo"><CircuitBoard /> QBITRON</div><span>SRM University AP · NXTronix Club</span></footer>
      {selected && <RegistrationModal event={selected} onClose={() => setSelected(null)} onSuccess={setTicket} />}
      {ticket && <Ticket registration={ticket} onClose={() => { setTicket(null); setSelected(null); }} />}
    </main>
  );
}

function RegistrationModal({ event, onClose, onSuccess }: { event: EventItem; onClose: () => void; onSuccess: (value: Registration) => void }) {
  const [form, setForm] = useState({
    leaderName: "",
    registrationNumber: "",
    email: "",
    phone: "",
    university: "SRM University AP",
    department: "ECE",
    year: "B.Tech 2nd Year",
    stream: "",
    teamName: "",
    members: ""
  });
  const [error, setError] = useState("");
  const memberNames = useMemo(() => form.members.split(",").map(x => x.trim()).filter(Boolean), [form.members]);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError("");
    try {
      const result = await request<Registration>("/registrations", {
        method: "POST",
        body: JSON.stringify({ eventId: event.id, ...form, memberNames })
      });
      onSuccess(result);
    } catch (err) { setError(err instanceof Error ? err.message : "Registration failed"); }
  };
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onSubmit={submit} onMouseDown={e => e.stopPropagation()}>
        <div className="modal-title"><div><p className="kicker">Register for</p><h2>{event.name}</h2></div><button type="button" className="ghost" onClick={onClose}>Close</button></div>
        <div className="form-grid">
          <label>Team leader<input required value={form.leaderName} onChange={e => setForm({ ...form, leaderName: e.target.value })} /></label>
          <label>Registration number<input required placeholder="AP24110020035" value={form.registrationNumber} onChange={e => setForm({ ...form, registrationNumber: e.target.value })} /></label>
          <label>Email<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
          <label>Phone<input required value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></label>
          <label>University<input required value={form.university} onChange={e => setForm({ ...form, university: e.target.value })} /></label>
          <label>Department<input required value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} /></label>
          <label>Academic year<input required value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} /></label>
          {(event.slug === "hackathon" || event.slug === "iot-workshop") && (
            <label>Technical stream
              <select required value={form.stream} onChange={e => setForm({ ...form, stream: e.target.value })}>
                <option value="">Select stream</option>
                <option value="VLSI">VLSI</option>
                <option value="Embedded Systems & IoT">Embedded Systems & IoT</option>
                <option value="Communication">Communication</option>
              </select>
            </label>
          )}
          {event.teamSize > 1 && <label>Team name<input value={form.teamName} onChange={e => setForm({ ...form, teamName: e.target.value })} /></label>}
        </div>
        {event.teamSize > 1 && <label>Additional members, comma separated<input value={form.members} onChange={e => setForm({ ...form, members: e.target.value })} placeholder={`Maximum ${event.teamSize - 1}`} /></label>}
        {error && <p className="error">{error}</p>}
        <button type="submit">Confirm registration <ArrowRight /></button>
      </form>
    </div>
  );
}

function Ticket({ registration, onClose }: { registration: Registration; onClose: () => void }) {
  return (
    <div className="modal-backdrop">
      <div className="modal ticket">
        <CheckCircle2 size={54} /><p className="kicker">Registration confirmed</p>
        <h2>{registration.event.name}</h2>
        <div className="ticket-code">{registration.ticketCode}</div>
        <p>Keep this code for check-in, {registration.leaderName}.</p>
        <button onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

export default App;
