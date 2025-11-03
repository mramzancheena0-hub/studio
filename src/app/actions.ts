
"use server"

import { generatePerformanceSummary, type PerformanceSummaryInput } from "@/ai/flows/generate-performance-summary";
import { sendEmail, type EmailInput } from "@/ai/flows/send-email-flow";
import { sendPasswordResetEmail as firebaseSendPasswordResetEmail, getAuth, signInWithEmailAndPassword, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from "firebase/auth";
import { doc, setDoc, getFirestore } from "firebase/firestore";
import { getApps, initializeApp, getApp } from 'firebase/app';
import { firebaseConfig } from "@/firebase/config";

// Helper to get server-side Firebase services
function getAdminFirebaseServices() {
    if (!getApps().some(app => app.name === 'admin-app')) {
        const adminApp = initializeApp(firebaseConfig, "admin-app");
        return {
            app: adminApp,
            auth: getAuth(adminApp),
            firestore: getFirestore(adminApp)
        };
    }
    
    const adminApp = getApp("admin-app");
    return {
        app: adminApp,
        auth: getAuth(adminApp),
        firestore: getFirestore(adminApp)
    };
}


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
        const { auth } = getAdminFirebaseServices();
        await firebaseSendPasswordResetEmail(auth, email);
        return { success: true };
    } catch (error) {
        console.error("Error sending password reset email:", error);
        return { success: false, error: "Failed to send password reset email." };
    }
}

export async function changePasswordAction({ currentPassword, newPassword, email }: { currentPassword: string, newPassword: string, email: string }) {
    const { auth } = getAdminFirebaseServices();
    try {
        // We need to re-authenticate the user to change their password.
        // This requires creating a temporary user instance on the server.
        const userCredential = await signInWithEmailAndPassword(auth, email, currentPassword);
        const user = userCredential.user;

        // Once re-authenticated, we can update the password.
        await updatePassword(user, newPassword);

        return { success: true };
    } catch (error: any) {
        console.error("Error changing password:", error);
        let errorMessage = "An unexpected error occurred.";
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
            errorMessage = "The current password you entered is incorrect.";
        }
        return { success: false, error: errorMessage };
    }
}


export async function createEmployeeUser(uid: string, employeeData: any) {
    const { firestore } = getAdminFirebaseServices();
    try {
        const employeeDocRef = doc(firestore, 'employees', uid);
        await setDoc(employeeDocRef, { ...employeeData, id: uid });

        const userProfileDocRef = doc(firestore, 'users', uid);
        await setDoc(userProfileDocRef, {
            id: uid,
            name: employeeData.name,
            email: employeeData.email,
            avatar: employeeData.avatar,
            role: employeeData.role,
        });

        return { success: true };
    } catch (error: any) {
        console.error("Error creating employee and user profiles in Firestore:", error);
        return { success: false, error: "Failed to save employee data to the database." };
    }
}
