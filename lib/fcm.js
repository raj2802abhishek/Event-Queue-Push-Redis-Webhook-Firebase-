import admin from 'firebase-admin';

let initialized = false;

function ensureFirebase() {
  if (initialized) return;
  if (process.env.FCM_DRY_RUN === 'true') {
    initialized = true;
    return;
  }
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  let privateKey = process.env.FIREBASE_PRIVATE_KEY;
  if (!projectId || !clientEmail || !privateKey) {
    throw new Error('Firebase Admin env vars missing');
  }
  // Replace escaped \n with real newlines
  privateKey = privateKey.replace(/\\n/g, '\n');
  admin.initializeApp({
    credential: admin.credential.cert({ projectId, clientEmail, privateKey }),
  });
  initialized = true;
}

export async function sendFcm(opts) {
  const message = { notification: { title: opts.title, body: opts.body } };
  if (opts.token) message.token = opts.token;
  else message.topic = opts.topic;

  if (process.env.FCM_DRY_RUN === 'true') {
    console.log('FCM DRY RUN:', message);
    return 'dry-run';
  }
  ensureFirebase();
  const id = await admin.messaging().send(message);
  return id;
}
