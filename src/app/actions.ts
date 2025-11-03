
"use server"

import { generatePerformanceSummary, type PerformanceSummaryInput } from "@/ai/flows/generate-performance-summary";
import { sendEmail, type EmailInput } from "@/ai/flows/send-email-flow";
import { initializeFirebase } from "@/firebase";
import { reauthenticateWithCredential, EmailAuthProvider, updatePassword, sendPasswordResetEmail as firebaseSendPasswordResetEmail, createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, collection } from "firebase/firestore";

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
        const { auth } = initializeFirebase();
        await firebaseSendPasswordResetEmail(auth, email);
        return { success: true };
    } catch (error) {
        console.error("Error sending password reset email:", error);
        return { success: false, error: "Failed to send password reset email." };
    }
}

export async function changePasswordAction({ currentPassword, newPassword }: { currentPassword: string, newPassword: string}) {
    try {
        const { auth } = initializeFirebase();
        const user = auth.currentUser;

        if (!user || !user.email) {
            return { success: false, error: "No user is currently signed in or user has no email." };
        }

        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        
        await updatePassword(user, newPassword);

        return { success: true };
    } catch (error: any) {
        console.error("Error changing password:", error);
        let errorMessage = "Failed to change password. Please try again.";
        if (error.code === 'auth/wrong-password') {
            errorMessage = "Incorrect current password. Please try again.";
        }
        return { success: false, error: errorMessage };
    }
}

export async function createEmployeeUser(employeeData: any, password: any) {
    const { auth, firestore } = initializeFirebase();
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, employeeData.email, password);
        const user = userCredential.user;

        const employeeDocRef = doc(firestore, 'employees', user.uid);
        await setDoc(employeeDocRef, { ...employeeData, id: user.uid });

        const userProfileDocRef = doc(firestore, 'users', user.uid);
        await setDoc(userProfileDocRef, {
            id: user.uid,
            name: employeeData.name,
            email: employeeData.email,
            avatar: employeeData.avatar,
            role: employeeData.role,
        });

        return { success: true, uid: user.uid };
    } catch (error: any) {
        console.error("Error creating employee and user:", error);
        let errorMessage = "Failed to create employee. Please try again.";
        if (error.code === 'auth/email-already-in-use') {
            errorMessage = 'This email address is already in use by another account.';
        } else if (error.code === 'auth/weak-password') {
            errorMessage = 'The password is too weak. Please use a stronger password.';
        }
        return { success: false, error: errorMessage };
    }
}
