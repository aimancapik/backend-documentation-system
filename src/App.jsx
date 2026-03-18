import React, { useState, useEffect, useRef } from 'react';
import {
  Zap,
  Terminal,
  ArrowLeft,
  Save,
  FileDown,
  X,
  Loader2,
  CheckCircle2,
  Plus,
  Trash2,
  ChevronRight,
  Pencil,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';

const DEFAULT_API_DATA = {
  workflows: [
    {
      id: 'onboarding',
      title: 'The "New User" Journey',
      description: 'How to register a user and immediately issue a digital pass.',
      steps: [
        {
          method: 'POST',
          path: '/v1/users',
          name: 'Create Identity',
          technical: 'Creates a record in the auth provider and returns a unique UUID.',
          human: 'This makes sure we know who the person is. It saves their name and email in our system.'
        },
        {
          method: 'POST',
          path: '/v1/wallets',
          name: 'Initialize Wallet',
          technical: 'Triggers the smart contract deployment for a non-custodial wallet.',
          human: 'This sets up a digital purse for the user so they can start holding points or currency.'
        }
      ]
    }
  ]
};

const METHOD_COLORS = {
  GET:     'bg-emerald-500 text-black',
  POST:    'bg-blue-500 text-white',
  PUT:     'bg-amber-400 text-black',
  PATCH:   'bg-purple-500 text-white',
  DELETE:  'bg-rose-500 text-white',
  DEFAULT: 'bg-neutral-500 text-white'
};

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

const getMethodStyle = (method) =>
  METHOD_COLORS[String(method).toUpperCase()] || METHOD_COLORS.DEFAULT;

// ── Inline editable text ──────────────────────────────────────────────────────
const Editable = ({ value, onChange, className = '', tag: Tag = 'span', multiline = false }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef(null);

  useEffect(() => { if (editing) inputRef.current?.focus(); }, [editing]);
  useEffect(() => { setDraft(value); }, [value]);

  const commit = () => { setEditing(false); if (draft.trim()) onChange(draft.trim()); else setDraft(value); };
  const cancel = () => { setEditing(false); setDraft(value); };

  if (editing) {
    const shared = {
      ref: inputRef,
      value: draft,
      onChange: e => setDraft(e.target.value),
      onKeyDown: e => {
        if (!multiline && e.key === 'Enter') { e.preventDefault(); commit(); }
        if (e.key === 'Escape') cancel();
      },
      className: `bg-transparent border-b-2 border-emerald-400 focus:outline-none w-full ${className}`,
      spellCheck: false,
    };
    return multiline
      ? <textarea {...shared} rows={3} onBlur={commit} />
      : <input {...shared} onBlur={commit} />;
  }

  return (
    <Tag
      className={`cursor-pointer group/edit relative ${className}`}
      onClick={() => setEditing(true)}
      title="Click to edit"
    >
      {value}
      <Pencil size={10} className="inline ml-1.5 opacity-0 group-hover/edit:opacity-40 transition-opacity" />
    </Tag>
  );
};

const App = () => {
  const [apiData, setApiData] = useState(DEFAULT_API_DATA);
  const [activeWorkflow, setActiveWorkflow] = useState(DEFAULT_API_DATA.workflows[0]);
  const [isHumanMode, setIsHumanMode] = useState(false);
  const [theme, setTheme] = useState('dark');
  const [view, setView] = useState('preview');
  const [rawInput, setRawInput] = useState(JSON.stringify(DEFAULT_API_DATA, null, 2));
  const [jsonError, setJsonError] = useState('');

  // Sandbox
  const [showSandbox, setShowSandbox] = useState(false);
  const [sandboxStep, setSandboxStep] = useState(-1);
  const [sandboxLogs, setSandboxLogs] = useState([]);
  const [sandboxDone, setSandboxDone] = useState(false);

  // Keep activeWorkflow in sync with apiData
  useEffect(() => {
    if (apiData.workflows.length > 0) {
      const current = apiData.workflows.find(f => f.id === activeWorkflow?.id);
      setActiveWorkflow(current ?? apiData.workflows[0]);
    }
  }, [apiData]);

  // Keyboard shortcut: H = toggle human mode
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'h' || e.key === 'H') setIsHumanMode(p => !p);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const toggleTheme = () => setTheme(prev => prev === 'dark' ? 'light' : 'dark');

  // ── Data mutation helpers ──────────────────────────────────────────────────
  const updateData = (updated) => {
    setApiData(updated);
    setRawInput(JSON.stringify(updated, null, 2));
  };

  const updateWorkflowField = (field, value) => {
    const updated = {
      ...apiData,
      workflows: apiData.workflows.map(w =>
        w.id === activeWorkflow.id ? { ...w, [field]: value } : w
      )
    };
    updateData(updated);
  };

  const updateStep = (stepIndex, field, value) => {
    const updated = {
      ...apiData,
      workflows: apiData.workflows.map(w => {
        if (w.id !== activeWorkflow.id) return w;
        const steps = w.steps.map((s, i) => i === stepIndex ? { ...s, [field]: value } : s);
        return { ...w, steps };
      })
    };
    updateData(updated);
  };

  const addWorkflow = () => {
    const newId = `flow-${Date.now()}`;
    const newFlow = {
      id: newId,
      title: 'NEW JOURNEY',
      description: 'Describe the goal of this journey...',
      steps: [{ method: 'GET', path: '/v1/start', name: 'Start', technical: 'Tech specs...', human: 'Simple explanation...' }]
    };
    const updated = { ...apiData, workflows: [...apiData.workflows, newFlow] };
    updateData(updated);
    setActiveWorkflow(newFlow);
  };

  const deleteWorkflow = (id) => {
    const remaining = apiData.workflows.filter(w => w.id !== id);
    const updated = { ...apiData, workflows: remaining };
    updateData(updated);
  };

  const addStep = () => {
    const newStep = { method: 'GET', path: '/v1/endpoint', name: 'New Step', technical: 'Technical description...', human: 'Plain-English explanation...' };
    const updated = {
      ...apiData,
      workflows: apiData.workflows.map(w =>
        w.id === activeWorkflow.id ? { ...w, steps: [...w.steps, newStep] } : w
      )
    };
    updateData(updated);
  };

  const deleteStep = (stepIndex) => {
    const updated = {
      ...apiData,
      workflows: apiData.workflows.map(w => {
        if (w.id !== activeWorkflow.id) return w;
        return { ...w, steps: w.steps.filter((_, i) => i !== stepIndex) };
      })
    };
    updateData(updated);
  };

  // ── Builder ────────────────────────────────────────────────────────────────
  const handleDataUpdate = () => {
    try {
      const parsed = JSON.parse(rawInput);
      setApiData(parsed);
      setJsonError('');
      setView('preview');
    } catch (e) {
      setJsonError(e.message);
    }
  };

  // ── Sandbox ────────────────────────────────────────────────────────────────
  const startSandbox = async () => {
    if (!activeWorkflow) return;
    setSandboxLogs([]);
    setSandboxStep(0);
    setSandboxDone(false);
    for (let i = 0; i < activeWorkflow.steps.length; i++) {
      setSandboxStep(i);
      await new Promise(r => setTimeout(r, 1000));
      setSandboxLogs(prev => [...prev, {
        name: String(activeWorkflow.steps[i].name),
        method: String(activeWorkflow.steps[i].method),
        status: 200,
        timestamp: new Date().toLocaleTimeString()
      }]);
    }
    setSandboxStep(activeWorkflow.steps.length);
    setSandboxDone(true);
  };

  const openSandbox = () => { setShowSandbox(true); startSandbox(); };

  // ── Styles ─────────────────────────────────────────────────────────────────
  const containerStyles = theme === 'dark'
    ? 'bg-neutral-950 text-emerald-400 font-mono min-h-screen p-4 md:p-8 selection:bg-emerald-400 selection:text-black transition-colors'
    : 'bg-white text-black font-sans min-h-screen p-4 md:p-8 selection:bg-black selection:text-white transition-colors';

  const cardStyles = theme === 'dark'
    ? 'border-2 border-emerald-400 p-6 bg-black shadow-[4px_4px_0px_0px_rgba(52,211,153,1)]'
    : 'border-4 border-black p-6 bg-white shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]';

  const btnOutline = theme === 'dark'
    ? 'border-2 border-emerald-400 text-emerald-400 hover:bg-emerald-400 hover:text-black'
    : 'border-2 border-black text-black hover:bg-black hover:text-white';

  // ── Builder view ───────────────────────────────────────────────────────────
  if (view === 'builder') {
    return (
      <div className={containerStyles}>
        <div className="max-w-4xl mx-auto">
          <button onClick={() => setView('preview')} className="mb-8 flex items-center gap-2 uppercase font-black text-xs hover:underline no-print">
            <ArrowLeft size={16} /> Back to Preview
          </button>
          <div className={cardStyles}>
            <div className="mb-6">
              <h2 className="text-3xl font-black uppercase tracking-tight">API Data Architect</h2>
              <p className="opacity-60 text-sm italic">Direct JSON editor. No complex forms, just raw data.</p>
            </div>

            <textarea
              value={rawInput}
              onChange={(e) => { setRawInput(e.target.value); setJsonError(''); }}
              spellCheck="false"
              className={`w-full h-[500px] p-4 font-mono text-sm border-2 mb-2 focus:outline-none ${
                theme === 'dark' ? 'bg-neutral-900 border-emerald-900 text-emerald-400' : 'bg-neutral-50 border-black'
              } ${jsonError ? 'border-rose-500' : ''}`}
            />

            {jsonError && (
              <div className="flex items-start gap-2 mb-4 p-3 border border-rose-500 bg-rose-500/10 text-rose-400 text-xs font-mono">
                <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
                <span>{jsonError}</span>
              </div>
            )}

            <button
              onClick={handleDataUpdate}
              className={`w-full py-4 font-black uppercase flex items-center justify-center gap-2 transition-all ${
                theme === 'dark' ? 'bg-emerald-400 text-black hover:bg-white' : 'bg-black text-white hover:bg-emerald-500'
              }`}
            >
              <Save size={18} /> Sync Documentation
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Preview view ───────────────────────────────────────────────────────────
  // Sync activeWorkflow from latest apiData for editable fields
  const liveWorkflow = apiData.workflows.find(w => w.id === activeWorkflow?.id) ?? activeWorkflow;

  return (
    <div className={containerStyles}>
      {/* Sandbox modal */}
      {showSandbox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className={`${cardStyles} w-full max-w-2xl relative max-h-[80vh] overflow-hidden flex flex-col`}>
            <button onClick={() => setShowSandbox(false)} className="absolute top-4 right-4"><X size={24} /></button>
            <h2 className="text-2xl font-black uppercase mb-6 flex items-center gap-2"><Terminal size={24} /> Journey Sandbox</h2>
            <div className="flex-grow overflow-y-auto space-y-4 mb-6 pr-2">
              {sandboxLogs.map((log, i) => (
                <div key={i} className="p-3 border-l-4 border-emerald-500 bg-emerald-500/5 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-bold opacity-50 block">{String(log.timestamp)}</span>
                    <span className="font-bold">
                      <span className={`px-1.5 py-0.5 text-[10px] mr-2 ${getMethodStyle(log.method)}`}>{String(log.method)}</span>
                      {String(log.name)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-black">
                    <CheckCircle2 size={14} className="text-emerald-500" /> 200 OK
                  </div>
                </div>
              ))}
              {!sandboxDone && sandboxStep >= 0 && sandboxStep < (activeWorkflow?.steps.length ?? 0) && (
                <div className="p-4 border-2 border-dashed border-emerald-900 flex items-center gap-3 italic">
                  <Loader2 size={18} className="animate-spin" /> Simulating...
                </div>
              )}
              {sandboxDone && (
                <div className="p-4 bg-emerald-400 text-black font-black text-center uppercase tracking-widest mt-4">
                  Journey Validated
                </div>
              )}
            </div>
            {sandboxDone && (
              <button
                onClick={startSandbox}
                className={`w-full py-3 font-black uppercase flex items-center justify-center gap-2 border-2 transition-all ${btnOutline}`}
              >
                <RotateCcw size={15} /> Run Again
              </button>
            )}
          </div>
        </div>
      )}

      {/* Header */}
      <header className="max-w-6xl mx-auto mb-12 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 no-print">
        <div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter mb-2 italic leading-none">API_DOCS // v.01</h1>
          <p className="opacity-60 text-sm">Organized by intent, explained for humans.</p>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <button onClick={() => window.print()} className={`px-4 py-2 flex items-center gap-2 font-bold uppercase text-xs transition-all ${btnOutline}`}>
            <FileDown size={14} /> PDF
          </button>
          <button onClick={() => { setRawInput(JSON.stringify(apiData, null, 2)); setJsonError(''); setView('builder'); }} className={`px-4 py-2 font-bold uppercase text-xs transition-all ${btnOutline}`}>
            Builder
          </button>
          <button onClick={toggleTheme} className={`px-4 py-2 font-bold uppercase text-xs transition-all ${btnOutline}`}>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button
            onClick={() => setIsHumanMode(!isHumanMode)}
            className={`px-6 py-3 font-bold uppercase tracking-widest transition-all ${isHumanMode ? 'bg-emerald-500 text-black' : 'border-2 border-emerald-400'}`}
            title="Shortcut: H"
          >
            {isHumanMode ? 'Human Logic' : 'Dev Speak'}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 print-document">
        {/* Sidebar */}
        <aside className="lg:col-span-3 no-print lg:sticky lg:top-8 lg:self-start space-y-2">
          <h3 className="text-[10px] font-black uppercase opacity-40 tracking-[0.3em] mb-4">Journeys</h3>
          {apiData.workflows.map((flow) => {
            const isActive = activeWorkflow?.id === flow.id;
            return (
              <div key={flow.id} className="group/item relative">
                <button
                  onClick={() => setActiveWorkflow(flow)}
                  className={`w-full text-left p-4 border-2 transition-all ${
                    isActive
                      ? theme === 'dark'
                        ? 'bg-emerald-400 text-black border-emerald-400'
                        : 'bg-black text-white border-black shadow-[4px_4px_0px_black]'
                      : 'border-neutral-800 text-neutral-500 hover:border-emerald-900'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-black uppercase text-sm leading-tight block italic">{String(flow.title)}</span>
                      <span className={`text-[10px] mt-0.5 block ${isActive ? 'opacity-60' : 'opacity-40'}`}>
                        {flow.steps.length} {flow.steps.length === 1 ? 'step' : 'steps'}
                      </span>
                    </div>
                    <ChevronRight size={16} className="mt-0.5 flex-shrink-0" />
                  </div>
                </button>
                {/* Delete button — visible on hover */}
                {apiData.workflows.length > 1 && (
                  <button
                    onClick={() => deleteWorkflow(flow.id)}
                    className="absolute top-2 right-8 opacity-0 group-hover/item:opacity-100 transition-opacity p-1 text-rose-500 hover:text-rose-400"
                    title="Delete journey"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={addWorkflow}
            className={`w-full p-4 border-2 border-dashed flex items-center justify-center gap-2 font-black uppercase text-xs transition-all hover:scale-[1.02] ${
              theme === 'dark'
                ? 'border-emerald-900 text-emerald-700 hover:border-emerald-400 hover:text-emerald-400'
                : 'border-neutral-300 text-neutral-400 hover:border-black hover:text-black'
            }`}
          >
            <Plus size={16} /> Add Journey
          </button>
        </aside>

        {/* Main content */}
        <section className="lg:col-span-9">
          {liveWorkflow ? (
            <div className={`${cardStyles} print-card`}>
              {/* Workflow header — inline editable */}
              <Editable
                value={liveWorkflow.title}
                onChange={v => updateWorkflowField('title', v)}
                className="text-3xl font-black uppercase mb-2 tracking-tighter block"
                tag="h2"
              />
              <Editable
                value={liveWorkflow.description}
                onChange={v => updateWorkflowField('description', v)}
                className="mb-10 opacity-80 italic block text-sm print-workflow-desc"
                tag="p"
              />

              {/* Steps */}
              <div className="space-y-12 relative">
                <div className={`absolute left-6 top-8 bottom-8 w-0.5 ${theme === 'dark' ? 'bg-emerald-900' : 'bg-neutral-100'} hidden md:block no-print`} />

                {liveWorkflow.steps.map((step, index) => (
                  <div key={index} className="relative flex flex-col md:flex-row gap-6 items-start break-inside-avoid print-step group/step">
                    {/* Step number */}
                    <div className={`z-10 w-12 h-12 flex-shrink-0 flex items-center justify-center border-2 font-black print-step-num ${
                      theme === 'dark'
                        ? 'border-emerald-400 bg-black text-emerald-400 shadow-[2px_2px_0px_rgba(52,211,153,1)]'
                        : 'border-black bg-white text-black shadow-[2px_2px_0px_black]'
                    }`}>
                      {index + 1}
                    </div>

                    <div className="flex-grow">
                      {/* Meta row */}
                      <div className="flex flex-wrap items-center gap-3 mb-3 print-step-meta">
                        {/* Method selector */}
                        <select
                          value={step.method}
                          onChange={e => updateStep(index, 'method', e.target.value)}
                          className={`text-[10px] px-2 py-0.5 font-black cursor-pointer border-0 focus:outline-none print-method-badge print-method-${String(step.method).toUpperCase()} ${getMethodStyle(step.method)}`}
                        >
                          {METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>

                        {/* Path */}
                        <Editable
                          value={step.path}
                          onChange={v => updateStep(index, 'path', v)}
                          className="text-xs opacity-60 font-mono print-step-path"
                          tag="code"
                        />

                        {/* Name */}
                        <Editable
                          value={step.name}
                          onChange={v => updateStep(index, 'name', v)}
                          className="text-xl font-black tracking-tighter italic ml-auto print-step-name"
                          tag="h4"
                        />

                        {/* Delete step */}
                        <button
                          onClick={() => deleteStep(index)}
                          className="opacity-0 group-hover/step:opacity-100 transition-opacity text-rose-500 hover:text-rose-400 no-print"
                          title="Delete step"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {/* Description */}
                      <div className={`p-4 border-l-4 transition-all duration-300 print-step-desc ${
                        isHumanMode ? 'bg-emerald-500/5 border-emerald-400 italic' : 'bg-neutral-700/5 border-neutral-700'
                      }`}>
                        <Editable
                          value={isHumanMode ? step.human : step.technical}
                          onChange={v => updateStep(index, isHumanMode ? 'human' : 'technical', v)}
                          className="text-base block w-full"
                          tag="p"
                          multiline
                        />
                      </div>

                      {/* Code snippet */}
                      <div className={`mt-4 p-4 text-[11px] font-mono print-step-code ${
                        theme === 'dark' ? 'bg-neutral-900' : 'bg-neutral-100'
                      } ${isHumanMode ? 'opacity-30' : 'opacity-100'}`}>
                        <pre><code>{`fetch('${step.path}', { method: '${step.method}' })`}</code></pre>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add step + Try Workflow */}
              <div className="mt-12 pt-8 border-t-2 border-emerald-900/30 flex justify-between items-center no-print">
                <button
                  onClick={addStep}
                  className={`px-4 py-2 font-black uppercase text-xs flex items-center gap-2 transition-all ${btnOutline}`}
                >
                  <Plus size={14} /> Add Step
                </button>
                <button
                  onClick={openSandbox}
                  className={`px-8 py-4 font-black uppercase flex items-center gap-2 active:scale-95 transition-all ${
                    theme === 'dark' ? 'bg-emerald-400 text-black hover:bg-white' : 'bg-black text-white hover:bg-emerald-500'
                  }`}
                >
                  Try Workflow <Zap size={18} fill="currentColor" />
                </button>
              </div>

              {/* Print footer */}
              <div className="print-footer hidden">
                Generated {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} &nbsp;·&nbsp; API_DOCS v.01
              </div>
            </div>
          ) : (
            <div className="h-64 flex items-center justify-center opacity-30 font-black">Select Journey</div>
          )}
        </section>
      </main>
    </div>
  );
};

export default App;
