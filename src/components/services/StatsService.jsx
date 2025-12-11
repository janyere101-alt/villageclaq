import { base44 } from '@/api/base44Client';

export class StatsService {

  /**
   * Recalculates financial stats for a specific member and year.
   * Updates MemberYearContributionSummary and MemberLastPaidYear.
   */
  static async recalculateMemberFinancials(groupId, membershipId, year) {
    if (!groupId || !membershipId || !year) return;

    // 1. Fetch Obligations for the year
    // Assuming period is stored as YYYY-MM or YYYY or date.
    // We'll filter by period string containing the year or fetch all and filter in JS
    const allObligations = await base44.entities.ContributionObligation.filter({ 
        membership_id: membershipId,
        group_id: groupId
    });
    
    // Filter for year
    const yearObligations = allObligations.filter(o => {
        const d = o.period || o.due_date; // fallback
        return d && (d.startsWith(`${year}`) || new Date(d).getFullYear() === year);
    });

    // 2. Fetch Payments for the year
    const allPayments = await base44.entities.ContributionPayment.filter({ 
        membership_id: membershipId, 
        group_id: groupId,
        confirmation_status: 'confirmed'
    });

    const yearPayments = allPayments.filter(p => {
        const d = p.payment_date;
        return d && new Date(d).getFullYear() === year;
    });

    // 3. Calculate Totals
    let totalExpected = 0;
    let totalPaid = 0;
    
    let membershipFeeExpected = 0;
    let membershipFeePaid = 0;
    
    let otherExpected = 0;
    let otherPaid = 0;

    // We need to know which Contribution Types are "membership_fee"
    // Fetch contribution types
    const contributionTypes = await base44.entities.ContributionType.filter({ group_id: groupId });
    const feeTypeIds = new Set(contributionTypes.filter(t => t.category === 'membership_fee').map(t => t.id));

    // Process Obligations
    yearObligations.forEach(o => {
        const amount = o.amount || o.expected_amount || 0; // handle various schemas if needed
        totalExpected += amount;
        if (feeTypeIds.has(o.contribution_type_id)) {
            membershipFeeExpected += amount;
        } else {
            otherExpected += amount;
        }
    });

    // Process Payments
    let firstPaymentDate = null;
    let lastPaymentDate = null;

    yearPayments.forEach(p => {
        const amount = p.amount || 0;
        totalPaid += amount;
        
        // Check if payment is linked to a fee obligation or type
        // Payment has contribution_type_id or related_obligation_id
        let isFee = false;
        if (p.contribution_type_id && feeTypeIds.has(p.contribution_type_id)) {
            isFee = true;
        } else if (p.related_obligation_id) {
            const ob = yearObligations.find(o => o.id === p.related_obligation_id);
            if (ob && feeTypeIds.has(ob.contribution_type_id)) {
                isFee = true;
            }
        }
        
        if (isFee) {
            membershipFeePaid += amount;
        } else {
            otherPaid += amount;
        }

        // Dates
        if (p.payment_date) {
            if (!firstPaymentDate || new Date(p.payment_date) < new Date(firstPaymentDate)) firstPaymentDate = p.payment_date;
            if (!lastPaymentDate || new Date(p.payment_date) > new Date(lastPaymentDate)) lastPaymentDate = p.payment_date;
        }
    });

    // Determine Status
    let feeStatus = 'n/a';
    if (membershipFeeExpected > 0) {
        if (membershipFeePaid >= membershipFeeExpected) feeStatus = 'fully_paid';
        else if (membershipFeePaid > 0) feeStatus = 'partially_paid';
        else feeStatus = 'unpaid';
    }

    // 4. Update or Create MemberYearContributionSummary
    const existingSummaries = await base44.entities.MemberYearContributionSummary.filter({
        membership_id: membershipId,
        year: year
    });

    const summaryData = {
        group_id: groupId,
        membership_id: membershipId,
        year: year,
        total_expected: totalExpected,
        total_paid: totalPaid,
        total_outstanding: totalExpected - totalPaid,
        membership_fee_expected: membershipFeeExpected,
        membership_fee_paid: membershipFeePaid,
        membership_fee_status: feeStatus,
        other_contributions_expected: otherExpected,
        other_contributions_paid: otherPaid,
        other_contributions_outstanding: otherExpected - otherPaid,
        first_payment_date: firstPaymentDate,
        last_payment_date: lastPaymentDate,
        last_recalculated_at: new Date().toISOString()
    };

    if (existingSummaries.length > 0) {
        await base44.entities.MemberYearContributionSummary.update(existingSummaries[0].id, summaryData);
    } else {
        await base44.entities.MemberYearContributionSummary.create(summaryData);
    }

    // 5. Trigger Last Paid Year Recalc
    await this.recalculateMemberLastPaidYear(groupId, membershipId);
  }

