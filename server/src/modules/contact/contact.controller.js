import asyncHandler from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/ApiResponse.js';
import * as contactService from './contact.service.js';

export const submit = asyncHandler(async (req, res) => {
  await contactService.sendContactMessage(req.body);
  sendSuccess(res, 200, 'Your message has been sent');
});
