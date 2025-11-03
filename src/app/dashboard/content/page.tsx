'use client';

import { File, MoreHorizontal, PlusCircle } from 'lucide-react';
import * as React from 'react';
import {
  collection,
  doc,
  deleteDoc,
  Firestore,
} from 'firebase/firestore';
import { useCollection, useMemoFirebase, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { type Content, type UserProfile } from '@/lib/types';
import { useFirestore } from '@/firebase';
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useDoc } from '@/firebase/firestore/use-doc';
import { ContentForm } from './components/content-form';
import { deleteDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export default function ContentPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [selectedContent, setSelectedContent] = React.useState<Content | null>(null);
  const [contentToDelete, setContentToDelete] = React.useState<Content | null>(null);

  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [firestore, user]
  );
  const { data: userProfile } = useDoc<UserProfile>(userProfileRef);

  const contentRef = useMemoFirebase(
    () => (firestore ? collection(firestore, 'content') : null),
    [firestore]
  );
  const { data: contentLibrary, isLoading } = useCollection<Content>(contentRef);

  const canManage = userProfile && ['Admin', 'HR', 'IT Support'].includes(userProfile.role);

  const handleAddContent = () => {
    setSelectedContent(null);
    setIsFormOpen(true);
  };

  const handleEditContent = (content: Content) => {
    setSelectedContent(content);
    setIsFormOpen(true);
  };

  const handleDeleteRequest = (content: Content) => {
    setContentToDelete(content);
  };

  const handleDeleteConfirm = () => {
    if (!contentToDelete || !firestore) return;

    const docRef = doc(firestore, 'content', contentToDelete.id);
    deleteDocumentNonBlocking(docRef);

    toast({ title: 'Content Deleted', description: `${contentToDelete.title} has been removed.` });
    setContentToDelete(null);
  };

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Content Management</CardTitle>
              <CardDescription>
                Manage training materials, policies, and other documents.
              </CardDescription>
            </div>
            {canManage && (
              <Button size="sm" className="gap-1" onClick={handleAddContent}>
                <PlusCircle className="h-3.5 w-3.5" />
                <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                  Upload Content
                </span>
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Uploaded At</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : contentLibrary && contentLibrary.length > 0 ? (
                contentLibrary.map((content) => (
                  <TableRow key={content.id}>
                    <TableCell className="font-medium flex items-center gap-2">
                      <File className="h-4 w-4 text-muted-foreground" />
                      {content.title}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{content.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{content.type}</Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(content.uploadDate), 'PPP')}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button aria-haspopup="true" size="icon" variant="ghost">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Toggle menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleEditContent(content)}>
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem>Download</DropdownMenuItem>
                          {canManage && (
                             <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => handleDeleteRequest(content)}
                            >
                              Delete
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                  <TableRow>
                      <TableCell colSpan={5} className="text-center">
                          No content found.
                      </TableCell>
                  </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {canManage && firestore && (
         <ContentForm
          isOpen={isFormOpen}
          onOpenChange={setIsFormOpen}
          content={selectedContent}
          firestore={firestore}
        />
      )}

      {contentToDelete && (
         <AlertDialog open={!!contentToDelete} onOpenChange={(isOpen) => !isOpen && setContentToDelete(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the content file for{' '}
                <strong>{contentToDelete.title}</strong>.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setContentToDelete(null)}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
