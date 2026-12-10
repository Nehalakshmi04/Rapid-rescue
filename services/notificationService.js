const Notification = require('../models/Notification');
const realtime = require('../socket');

// Saves an in-app notification and pushes it live over Socket.IO.
// (Email/SMS/FCM push can be added here later; nothing else needs to change.)
const sendPushNotification = async (user, type, title, message, data = {}, priority = 'medium') => {
  const userId = user._id || user;
  const notification = await Notification.create({ user: userId, type, title, message, data, priority });
  realtime.emitToUser(userId, 'notification', notification);
  return notification;
};

const DOMAIN_LABELS = {
  accident: 'Accident', elderly: 'Elderly care', womenSafety: 'Women safety',
  fire: 'Fire', medical: 'Medical', other: 'Emergency'
};

// Alerts the matched volunteers about a new request.
const sendEmergencyNotification = async (request, matches) => {
  const label = DOMAIN_LABELS[request.domain] || 'Emergency';
  await Promise.all(matches.map(({ volunteer, distance }) =>
    sendPushNotification(volunteer, 'emergency',
      `${label} emergency ${(distance / 1000).toFixed(1)} km away`,
      request.description || `${request.severity} severity request near you`,
      { requestId: request._id, distance },
      request.severity === 'high' ? 'high' : 'medium')
  ));

  await sendPushNotification(request.user, 'emergency',
    'Request received',
    matches.length
      ? `We alerted ${matches.length} nearby volunteer${matches.length > 1 ? 's' : ''}.`
      : 'No volunteer is available nearby yet. Our team has been notified and we keep searching.',
    { requestId: request._id });
};

module.exports = { sendPushNotification, sendEmergencyNotification, DOMAIN_LABELS };
