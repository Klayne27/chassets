import webpush from 'web-push';
import { config } from './env.js';

export const webpushConfigured = Boolean(
  config.vapid.publicKey && config.vapid.privateKey && config.vapid.subject
);

if (webpushConfigured) {
  webpush.setVapidDetails(config.vapid.subject, config.vapid.publicKey, config.vapid.privateKey);
}

export { webpush };
