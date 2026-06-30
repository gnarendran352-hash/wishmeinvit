"use client";

import React, { useState, useEffect } from "react";
import { AdminSidebar } from "../AdminDashboard";
import { collection, query, orderBy, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Loader2, Activity, ExternalLink, Calendar, Search } from "lucide-react";

type Transaction = {
  id: string;
  userId: string;
  templateId: string;
  paymentStatus: string;
  paymentMethod: string;
  amount: number;
  orderId?: string;
  transactionId?: string;
  purchasedAt: string;
};

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    async function fetchTransactions() {
      try {
        const q = query(collection(db, "purchases"), orderBy("purchasedAt", "desc"));
        const snap = await getDocs(q);
        const data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Transaction));
        setTransactions(data);
      } catch (err) {
        console.error("Failed to load transactions", err);
      } finally {
        setLoading(false);
      }
    }
    fetchTransactions();
  }, []);

  const filtered = transactions.filter(t => 
    (t.transactionId || "").toLowerCase().includes(search.toLowerCase()) ||
    (t.orderId || "").toLowerCase().includes(search.toLowerCase()) ||
    t.templateId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex">
      <AdminSidebar active="/admin/transactions" />
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-[#F0E6D2] px-8 py-5 flex-shrink-0 z-10 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#4E3560] flex items-center gap-2">
              <Activity className="w-6 h-6" /> Transactions
            </h1>
            <p className="text-sm text-zinc-500 mt-1">Monitor all template purchases and demo transactions.</p>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-8">
          
          <div className="bg-white rounded-3xl border border-[#F0E6D2] shadow-sm overflow-hidden">
            <div className="p-4 border-b border-[#F0E6D2] bg-zinc-50/50 flex items-center gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Search by Order ID, Txn ID, or Template ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8B1A1A]/20 focus:border-[#8B1A1A]/50 transition-all"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-zinc-50/80 border-b border-[#F0E6D2]">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wider">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wider">Transaction Info</th>
                    <th className="px-6 py-3 text-left text-xs font-bold text-zinc-500 uppercase tracking-wider">Template</th>
                    <th className="px-6 py-3 text-right text-xs font-bold text-zinc-500 uppercase tracking-wider">Amount</th>
                    <th className="px-6 py-3 text-center text-xs font-bold text-zinc-500 uppercase tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-zinc-500">
                        <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-[#8B1A1A]" />
                        Loading transactions...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-zinc-500">
                        No transactions found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((txn) => (
                      <tr key={txn.id} className="hover:bg-zinc-50/50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2 text-sm text-zinc-600">
                            <Calendar className="w-4 h-4 text-zinc-400" />
                            {new Date(txn.purchasedAt).toLocaleDateString()}
                          </div>
                          <div className="text-xs text-zinc-400 mt-0.5 ml-6">
                            {new Date(txn.purchasedAt).toLocaleTimeString()}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-zinc-900">{txn.orderId || "N/A"}</div>
                          <div className="text-xs text-zinc-500 mt-0.5">{txn.transactionId || "N/A"}</div>
                          {txn.paymentMethod === "demo_cashfree" && (
                            <span className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">
                              DEMO MODE
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm font-mono text-zinc-600 truncate max-w-[150px]" title={txn.templateId}>
                            {txn.templateId}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <div className="text-sm font-bold text-zinc-900">
                            ₹{txn.amount}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize
                            ${txn.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' : 
                              txn.paymentStatus === 'failed' ? 'bg-red-100 text-red-800' : 'bg-zinc-100 text-zinc-800'}`}>
                            {txn.paymentStatus}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
