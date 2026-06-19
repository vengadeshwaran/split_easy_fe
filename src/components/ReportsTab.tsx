import React, { useState, useEffect } from 'react';
import { useSplitEasy } from '../store/SplitEasyStore';
import { calculateBalances } from '../utils/balanceCalculator';
import { motion } from 'motion/react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { 
  FileText, Download, Printer, TrendingUp, DollarSign, 
  Layers, Users, CheckCircle, AlertCircle 
} from 'lucide-react';

export default function ReportsTab() {
  const { currentUser, expenses, settlements, groups, users, getCurrencySymbol, refreshData } = useSplitEasy();
  const [reportType, setReportType] = useState<'expenses' | 'friends' | 'groups' | 'settlements'>('expenses');

  useEffect(() => {
    refreshData();
  }, []);

  if (!currentUser) return null;

  const activeCurrencySymbol = getCurrencySymbol();

  // Compute friend structures
  const { friendBalances } = calculateBalances(currentUser.id, expenses, settlements);

  // --- REPORT BUILDERS ---

  // 1. Expense Report
  const expenseReportData = expenses.filter(
    e => e.participantIds.includes(currentUser.id) || e.paidById === currentUser.id
  );

  // Compute category distributions
  const categoryTotals: Record<string, number> = {};
  expenseReportData.forEach(exp => {
    categoryTotals[exp.category] = (categoryTotals[exp.category] || 0) + exp.amount;
  });

  const chartColors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#6366f1', '#ec4899', '#14b8a6'];
  const expenseChartData = Object.keys(categoryTotals).map((cat, idx) => ({
    name: cat,
    value: parseFloat(categoryTotals[cat].toFixed(2)),
    color: chartColors[idx % chartColors.length]
  }));

  // 2. Friend Report
  const friendReportData = friendBalances.map(fb => {
    const friend = users.find(u => u.id === fb.friendId);
    return {
      name: friend?.name || 'Unknown Member',
      phone: friend?.phoneNumber || 'N/A',
      email: friend?.email || 'N/A',
      net: fb.net,
      status: fb.net === 0 ? 'Settled' : fb.net > 0 ? 'Owes You' : 'You Owe'
    };
  });

  // 3. Group Report
  const groupReportData = groups.filter(g => g.memberIds.includes(currentUser.id)).map(grp => {
    const grpExps = expenses.filter(e => e.groupId === grp.id);
    const grpPaidSums = grpExps.reduce((acc, curr) => acc + curr.amount, 0);
    return {
      name: grp.name,
      type: grp.type,
      membersCount: grp.memberIds.length,
      splitCount: grpExps.length,
      totalSpent: grpPaidSums
    };
  });

  // 4. Settlement Report
  const settlementReportData = settlements.filter(
    s => s.payerId === currentUser.id || s.payeeId === currentUser.id
  ).map(s => {
    const payerName = users.find(u => u.id === s.payerId)?.name || 'Unknown Member';
    const payeeName = users.find(u => u.id === s.payeeId)?.name || 'Unknown Member';

    return {
      id: s.id,
      payer: payerName,
      payee: payeeName,
      amount: s.amount,
      notes: s.notes,
      verified: s.verifiedByPayee ? 'Verified' : 'Pending Verification',
      date: new Date(s.createdAt).toLocaleDateString()
    };
  });

  // --- EXPORTERS ---

  const convertToCSV = (objArray: any[]) => {
    if (objArray.length === 0) return '';
    const array = typeof objArray !== 'object' ? JSON.parse(objArray) : objArray;
    let str = '';
    const headers = Object.keys(array[0]).join(',');
    str += headers + '\r\n';

    for (let i = 0; i < array.length; i++) {
      let line = '';
      for (const index in array[i]) {
        if (line !== '') line += ',';
        const val = array[i][index];
        // Clean values of commas
        const cleanedVal = typeof val === 'string' ? `"${val.replace(/"/g, '""')}"` : val;
        line += cleanedVal;
      }
      str += line + '\r\n';
    }
    return str;
  };

  const downloadFile = (content: string, fileName: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const triggerExport = (format: 'CSV' | 'Excel' | 'PDF') => {
    if (format === 'PDF') {
      window.print();
      return;
    }

    let reportPayload: any[] = [];
    let fileName = `SplitEasy_${reportType}_report`;

    if (reportType === 'expenses') {
      reportPayload = expenseReportData.map(e => ({
        Title: e.title,
        Amount: e.amount,
        Category: e.category,
        Date: e.date,
        PaidByID: e.paidById,
        SplitType: e.splitType,
        Status: e.settlementStatus
      }));
    } else if (reportType === 'friends') {
      reportPayload = friendReportData.map(f => ({
        FriendName: f.name,
        Phone: f.phone,
        Email: f.email,
        OutstandingBalance: f.net,
        StatusFlag: f.status
      }));
    } else if (reportType === 'groups') {
      reportPayload = groupReportData.map(g => ({
        GroupName: g.name,
        GroupType: g.type,
        MembersCount: g.membersCount,
        SplitsCount: g.splitCount,
        TotalSpent: g.totalSpent
      }));
    } else if (reportType === 'settlements') {
      reportPayload = settlementReportData.map((s, idx) => ({
        Ref: `#${String(idx + 1).padStart(3, '0')}`,
        Payer: s.payer,
        Payee: s.payee,
        Amount: s.amount,
        Notes: s.notes,
        Status: s.verified,
        Date: s.date
      }));
    }

    if (reportPayload.length === 0) {
      alert("No records available to export for this report type.");
      return;
    }

    const csvData = convertToCSV(reportPayload);
    const mime = format === 'CSV' ? 'text/csv;charset=utf-8;' : 'application/vnd.ms-excel;charset=utf-8;';
    const extension = format === 'CSV' ? 'csv' : 'xls';

    downloadFile(csvData, `${fileName}.${extension}`, mime);
  };

  return (
    <div className="space-y-6 print:p-8 print:bg-white">
      {/* Description header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h2 className="text-2xl font-black text-gray-950 tracking-tight">Reports & Analytical Sheets</h2>
          <p className="text-sm text-gray-500 mt-1">Download csv files, print balance sheets, or check categories charts</p>
        </div>

        {/* Action controls button split */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          <button
            onClick={() => triggerExport('CSV')}
            className="bg-white hover:bg-gray-50 border border-gray-250 border-gray-200 text-gray-750 text-gray-700 font-bold text-xs py-2 px-3.5 rounded-xl flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            CSV
          </button>
          <button
            onClick={() => triggerExport('Excel')}
            className="bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold text-xs py-2 px-3.5 rounded-xl flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            Excel
          </button>
          <button
            onClick={() => triggerExport('PDF')}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2 px-4 rounded-xl shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print report
          </button>
        </div>
      </div>

      {/* Reports tab selectors print hidden */}
      <div className="flex p-1 bg-gray-100 rounded-2xl max-w-lg print:hidden">
        {[
          { type: 'expenses', label: 'Expenses' },
          { type: 'friends', label: 'Friends' },
          { type: 'groups', label: 'Groups' },
          { type: 'settlements', label: 'Settlements' }
        ].map(item => (
          <button
            key={item.type}
            onClick={() => setReportType(item.type as any)}
            className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all capitalize ${
              reportType === item.type ? 'bg-white text-gray-900 shadow-sm font-black' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* RENDER INFORMATIVE CHARTS BASED ON SELECTED TAB */}
      {reportType === 'expenses' && expenseChartData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 print:hidden">
          {/* Category distribution pie */}
          <div className="bg-white border border-gray-150 border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
            <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400">Expense Category volume share</h4>
            <div className="h-[200px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseChartData}
                    cx="55%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {expenseChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${activeCurrencySymbol} ${value}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-gray-100 rounded-3xl p-5 shadow-sm space-y-4">
            <h4 className="font-bold text-xs uppercase tracking-wider text-gray-400">Legend Categories</h4>
            <div className="grid grid-cols-2 gap-3.5 text-xs font-semibold">
              {expenseChartData.map((data, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: data.color }}></span>
                  <span className="text-gray-600 truncate">{data.name}</span>
                  <span className="text-gray-900 ml-auto font-black">{activeCurrencySymbol} {data.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* REPORT DATA INVOICE SHEETS TABLE FOR GENERAL PRINTING */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-sm space-y-5 print:border-none print:shadow-none">
        
        {/* Printable header info */}
        <div className="hidden print:flex items-center justify-between border-b border-gray-200 pb-5 mb-5 uppercase font-mono text-xs">
          <div>
            <h1 className="text-xl font-black text-indigo-600">SplitEasy Summary Sheet</h1>
            <p className="text-gray-400 mt-1">Generated by {currentUser.name} • {currentUser.email}</p>
          </div>
          <div className="text-right">
            <div>Report: {reportType}</div>
            <div className="font-semibold text-gray-500">Date: {new Date().toLocaleDateString()}</div>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm text-gray-900 capitalize">
            {reportType} Active Audit trail
          </h3>
          <span className="text-[11px] font-mono text-gray-400 px-2 py-0.5 bg-slate-100 rounded print:hidden uppercase">
            {reportType === 'expenses' ? expenseReportData.length : reportType === 'friends' ? friendReportData.length : reportType === 'groups' ? groupReportData.length : settlementReportData.length} records found
          </span>
        </div>

        {/* RENDER TABLE INVOICES SHEETS DYNAMICALLY */}
        <div className="overflow-x-auto">
          {reportType === 'expenses' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 font-extrabold uppercase tracking-widest text-[10px]">
                  <th className="pb-3 pl-2">Title</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3">Paid By</th>
                  <th className="pb-3">Split Division type</th>
                  <th className="pb-3 text-right pr-2">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 font-medium">
                {expenseReportData.length > 0 ? (
                  expenseReportData.map(e => (
                    <tr key={e.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-3 pl-2 font-bold text-gray-800">{e.title}</td>
                      <td className="py-3 text-gray-500">{e.category}</td>
                      <td className="py-3 text-gray-400 font-mono">{e.date}</td>
                      <td className="py-3 text-gray-500">{users.find(u => u.id === e.paidById)?.name || 'Unknown Member'}</td>
                      <td className="py-3 capitalize text-gray-500">{e.splitType}</td>
                      <td className="py-3 text-right pr-2 font-black text-gray-900">
                        {activeCurrencySymbol} {e.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">No matching expense splits compiled.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {reportType === 'friends' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 font-extrabold uppercase tracking-widest text-[10px]">
                  <th className="pb-3 pl-2">Friend Profile</th>
                  <th className="pb-3">Contact Phone</th>
                  <th className="pb-3">Address Email</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3 text-right pr-2">Total Owed Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 font-medium">
                {friendReportData.length > 0 ? (
                  friendReportData.map((f, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/50">
                      <td className="py-3 pl-2 font-bold text-gray-850">{f.name}</td>
                      <td className="py-3 text-gray-400 font-mono">{f.phone}</td>
                      <td className="py-3 text-gray-500 lowercase">{f.email}</td>
                      <td className="py-3">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${
                          f.status === 'Settled' ? 'bg-slate-100 text-slate-550' : f.status === 'Owes You' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {f.status}
                        </span>
                      </td>
                      <td className={`py-3 text-right pr-2 font-black ${f.net >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                        {activeCurrencySymbol} {Math.abs(f.net).toFixed(2)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">No friend profiles registered in split database.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {reportType === 'groups' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 font-extrabold uppercase tracking-widest text-[10px]">
                  <th className="pb-3 pl-2">Group Name</th>
                  <th className="pb-3">Classification</th>
                  <th className="pb-3">Active Membership</th>
                  <th className="pb-3">Splits split lists</th>
                  <th className="pb-3 text-right pr-2">Cumulative Expenditures</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 font-medium">
                {groupReportData.length > 0 ? (
                  groupReportData.map((g, idx) => (
                    <tr key={idx} className="hover:bg-gray-50/50">
                      <td className="py-3 pl-2 font-bold text-gray-850">{g.name}</td>
                      <td className="py-3 text-gray-400 capitalize">{g.type}</td>
                      <td className="py-3 text-gray-500">{g.membersCount} participants</td>
                      <td className="py-3 text-gray-500">{g.splitCount} lines</td>
                      <td className="py-3 text-right pr-2 font-black text-gray-900">
                        {activeCurrencySymbol} {g.totalSpent.toFixed(2)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-gray-400">You are not cataloged as member of any splits groups.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {reportType === 'settlements' && (
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-400 font-extrabold uppercase tracking-widest text-[10px]">
                  <th className="pb-3 pl-2">Settle Transaction Ref</th>
                  <th className="pb-3">Payer Account</th>
                  <th className="pb-3">Reimbursed payee</th>
                  <th className="pb-3">Payment Channel notes</th>
                  <th className="pb-3">Approval status</th>
                  <th className="pb-3 text-right pr-2">Settled Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 font-medium font-mono text-[11px]">
                {settlementReportData.length > 0 ? (
                  settlementReportData.map((s, idx) => (
                    <tr key={s.id} className="hover:bg-gray-50/50">
                      <td className="py-3 pl-2 font-semibold text-gray-500">#{String(idx + 1).padStart(3, '0')}</td>
                      <td className="py-3 font-sans text-gray-700 font-bold">{s.payer}</td>
                      <td className="py-3 font-sans text-gray-700 font-bold">{s.payee}</td>
                      <td className="py-3 font-sans text-gray-400 italic">"{s.notes}"</td>
                      <td className="py-3 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase ${s.verified === 'Verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {s.verified}
                        </span>
                      </td>
                      <td className="py-3 text-right pr-2 font-black text-gray-950 font-sans text-xs">
                        {activeCurrencySymbol} {s.amount.toFixed(2)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">No manual cash settlements verified yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
