
'use server';

/**
 * @fileOverview A flow to generate a summary of an employee's performance using AI.
 *
 * - generatePerformanceSummary - A function that generates the performance summary.
 * - PerformanceSummaryInput - The input type for the generatePerformanceSummary function.
 * - PerformanceSummaryOutput - The return type for the generatePerformanceSummary function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PerformanceSummaryInputSchema = z.object({
  employeeName: z.string().describe("The name of the employee whose performance is being summarized."),
  employeeId: z.string().describe("The unique identifier of the employee."),
  performanceData: z.string().describe("Detailed performance data for the employee, including achievements, areas for improvement, and specific metrics."),
});
export type PerformanceSummaryInput = z.infer<typeof PerformanceSummaryInputSchema>;

const PerformanceSummaryOutputSchema = z.object({
  summary: z.string().describe("A concise summary of the employee's performance, highlighting key achievements, areas for improvement, and actionable suggestions."),
});
export type PerformanceSummaryOutput = z.infer<typeof PerformanceSummaryOutputSchema>;

export async function generatePerformanceSummary(input: PerformanceSummaryInput): Promise<PerformanceSummaryOutput> {
  return generatePerformanceSummaryFlow(input);
}

const performanceSummaryPrompt = ai.definePrompt({
  name: 'performanceSummaryPrompt',
  input: {schema: PerformanceSummaryInputSchema},
  output: {schema: PerformanceSummaryOutputSchema},
  prompt: `You are an expert HR analyst AI. Your task is to analyze the provided performance data for an employee and generate a concise, insightful summary.

  The summary must:
  1.  Highlight key achievements and strengths.
  2.  Identify areas for improvement.
  3.  Provide specific, actionable suggestions for development (e.g., "Consider pairing with a senior developer on the next project to improve code review skills.").

  Employee Name: {{{employeeName}}}
  Employee ID: {{{employeeId}}}
  Performance Data:
  {{{performanceData}}}

  Generate the analysis and suggestions now.`,
});

const generatePerformanceSummaryFlow = ai.defineFlow(
  {
    name: 'generatePerformanceSummaryFlow',
    inputSchema: PerformanceSummaryInputSchema,
    outputSchema: PerformanceSummaryOutputSchema,
  },
  async input => {
    const {output} = await performanceSummaryPrompt(input);
    return output!;
  }
);
