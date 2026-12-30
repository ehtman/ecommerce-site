import env from '../../config/env.js';
import sendEmail from '../../emails/sendEmail.js';
import { contactMessageTemplate } from '../../emails/templates.js';
import ApiError from '../../utils/ApiError.js';

export async function sendContactMessage(message) {
  const sent = await sendEmail({
    to: env.SUPPORT_EMAIL,
    replyTo: message.email,
    ...contactMessageTemplate(message),
  });
  if (!sent) throw new ApiError(503, 'We could not send your message. Please try again later.');
}
