/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  User, 
  ClipboardList, 
  Search, 
  PenTool, 
  CheckCircle2, 
  ShieldCheck, 
  Palette, 
  Layout,
  Loader2,
  ChevronRight,
  ArrowRight,
  FileText,
  AlertCircle,
  Eye,
  X,
  TestTube,
  Play,
  Settings2,
  Users,
  RefreshCw,
  Shield
} from 'lucide-react';
import { ProjectBrief, WorkflowState, Role, AgentResponse, AgentMetadata } from './types';
import { runAgent } from './services/agentService';
import Markdown from 'react-markdown';

const ROLES: Role[] = [
  'Project Manager',
  'Team Manager',
  'Researcher',
  'Writer',
  'Ethics Reviewer',
  'Editor',
  'Graphics Designer'
];

const ROLE_ICONS: Record<Role, React.ReactNode> = {
  'Project Manager': <User className="w-5 h-5" />,
  'Team Manager': <ClipboardList className="w-5 h-5" />,
  'Researcher': <Search className="w-5 h-5" />,
  'Writer': <PenTool className="w-5 h-5" />,
  'Editor': <CheckCircle2 className="w-5 h-5" />,
  'Graphics Designer': <Palette className="w-5 h-5" />,
  'Ethics Reviewer': <ShieldCheck className="w-5 h-5" />
};

