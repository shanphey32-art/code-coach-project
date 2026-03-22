import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const JOB_CLASSES = [
  { label: "Foreman",        defaultRate: 900 },
  { label: "Skilled Worker", defaultRate: 700 },
  { label: "Mason",          defaultRate: 650 },
  { label: "Tile Setter",    defaultRate: 650 },
  { label: "Carpenter",      defaultRate: 650 },
  { label: "Electrician",    defaultRate: 750 },
  { label: "Plumber",        defaultRate: 750 },
  { label: "Welder",         defaultRate: 700 },
  { label: "Painter",        defaultRate: 600 },
  { label: "Laborer",        defaultRate: 500 },
  { label: "Helper",         defaultRate: 450 },
  { label: "Other",          defaultRate: 500 },
];

type Worker = {
  id: number;
  projectId: number;
  name: string;
  position: string;
  dailyRate: number;
  daysWorked: number;
  overtimeHours: number;
  overtimeRate: number;
  vale: number;
  basePay: number;
  otPay: number;
  netPay: number;
};

function NumInput({
  value, onChange, prefix, placeholder
}: { value: number | undefined; onChange: (v: number) => void; prefix?: string; placeholder?: string }) {
  const safe = value ?? 0;
  const [local, setLocal] = useState(safe.toString());
  const [focused, setFocused] = useState(false);

  const handleBlur = () => {
    setFocused(false);
    const parsed = parseFloat(local) || 0;
    if (parsed !== safe) onChange(parsed);
    setLocal(parsed.toString());
  };

  if (!focused && !local) setLocal(safe.toString());

  return (
    <div className="relative flex items-center">
      {prefix && <span className="absolute left-2 text-muted-foreground text-xs pointer-events-none">{prefix}</span>}
      <input
        type="number"
        value={focused ? local : safe}
        placeholder={placeholder}
        onFocus={() => { setFocused(true); setLocal(safe.toString()); }}
        onChange={e => setLocal(e.target.value)}
        onBlur={handleBlur}
        className={`w-full bg-transparent border border-transparent hover:border-border hover:bg-black/5 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-md py-1.5 text-sm outline-none transition-all ${prefix ? "pl-6 pr-2" : "px-2"}`}
      />
    </div>
  );
}

function TextInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [local, setLocal] = useState(value);
  return (
    <input
      type="text"
      value={local}
      placeholder={placeholder}
      onChange={e => setLocal(e.target.value)}
      onBlur={() => { if (local !== value) onChange(local); }}
      onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }}
      className="w-full bg-transparent border border-transparent hover:border-border hover:bg-black/5 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-md py-1.5 px-2 text-sm outline-none transition-all"
    />
  );
}

