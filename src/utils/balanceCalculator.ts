import { Expense, Settlement, UserProfile } from '../types';

export interface FriendBalance {
  friendId: string;
  youOwe: number;
  youAreOwed: number;
  net: number; // positive = they owe you, negative = you owe them
}

export interface GroupMemberBalance {
  userId: string;
  youOwe: number;
  youAreOwed: number;
  net: number;
}

export function calculateBalances(
  currentUserId: string,
  expenses: Expense[],
  settlements: Settlement[]
) {
  let totalYouOwe = 0;
  let totalYouAreOwed = 0;

  // Track map of friend ID -> balance details
  const friendBalancesMap: Record<string, { youOwe: number; youAreOwed: number }> = {};

  // Track map of expense ID -> sum of settlements paid for it
  // Key: expenseId_payerId_payeeId
  const settlementSums: Record<string, number> = {};
  settlements.forEach(s => {
    if (s.status === 'paid' && s.expenseId) {
      const key = `${s.expenseId}_${s.payerId}_${s.payeeId}`;
      settlementSums[key] = (settlementSums[key] || 0) + s.amount;
    }
  });

  // Calculate based on expenses
  expenses.forEach(exp => {
    if (exp.settlementStatus === 'cancelled') return;

    const belongsToMe = exp.participantIds.includes(currentUserId);
    if (!belongsToMe && exp.paidById !== currentUserId) return;

    if (exp.paidById === currentUserId) {
      // I paid. Others owe me.
      exp.participantIds.forEach(pId => {
        if (pId === currentUserId) return;
        const totalSplitOwed = exp.splitDetails[pId] || 0;
        
        // Subtract verified settlements
        const settleKey = `${exp.id}_${pId}_${currentUserId}`;
        const settledAmount = settlementSums[settleKey] || 0;
        
        const remainingOwed = Math.max(0, totalSplitOwed - settledAmount);
        
        if (remainingOwed > 0) {
          totalYouAreOwed += remainingOwed;
          
          if (!friendBalancesMap[pId]) {
            friendBalancesMap[pId] = { youOwe: 0, youAreOwed: 0 };
          }
          friendBalancesMap[pId].youAreOwed += remainingOwed;
        }
      });
    } else {
      // Someone else paid. I owe them my split.
      const totalSplitOwed = exp.splitDetails[currentUserId] || 0;
      
      // Subtract verified settlements I made
      const settleKey = `${exp.id}_${currentUserId}_${exp.paidById}`;
      const settledAmount = settlementSums[settleKey] || 0;
      
      const remainingOwed = Math.max(0, totalSplitOwed - settledAmount);
      
      if (remainingOwed > 0) {
        totalYouOwe += remainingOwed;
        
        const pId = exp.paidById;
        if (!friendBalancesMap[pId]) {
          friendBalancesMap[pId] = { youOwe: 0, youAreOwed: 0 };
        }
        friendBalancesMap[pId].youOwe += remainingOwed;
      }
    }
  });

  // Convert map to list of FriendBalances
  const friendBalances: FriendBalance[] = Object.keys(friendBalancesMap).map(fId => {
    const detail = friendBalancesMap[fId];
    return {
      friendId: fId,
      youOwe: detail.youOwe,
      youAreOwed: detail.youAreOwed,
      net: detail.youAreOwed - detail.youOwe
    };
  });

  return {
    totalYouOwe,
    totalYouAreOwed,
    netBalance: totalYouAreOwed - totalYouOwe,
    friendBalances
  };
}

export function calculateGroupBalances(
  groupId: string,
  members: string[],
  expenses: Expense[],
  settlements: Settlement[]
) {
  // Filters expenses inside specific group
  const groupExpenses = expenses.filter(e => e.groupId === groupId);
  const groupSettlements = settlements.filter(s => s.expenseId && groupExpenses.some(e => e.id === s.expenseId));

  // We want to calculate the Net Balance for every member of the group
  // Net = (Total Paid by Member) - (Member's share of total expenses)
  const totalPaidByMember: Record<string, number> = {};
  const totalShareByMember: Record<string, number> = {};

  members.forEach(m => {
    totalPaidByMember[m] = 0;
    totalShareByMember[m] = 0;
  });

  groupExpenses.forEach(exp => {
    if (exp.settlementStatus === 'cancelled') return;
    
    // Total Paid
    if (members.includes(exp.paidById)) {
      totalPaidByMember[exp.paidById] = (totalPaidByMember[exp.paidById] || 0) + exp.amount;
    }

    // Shares
    exp.participantIds.forEach(pId => {
      if (members.includes(pId)) {
        totalShareByMember[pId] = (totalShareByMember[pId] || 0) + (exp.splitDetails[pId] || 0);
      }
    });
  });

  // Incorporate settlements made inside the group (adjusting actual paid sums)
  // If A settles B (A pays B), then A's net increases (paid more), and B's net decreases (reimbursed)
  groupSettlements.forEach(s => {
    if (s.status === 'paid') {
      if (members.includes(s.payerId)) {
        totalPaidByMember[s.payerId] = (totalPaidByMember[s.payerId] || 0) + s.amount;
      }
      if (members.includes(s.payeeId)) {
        totalPaidByMember[s.payeeId] = (totalPaidByMember[s.payeeId] || 0) - s.amount;
      }
    }
  });

  const memberBalances: GroupMemberBalance[] = members.map(m => {
    const paid = totalPaidByMember[m] || 0;
    const share = totalShareByMember[m] || 0;
    const net = paid - share;
    return {
      userId: m,
      youOwe: net < 0 ? Math.abs(net) : 0,
      youAreOwed: net > 0 ? net : 0,
      net
    };
  });

  return memberBalances;
}
