import React, { useState, useEffect } from 'react';
import {
  Upload,
  FileDown,
  Loader2,
  Play,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Copy,
  Download,
  UploadCloud,
  Layers,
  Shield,
  RotateCw,
  FileText,
  Minimize2,
  CheckCircle2,
  Sparkles,
  FileCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ParamSchema {
  name: string;
  type: string;
  label: string;
  default: any;
  options?: { label: string; value: any }[];
  min?: number;
  max?: number;
  step?: number;
}

interface OperationMeta {
  name: string;
  display_name: string;
  description: string;
  params: ParamSchema[];
}

interface Step {
  id: string;
  operation: string;
  displayName: string;
  params: Record<string, any>;
}

const DEFAULT_OPERATIONS: OperationMeta[] = [
  {
    name: 'rotate',
    display_name: 'Rotate Pages',
    description: 'Rotate pages clockwise or counter-clockwise.',
    params: [
      {
        name: 'degrees',
        type: 'select',
        label: 'Rotation Angle',
        default: 90,
        options: [
          { label: '90° Clockwise', value: 90 },
          { label: '180° Flip', value: 180 },
          { label: '270° Counter-Clockwise', value: 270 }
        ]
      }
    ]
  },
  {
    name: 'watermark',
    display_name: 'Add Watermark',
    description: 'Overlay diagonal text watermark across pages.',
    params: [
      { name: 'text', type: 'text', label: 'Watermark Text', default: 'CONFIDENTIAL' },
      { name: 'opacity', type: 'number', label: 'Opacity (0.1 - 1.0)', default: 0.3, min: 0.1, max: 1.0, step: 0.1 },
      { name: 'font_size', type: 'number', label: 'Font Size', default: 48 }
    ]
  },
  {
    name: 'compress',
    display_name: 'Compress PDF',
    description: 'Optimize PDF streams for reduced file size.',
    params: []
  },
  {
    name: 'protect',
    display_name: 'Protect with Password',
    description: 'Encrypt PDF using a password.',
    params: [
      { name: 'password', type: 'password', label: 'Password', default: '' }
    ]
  },
  {
    name: 'reverse_pages',
    display_name: 'Reverse Page Order',
    description: 'Invert the sequence of pages from back to front.',
    params: []
  }
];

const PRESETS = [
  {
    name: 'Security & Watermark',
    description: 'Add a confidential watermark and encrypt with password',
    steps: [
      { operation: 'watermark', params: { text: 'CONFIDENTIAL', opacity: 0.3, font_size: 48 } },
      { operation: 'protect', params: { password: 'SecretPassword123' } }
    ]
  },
  {
    name: 'Web Optimizer',
    description: 'Rotate orientation if needed and compress stream',
    steps: [
      { operation: 'rotate', params: { degrees: 90 } },
      { operation: 'compress', params: {} }
    ]
  },
  {
    name: 'Full Archival Package',
    description: 'Reverse, Watermark, Compress, and Protect',
    steps: [
      { operation: 'reverse_pages', params: {} },
      { operation: 'watermark', params: { text: 'ARCHIVED', opacity: 0.25, font_size: 54 } },
      { operation: 'compress', params: {} }
    ]
  }
];

export const WorkflowTool: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [operations, setOperations] = useState<OperationMeta[]>(DEFAULT_OPERATIONS);
  const [steps, setSteps] = useState<Step[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<{ url: string; size: number } | null>(null);
  const [workflowName, setWorkflowName] = useState('My Custom Workflow');

  useEffect(() => {
    // Fetch available ops from backend if endpoint is live
    fetch('http://localhost:8000/workflow/operations')
      .then((res) => res.json())
      .then((data) => {
        if (data.operations && Array.isArray(data.operations)) {
          setOperations(data.operations);
        }
      })
      .catch(() => {
        // Fallback to default operations defined locally
      });
  }, []);

  const addStep = (op: OperationMeta) => {
    const defaultParams: Record<string, any> = {};
    op.params.forEach((p) => {
      defaultParams[p.name] = p.default;
    });

    const newStep: Step = {
      id: `step-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      operation: op.name,
      displayName: op.display_name,
      params: defaultParams
    };
    setSteps((prev) => [...prev, newStep]);
  };

  const removeStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const newSteps = [...steps];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= newSteps.length) return;
    const temp = newSteps[index];
    newSteps[index] = newSteps[targetIdx];
    newSteps[targetIdx] = temp;
    setSteps(newSteps);
  };

  const duplicateStep = (step: Step) => {
    const dup: Step = {
      ...step,
      id: `step-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      params: { ...step.params }
    };
    setSteps((prev) => [...prev, dup]);
  };

  const updateParam = (stepId: string, key: string, value: any) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === stepId ? { ...s, params: { ...s.params, [key]: value } } : s))
    );
  };

  const loadPreset = (preset: (typeof PRESETS)[0]) => {
    const newSteps: Step[] = preset.steps.map((s, idx) => {
      const opMeta = operations.find((o) => o.name === s.operation) || DEFAULT_OPERATIONS.find((o) => o.name === s.operation);
      return {
        id: `preset-step-${Date.now()}-${idx}`,
        operation: s.operation,
        displayName: opMeta?.display_name || s.operation,
        params: { ...s.params }
      };
    });
    setSteps(newSteps);
    setWorkflowName(preset.name);
  };

  const handleExportJSON = () => {
    const payload = {
      name: workflowName,
      steps: steps.map((s) => ({
        id: s.id,
        operation: s.operation,
        params: s.params
      }))
    };
    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${workflowName.toLowerCase().replace(/\s+/g, '_')}.json`;
    a.click();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const importedFile = e.target.files?.[0];
    if (!importedFile) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.name) setWorkflowName(data.name);
        if (Array.isArray(data.steps)) {
          const importedSteps: Step[] = data.steps.map((s: any, idx: number) => {
            const opMeta = operations.find((o) => o.name === s.operation) || DEFAULT_OPERATIONS.find((o) => o.name === s.operation);
            return {
              id: s.id || `imported-${Date.now()}-${idx}`,
              operation: s.operation,
              displayName: opMeta?.display_name || s.operation,
              params: s.params || {}
            };
          });
          setSteps(importedSteps);
        }
      } catch (err) {
        alert('Invalid workflow JSON file.');
      }
    };
    reader.readAsText(importedFile);
  };

  const handleExecute = async () => {
    if (!file) {
      alert('Please select a PDF file first.');
      return;
    }
    if (steps.length === 0) {
      alert('Please add at least one operation step to your workflow.');
      return;
    }

    setIsExecuting(true);
    setResult(null);

    const workflowPayload = {
      name: workflowName,
      steps: steps.map((s) => ({
        id: s.id,
        operation: s.operation,
        params: s.params
      }))
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('workflow_json', JSON.stringify(workflowPayload));

    try {
      const response = await fetch('http://localhost:8000/workflow/execute', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || 'Workflow execution failed');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setResult({
        url,
        size: blob.size
      });
    } catch (err: any) {
      alert(err.message || 'Error executing workflow.');
    } finally {
      setIsExecuting(false);
    }
  };

  const getIconForOp = (opName: string) => {
    switch (opName) {
      case 'rotate':
        return <RotateCw size={18} />;
      case 'watermark':
        return <FileText size={18} />;
      case 'compress':
        return <Minimize2 size={18} />;
      case 'protect':
        return <Shield size={18} />;
      default:
        return <Layers size={18} />;
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="tool-container" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <button
        onClick={onBack}
        style={{ marginBottom: '1.5rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
      >
        &larr; Back to Dashboard
      </button>

      <header style={{ marginBottom: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '2rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Layers size={28} style={{ color: 'var(--accent-primary)' }} /> Workflow Studio
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
            Chain multiple PDF operations together and execute them in a single batch sequence.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <button
            onClick={handleExportJSON}
            disabled={steps.length === 0}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-secondary)',
              cursor: steps.length === 0 ? 'not-allowed' : 'pointer'
            }}
          >
            <Download size={16} /> Export JSON
          </button>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 1rem',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-secondary)',
              cursor: 'pointer'
            }}
          >
            <UploadCloud size={16} /> Import JSON
            <input type="file" accept=".json" onChange={handleImportJSON} style={{ display: 'none' }} />
          </label>
        </div>
      </header>

      {/* Preset Workflow Quick Load */}
      <div style={{ marginBottom: '2rem' }}>
        <h4 style={{ color: 'var(--text-secondary)', marginBottom: '0.75rem', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Sparkles size={16} style={{ color: '#f59e0b' }} /> Quick Presets
        </h4>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              onClick={() => loadPreset(preset)}
              style={{
                padding: '0.75rem 1.25rem',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-secondary)',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'all 0.2s',
                flex: '1 1 220px'
              }}
            >
              <div style={{ fontWeight: '600', marginBottom: '0.25rem' }}>{preset.name}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{preset.description}</div>
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 320px) 1fr', gap: '2rem' }}>
        {/* Left Column: Operation Tool Palette */}
        <div>
          <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              Available Operations
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {operations.map((op) => (
                <div
                  key={op.name}
                  onClick={() => addStep(op)}
                  style={{
                    padding: '1rem',
                    borderRadius: '12px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-primary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transition: 'transform 0.15s, border-color 0.15s'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.borderColor = 'var(--accent-primary)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-color)';
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div
                      style={{
                        padding: '0.5rem',
                        borderRadius: '8px',
                        background: 'rgba(59, 130, 246, 0.15)',
                        color: 'var(--accent-primary)'
                      }}
                    >
                      {getIconForOp(op.name)}
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.95rem' }}>{op.display_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{op.description}</div>
                    </div>
                  </div>
                  <Plus size={18} style={{ color: 'var(--accent-primary)' }} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Workflow Pipeline Canvas */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* File Upload Banner */}
          <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>1. Select Input PDF</h3>
            {!file ? (
              <div
                onClick={() => document.getElementById('workflow-file-upload')?.click()}
                style={{
                  border: '2px dashed var(--border-color)',
                  borderRadius: '12px',
                  padding: '2rem',
                  textAlign: 'center',
                  cursor: 'pointer'
                }}
              >
                <Upload size={36} style={{ color: 'var(--accent-primary)', marginBottom: '0.5rem' }} />
                <p style={{ margin: 0, fontWeight: '500' }}>Click or drop a PDF file here</p>
                <input
                  type="file"
                  id="workflow-file-upload"
                  accept=".pdf"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setFile(e.target.files[0]);
                      setResult(null);
                    }
                  }}
                  style={{ display: 'none' }}
                />
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '1rem',
                  background: 'var(--bg-primary)',
                  borderRadius: '12px',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div>
                  <strong style={{ display: 'block' }}>{file.name}</strong>
                  <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>{formatSize(file.size)}</span>
                </div>
                <button
                  onClick={() => {
                    setFile(null);
                    setResult(null);
                  }}
                  style={{ background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '6px', padding: '0.4rem 0.8rem', cursor: 'pointer' }}
                >
                  Change File
                </button>
              </div>
            )}
          </div>

          {/* Workflow Sequence Canvas */}
          <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', margin: 0 }}>2. Pipeline Sequence ({steps.length} Steps)</h3>
              {steps.length > 0 && (
                <button
                  onClick={() => setSteps([])}
                  style={{ background: 'transparent', border: 'none', color: '#ef4444', fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  Clear All Steps
                </button>
              )}
            </div>

            {steps.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem', border: '1px dashed var(--border-color)', borderRadius: '12px', color: 'var(--text-secondary)' }}>
                <Layers size={40} style={{ opacity: 0.4, marginBottom: '0.75rem' }} />
                <p style={{ margin: 0 }}>Your workflow is empty.</p>
                <span style={{ fontSize: '0.85rem' }}>Select operations from the tool palette on the left to add steps.</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <AnimatePresence>
                  {steps.map((step, idx) => {
                    const opMeta = operations.find((o) => o.name === step.operation) || DEFAULT_OPERATIONS.find((o) => o.name === step.operation);
                    return (
                      <motion.div
                        key={step.id}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        style={{
                          border: '1px solid var(--border-color)',
                          borderRadius: '12px',
                          padding: '1.25rem',
                          background: 'var(--bg-primary)',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.05)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <span
                              style={{
                                width: '28px',
                                height: '28px',
                                borderRadius: '50%',
                                background: 'var(--accent-primary)',
                                color: '#fff',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: '700',
                                fontSize: '0.85rem'
                              }}
                            >
                              {idx + 1}
                            </span>
                            <span style={{ fontWeight: '600', fontSize: '1.05rem' }}>{step.displayName}</span>
                          </div>

                          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                            <button
                              onClick={() => moveStep(idx, 'up')}
                              disabled={idx === 0}
                              title="Move Up"
                              style={{ background: 'transparent', border: 'none', cursor: idx === 0 ? 'not-allowed' : 'pointer', opacity: idx === 0 ? 0.3 : 1 }}
                            >
                              <ArrowUp size={16} />
                            </button>
                            <button
                              onClick={() => moveStep(idx, 'down')}
                              disabled={idx === steps.length - 1}
                              title="Move Down"
                              style={{ background: 'transparent', border: 'none', cursor: idx === steps.length - 1 ? 'not-allowed' : 'pointer', opacity: idx === steps.length - 1 ? 0.3 : 1 }}
                            >
                              <ArrowDown size={16} />
                            </button>
                            <button onClick={() => duplicateStep(step)} title="Duplicate Step" style={{ background: 'transparent', border: 'none', cursor: 'pointer' }}>
                              <Copy size={16} />
                            </button>
                            <button onClick={() => removeStep(step.id)} title="Remove Step" style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer' }}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>

                        {/* Step Dynamic Parameters Inputs */}
                        {opMeta && opMeta.params.length > 0 && (
                          <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                            {opMeta.params.map((param) => (
                              <div key={param.name}>
                                <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                                  {param.label}
                                </label>

                                {param.type === 'select' && (
                                  <select
                                    value={step.params[param.name] ?? param.default}
                                    onChange={(e) => updateParam(step.id, param.name, Number(e.target.value) || e.target.value)}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}
                                  >
                                    {param.options?.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                )}

                                {param.type === 'text' && (
                                  <input
                                    type="text"
                                    value={step.params[param.name] ?? ''}
                                    onChange={(e) => updateParam(step.id, param.name, e.target.value)}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}
                                  />
                                )}

                                {param.type === 'password' && (
                                  <input
                                    type="password"
                                    value={step.params[param.name] ?? ''}
                                    onChange={(e) => updateParam(step.id, param.name, e.target.value)}
                                    placeholder="Enter encryption password..."
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}
                                  />
                                )}

                                {param.type === 'number' && (
                                  <input
                                    type="number"
                                    min={param.min}
                                    max={param.max}
                                    step={param.step || 1}
                                    value={step.params[param.name] ?? param.default}
                                    onChange={(e) => updateParam(step.id, param.name, Number(e.target.value))}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid var(--border-color)', background: 'var(--bg-secondary)' }}
                                  />
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Action Header & Execution Result */}
          <div className="glass-card" style={{ padding: '1.5rem', borderRadius: '16px' }}>
            {!result ? (
              <button
                onClick={handleExecute}
                disabled={!file || steps.length === 0 || isExecuting}
                style={{
                  width: '100%',
                  padding: '1rem',
                  borderRadius: '12px',
                  background: 'var(--accent-primary)',
                  color: '#fff',
                  border: 'none',
                  fontSize: '1.1rem',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem',
                  cursor: !file || steps.length === 0 || isExecuting ? 'not-allowed' : 'pointer',
                  opacity: !file || steps.length === 0 || isExecuting ? 0.6 : 1
                }}
              >
                {isExecuting ? (
                  <>
                    <Loader2 className="animate-spin" size={22} /> Executing Workflow...
                  </>
                ) : (
                  <>
                    <Play size={22} /> Run Complete Workflow
                  </>
                )}
              </button>
            ) : (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: 'var(--success)', fontSize: '1.1rem', fontWeight: '600', marginBottom: '1rem' }}>
                  <CheckCircle2 size={24} />
                  <span>Workflow Execution Successful!</span>
                </div>

                <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
                  Output Document Size: <strong>{formatSize(result.size)}</strong>
                </p>

                <div style={{ display: 'flex', gap: '1rem' }}>
                  <a
                    href={result.url}
                    download={`workflow_result_${file?.name || 'document.pdf'}`}
                    style={{
                      flex: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      padding: '0.9rem',
                      background: 'var(--accent-secondary)',
                      color: '#fff',
                      borderRadius: '12px',
                      textDecoration: 'none',
                      fontWeight: '600'
                    }}
                  >
                    <FileDown size={20} /> Download Resulting PDF
                  </a>

                  <button
                    onClick={() => setResult(null)}
                    style={{ flex: 1, background: 'transparent', border: '1px solid var(--border-color)', borderRadius: '12px', cursor: 'pointer' }}
                  >
                    Run Again
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