  /**
   * Recalculates the "Last Year Fully Paid" metric.
   */
  static async recalculateMemberLastPaidYear(groupId, membershipId) {
    const summaries = await base44.entities.MemberYearContributionSummary.filter({ membership_id: membershipId });
    
    // Sort by year desc
    summaries.sort((a, b) => b.year - a.year);

    let lastYearFullyPaid = null;
    const yearsWithAnyPayment = [];
    const yearsWithUnpaidFee = [];

    for (const s of summaries) {
        if (s.membership_fee_status === 'fully_paid') {
            if (lastYearFullyPaid === null || s.year > lastYearFullyPaid) {
                lastYearFullyPaid = s.year;
            }
        }
        if (s.total_paid > 0) {
            yearsWithAnyPayment.push(s.year);
        }
        if (s.membership_fee_expected > 0 && s.membership_fee_status !== 'fully_paid') {
            yearsWithUnpaidFee.push(s.year);
        }
    }

    const data = {
        group_id: groupId,
        membership_id: membershipId,
        last_year_fully_paid: lastYearFullyPaid,
        years_with_any_payment: [...new Set(yearsWithAnyPayment)].sort((a, b) => b - a),
        years_with_unpaid_membership_fee: [...new Set(yearsWithUnpaidFee)].sort((a, b) => b - a),
        last_recalculated_at: new Date().toISOString()
    };

    const existing = await base44.entities.MemberLastPaidYear.filter({ membership_id: membershipId });
    if (existing.length > 0) {
        await base44.entities.MemberLastPaidYear.update(existing[0].id, data);
    } else {
        await base44.entities.MemberLastPaidYear.create(data);
    }
  }

  /**
   * Recalculates Attendance for a member/year.
   */
  static async recalculateMemberAttendance(groupId, membershipId, year) {
      if (!groupId || !membershipId || !year) return;

      // 1. Fetch Events in that year
      const allEvents = await base44.entities.Event.filter({ group_id: groupId });
      const yearEvents = allEvents.filter(e => new Date(e.start_datetime).getFullYear() === year);

      if (yearEvents.length === 0) return;

      // 2. Fetch Attendance records
      // We can fetch all attendance for member and filter
      const allAttendance = await base44.entities.EventAttendee.filter({ membership_id: membershipId });
      
      let attended = 0;
      let absent = 0;
      let excused = 0;
      let expected = 0;
      let firstDate = null;
      let lastDate = null;

      yearEvents.forEach(ev => {
          // Check if member was expected? Assuming all members expected for now unless target_audience restricts
          // Simplified: all group events count
          expected++;

          const att = allAttendance.find(a => a.event_id === ev.id);
          if (att) {
              if (att.attendance_status === 'present' || att.attendance_status === 'late') {
                  attended++;
                  const d = ev.start_datetime;
                  if (!firstDate || new Date(d) < new Date(firstDate)) firstDate = d;
                  if (!lastDate || new Date(d) > new Date(lastDate)) lastDate = d;
              } else if (att.attendance_status === 'excused') {
                  excused++;
              } else {
                  absent++;
              }
          } else {
              // No record usually means absent if event passed
              if (new Date(ev.start_datetime) < new Date()) {
                  absent++;
              }
          }
      });

      const rate = expected > 0 ? Math.round((attended / expected) * 100) : 0;

      const data = {
          group_id: groupId,
          membership_id: membershipId,
          year: year,
          events_expected: expected,
          events_attended: attended,
          events_absent: absent,
          events_excused: excused,
          attendance_rate: rate,
          first_attendance_date: firstDate,
          last_attendance_date: lastDate,
          last_recalculated_at: new Date().toISOString()
      };

      const existing = await base44.entities.MemberAttendanceYearSummary.filter({ membership_id: membershipId, year: year });
      if (existing.length > 0) {
          await base44.entities.MemberAttendanceYearSummary.update(existing[0].id, data);
      } else {
          await base44.entities.MemberAttendanceYearSummary.create(data);
      }
  }
}