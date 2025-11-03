
"use client"

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useUser, useFirestore, useCollection, useMemoFirebase, setDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, where, doc, collectionGroup } from 'firebase/firestore';
import type { Attendance, UserProfile } from '@/lib/types';
import { format } from 'date-fns';
import { Loader2, Mail } from 'lucide-react';
import { useDoc } from '@/firebase/firestore/use-doc';
import { sendEmailAction } from '@/app/actions';
import { formatCurrency } from '@/lib/utils';

const getBadgeVariant = (status: string) => {
    switch(status) {
        case 'Present':
            return 'default'
        case 'On Leave':
            return 'secondary'
        case 'Absent':
            return 'destructive'
        default:
            return 'outline'
    }
}

export default function AttendancePage() {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    
    const [time, setTime] = useState(new Date());
    const [isSendingReport, setIsSendingReport] = useState(false);

    const todayStr = format(new Date(), 'yyyy-MM-dd');
    
    const userProfileRef = useMemoFirebase(
      () => (user ? doc(firestore, 'users', user.uid) : null),
      [firestore, user]
    );
    const { data: userProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(userProfileRef);

    // Personal Attendance Logic
    const userAttendanceCollectionRef = useMemoFirebase(() => 
        user && firestore ? collection(firestore, 'users', user.uid, 'attendanceRecords') : null
    , [user, firestore]);

    const todayAttendanceQuery = useMemoFirebase(() => 
        userAttendanceCollectionRef ? query(userAttendanceCollectionRef, where("date", "==", todayStr)) : null
    , [userAttendanceCollectionRef, todayStr]);

    const { data: todayAttendance, isLoading: isPersonalAttendanceLoading } = useCollection<Attendance>(todayAttendanceQuery);

    // Team Attendance Logic (merged from TeamAttendanceLog)
    const teamAttendanceQuery = useMemoFirebase(() => {
        if (!firestore || !userProfile || !['Admin', 'HR', 'Team Leader'].includes(userProfile.role)) {
            return null;
        }
        return query(collectionGroup(firestore, 'attendanceRecords'), where("date", "==", todayStr));
    }, [firestore, userProfile, todayStr]);

    const { data: teamAttendanceRecords, isLoading: isTeamAttendanceLoading } = useCollection<Attendance>(teamAttendanceQuery);

    const todaysRecord = todayAttendance?.[0];
    const isCheckedIn = !!todaysRecord && !todaysRecord.checkOut;

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const handleCheckIn = () => {
        if (!user || !userAttendanceCollectionRef) return;

        const newRecord = {
            date: todayStr,
            checkIn: new Date().toISOString(),
            checkOut: null,
            status: 'Present',
            employeeId: user.uid,
            employeeName: user.displayName || userProfile?.name || 'Unknown User'
        };

        const newDocRef = doc(userAttendanceCollectionRef);
        setDocumentNonBlocking(newDocRef, { ...newRecord, id: newDocRef.id }, { merge: true });
        
        toast({
            title: "Checked In",
            description: `You checked in at ${new Date().toLocaleTimeString()}.`,
        });
    }

    const handleCheckOut = () => {
        if (!user || !todaysRecord || !firestore) return;
        
        const docRef = doc(firestore, 'users', user.uid, 'attendanceRecords', todaysRecord.id);

        updateDocumentNonBlocking(docRef, { checkOut: new Date().toISOString() });

        toast({
            title: "Checked Out",
            description: `You checked out at ${new Date().toLocaleTimeString()}.`,
        });
    }

    const handleEmailReport = async () => {
        if (!userProfile || !teamAttendanceRecords) {
            toast({ variant: 'destructive', title: 'Could not send report', description: 'User or attendance data is missing.' });
            return;
        }
        setIsSendingReport(true);
        const reportDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

        const reportHtml = `
            <h2 style="font-family: sans-serif; color: #333;">Daily Attendance Report - ${reportDate}</h2>
            <p style="font-family: sans-serif; color: #555;">Here is the team attendance summary for today.</p>
            <table style="width: 100%; border-collapse: collapse; font-family: sans-serif;">
                <thead>
                    <tr style="border-bottom: 2px solid #eee; background-color: #f9f9f9;">
                        <th style="padding: 12px; text-align: left;">Employee</th>
                        <th style="padding: 12px; text-align: left;">Check-in</th>
                        <th style="padding: 12px; text-align: left;">Check-out</th>
                        <th style="padding: 12px; text-align: left;">Status</th>
                    </tr>
                </thead>
                <tbody>
                    ${teamAttendanceRecords.map(record => `
                        <tr style="border-bottom: 1px solid #eee;">
                            <td style="padding: 12px;">${record.employeeName}</td>
                            <td style="padding: 12px;">${record.checkIn ? format(new Date(record.checkIn), 'p') : 'N/A'}</td>
                            <td style="padding: 12px;">${record.checkOut ? format(new Date(record.checkOut), 'p') : 'N/A'}</td>
                            <td style="padding: 12px;">${record.status}</td>
                        </tr>
                    `).join('')}
                     ${teamAttendanceRecords.length === 0 ? `<tr><td colspan="4" style="padding: 12px; text-align: center; color: #888;">No attendance records for today.</td></tr>` : ''}
                </tbody>
            </table>
            <p style="margin-top: 16px; font-size: 12px; color: #888;">This report was generated on ${new Date().toLocaleString()}.</p>
        `;

        const result = await sendEmailAction({
            to: userProfile.email,
            subject: `Daily Attendance Report for ${reportDate}`,
            body: reportHtml
        });

        if (result.success) {
            toast({
                title: 'Report Sent',
                description: `The attendance summary has been sent to ${userProfile.email}.`
            });
        } else {
            toast({
                variant: 'destructive',
                title: 'Error Sending Report',
                description: 'Could not send the email. Please try again.'
            });
        }
        setIsSendingReport(false);
    };

    const canViewTeamLog = userProfile && ['Admin', 'HR', 'Team Leader'].includes(userProfile.role);

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>My Attendance</CardTitle>
                            <CardDescription>Check-in to mark your attendance for today.</CardDescription>
                        </div>
                        <div className="text-right">
                            <p className="font-semibold text-lg">{time.toLocaleTimeString()}</p>
                            <p className="text-sm text-muted-foreground">{time.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="flex items-center gap-4">
                    {isPersonalAttendanceLoading ? (
                         <Button size="lg" disabled>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Loading...
                        </Button>
                    ) : !todaysRecord ? (
                        <Button size="lg" onClick={handleCheckIn}>
                            Check-in
                        </Button>
                    ) : (
                        <Button size="lg" variant="outline" onClick={handleCheckOut} disabled={!!todaysRecord.checkOut}>
                            {todaysRecord.checkOut ? 'Checked Out' : 'Check-out'}
                        </Button>
                    )}
                    {isCheckedIn && todaysRecord?.checkIn && (
                         <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                             <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                             <p className="text-sm font-medium">You are currently checked in since {new Date(todaysRecord.checkIn).toLocaleTimeString()}.</p>
                         </div>
                    )}
                     {todaysRecord?.checkOut && (
                         <div className="flex items-center gap-2 text-muted-foreground">
                             <p className="text-sm font-medium">Checked out at {new Date(todaysRecord.checkOut).toLocaleTimeString()}.</p>
                         </div>
                    )}
                </CardContent>
            </Card>
            
            {!isProfileLoading && canViewTeamLog && (
                 <Card>
                    <CardHeader>
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                            <div>
                                <CardTitle>Team Attendance Log</CardTitle>
                                <CardDescription>Today's attendance report for your team.</CardDescription>
                            </div>
                             <Button onClick={handleEmailReport} disabled={isSendingReport} size="sm">
                                {isSendingReport ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                                Email Daily Report
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Employee</TableHead>
                                    <TableHead>Check-in Time</TableHead>
                                    <TableHead>Check-out Time</TableHead>
                                    <TableHead className="text-right">Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isTeamAttendanceLoading ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center">
                                            <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                                        </TableCell>
                                    </TableRow>
                                ) : teamAttendanceRecords && teamAttendanceRecords.length > 0 ? (
                                    teamAttendanceRecords.map(record => (
                                        <TableRow key={record.id}>
                                            <TableCell className="font-medium">{record.employeeName}</TableCell>
                                            <TableCell>{record.checkIn ? format(new Date(record.checkIn), 'p') : 'N/A'}</TableCell>
                                            <TableCell>{record.checkOut ? format(new Date(record.checkOut), 'p') : 'N/A'}</TableCell>
                                            <TableCell className="text-right">
                                                <Badge variant={getBadgeVariant(record.status)}>
                                                    {record.status}
                                                </Badge>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                                            No attendance records for today.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}

    