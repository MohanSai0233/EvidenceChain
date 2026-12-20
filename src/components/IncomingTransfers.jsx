
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export default function IncomingTransfers() {
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  async function loadTransfers() {
    setLoading(true);
    setMessage('');

    const { data: { user }, error: userError } =
      await supabase.auth.getUser();

    if (userError || !user) {
      setMessage('Please log in to view incoming transfers.');
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('custody_transfers')
      .select('*')
      .eq('to_user', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setTransfers(data || []);
    }

    setLoading(false);
  }

  async function acknowledgeTransfer(transferId) {
    setMessage('');

    const { error } = await supabase.rpc(
      'acknowledge_transfer',
      { p_transfer_id: transferId }
    );

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage('Transfer acknowledged successfully.');
    await loadTransfers();
  }

  useEffect(() => {
    loadTransfers();
  }, []);

  if (loading) {
    return (
      <section className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6 text-sm text-slate-400 shadow-lg">
        Loading incoming transfers...
      </section>
    );
  }

  return (
    <section className="mt-6 rounded-xl border border-slate-800 bg-slate-900 p-6 text-slate-100 shadow-lg">
      <h2 className="mb-4 text-xl font-bold text-white">
        Pending for you
      </h2>

      {message && (
        <p className="mb-3 rounded-lg border border-slate-700 bg-slate-800 p-3 text-sm text-slate-300">
          {message}
        </p>
      )}

      {transfers.length === 0 ? (
        <p className="text-sm text-slate-400">No pending transfers.</p>
      ) : (
        <div className="space-y-4">
          {transfers.map((transfer) => (
            <div
              key={transfer.id}
              className="rounded-lg border border-slate-700 bg-slate-800/60 p-4 text-sm text-slate-300"
            >
              <p>
                <strong className="text-slate-400">Evidence ID:</strong>{' '}
                {transfer.evidence_id}
              </p>

              <p>
                <strong className="text-slate-400">From user:</strong>{' '}
                {transfer.from_user}
              </p>

              <p>
                <strong className="text-slate-400">Note:</strong>{' '}
                {transfer.note || 'No note'}
              </p>

              <p>
                <strong className="text-slate-400">Requested:</strong>{' '}
                {new Date(transfer.created_at).toLocaleString()}
              </p>

              <button
                onClick={() => acknowledgeTransfer(transfer.id)}
                className="mt-3 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              >
                Acknowledge
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
