import React, { useEffect, useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { supabase } from '../supabaseClient';

export function staffLabel(person) {
  if (!person) return 'Unassigned';
  return person.role ? `${person.full_name} (${person.role})` : person.full_name;
}

export default function AssignStaff({ ticket, orgId, onAssigned }) {
  const [staff, setStaff] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadStaff() {
      if (!orgId) return;
      const { data, error: queryError } = await supabase
        .from('profiles')
        .select('id, full_name, role')
        .eq('org_id', orgId)
        .order('full_name', { ascending: true });

      if (cancelled) return;
      if (queryError) {
        setError(queryError.message || 'Could not load staff.');
        setStaff([]);
        return;
      }
      setStaff(data || []);
    }

    loadStaff();
    return () => {
      cancelled = true;
    };
  }, [orgId]);

  const handleChange = async (event) => {
    const nextValue = event.target.value || null;
    setSaving(true);
    setError(null);

    const { error: updateError } = await supabase
      .from('tickets')
      .update({ assigned_to: nextValue })
      .eq('id', ticket.id);

    setSaving(false);

    if (updateError) {
      setError(updateError.message || 'Could not assign this ticket.');
      return;
    }

    onAssigned?.();
  };

  return (
    <section className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-3">
      <div className="flex items-center gap-2">
        <UserPlus className="h-5 w-5 text-slate-700 shrink-0" />
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">Assign To</h2>
          <p className="text-xs text-slate-500">
            Choose a staff member from this company. Assignment changes are written to the paper trail.
          </p>
        </div>
      </div>

      <label htmlFor="assigned_to" className="block text-sm font-medium text-slate-700">
        Staff member
      </label>
      <select
        id="assigned_to"
        name="assigned_to"
        disabled={saving}
        value={ticket.assigned_to || ''}
        onChange={handleChange}
        className="block w-full rounded-lg border border-slate-300 bg-white py-2.5 px-3 text-base sm:text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
      >
        <option value="">Unassigned</option>
        {staff.map((person) => (
          <option key={person.id} value={person.id}>
            {staffLabel(person)}
          </option>
        ))}
      </select>

      {saving && (
        <p className="inline-flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Saving assignment...
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
