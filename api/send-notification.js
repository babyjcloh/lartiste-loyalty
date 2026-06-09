import webpush from 'web-push';

webpush.setVapidDetails(
  process.env.VAPID_SUBJECT,
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { subscriptions, message, title } = req.body;
  if (!subscriptions || !message) return res.status(400).json({ error: 'Missing fields' });

  const payload = JSON.stringify({
    title: title || "L'Artiste Loyalty",
    body: message,
    icon: '/icon-192.png',
    badge: '/icon-192.png'
  });

  const results = await Promise.allSettled(
    subscriptions.map(sub => webpush.sendNotification(sub, payload))
  );

  const sent = results.filter(r => r.status === 'fulfilled').length;
  const failed = results.filter(r => r.status === 'rejected').length;

  res.status(200).json({ sent, failed });
}