export function PayrollTab({ projectId }: { projectId: number }) {
  const { toast } = useToast();
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, "");
  const key = `${BASE_URL}/api/projects/${projectId}/workers`;

  const fetch_ = () => {
    setLoading(true);
    fetch(key)
      .then(r => r.json())
      .then((data: Worker[]) => { setWorkers(data); setLoading(false); })
      .catch(() => setLoading(false));
  };

  useEffect(() => { fetch_(); }, [projectId]);

  const patch = (workerId: number, body: Record<string, unknown>) => {
    fetch(`${key}/${workerId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(r => r.json())
      .then((updated: Worker) => {
        setWorkers(ws => ws.map(w => w.id === workerId ? updated : w));
      });
  };

  const handleAdd = () => {
    fetch(key, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "", position: "Laborer", dailyRate: 500, daysWorked: 6, overtimeHours: 0, vale: 0 }),
    })
      .then(r => r.json())
      .then((w: Worker) => {
        setWorkers(ws => [...ws, w]);
        setExpandedId(w.id);
        toast({ title: "Worker added" });
      });
  };

  const handleDelete = (workerId: number) => {
    if (!confirm("Remove this worker from the payroll?")) return;
    fetch(`${key}/${workerId}`, { method: "DELETE" })
      .then(() => setWorkers(ws => ws.filter(w => w.id !== workerId)));
  };

  const handlePositionChange = (worker: Worker, position: string) => {
    const job = JOB_CLASSES.find(j => j.label === position);
    const newRate = job ? job.defaultRate : worker.dailyRate;
    patch(worker.id, { position, dailyRate: newRate, overtimeRate: +(newRate / 8 * 1.25).toFixed(2) });
  };

  const totalBase    = workers.reduce((s, w) => s + w.basePay, 0);
  const totalOT      = workers.reduce((s, w) => s + w.otPay, 0);
  const totalVale    = workers.reduce((s, w) => s + w.vale, 0);
  const totalNet     = workers.reduce((s, w) => s + w.netPay, 0);

  if (loading) return <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">Loading payroll data...</div>;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Workers",    value: workers.length.toString(), color: "bg-blue-500/10 text-blue-600" },
          { label: "Base Pay",   value: formatCurrency(totalBase),  color: "bg-primary/10 text-primary" },
          { label: "Overtime",   value: formatCurrency(totalOT),    color: "bg-amber-500/10 text-amber-600" },
          { label: "Net Pay",    value: formatCurrency(totalNet),   color: "bg-green-500/10 text-green-700" },
        ].map(c => (
          <div key={c.label} className="bg-card rounded-2xl p-4 border border-border shadow-sm">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">{c.label}</p>
            <p className={`text-xl font-bold ${c.color.split(" ")[1]}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Payroll Table */}
      <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <h3 className="font-semibold text-foreground text-sm">Payroll Roster</h3>
          <button
            onClick={handleAdd}
            className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg font-semibold text-sm hover:bg-primary/90 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" /> Add Worker
          </button>
        </div>

        {workers.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground text-sm">
            No workers yet. Click <strong>Add Worker</strong> to start.
          </p>
        ) : (
          <div>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-muted/20 text-muted-foreground text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 text-left font-semibold border-b border-border">Name</th>
                    <th className="px-4 py-3 text-left font-semibold border-b border-border w-40">Job Class</th>
                    <th className="px-4 py-3 text-left font-semibold border-b border-border w-28">Daily Rate</th>
                    <th className="px-4 py-3 text-center font-semibold border-b border-border w-20">Days</th>
                    <th className="px-4 py-3 text-center font-semibold border-b border-border w-22 text-amber-600">OT Hrs</th>
                    <th className="px-4 py-3 text-center font-semibold border-b border-border w-28 text-amber-600">OT Rate/hr</th>
                    <th className="px-4 py-3 text-center font-semibold border-b border-border w-28 text-red-500">Vale</th>
                    <th className="px-4 py-3 text-right font-semibold border-b border-border w-32 text-green-700">Net Pay</th>
                    <th className="px-4 py-3 border-b border-border w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {workers.map((worker) => (
                    <tr key={worker.id} className="hover:bg-muted/10 transition-colors group">
                      <td className="px-3 py-2">
                        <TextInput value={worker.name} placeholder="Worker name" onChange={v => patch(worker.id, { name: v })} />
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={JOB_CLASSES.some(j => j.label === worker.position) ? worker.position : "Other"}
                          onChange={e => handlePositionChange(worker, e.target.value)}
                          className="w-full bg-transparent border border-transparent hover:border-border hover:bg-black/5 focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-md py-1.5 px-2 text-sm outline-none transition-all cursor-pointer"
                        >
                          {JOB_CLASSES.map(j => <option key={j.label} value={j.label}>{j.label}</option>)}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <NumInput prefix="₱" value={worker.dailyRate} onChange={v => patch(worker.id, { dailyRate: v, overtimeRate: +(v / 8 * 1.25).toFixed(2) })} />
                      </td>
                      <td className="px-3 py-2">
                        <NumInput value={worker.daysWorked} onChange={v => patch(worker.id, { daysWorked: v })} />
                      </td>
                      <td className="px-3 py-2">
                        <NumInput value={worker.overtimeHours} placeholder="0" onChange={v => patch(worker.id, { overtimeHours: v })} />
                      </td>
                      <td className="px-3 py-2">
                        <NumInput prefix="₱" value={worker.overtimeRate} onChange={v => patch(worker.id, { overtimeRate: v })} />
                      </td>
                      <td className="px-3 py-2">
                        <NumInput prefix="₱" value={worker.vale} placeholder="0" onChange={v => patch(worker.id, { vale: v })} />
                      </td>
                      <td className="px-4 py-2 text-right font-bold text-green-700">
                        {formatCurrency(worker.netPay)}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <button
                          onClick={() => handleDelete(worker.id)}
                          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-muted/20 border-t-2 border-border text-sm font-semibold">
                    <td colSpan={3} className="px-4 py-3 text-muted-foreground">
                      TOTAL ({workers.length} worker{workers.length !== 1 ? "s" : ""})
                    </td>
                    <td className="px-3 py-3 text-center text-muted-foreground">—</td>
                    <td className="px-3 py-3 text-center text-amber-600">{workers.reduce((s,w)=>s+w.overtimeHours,0)}h</td>
                    <td className="px-3 py-3 text-center text-amber-600">{formatCurrency(totalOT)}</td>
                    <td className="px-3 py-3 text-center text-red-500">-{formatCurrency(totalVale)}</td>
                    <td className="px-4 py-3 text-right text-green-700 text-base">{formatCurrency(totalNet)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile card layout */}
            <div className="md:hidden divide-y divide-border/60">
              {workers.map((worker) => (
                <div key={worker.id} className="p-4 space-y-3">
                  {/* Header row */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Name</p>
                      <TextInput value={worker.name} placeholder="Worker name" onChange={v => patch(worker.id, { name: v })} />
                    </div>
                    <div className="flex items-center gap-1 mt-4">
                      <button
                        onClick={() => setExpandedId(expandedId === worker.id ? null : worker.id)}
                        className="p-2 text-muted-foreground hover:bg-muted rounded-lg transition-colors"
                      >
                        {expandedId === worker.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                      <button onClick={() => handleDelete(worker.id)} className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Job class */}
                  <div>
                    <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Job Class</p>
                    <select
                      value={JOB_CLASSES.some(j => j.label === worker.position) ? worker.position : "Other"}
                      onChange={e => handlePositionChange(worker, e.target.value)}
                      className="w-full bg-muted/20 border border-border rounded-lg py-2 px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                    >
                      {JOB_CLASSES.map(j => <option key={j.label} value={j.label}>{j.label}</option>)}
                    </select>
                  </div>

                  {/* Base row */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Daily Rate</p>
                      <NumInput prefix="₱" value={worker.dailyRate} onChange={v => patch(worker.id, { dailyRate: v, overtimeRate: +(v / 8 * 1.25).toFixed(2) })} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Days</p>
                      <NumInput value={worker.daysWorked} onChange={v => patch(worker.id, { daysWorked: v })} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground uppercase font-semibold mb-1">Base Pay</p>
                      <p className="py-1.5 px-2 text-sm font-semibold text-foreground">{formatCurrency(worker.basePay)}</p>
                    </div>
                  </div>

                  {/* OT + Vale expandable */}
                  {expandedId === worker.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      className="space-y-3 pt-1 border-t border-border/60"
                    >
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-amber-600 uppercase font-semibold mb-1">OT Hours</p>
                          <NumInput value={worker.overtimeHours} placeholder="0" onChange={v => patch(worker.id, { overtimeHours: v })} />
                        </div>
                        <div>
                          <p className="text-xs text-amber-600 uppercase font-semibold mb-1">OT Rate/hr</p>
                          <NumInput prefix="₱" value={worker.overtimeRate} onChange={v => patch(worker.id, { overtimeRate: v })} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-red-500 uppercase font-semibold mb-1">Vale (Deduction)</p>
                          <NumInput prefix="₱" value={worker.vale} placeholder="0" onChange={v => patch(worker.id, { vale: v })} />
                        </div>
                        <div>
                          <p className="text-xs text-amber-600 uppercase font-semibold mb-1">OT Pay</p>
                          <p className="py-1.5 px-2 text-sm font-semibold text-amber-600">{formatCurrency(worker.otPay)}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Net pay footer */}
                  <div className="flex justify-between items-center pt-1 border-t border-border/60">
                    <span className="text-xs text-muted-foreground">
                      {worker.vale > 0 ? `Base ${formatCurrency(worker.basePay)} + OT ${formatCurrency(worker.otPay)} - Vale ${formatCurrency(worker.vale)}` : `Base ${formatCurrency(worker.basePay)} + OT ${formatCurrency(worker.otPay)}`}
                    </span>
                    <span className="font-bold text-green-700">{formatCurrency(worker.netPay)}</span>
                  </div>
                </div>
              ))}

              {/* Mobile total */}
              <div className="px-4 py-3 bg-muted/20 space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>OT Pay</span><span className="text-amber-600">+{formatCurrency(totalOT)}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Vale Deductions</span><span className="text-red-500">-{formatCurrency(totalVale)}</span>
                </div>
                <div className="flex justify-between font-bold text-sm pt-1 border-t border-border">
                  <span>TOTAL NET ({workers.length} workers)</span>
                  <span className="text-green-700">{formatCurrency(totalNet)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
