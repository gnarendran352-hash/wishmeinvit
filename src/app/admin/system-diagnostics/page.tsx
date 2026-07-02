"use client";

import React, { useEffect, useState } from "react";
import { AdminSidebar } from "../AdminDashboard";
import { ShieldAlert, Server, Database, CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function SystemDiagnosticsPage() {
  const [authed, setAuthed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [diagnostics, setDiagnostics] = useState<any>(null);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch("/api/auth/login", { method: "GET", headers: { "Content-Type": "application/json" } });
        const data = await res.json().catch(() => ({ user: null }));
        if (!cancelled) {
          if (!res.ok || !data?.user) {
            window.location.href = "/admin/login";
            return;
          }
          setAuthed(true);
          fetchDiagnostics();
        }
      } catch {
        if (!cancelled) {
          window.location.href = "/admin/login";
        }
      }
    }
    check();
    return () => { cancelled = true; };
  }, []);

  const fetchDiagnostics = async () => {
    try {
      const res = await fetch('/api/debug/env');
      if (res.ok) {
        const data = await res.json();
        setDiagnostics(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex bg-[#FAFAFA] min-h-screen items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!authed) return null;

  return (
    <div className="flex bg-[#FAFAFA] min-h-screen font-sans text-zinc-900 selection:bg-rose-100 selection:text-rose-900">
      <AdminSidebar active="/admin/system-diagnostics" />
      <div className="flex-1 ml-64 p-8">
        <div className="max-w-6xl mx-auto">
          
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-zinc-900 tracking-tight flex items-center gap-3">
              <ShieldAlert className="w-8 h-8 text-rose-500" />
              Production Deployment Diagnostics
            </h1>
            <p className="text-zinc-500 mt-2">
              Verify your Hostinger production environment. Ensure all required environment variables are loaded and database connections are active.
            </p>
          </div>

          {!diagnostics ? (
            <div className="p-4 bg-red-50 text-red-600 rounded-xl">Failed to load diagnostics.</div>
          ) : (
            <div className="space-y-6">
              
              {/* System Info */}
              <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-6">
                <h2 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                  <Server className="w-5 h-5 text-zinc-400" /> System Information
                </h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-100">
                    <p className="text-sm font-semibold text-zinc-500 mb-1">Node.js Version</p>
                    <p className="font-mono text-zinc-900">{diagnostics.nodeVersion}</p>
                  </div>
                  <div className="p-4 bg-zinc-50 rounded-xl border border-zinc-100">
                    <p className="text-sm font-semibold text-zinc-500 mb-1">Status Checked At</p>
                    <p className="font-mono text-zinc-900">{new Date(diagnostics.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              </div>

              {/* Database Status */}
              <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-6">
                <h2 className="text-lg font-bold text-zinc-900 mb-4 flex items-center gap-2">
                  <Database className="w-5 h-5 text-zinc-400" /> Database Connections
                </h2>
                <div className="space-y-3">
                  <div className={`p-4 rounded-xl border ${diagnostics.database?.status === 'Connected successfully' ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold">MySQL / Prisma Database</p>
                        <p className="text-sm mt-0.5 opacity-80">{diagnostics.database?.status}</p>
                        {diagnostics.database?.error && <p className="text-xs text-red-600 font-mono mt-2">{diagnostics.database.error}</p>}
                      </div>
                      {diagnostics.database?.status === 'Connected successfully' ? <CheckCircle2 className="w-6 h-6 text-emerald-500" /> : <XCircle className="w-6 h-6 text-red-500" />}
                    </div>
                  </div>
                  
                  <div className={`p-4 rounded-xl border ${diagnostics.storage?.status === 'Connected (local filesystem)' ? 'bg-emerald-50 border-emerald-100' : 'bg-red-50 border-red-100'}`}>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold">Hostinger Local Storage</p>
                        <p className="text-sm mt-0.5 opacity-80">{diagnostics.storage?.status}</p>
                        {diagnostics.storage?.error && <p className="text-xs text-red-600 font-mono mt-2">{diagnostics.storage.error}</p>}
                      </div>
                      {diagnostics.storage?.status === 'Connected (local filesystem)' ? <CheckCircle2 className="w-6 h-6 text-emerald-500" /> : <XCircle className="w-6 h-6 text-red-500" />}
                    </div>
                  </div>
                </div>
              </div>

              {/* Environment Variables */}
              <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                    Environment Variables
                  </h2>
                  <span className={`px-3 py-1 text-xs font-bold rounded-full ${diagnostics.envVarsMissing === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                    {diagnostics.envVarsMissing === 0 ? 'All Set' : `${diagnostics.envVarsMissing} Missing`}
                  </span>
                </div>
                
                <div className="border border-zinc-100 rounded-xl overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-50 border-b border-zinc-100">
                      <tr>
                        <th className="px-4 py-3 text-xs font-bold text-zinc-500 uppercase">Variable Name</th>
                        <th className="px-4 py-3 text-xs font-bold text-zinc-500 uppercase">Status</th>
                        <th className="px-4 py-3 text-xs font-bold text-zinc-500 uppercase">Value Preview</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 bg-white">
                      {Object.keys(diagnostics.env).map((key) => {
                        const { present, maskedValue } = diagnostics.env[key];
                        return (
                          <tr key={key} className={present ? '' : 'bg-red-50'}>
                            <td className="px-4 py-3 text-sm font-mono text-zinc-700 font-semibold">{key}</td>
                            <td className="px-4 py-3 text-sm">
                              {present ? (
                                <span className="inline-flex items-center gap-1.5 text-emerald-600 font-bold">
                                  <CheckCircle2 className="w-4 h-4" /> Loaded
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-red-600 font-bold">
                                  <XCircle className="w-4 h-4" /> Missing
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-sm font-mono text-zinc-500">
                              {maskedValue}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
