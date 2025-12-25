const { initFirebaseAdmin } = require('../firebaseAdmin');

function normalizeData(data) {
  if (!data) return {};
  return Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, v === undefined || v === null ? '' : String(v)])
  );
}

async function sendTopicNotification({ topic, title, body, data }) {
  const admin = initFirebaseAdmin();

  const message = {
    topic,
    notification: {
      title: title || '',
      body: body || '',
    },
    data: normalizeData({ title, body, ...(data || {}) }),
  };

  return admin.messaging().send(message);
}

async function notifyPengaduanCreated(pengaduan) {
  const id = pengaduan && (pengaduan.id_pengaduan || pengaduan.id);
  return sendTopicNotification({
    topic: 'sitanggap',
    title: 'Pengaduan baru',
    body: 'Ada pengaduan baru yang masuk.',
    data: { type: 'pengaduan_created', id_pengaduan: id },
  });
}

async function notifySaranCreated(saran) {
  const id = saran && (saran.id_saran || saran.id);
  return sendTopicNotification({
    topic: 'sitanggap',
    title: 'Saran baru',
    body: 'Ada saran baru yang masuk.',
    data: { type: 'saran_created', id_saran: id },
  });
}

async function notifyReviewCreated(review) {
  const id = review && (review.id || review.review_id);
  return sendTopicNotification({
    topic: 'sitanggap',
    title: 'Review baru',
    body: 'Review terkirim!',
    data: { type: 'review_created', id_review: id },
  });
}

module.exports = {
  sendTopicNotification,
  notifyPengaduanCreated,
  notifySaranCreated,
  notifyReviewCreated,
};
