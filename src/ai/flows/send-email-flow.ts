'use server';
/**
 * @fileOverview A simple email sending flow.
 * In a real application, this would integrate with a service like SendGrid or Resend.
 * For now, it just logs the email to the console.
 *
 * - sendEmail - A function that handles sending the email.
 * - EmailInput - The input type for the sendEmail function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const EmailInputSchema = z.object({
  to: z.string().email().describe('The recipient of the email.'),
  subject: z.string().describe('The subject of the email.'),
  body: z.string().describe('The HTML body of the email.'),
});
export type EmailInput = z.infer<typeof EmailInputSchema>;

export async function sendEmail(input: EmailInput): Promise<{ success: boolean }> {
  return sendEmailFlow(input);
}

const sendEmailFlow = ai.defineFlow(
  {
    name: 'sendEmailFlow',
    inputSchema: EmailInputSchema,
    outputSchema: z.object({ success: z.boolean() }),
  },
  async (input) => {
    console.log('====================================');
    console.log('📧 SIMULATING SENDING EMAIL 📧');
    console.log(`TO: ${input.to}`);
    console.log(`SUBJECT: ${input.subject}`);
    console.log('------------------------------------');
    console.log(input.body);
    console.log('====================================');

    // In a real application, you would integrate with an email service here.
    // For example, using Resend:
    //
    // import { Resend } from 'resend';
    // const resend = new Resend(process.env.RESEND_API_KEY);
    // await resend.emails.send({
    //   from: 'onboarding@resend.dev',
    //   to: input.to,
    //   subject: input.subject,
    //   html: input.body,
    // });

    return { success: true };
  }
);
