import webpush from 'web-push';

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT,
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

const SUPABASE_URL = "https://xvhrccosyquxhimvtkfj.supabase.co";
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh2aHJjY29zeXF1eGhpbXZ0a2ZqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEwMDUyNTQsImV4cCI6MjA5NjU4MTI1NH0.dqjw_WgAoc-_z5gDp4ZOz2MpfyhT-b0qa0Mah4-lZPI";

async function supabase(path) {
  const res = await fetch(SUPABASE_URL + "/rest/v1/" + path, {
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": "Bearer " + SUPABASE_KEY
    }
  });
  return res.json();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { customer_id, stamp_count } = req.body;
  if (!customer_id || stamp_count === undefined) return res.status(400).json({ error: 'Missing fields' });

  // Trigger messages
  const triggers = {
    7: "You're just 2 stamps away from a free coffee! ☕ Pop in soon.",
    8: "One more stamp and your free coffee is yours! 🎉",
    9: "Your free coffee is ready! 🎁 Show your card to your barista."
  };

  const message = triggers[stamp_count];
  if (!message) return res.status(200).json({ skipped: true });

  // Get customer's push subscriptions
  const subs = await supabase(`push_subscriptions?customer_id=eq.${customer_id}&select=subscription`);
  if (!subs.length) return res.status(200).json({ skipped: true, reason: 'no subscriptions' });

  const payload = JSON.stringify({
    title: "L'Artiste Loyalty",
    body: message,
    icon: '/icon-192.png',
    badge: '/icon-192.png'
  });

  const results = await Promise.allSettled(
    subs.map(s => webpush.sendNotification(s.subscription, payload))
  );

  res.status(200).json({ sent: results.filter(r => r.status === 'fulfilled').length });
}
