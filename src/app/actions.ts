
"use server"

import { generatePerformanceSummary, type PerformanceSummaryInput } from "@/ai/flows/generate-performance-summary";
import { sendEmail, type EmailInput } from "@/ai/flows/send-email-flow";
import { getAuth } from "firebase-admin/auth";
import { sendPasswordResetEmail as firebaseSendPasswordResetEmail } from "firebase/auth";
import { initializeFirebase } from "@/firebase";


export async function getAiSummary(input: PerformanceSummaryInput) {
    try {
        const result = await generatePerformanceSummary(input);
        return { success: true, insights: result.summary };
    } catch (error) {
        console.error(error);
        return { success: false, error: "Failed to generate insights." };
    }
}

export async function sendEmailAction(input: EmailInput) {
    try {
        const result = await sendEmail(input);
        return { success: result.success };
    } catch (error) {
        console.error(error);
        return { success: false, error: "Failed to send email." };
    }
}

export async function sendPasswordResetAction(email: string) {
    try {
        // We need an auth instance on the server.
        // The client-side `getAuth()` won't work here.
        // This is a bit of a workaround to get a server-side auth context
        // to send the email. In a full-stack app with a backend,
        // you would use the Firebase Admin SDK.
        const { auth } = initializeFirebase();
        await firebaseSendPasswordResetEmail(auth, email);
        return { success: true };
    } catch (error) {
        console.error("Error sending password reset email:", error);
        return { success: false, error: "Failed to send password reset email." };
    }
}