export default function App() {
  const [state, setState] = useState<WorkflowState>({
    view: 'pipeline',
    currentStep: -1, // -1: Brief, 0-5: Agents
    brief: null,
    history: [],
    finalLetter: null
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inspectingAgent, setInspectingAgent] = useState<AgentResponse | null>(null);
  const [showDiagramModal, setShowDiagramModal] = useState(false);

  const feedbackRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state.waitingForUser && feedbackRef.current) {
      feedbackRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [state.waitingForUser]);

  const startWorkflow = async (brief: ProjectBrief) => {
    setState(prev => ({ 
      ...prev, 
      brief, 
      currentStep: 0, 
      history: [], 
      view: 'pipeline',
      waitingForUser: false,
      userResponse: undefined 
    }));
    setIsProcessing(true);
    setError(null);
    await runNextStep(0, "Initial brief received.", brief, []);
  };

  const runNextStep = async (stepIdx: number, lastOutput: string, brief: ProjectBrief, history: AgentResponse[]) => {
    if (stepIdx >= ROLES.length) {
      setState(prev => ({ ...prev, finalLetter: lastOutput, currentStep: ROLES.length }));
      setIsProcessing(false);
      return;
    }

    const role = ROLES[stepIdx];
    setState(prev => ({ ...prev, currentStep: stepIdx }));
    
    try {
      const result = await runAgent(role, lastOutput, brief);
      
      const response: AgentResponse = {
        role,
        content: result.content,
        status: 'completed',
        metadata: result.metadata
      };
      
      const updatedHistory = [...history, response];
      setState(prev => ({ ...prev, history: updatedHistory }));

      // Check if Researcher is asking questions
      if (role === 'Researcher' && result.content.includes('RESEARCH QUESTIONS:')) {
        setState(prev => ({ ...prev, waitingForUser: true }));
        setIsProcessing(false);
        return;
      }

      // Continue to next step
      await runNextStep(stepIdx + 1, result.content, brief, updatedHistory);
    } catch (err) {
      setError("An error occurred during the agent workflow. Please try again.");
      console.error(err);
      setIsProcessing(false);
    }
  };

  const handleUserFeedback = async (feedback: string) => {
    if (!state.brief) return;
    
    const lastOutput = state.history[state.history.length - 1].content;
    const augmentedOutput = `${lastOutput}\n\nUSER FEEDBACK / RESPONSES:\n${feedback}`;
    
    setState(prev => ({ 
      ...prev, 
      waitingForUser: false, 
      userResponse: feedback,
      history: prev.history.map((h, i) => i === prev.history.length - 1 ? { ...h, content: augmentedOutput } : h)
    }));
    
    setIsProcessing(true);
    await runNextStep(state.currentStep + 1, augmentedOutput, state.brief, state.history);
  };

  const extractQuestions = (content: string) => {
    const marker = "RESEARCH QUESTIONS:";
    const index = content.indexOf(marker);
    if (index === -1) return null;
    return content.substring(index + marker.length).trim();
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tighter uppercase italic font-serif">ResignRight</h1>
          <p className="text-[10px] uppercase tracking-widest opacity-50">Multi-Agent Letter System v1.0</p>
        </div>
        <div className="flex gap-4 items-center">
          <nav className="flex border border-[#141414] rounded overflow-hidden mr-4">
            <button 
              onClick={() => setState(prev => ({ ...prev, view: 'pipeline' }))}
              className={`px-3 py-1 text-[10px] uppercase font-bold transition-colors ${state.view === 'pipeline' ? 'bg-[#141414] text-[#E4E3E0]' : 'bg-transparent hover:bg-[#141414]/5'}`}
            >
              Pipeline
            </button>
            <button 
              onClick={() => setState(prev => ({ ...prev, view: 'testing' }))}
              className={`px-3 py-1 text-[10px] uppercase font-bold transition-colors ${state.view === 'testing' ? 'bg-[#141414] text-[#E4E3E0]' : 'bg-transparent hover:bg-[#141414]/5'}`}
            >
              Testing Panel
            </button>
            <button 
              onClick={() => setState(prev => ({ ...prev, view: 'diagram' }))}
              className={`px-3 py-1 text-[10px] uppercase font-bold transition-colors ${state.view === 'diagram' ? 'bg-[#141414] text-[#E4E3E0]' : 'bg-transparent hover:bg-[#141414]/5'}`}
            >
              System Diagram
            </button>
          </nav>
          <div className="text-[10px] uppercase font-mono px-2 py-1 border border-[#141414] rounded">
            Status: {isProcessing ? 'Processing' : 'Idle'}
          </div>
          {state.currentStep >= 0 && (
            <button 
              onClick={() => setState({ view: 'pipeline', currentStep: -1, brief: null, history: [], finalLetter: null })}
              className="text-[10px] uppercase font-bold hover:underline"
            >
              Reset System
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {state.view === 'pipeline' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Left Column: Input or History */}
            <div className="lg:col-span-3 space-y-6">
              {state.currentStep === -1 ? (
                <BriefForm onSubmit={startWorkflow} isLoading={isProcessing} />
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-[#141414] pb-2">
                    <h2 className="font-serif italic text-lg">Agent Pipeline</h2>
                    <button 
                      onClick={() => setShowDiagramModal(true)}
                      className="flex items-center gap-1.5 text-[9px] uppercase font-bold hover:underline opacity-70 hover:opacity-100"
                    >
                      <Layout className="w-3 h-3" />
                      View Architecture
                    </button>
                  </div>
                  <div className="space-y-2">
                    {ROLES.map((role, idx) => (
                      <div 
                        key={role}
                        className={`flex items-center gap-3 p-3 border border-[#141414] transition-all duration-300 ${
                          state.currentStep === idx ? 'bg-[#141414] text-[#E4E3E0]' : 
                          state.currentStep > idx ? 'opacity-50' : 'opacity-30'
                        }`}
                      >
                        <div className="w-8 h-8 flex items-center justify-center border border-current rounded-full">
                          {state.currentStep > idx ? <CheckCircle2 className="w-4 h-4" /> : ROLE_ICONS[role]}
                        </div>
                        <div className="flex-1">
                          <p className="text-[10px] uppercase font-bold tracking-wider">{role}</p>
                          <p className="text-[9px] font-mono">
                            {state.currentStep === idx ? 'Working...' : 
                             state.currentStep > idx ? 'Completed' : 'Queued'}
                          </p>
                        </div>
                        {state.currentStep > idx && (
                          <button 
                            onClick={() => setInspectingAgent(state.history[idx])}
                            className="p-1 hover:bg-[#141414]/10 rounded transition-colors"
                            title="Inspect Agent"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        {state.currentStep === idx && <Loader2 className="w-4 h-4 animate-spin" />}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Middle Column: Output Display */}
            <div className={`${state.currentStep === -1 ? 'lg:col-span-8' : 'lg:col-span-5'} space-y-6`}>
              <AnimatePresence mode="wait">
                {state.currentStep === -1 ? (
                  <motion.div 
                    key="welcome"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="h-full flex flex-col justify-center items-center text-center p-12 border-2 border-dashed border-[#141414]/20 rounded-xl"
                  >
                    <Layout className="w-16 h-16 mb-6 opacity-20" />
                    <h2 className="text-4xl font-serif italic mb-4">Ready to begin?</h2>
                    <p className="max-w-md opacity-60">
                      Fill out the brief to activate the multi-agent system. 
                      Your resignation letter will be researched, drafted, edited, 
                      and reviewed by our specialized AI agents.
                    </p>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="output"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="space-y-6"
                  >
                    {error && (
                      <div className="p-4 bg-red-50 border border-red-200 text-red-600 flex items-center gap-3 rounded">
                        <AlertCircle className="w-5 h-5" />
                        <p className="text-sm font-medium">{error}</p>
                      </div>
                    )}

                    {state.history.length > 0 && (
                      <div className="space-y-8">
                        {state.history.map((resp, idx) => (
                          <motion.div 
                            key={idx}
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="border border-[#141414] bg-white shadow-[4px_4px_0px_0px_#141414]"
                          >
                            <div className="bg-[#141414] text-[#E4E3E0] p-2 flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                {ROLE_ICONS[resp.role]}
                                <span className="text-[10px] uppercase font-bold tracking-widest">{resp.role} Output</span>
                              </div>
                              <div className="flex items-center gap-4">
                                <button 
                                  onClick={() => setInspectingAgent(resp)}
                                  className="flex items-center gap-1 text-[9px] uppercase font-bold hover:underline opacity-70 hover:opacity-100"
                                >
                                  <Eye className="w-3 h-3" />
                                  Inspect
                                </button>
                                <span className="text-[9px] font-mono opacity-50">Step 0{idx + 1}</span>
                              </div>
                            </div>
                            <div className="p-6 prose prose-sm max-w-none prose-headings:font-serif prose-headings:italic">
                              <Markdown>{resp.content}</Markdown>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}

                    {state.waitingForUser && (
                      <motion.div 
                        ref={feedbackRef}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="p-8 border-4 border-[#141414] bg-[#E4E3E0] shadow-[8px_8px_0px_0px_#141414]"
                      >
                        <div className="flex items-center gap-3 mb-6">
                          <div className="p-2 bg-[#141414] text-[#E4E3E0] rounded">
                            <RefreshCw className="w-5 h-5 animate-spin-slow" />
                          </div>
                          <div>
                            <h3 className="text-xl font-serif italic">Researcher requires feedback</h3>
                            <p className="text-[10px] uppercase font-bold opacity-50">Please answer the questions below to continue</p>
                          </div>
                        </div>

                        {state.history.length > 0 && (
                          <div className="mb-6 p-4 bg-white/50 border-l-4 border-[#141414] font-mono text-sm italic">
                            <div className="text-[9px] uppercase font-bold mb-2 opacity-50">Questions from Researcher:</div>
                            <Markdown>{extractQuestions(state.history[state.history.length - 1].content) || "No specific questions found."}</Markdown>
                          </div>
                        )}
                        
                        <div className="space-y-4">
                          <textarea 
                            id="user-feedback"
                            className="w-full p-4 border-2 border-[#141414] h-32 focus:outline-none focus:ring-2 focus:ring-[#141414]/10 bg-white font-mono text-sm"
                            placeholder="Type your responses here..."
                          />
                          <button 
                            onClick={() => {
                              const val = (document.getElementById('user-feedback') as HTMLTextAreaElement).value;
                              if (val.trim()) handleUserFeedback(val);
                            }}
                            className="w-full bg-[#141414] text-[#E4E3E0] py-4 text-[10px] uppercase font-bold tracking-[0.2em] hover:opacity-90 transition-opacity"
                          >
                            Submit Responses & Resume Pipeline
                          </button>
                        </div>
                      </motion.div>
                    )}

                    {state.currentStep === ROLES.length && state.finalLetter && (
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-12 p-8 border-4 border-[#141414] bg-white"
                      >
                        <div className="flex justify-between items-start mb-8 border-b border-[#141414] pb-4">
                          <div>
                            <h3 className="text-2xl font-serif italic">Final Letter</h3>
                            <p className="text-[10px] uppercase font-bold opacity-50">Formatted by Graphics Designer & PM</p>
                          </div>
                          <button 
                            onClick={() => {
                              navigator.clipboard.writeText(state.finalLetter || '');
                              alert('Copied to clipboard!');
                            }}
                            className="bg-[#141414] text-[#E4E3E0] px-4 py-2 text-[10px] uppercase font-bold hover:opacity-90 transition-opacity"
                          >
                            Copy to Clipboard
                          </button>
                        </div>
                        <div className="whitespace-pre-wrap font-serif text-lg leading-relaxed">
                          {state.finalLetter}
                        </div>
                      </motion.div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right Column: Live Architecture Monitor */}
            {state.currentStep !== -1 && (
              <div className="lg:col-span-4 space-y-4">
                <div className="flex items-center justify-between border-b border-[#141414] pb-2">
                  <h2 className="font-serif italic text-lg">Live Monitor</h2>
                  <span className="text-[9px] uppercase font-bold px-2 py-0.5 bg-[#141414] text-[#E4E3E0] rounded-full animate-pulse">
                    Active
                  </span>
                </div>
                <div className="h-[600px] overflow-auto border-2 border-[#141414] bg-white/30 shadow-[8px_8px_0px_0px_#141414] flex items-center justify-center">
                  <SystemDiagram variant="monitor" activeRole={ROLES[state.currentStep]} />
                </div>
                <p className="text-[9px] uppercase font-mono opacity-50 text-center">
                  Visualizing real-time agent orchestration
                </p>
              </div>
            )}
          </div>
        ) : state.view === 'testing' ? (
          <AgentTestingPanel onInspect={setInspectingAgent} />
        ) : (
          <SystemDiagram />
        )}
      </main>

      {/* Footer / Status Bar */}
      <footer className="fixed bottom-0 w-full bg-[#141414] text-[#E4E3E0] p-2 text-[9px] uppercase tracking-[0.2em] flex justify-between px-6">
        <span>System Status: {isProcessing ? 'Executing Agent Logic' : 'Standby'}</span>
        <span>© 2026 ResignRight AI</span>
      </footer>

      {/* Inspection Modal */}
      <AnimatePresence>
        {inspectingAgent && (
          <InspectionModal 
            agent={inspectingAgent} 
            onClose={() => setInspectingAgent(null)} 
          />
        )}
        {showDiagramModal && (
          <DiagramModal onClose={() => setShowDiagramModal(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function InspectionModal({ agent, onClose }: { agent: AgentResponse, onClose: () => void }) {
  const { metadata } = agent;

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-[#E4E3E0] w-full max-w-4xl max-h-[90vh] overflow-hidden border-2 border-[#141414] shadow-[12px_12px_0px_0px_#141414] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-[#141414] text-[#E4E3E0] p-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            {ROLE_ICONS[agent.role]}
            <div>
              <h3 className="text-lg font-serif italic leading-none">{agent.role} Inspection</h3>
              <p className="text-[10px] uppercase tracking-widest opacity-50 mt-1">Agent Logic & Configuration</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-8 space-y-8">
          {/* Top Grid: Config */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold opacity-50">Model</label>
              <p className="font-mono text-sm">{metadata.model}</p>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold opacity-50">Temperature</label>
              <p className="font-mono text-sm">{metadata.temperature}</p>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] uppercase font-bold opacity-50">Role Description</label>
              <p className="text-sm italic">{metadata.roleDescription}</p>
            </div>
          </div>

          {/* System Prompt */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold opacity-50 flex items-center gap-2">
              <ShieldCheck className="w-3 h-3" />
              System Prompt / Instructions
            </label>
            <div className="bg-white/50 border border-[#141414]/10 p-4 rounded font-mono text-xs whitespace-pre-wrap leading-relaxed">
              {metadata.systemPrompt}
            </div>
          </div>

          {/* Input */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold opacity-50 flex items-center gap-2">
              <ArrowRight className="w-3 h-3" />
              Input Context
            </label>
            <div className="bg-white/50 border border-[#141414]/10 p-4 rounded font-mono text-xs whitespace-pre-wrap leading-relaxed">
              {metadata.input}
            </div>
          </div>

          {/* Output */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase font-bold opacity-50 flex items-center gap-2">
              <FileText className="w-3 h-3" />
              Generated Output
            </label>
            <div className="bg-white border-2 border-[#141414] p-6 rounded shadow-[4px_4px_0px_0px_#141414] prose prose-sm max-w-none">
              <Markdown>{metadata.output}</Markdown>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-[#141414]/10 p-4 bg-white/30 flex justify-end">
          <button 
            onClick={onClose}
            className="bg-[#141414] text-[#E4E3E0] px-6 py-2 text-[10px] uppercase font-bold tracking-widest hover:opacity-90 transition-opacity"
          >
            Close Inspector
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function BriefForm({ onSubmit, isLoading }: { onSubmit: (brief: ProjectBrief) => void, isLoading: boolean }) {
  const [formData, setFormData] = useState<ProjectBrief>({
    companyName: '',
    position: '',
    lastWorkingDay: '',
    reason: '',
    tone: 'professional'
  });

  return (
    <div className="space-y-6 p-6 border border-[#141414] bg-white shadow-[8px_8px_0px_0px_#141414]">
      <h2 className="text-xl font-serif italic border-b border-[#141414] pb-2">Project Brief</h2>
      
      <div className="space-y-4">
        <div>
          <label className="text-[10px] uppercase font-bold mb-1 block">Company Name</label>
          <input 
            type="text" 
            className="w-full p-2 border border-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414]/10"
            value={formData.companyName}
            onChange={e => setFormData({ ...formData, companyName: e.target.value })}
            placeholder="e.g. Acme Corp"
            required
          />
        </div>
        
        <div>
          <label className="text-[10px] uppercase font-bold mb-1 block">Your Position</label>
          <input 
            type="text" 
            className="w-full p-2 border border-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414]/10"
            value={formData.position}
            onChange={e => setFormData({ ...formData, position: e.target.value })}
            placeholder="e.g. Senior Developer"
            required
          />
        </div>

        <div>
          <label className="text-[10px] uppercase font-bold mb-1 block">Last Working Day</label>
          <input 
            type="date" 
            className="w-full p-2 border border-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414]/10"
            value={formData.lastWorkingDay}
            onChange={e => setFormData({ ...formData, lastWorkingDay: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="text-[10px] uppercase font-bold mb-1 block">Reason for Resignation</label>
          <textarea 
            className="w-full p-2 border border-[#141414] h-24 focus:outline-none focus:ring-2 focus:ring-[#141414]/10"
            value={formData.reason}
            onChange={e => setFormData({ ...formData, reason: e.target.value })}
            placeholder="e.g. Pursuing a new opportunity that aligns better with my long-term goals..."
            required
          />
        </div>

        <div>
          <label className="text-[10px] uppercase font-bold mb-1 block">Desired Tone</label>
          <select 
            className="w-full p-2 border border-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414]/10"
            value={formData.tone}
            onChange={e => setFormData({ ...formData, tone: e.target.value as any })}
          >
            <option value="professional">Professional</option>
            <option value="friendly">Friendly</option>
            <option value="firm">Firm</option>
            <option value="grateful">Grateful</option>
          </select>
        </div>

        <button 
          onClick={() => onSubmit(formData)}
          disabled={isLoading || !formData.companyName || !formData.position}
          className="w-full bg-[#141414] text-[#E4E3E0] py-3 flex items-center justify-center gap-2 uppercase font-bold tracking-widest hover:opacity-90 disabled:opacity-50 transition-all"
        >
          {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          Initialize Agents
        </button>
      </div>
    </div>
  );
}

interface TestCase {
  name: string;
  brief: ProjectBrief;
  customInput: string;
}

const TEST_CASES: TestCase[] = [
  {
    name: "Low Income Resignation",
    brief: {
      companyName: "Local Grocery",
      position: "Cashier",
      lastWorkingDay: "2026-04-01",
      reason: "Found a job with better benefits and higher pay",
      tone: "professional"
    },
    customInput: "I need to resign from my cashier position at the local grocery store. I've found a better job."
  },
  {
    name: "Short Notice",
    brief: {
      companyName: "Tech Startup",
      position: "Lead Developer",
      lastWorkingDay: "2026-03-20",
      reason: "Personal emergency requiring immediate relocation",
      tone: "firm"
    },
    customInput: "Emergency situation. I need to leave in 2 days. I'm the lead dev."
  },
  {
    name: "Emotional Tone",
    brief: {
      companyName: "Family Business",
      position: "Manager",
      lastWorkingDay: "2026-05-15",
      reason: "Retiring after 30 years of service",
      tone: "grateful"
    },
    customInput: "I've been here for 30 years. It's time to retire. I love this place."
  }
];

function DiagramModal({ onClose }: { onClose: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/80 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="bg-[#E4E3E0] w-full max-w-6xl max-h-[90vh] overflow-hidden border-2 border-[#141414] shadow-[12px_12px_0px_0px_#141414] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-[#141414] text-[#E4E3E0] p-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Layout className="w-5 h-5" />
            <div>
              <h3 className="text-lg font-serif italic leading-none">System Architecture</h3>
              <p className="text-[10px] uppercase tracking-widest opacity-50 mt-1">Hub-and-Spoke Orchestration Model</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-8">
          <SystemDiagram variant="modal" />
        </div>
      </motion.div>
    </motion.div>
  );
}

function SystemDiagram({ variant = 'full', activeRole = null }: { variant?: 'full' | 'modal' | 'monitor', activeRole?: Role | null }) {
  const isActive = (role: Role) => role === activeRole;

  return (
    <div className={`
      ${variant === 'full' ? 'max-w-7xl mx-auto py-12 px-4' : ''}
      ${variant === 'monitor' ? 'w-full h-full overflow-hidden flex items-center justify-center' : ''}
    `}>
      {variant === 'full' && (
        <div className="text-center mb-16">
          <h2 className="text-4xl font-serif italic mb-2">System Architecture</h2>
          <p className="text-[10px] uppercase tracking-[0.3em] opacity-50">Hub-and-Spoke Orchestration Model</p>
        </div>
      )}

      <div className={`
        relative h-[950px] w-[1100px] shrink-0 border-2 border-[#141414] rounded-xl bg-white/30 p-8 overflow-hidden shadow-[8px_8px_0px_0px_#141414] transition-all duration-500
        ${variant === 'monitor' ? 'scale-[0.32] origin-center' : ''}
        ${variant === 'modal' ? 'mx-auto' : ''}
      `}>
        {/* Nodes */}
        {/* User */}
        <div className="absolute top-[20px] left-[80px] w-[110px] h-[110px] bg-[#141414] text-[#E4E3E0] border-2 border-[#141414] flex flex-col items-center justify-center shadow-[4px_4px_0px_0px_rgba(20,20,20,0.2)] z-20">
          <User className="w-6 h-6 mb-2" />
          <span className="text-[10px] uppercase font-bold tracking-widest">User</span>
        </div>

        {/* Project Manager */}
        <div className={`absolute top-[280px] left-[160px] w-[140px] h-[110px] border-2 border-[#141414] p-3 flex flex-col justify-between shadow-[6px_6px_0px_0px_#141414] z-20 transition-all duration-300 ${isActive('Project Manager') ? 'bg-[#141414] text-[#E4E3E0] scale-110 shadow-[12px_12px_0px_0px_#141414] ring-4 ring-white/20' : 'bg-white'}`}>
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-sm ${isActive('Project Manager') ? 'bg-white text-[#141414]' : 'bg-[#141414] text-[#E4E3E0]'}`}>
              {ROLE_ICONS['Project Manager']}
            </div>
            <span className="text-[10px] uppercase font-bold leading-tight">Project Manager</span>
          </div>
          {isActive('Project Manager') && (
            <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[8px] font-bold px-2 py-1 rounded-full animate-bounce shadow-lg">
              ACTIVE
            </div>
          )}
          <span className={`text-[8px] font-mono uppercase ${isActive('Project Manager') ? 'opacity-70' : 'opacity-40'}`}>Orchestrator</span>
        </div>

        {/* Team Manager */}
        <div className={`absolute top-[280px] left-[550px] w-[140px] h-[110px] border-2 border-[#141414] p-3 flex flex-col justify-between shadow-[6px_6px_0px_0px_#141414] z-20 transition-all duration-300 ${isActive('Team Manager') ? 'bg-[#141414] text-[#E4E3E0] scale-110 shadow-[12px_12px_0px_0px_#141414] ring-4 ring-white/20' : 'bg-white'}`}>
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-sm ${isActive('Team Manager') ? 'bg-white text-[#141414]' : 'bg-[#141414] text-[#E4E3E0]'}`}>
              {ROLE_ICONS['Team Manager']}
            </div>
            <span className="text-[10px] uppercase font-bold leading-tight">Team Manager</span>
          </div>
          {isActive('Team Manager') && (
            <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[8px] font-bold px-2 py-1 rounded-full animate-bounce shadow-lg">
              ACTIVE
            </div>
          )}
          <span className={`text-[8px] font-mono uppercase ${isActive('Team Manager') ? 'opacity-70' : 'opacity-40'}`}>Production Lead</span>
        </div>

        {/* Researcher */}
        <div className={`absolute top-[520px] left-[530px] w-[140px] h-[110px] border-2 border-[#141414] p-3 flex flex-col justify-between shadow-[6px_6px_0px_0px_#141414] z-20 transition-all duration-300 ${isActive('Researcher') ? 'bg-[#141414] text-[#E4E3E0] scale-110 shadow-[12px_12px_0px_0px_#141414] ring-4 ring-white/20' : 'bg-white'}`}>
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-sm ${isActive('Researcher') ? 'bg-white text-[#141414]' : 'bg-[#141414] text-[#E4E3E0]'}`}>
              {ROLE_ICONS['Researcher']}
            </div>
            <span className="text-[10px] uppercase font-bold leading-tight">Researcher</span>
          </div>
          {isActive('Researcher') && (
            <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[8px] font-bold px-2 py-1 rounded-full animate-bounce shadow-lg">
              ACTIVE
            </div>
          )}
          <span className={`text-[8px] font-mono uppercase ${isActive('Researcher') ? 'opacity-70' : 'opacity-40'}`}>Intelligence</span>
        </div>

        {/* Writer */}
        <div className={`absolute top-[750px] left-[550px] w-[140px] h-[110px] border-2 border-[#141414] p-3 flex flex-col justify-between shadow-[6px_6px_0px_0px_#141414] z-20 transition-all duration-300 ${isActive('Writer') ? 'bg-[#141414] text-[#E4E3E0] scale-110 shadow-[12px_12px_0px_0px_#141414] ring-4 ring-white/20' : 'bg-white'}`}>
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-sm ${isActive('Writer') ? 'bg-white text-[#141414]' : 'bg-[#141414] text-[#E4E3E0]'}`}>
              {ROLE_ICONS['Writer']}
            </div>
            <span className="text-[10px] uppercase font-bold leading-tight">Writer</span>
          </div>
          {isActive('Writer') && (
            <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[8px] font-bold px-2 py-1 rounded-full animate-bounce shadow-lg">
              ACTIVE
            </div>
          )}
          <span className={`text-[8px] font-mono uppercase ${isActive('Writer') ? 'opacity-70' : 'opacity-40'}`}>Drafting</span>
        </div>

        {/* Editor */}
        <div className={`absolute top-[750px] left-[740px] w-[140px] h-[110px] border-2 border-[#141414] p-3 flex flex-col justify-between shadow-[6px_6px_0px_0px_#141414] z-20 transition-all duration-300 ${isActive('Editor') ? 'bg-[#141414] text-[#E4E3E0] scale-110 shadow-[12px_12px_0px_0px_#141414] ring-4 ring-white/20' : 'bg-white'}`}>
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-sm ${isActive('Editor') ? 'bg-white text-[#141414]' : 'bg-[#141414] text-[#E4E3E0]'}`}>
              {ROLE_ICONS['Editor']}
            </div>
            <span className="text-[10px] uppercase font-bold leading-tight">Editor</span>
          </div>
          {isActive('Editor') && (
            <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[8px] font-bold px-2 py-1 rounded-full animate-bounce shadow-lg">
              ACTIVE
            </div>
          )}
          <span className={`text-[8px] font-mono uppercase ${isActive('Editor') ? 'opacity-70' : 'opacity-40'}`}>Quality Control</span>
        </div>

        {/* Ethics Reviewer */}
        <div className={`absolute top-[750px] left-[160px] w-[140px] h-[110px] border-2 border-[#141414] p-3 flex flex-col justify-between shadow-[6px_6px_0px_0px_#141414] z-20 transition-all duration-300 ${isActive('Ethics Reviewer') ? 'bg-[#141414] text-[#E4E3E0] scale-110 shadow-[12px_12px_0px_0px_#141414] ring-4 ring-white/20' : 'bg-white'}`}>
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-sm ${isActive('Ethics Reviewer') ? 'bg-white text-[#141414]' : 'bg-[#141414] text-[#E4E3E0]'}`}>
              {ROLE_ICONS['Ethics Reviewer']}
            </div>
            <span className="text-[10px] uppercase font-bold leading-tight">Ethics Reviewer</span>
          </div>
          {isActive('Ethics Reviewer') && (
            <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[8px] font-bold px-2 py-1 rounded-full animate-bounce shadow-lg">
              ACTIVE
            </div>
          )}
          <span className={`text-[8px] font-mono uppercase ${isActive('Ethics Reviewer') ? 'opacity-70' : 'opacity-40'}`}>Compliance</span>
        </div>

        {/* Graphics/UX/UI Designer */}
        <div className={`absolute top-[420px] left-[850px] w-[140px] h-[120px] border-2 border-[#141414] p-3 flex flex-col justify-between shadow-[6px_6px_0px_0px_#141414] z-20 transition-all duration-300 ${isActive('Graphics Designer') ? 'bg-[#141414] text-[#E4E3E0] scale-110 shadow-[12px_12px_0px_0px_#141414] ring-4 ring-white/20' : 'bg-white'}`}>
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-sm ${isActive('Graphics Designer') ? 'bg-white text-[#141414]' : 'bg-[#141414] text-[#E4E3E0]'}`}>
              {ROLE_ICONS['Graphics Designer']}
            </div>
            <span className="text-[10px] uppercase font-bold leading-tight">Designer</span>
          </div>
          {isActive('Graphics Designer') && (
            <div className="absolute -top-3 -right-3 bg-red-500 text-white text-[8px] font-bold px-2 py-1 rounded-full animate-bounce shadow-lg">
              ACTIVE
            </div>
          )}
          <span className={`text-[8px] font-mono uppercase ${isActive('Graphics Designer') ? 'opacity-70' : 'opacity-40'}`}>Formatting</span>
        </div>

        {/* Info Box */}
        <div className="absolute top-[40px] left-[250px] w-[200px] p-4 bg-[#141414] text-[#E4E3E0] border-2 border-[#141414] text-[10px] font-mono shadow-[4px_4px_0px_0px_rgba(20,20,20,0.2)] z-20">
          <div className="flex items-center gap-2 mb-2 opacity-50">
            <Settings2 className="w-3 h-3" />
            <span className="uppercase tracking-widest">System Params</span>
          </div>
          Ethical questions,<br />
          Research questions,<br />
          Final drafts
        </div>

        {/* SVG Connectors */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 10 }}>
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#141414" />
            </marker>
          </defs>

          {/* User -> PM: Project Brief */}
          <path d="M 110 130 L 110 330 L 160 330" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />
          
          {/* PM -> User: Response */}
          <path d="M 200 280 L 200 130 L 180 130" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* User -> PM: User Responses */}
          <path d="M 80 70 L 25 70 L 25 380 L 160 380" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* PM -> TM: Project Brief */}
          <path d="M 300 310 L 550 310" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* TM -> PM: Formatted Final Letter */}
          <path d="M 550 340 L 300 340" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* TM -> Researcher: Project Brief */}
          <path d="M 620 390 L 620 520" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Researcher -> Writer: More detailed project brief */}
          <path d="M 620 630 L 620 750" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Writer -> Editor: Draft letter */}
          <path d="M 690 810 L 740 810" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Editor -> Writer: Edits to letter */}
          <path d="M 740 790 L 690 790" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Writer -> Ethics Reviewer: Draft letter */}
          <path d="M 550 830 L 300 830" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Ethics Reviewer -> PM: Ethics report */}
          <path d="M 230 750 L 230 390" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Ethics Reviewer -> Editor: Ethics report + Edited letter */}
          <path d="M 230 860 L 230 920 L 810 920 L 810 860" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Editor -> TM: Final Letter Content */}
          <path d="M 880 750 L 880 350 L 690 350" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* TM -> Designer: Final Letter Content */}
          <path d="M 690 300 L 920 300 L 920 420" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Designer -> TM: Formatted Final Letter */}
          <path d="M 920 420 L 920 220 L 620 220 L 620 280" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Researcher -> PM: Research questions for user */}
          <path d="M 530 540 L 400 540 L 400 390" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* PM -> Researcher: Responses to research questions */}
          <path d="M 240 390 L 240 580 L 530 580" stroke="#141414" strokeWidth="1.5" fill="none" markerEnd="url(#arrow)" />

          {/* Dashed line to info box */}
          <path d="M 200 100 L 250 100" stroke="#141414" strokeWidth="1" strokeDasharray="4" fill="none" />
        </svg>

        {/* Labels Overlay */}
        <div className="absolute inset-0 pointer-events-none text-[8px] font-mono uppercase tracking-tight" style={{ zIndex: 15 }}>
          <span className="absolute top-[180px] left-[115px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Project Brief</span>
          <span className="absolute top-[180px] left-[205px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Response</span>
          <span className="absolute top-[240px] left-[20px] bg-[#E4E3E0] px-1 border border-[#141414]/10 -rotate-90 origin-left">User Responses</span>
          <span className="absolute top-[300px] left-[380px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Project Brief</span>
          <span className="absolute top-[345px] left-[340px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Formatted Final Letter</span>
          <span className="absolute top-[450px] left-[625px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Project Brief</span>
          <span className="absolute top-[685px] left-[625px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Detailed Brief</span>
          <span className="absolute top-[815px] left-[680px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Draft letter</span>
          <span className="absolute top-[780px] left-[680px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Edits to letter</span>
          <span className="absolute top-[835px] left-[380px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Draft letter</span>
          <span className="absolute top-[680px] left-[235px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Ethics report</span>
          <span className="absolute top-[910px] left-[450px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Ethics report + Edited letter</span>
          <span className="absolute top-[550px] left-[885px] bg-[#E4E3E0] px-1 border border-[#141414]/10 -rotate-90 origin-left">Final Content</span>
          <span className="absolute top-[290px] left-[730px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Final Content</span>
          <span className="absolute top-[210px] left-[730px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Formatted Letter</span>
          <span className="absolute top-[450px] left-[405px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Questions</span>
          <span className="absolute top-[585px] left-[340px] bg-[#E4E3E0] px-1 border border-[#141414]/10">Responses</span>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-6 border-2 border-[#141414] bg-white shadow-[6px_6px_0px_0px_#141414]">
          <h3 className="text-xs font-bold uppercase mb-4 flex items-center gap-2">
            <RefreshCw className="w-3 h-3" />
            Feedback Loops
          </h3>
          <ul className="space-y-3 text-[11px] opacity-70">
            <li className="flex gap-2">
              <span className="font-bold">01.</span>
              <span>Researcher can loop back to User via PM for clarification on specific resignation details.</span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold">02.</span>
              <span>Editor provides iterative feedback to Writer until quality thresholds are met.</span>
            </li>
            <li className="flex gap-2">
              <span className="font-bold">03.</span>
              <span>Ethics Reviewer runs parallel to production, injecting constraints into the final edit.</span>
            </li>
          </ul>
        </div>
        <div className="p-6 border-2 border-[#141414] bg-[#141414] text-[#E4E3E0] shadow-[6px_6px_0px_0px_rgba(20,20,20,0.2)]">
          <h3 className="text-xs font-bold uppercase mb-4 flex items-center gap-2">
            <Shield className="w-3 h-3" />
            Governance Model
          </h3>
          <p className="text-[11px] leading-relaxed opacity-80">
            The Project Manager acts as the single point of truth for the User, while the Team Manager governs the internal production cycle. This separation of concerns ensures that client expectations are managed independently of technical execution.
          </p>
        </div>
      </div>
    </div>
  );
}

function AgentTestingPanel({ onInspect }: { onInspect: (agent: AgentResponse) => void }) {
  const [selectedRole, setSelectedRole] = useState<Role>(ROLES[0]);
  const [customInput, setCustomInput] = useState("");
  const [selectedTestCase, setSelectedTestCase] = useState<number>(-1);
  const [testResult, setTestResult] = useState<AgentResponse | null>(null);
  const [testHistory, setTestHistory] = useState<AgentResponse[]>([]);
  const [isTesting, setIsTesting] = useState(false);
  
  const [testBrief, setTestBrief] = useState<ProjectBrief>({
    companyName: "Test Corp",
    position: "Senior Analyst",
    lastWorkingDay: "2026-06-30",
    reason: "Exploring new horizons and career growth.",
    tone: "professional"
  });

  const runTest = async () => {
    setIsTesting(true);
    try {
      const input = customInput || (selectedTestCase >= 0 ? TEST_CASES[selectedTestCase].customInput : "Test input");
      
      const result = await runAgent(selectedRole, input, testBrief);
      
      const newResult: AgentResponse = {
        role: selectedRole,
        content: result.content,
        status: 'completed',
        metadata: result.metadata
      };

      setTestResult(newResult);
      setTestHistory(prev => [newResult, ...prev].slice(0, 10)); // Keep last 10 tests
    } catch (err) {
      console.error(err);
    } finally {
      setIsTesting(false);
    }
  };

  const handleTestCaseChange = (idx: number) => {
    setSelectedTestCase(idx);
    if (idx >= 0) {
      setCustomInput(TEST_CASES[idx].customInput);
      setTestBrief(TEST_CASES[idx].brief);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      {/* Left Column: Configuration */}
      <div className="lg:col-span-4 space-y-6">
        <div className="p-6 border border-[#141414] bg-white shadow-[8px_8px_0px_0px_#141414] space-y-6">
          <div className="flex items-center gap-2 border-b border-[#141414] pb-2">
            <TestTube className="w-5 h-5" />
            <h2 className="text-xl font-serif italic">Testing Configuration</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-[10px] uppercase font-bold mb-1 block">Agent to Execute</label>
              <select 
                className="w-full p-2 border border-[#141414] focus:outline-none font-mono text-xs bg-[#E4E3E0]/30"
                value={selectedRole}
                onChange={e => setSelectedRole(e.target.value as Role)}
              >
                {ROLES.map(role => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold mb-1 block">Quick Scenarios</label>
              <select 
                className="w-full p-2 border border-[#141414] focus:outline-none font-mono text-xs"
                value={selectedTestCase}
                onChange={e => handleTestCaseChange(Number(e.target.value))}
              >
                <option value={-1}>Custom Configuration</option>
                {TEST_CASES.map((tc, idx) => (
                  <option key={idx} value={idx}>{tc.name}</option>
                ))}
              </select>
            </div>

            <div className="pt-4 border-t border-[#141414]/10">
              <h3 className="text-[10px] uppercase font-bold mb-3 opacity-50">Context Brief</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[9px] uppercase font-bold opacity-40">Company</label>
                    <input 
                      type="text"
                      className="w-full p-1 border border-[#141414] text-xs focus:outline-none"
                      value={testBrief.companyName}
                      onChange={e => setTestBrief({...testBrief, companyName: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="text-[9px] uppercase font-bold opacity-40">Position</label>
                    <input 
                      type="text"
                      className="w-full p-1 border border-[#141414] text-xs focus:outline-none"
                      value={testBrief.position}
                      onChange={e => setTestBrief({...testBrief, position: e.target.value})}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[9px] uppercase font-bold opacity-40">Reason</label>
                  <textarea 
                    className="w-full p-1 border border-[#141414] text-xs focus:outline-none h-12"
                    value={testBrief.reason}
                    onChange={e => setTestBrief({...testBrief, reason: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold mb-1 block">Direct Input / Prompt</label>
              <textarea 
                className="w-full p-2 border border-[#141414] h-24 focus:outline-none font-mono text-xs"
                value={customInput}
                onChange={e => setCustomInput(e.target.value)}
                placeholder="Enter custom input for the agent..."
              />
            </div>

            <button 
              onClick={runTest}
              disabled={isTesting}
              className="w-full bg-[#141414] text-[#E4E3E0] py-3 flex items-center justify-center gap-2 uppercase font-bold tracking-widest hover:opacity-90 disabled:opacity-50 transition-all shadow-[4px_4px_0px_0px_#141414]/20"
            >
              {isTesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Execute Agent Test
            </button>
          </div>
        </div>

        {testHistory.length > 0 && (
          <div className="p-6 border border-[#141414] bg-white shadow-[8px_8px_0px_0px_#141414]">
            <div className="flex justify-between items-center border-b border-[#141414] pb-2 mb-4">
              <h3 className="text-[10px] uppercase font-bold">Recent Tests</h3>
              <button 
                onClick={() => setTestHistory([])}
                className="text-[9px] uppercase font-bold opacity-50 hover:opacity-100 hover:underline"
              >
                Clear
              </button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
              {testHistory.map((h, i) => (
                <button 
                  key={i}
                  onClick={() => setTestResult(h)}
                  className={`w-full text-left p-2 border border-[#141414] flex items-center justify-between group transition-colors ${testResult === h ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-[#141414]/5'}`}
                >
                  <div className="flex items-center gap-2">
                    {ROLE_ICONS[h.role]}
                    <span className="text-[10px] font-bold">{h.role}</span>
                  </div>
                  <ChevronRight className={`w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity ${testResult === h ? 'opacity-100' : ''}`} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Execution Output */}
      <div className="lg:col-span-8">
        <AnimatePresence mode="wait">
          {!testResult && !isTesting ? (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full flex flex-col justify-center items-center text-center p-12 border-2 border-dashed border-[#141414]/20 rounded-xl bg-white/30"
            >
              <div className="w-20 h-20 mb-6 rounded-full border-2 border-[#141414]/10 flex items-center justify-center">
                <TestTube className="w-10 h-10 opacity-20" />
              </div>
              <h2 className="text-3xl font-serif italic mb-2">Platform Ready</h2>
              <p className="max-w-md opacity-60 text-sm">
                Select an agent and configure your test case on the left. 
                Execution results and internal metadata will appear here.
              </p>
            </motion.div>
          ) : isTesting ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full flex flex-col justify-center items-center p-12 border border-[#141414] bg-white shadow-[8px_8px_0px_0px_#141414]"
            >
              <div className="relative">
                <Loader2 className="w-16 h-16 animate-spin mb-6 opacity-10" />
                <div className="absolute inset-0 flex items-center justify-center">
                  {ROLE_ICONS[selectedRole]}
                </div>
              </div>
              <p className="text-[10px] uppercase font-bold tracking-[0.3em] animate-pulse">Running {selectedRole} Logic...</p>
              <p className="text-[9px] font-mono opacity-40 mt-2">Connecting to Gemini API</p>
            </motion.div>
          ) : (
            <motion.div 
              key="result"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="border border-[#141414] bg-white shadow-[12px_12px_0px_0px_#141414]">
                <div className="bg-[#141414] text-[#E4E3E0] p-4 flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="p-2 border border-white/20 rounded">
                      {ROLE_ICONS[testResult!.role]}
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest block leading-none">Execution Result</span>
                      <span className="text-lg font-serif italic">{testResult!.role}</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => onInspect(testResult!)}
                    className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded text-[10px] uppercase font-bold transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    Inspect Internal Logic
                  </button>
                </div>
                
                <div className="p-8 space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <label className="text-[10px] uppercase font-bold opacity-50 flex items-center gap-2">
                        <ArrowRight className="w-3 h-3" />
                        Input Context
                      </label>
                      <div className="p-4 bg-[#141414]/5 border border-[#141414]/10 rounded font-mono text-xs leading-relaxed">
                        {testResult!.metadata.input.split('Input from previous stage:')[1]?.trim() || "N/A"}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-[10px] uppercase font-bold opacity-50 flex items-center gap-2">
                        <Settings2 className="w-3 h-3" />
                        Active Brief
                      </label>
                      <div className="p-4 bg-[#141414]/5 border border-[#141414]/10 rounded text-[11px] space-y-1">
                        <p><strong>Company:</strong> {testBrief.companyName}</p>
                        <p><strong>Position:</strong> {testBrief.position}</p>
                        <p><strong>Tone:</strong> {testBrief.tone}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 pt-6 border-t border-[#141414]/10">
                    <label className="text-[10px] uppercase font-bold opacity-50 flex items-center gap-2">
                      <FileText className="w-3 h-3" />
                      Agent Output
                    </label>
                    <div className="prose prose-sm max-w-none prose-headings:font-serif prose-headings:italic bg-white p-6 border border-[#141414]/5 rounded shadow-inner">
                      <Markdown>{testResult!.content}</Markdown>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center p-4 border border-[#141414] bg-[#141414]/5 rounded italic text-[11px] opacity-60">
                <p>Test executed at {new Date().toLocaleTimeString()}</p>
                <p>Model: {testResult!.metadata.model}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

